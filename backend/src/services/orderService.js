// Order business logic + Redis access for orders.
//
// Storage:
//   cafe:order:{id}                  -> JSON string of the order
//   cafe:orders:all                  -> Sorted set: member = order id, score = time created (ms)
//   cafe:orders:day:{YYYY-MM-DD}     -> Set of order ids placed on that day (fast "today's orders")
//   cafe:order-number:{orderNumber}  -> order id (so customers can track by order number)
//   cafe:counter:order:{YYYYMMDD}    -> INCR counter, gives 1, 2, 3 ... each day

import { randomUUID } from 'node:crypto';
import { getRedis } from '../config/redis.js';
import { keys } from '../db/keys.js';
import { NEXT_STATUS } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { businessDate, compactDate } from '../utils/dates.js';
import { toCents, fromCents } from '../utils/money.js';
import { getMenuItemsByIds } from './menuService.js';

const parse = (json) => (json ? JSON.parse(json) : null);

// ---------- Creating an order (prices are ALWAYS calculated here, never trusted from the browser) ----------

export async function createOrder(input) {
  const redis = getRedis();

  // 1. Load the real menu items from Redis.
  const menu = await getMenuItemsByIds(input.items.map((item) => item.menuItemId));

  // 2. Check every item exists and is available, and use the price stored in Redis.
  const problems = [];
  const lines = [];

  for (const { menuItemId, quantity } of input.items) {
    const menuItem = menu.get(menuItemId);
    if (!menuItem) {
      problems.push({ field: menuItemId, message: 'This item is no longer on the menu' });
      continue;
    }
    if (!menuItem.available) {
      problems.push({ field: menuItemId, message: `${menuItem.name} is currently unavailable` });
      continue;
    }

    const unitPriceCents = toCents(menuItem.price);
    lines.push({
      menuItemId,
      name: menuItem.name,          // a copy of the name and price AT THE TIME OF ORDERING,
      category: menuItem.category,  // so later menu changes do not rewrite past orders
      quantity,
      unitPrice: fromCents(unitPriceCents),
      lineTotal: fromCents(unitPriceCents * quantity)
    });
  }

  if (problems.length > 0) {
    throw ApiError.badRequest('Some items in your cart cannot be ordered', problems);
  }

  // 3. Totals (in cents, then converted back).
  const subtotalCents = lines.reduce((sum, line) => sum + toCents(line.lineTotal), 0);
  const totalCents = subtotalCents; // no extra charges; add a service fee or tax here if ever required

  // 4. Unique IDs. INCR is atomic: two orders at the same moment can never get the same number.
  const day = businessDate();
  const counterKey = keys.orderCounter(compactDate(day));
  const sequence = await redis.incr(counterKey);
  await redis.expire(counterKey, 60 * 60 * 24 * 3); // the counter is only needed for its own day

  const now = new Date();
  const order = {
    id: `ord_${randomUUID()}`,
    orderNumber: `CAF-${compactDate(day)}-${String(sequence).padStart(3, '0')}`,
    customerName: input.customerName,
    customerContact: input.customerContact,
    orderType: input.orderType,
    notes: input.notes,
    items: lines,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal: fromCents(subtotalCents),
    total: fromCents(totalCents),
    status: 'Pending',
    statusHistory: [{ status: 'Pending', at: now.toISOString(), by: 'customer' }],
    businessDate: day,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };

  // 5. Save the order and its index entries together.
  await redis
    .multi()
    .set(keys.order(order.id), JSON.stringify(order))
    .zAdd(keys.ordersAll(), { score: now.getTime(), value: order.id })
    .sAdd(keys.ordersByDay(day), order.id)
    .set(keys.orderNumber(order.orderNumber), order.id)
    .exec();

  return order;
}

// ---------- Reading orders ----------

async function loadOrders(ids) {
  if (ids.length === 0) return [];
  const values = await getRedis().mGet(ids.map(keys.order));
  return values.map(parse).filter(Boolean);
}

export async function getOrdersForDay(date) {
  const ids = await getRedis().sMembers(keys.ordersByDay(date));
  return loadOrders(ids);
}

export async function listOrders({ status, date, search, limit = 500 } = {}) {
  const redis = getRedis();

  const ids = date
    ? await redis.sMembers(keys.ordersByDay(date))
    // newest first, at most `limit` orders
    : await redis.zRange(keys.ordersAll(), 0, limit - 1, { REV: true });

  let orders = await loadOrders(ids);

  if (status) orders = orders.filter((order) => order.status === status);
  if (search) {
    const term = search.toLowerCase();
    orders = orders.filter((order) =>
      order.orderNumber.toLowerCase().includes(term) ||
      order.customerName.toLowerCase().includes(term) ||
      order.customerContact.toLowerCase().includes(term)
    );
  }

  return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getOrder(id) {
  const order = parse(await getRedis().get(keys.order(id)));
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

export async function getOrderByNumber(orderNumber) {
  const id = await getRedis().get(keys.orderNumber(orderNumber.toUpperCase()));
  if (!id) throw ApiError.notFound('Order not found. Please check your order number.');
  return getOrder(id);
}

// ---------- Updating the status ----------

export async function updateOrderStatus(id, newStatus, staffUsername) {
  const order = await getOrder(id);

  if (order.status === newStatus) {
    throw ApiError.conflict(`Order is already ${newStatus}`);
  }

  const allowedNext = NEXT_STATUS[order.status];
  if (allowedNext !== newStatus) {
    throw ApiError.conflict(
      allowedNext
        ? `Invalid status change: ${order.status} can only move to ${allowedNext}`
        : `Invalid status change: ${order.status} is the final status`
    );
  }

  const now = new Date().toISOString();
  const updated = {
    ...order,
    status: newStatus,
    statusHistory: [...order.statusHistory, { status: newStatus, at: now, by: staffUsername }],
    updatedAt: now
  };

  await getRedis().set(keys.order(id), JSON.stringify(updated));
  return updated;
}

// ---------- What a customer is allowed to see ----------
// Customers tracking an order never see the phone number/email, notes or staff usernames.

export function toPublicOrder(order) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName.split(' ')[0],
    orderType: order.orderType,
    items: order.items.map(({ name, quantity, unitPrice, lineTotal }) => ({ name, quantity, unitPrice, lineTotal })),
    itemCount: order.itemCount,
    subtotal: order.subtotal,
    total: order.total,
    status: order.status,
    statusHistory: order.statusHistory.map(({ status, at }) => ({ status, at })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
  };
}

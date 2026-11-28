// Menu business logic + Redis access for menu items.
//
// Storage:
//   cafe:menu:{id}  -> JSON string of the item      (SET / GET / MGET / DEL)
//   cafe:menu:ids   -> Set of every menu item id    (SADD / SMEMBERS / SREM)

import { randomUUID } from 'node:crypto';
import { getRedis } from '../config/redis.js';
import { keys } from '../db/keys.js';
import { MENU_CATEGORIES } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';

const parse = (json) => (json ? JSON.parse(json) : null);

// Coffee first, then Tea, ... (the order of MENU_CATEGORIES), then A-Z by name.
function sortMenu(items) {
  return items.sort((a, b) =>
    MENU_CATEGORIES.indexOf(a.category) - MENU_CATEGORIES.indexOf(b.category) ||
    a.name.localeCompare(b.name)
  );
}

export async function listMenuItems({ category, available, search } = {}) {
  const redis = getRedis();
  const ids = await redis.sMembers(keys.menuIds());
  if (ids.length === 0) return [];

  // MGET fetches all items in ONE round trip instead of one request per item.
  const values = await redis.mGet(ids.map(keys.menuItem));
  let items = values.map(parse).filter(Boolean);

  if (category) items = items.filter((item) => item.category === category);
  if (available === 'true') items = items.filter((item) => item.available);
  if (available === 'false') items = items.filter((item) => !item.available);
  if (search) {
    const term = search.toLowerCase();
    items = items.filter((item) =>
      item.name.toLowerCase().includes(term) || item.description.toLowerCase().includes(term)
    );
  }

  return sortMenu(items);
}

export async function getMenuItem(id) {
  const item = parse(await getRedis().get(keys.menuItem(id)));
  if (!item) throw ApiError.notFound('Menu item not found');
  return item;
}

// Used when an order is placed: returns a Map of id -> item (missing ids are simply absent).
export async function getMenuItemsByIds(ids) {
  if (ids.length === 0) return new Map();
  const values = await getRedis().mGet(ids.map(keys.menuItem));
  const map = new Map();
  values.map(parse).forEach((item) => item && map.set(item.id, item));
  return map;
}

async function assertNameIsFree(name, ignoreId) {
  const items = await listMenuItems();
  const clash = items.find((item) => item.name.toLowerCase() === name.toLowerCase() && item.id !== ignoreId);
  if (clash) throw ApiError.conflict(`A menu item called "${clash.name}" already exists`);
}

export async function createMenuItem(data) {
  await assertNameIsFree(data.name);

  const now = new Date().toISOString();
  const item = { id: `menu_${randomUUID()}`, ...data, createdAt: now, updatedAt: now };

  // MULTI ... EXEC runs both commands together, so we never get an item without its index entry.
  await getRedis()
    .multi()
    .set(keys.menuItem(item.id), JSON.stringify(item))
    .sAdd(keys.menuIds(), item.id)
    .exec();

  return item;
}

export async function updateMenuItem(id, data) {
  const existing = await getMenuItem(id); // throws 404 if it does not exist
  await assertNameIsFree(data.name, id);

  const updated = { ...existing, ...data, id, createdAt: existing.createdAt, updatedAt: new Date().toISOString() };
  await getRedis().set(keys.menuItem(id), JSON.stringify(updated));
  return updated;
}

export async function deleteMenuItem(id) {
  await getMenuItem(id); // throws 404 if it does not exist

  // Past orders are NOT affected: each order keeps its own copy of the item name and price.
  await getRedis()
    .multi()
    .del(keys.menuItem(id))
    .sRem(keys.menuIds(), id)
    .exec();
}

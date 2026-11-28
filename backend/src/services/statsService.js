// Dashboard statistics. Everything is calculated from the real records in Redis -
// nothing here is hard-coded.

import { ORDER_STATUSES } from '../config/constants.js';
import { lastNDates } from '../utils/dates.js';
import { toCents, fromCents } from '../utils/money.js';
import { listMenuItems } from './menuService.js';
import { getOrdersForDay } from './orderService.js';

const revenueOf = (orders) => fromCents(orders.reduce((sum, order) => sum + toCents(order.total), 0));

export async function getSummary(date, trendDays = 7) {
  const dates = lastNDates(date, trendDays);

  // Load the menu and every day's orders at the same time.
  const [menu, ...ordersPerDay] = await Promise.all([
    listMenuItems(),
    ...dates.map((day) => getOrdersForDay(day))
  ]);

  const dayOrders = ordersPerDay[ordersPerDay.length - 1];
  const allRecentOrders = ordersPerDay.flat();

  // Orders by status for the selected day
  const byStatus = Object.fromEntries(ORDER_STATUSES.map((status) => [status, 0]));
  dayOrders.forEach((order) => { byStatus[order.status] += 1; });

  // Daily trend for the chart
  const trend = dates.map((day, index) => ({
    date: day,
    orders: ordersPerDay[index].length,
    revenue: revenueOf(ordersPerDay[index])
  }));

  // Best sellers over the trend period
  const itemTotals = new Map();
  const categoryTotals = new Map();
  for (const order of allRecentOrders) {
    for (const line of order.items) {
      const current = itemTotals.get(line.menuItemId) || { menuItemId: line.menuItemId, name: line.name, quantity: 0, revenueCents: 0 };
      current.quantity += line.quantity;
      current.revenueCents += toCents(line.lineTotal);
      itemTotals.set(line.menuItemId, current);

      categoryTotals.set(line.category, (categoryTotals.get(line.category) || 0) + line.quantity);
    }
  }

  const popularItems = [...itemTotals.values()]
    .sort((a, b) => b.quantity - a.quantity || b.revenueCents - a.revenueCents)
    .slice(0, 5)
    .map(({ revenueCents, ...item }) => ({ ...item, revenue: fromCents(revenueCents) }));

  const [bestCategory] = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1]);

  const dayRevenue = revenueOf(dayOrders);

  return {
    date,
    day: {
      orders: dayOrders.length,
      revenue: dayRevenue,
      averageOrderValue: dayOrders.length ? fromCents(toCents(dayRevenue) / dayOrders.length) : 0,
      itemsSold: dayOrders.reduce((sum, order) => sum + order.itemCount, 0),
      byStatus
    },
    menu: {
      total: menu.length,
      available: menu.filter((item) => item.available).length,
      unavailable: menu.filter((item) => !item.available).length
    },
    trend,
    period: {
      days: trendDays,
      orders: allRecentOrders.length,
      revenue: revenueOf(allRecentOrders),
      popularItems,
      bestCategory: bestCategory ? { category: bestCategory[0], quantity: bestCategory[1] } : null
    }
  };
}

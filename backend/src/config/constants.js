// Business rules shared by validators, services and the frontend (via GET /api/menu/categories).

export const MENU_CATEGORIES = ['Coffee', 'Tea', 'Cold Drinks', 'Pastries', 'Food'];

// The order workflow. An order may only move ONE step forward:
// Pending -> Preparing -> Ready -> Collected
export const ORDER_STATUSES = ['Pending', 'Preparing', 'Ready', 'Collected'];

export const NEXT_STATUS = {
  Pending: 'Preparing',
  Preparing: 'Ready',
  Ready: 'Collected',
  Collected: null
};

export const ORDER_TYPES = ['Takeaway', 'Dine-in'];

export const LIMITS = {
  maxQuantityPerItem: 20,
  maxDistinctItems: 30,
  maxPrice: 10000
};

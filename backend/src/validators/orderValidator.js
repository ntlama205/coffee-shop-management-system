// Checks the body of POST /api/orders and PATCH /api/orders/:id/status.
// NOTE: the customer only sends WHICH items and HOW MANY.
// Any price sent by the browser is ignored - the server looks prices up in Redis.

import { ORDER_STATUSES, ORDER_TYPES, LIMITS } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { checkText, checkOneOf, cleanString, isValidId } from './helpers.js';

const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateNewOrder(body) {
  if (!body || typeof body !== 'object') {
    throw ApiError.badRequest('Request body must be a JSON object');
  }

  const errors = [];

  const customerName = cleanString(body.customerName);
  const customerContact = cleanString(body.customerContact);
  const orderType = cleanString(body.orderType) || 'Takeaway';
  const notes = cleanString(body.notes) || '';

  checkText(errors, 'customerName', customerName, { label: 'Your name', min: 2, max: 60 });

  checkText(errors, 'customerContact', customerContact, { label: 'Phone number or email', min: 5, max: 80 });
  if (typeof customerContact === 'string' && customerContact.length >= 5 &&
      !PHONE_PATTERN.test(customerContact) && !EMAIL_PATTERN.test(customerContact)) {
    errors.push({ field: 'customerContact', message: 'Enter a valid phone number or email address' });
  }

  checkOneOf(errors, 'orderType', orderType, ORDER_TYPES, 'Order type');
  checkText(errors, 'notes', notes, { label: 'Notes', max: 200, required: false });

  // Items: [{ menuItemId, quantity }]
  const items = body.items;
  const combined = new Map(); // the same product sent twice is merged into one line

  if (!Array.isArray(items) || items.length === 0) {
    errors.push({ field: 'items', message: 'Your order must contain at least one item' });
  } else if (items.length > LIMITS.maxDistinctItems) {
    errors.push({ field: 'items', message: `An order can contain at most ${LIMITS.maxDistinctItems} different items` });
  } else {
    items.forEach((item, index) => {
      const field = `items[${index}]`;
      if (!item || !isValidId(item.menuItemId, 'menu')) {
        errors.push({ field, message: 'Invalid menu item' });
        return;
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > LIMITS.maxQuantityPerItem) {
        errors.push({ field, message: `Quantity must be a whole number from 1 to ${LIMITS.maxQuantityPerItem}` });
        return;
      }
      combined.set(item.menuItemId, (combined.get(item.menuItemId) || 0) + item.quantity);
    });

    for (const [menuItemId, quantity] of combined) {
      if (quantity > LIMITS.maxQuantityPerItem) {
        errors.push({ field: 'items', message: `Quantity must be at most ${LIMITS.maxQuantityPerItem} per item (${menuItemId})` });
      }
    }
  }

  if (errors.length > 0) {
    throw ApiError.badRequest('Please correct the highlighted order details', errors);
  }

  return {
    customerName,
    customerContact,
    orderType,
    notes,
    items: [...combined].map(([menuItemId, quantity]) => ({ menuItemId, quantity }))
  };
}

export function validateStatusUpdate(body) {
  const status = body?.status;
  if (!ORDER_STATUSES.includes(status)) {
    throw ApiError.badRequest(`Invalid order status. Use one of: ${ORDER_STATUSES.join(', ')}`, [
      { field: 'status', message: 'Invalid order status' }
    ]);
  }
  return status;
}

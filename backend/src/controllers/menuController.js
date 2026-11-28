// Controllers read the request, call a service, and send the response.
// They contain no Redis code - that lives in the services.

import * as menuService from '../services/menuService.js';
import { validateMenuItem } from '../validators/menuValidator.js';
import { isValidId } from '../validators/helpers.js';
import { MENU_CATEGORIES } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

function menuIdFrom(req) {
  const { id } = req.params;
  if (!isValidId(id, 'menu')) throw ApiError.notFound('Menu item not found');
  return id;
}

const queryText = (value) => (typeof value === 'string' ? value.trim().slice(0, 60) : undefined);

// GET /api/menu?category=Coffee&available=true&search=latte
export async function list(req, res) {
  const items = await menuService.listMenuItems({
    category: queryText(req.query.category),
    available: queryText(req.query.available),
    search: queryText(req.query.search)
  });
  sendSuccess(res, items);
}

// GET /api/menu/categories
export function categories(req, res) {
  sendSuccess(res, MENU_CATEGORIES);
}

// GET /api/menu/:id
export async function getOne(req, res) {
  sendSuccess(res, await menuService.getMenuItem(menuIdFrom(req)));
}

// POST /api/menu  (staff)
export async function create(req, res) {
  const item = await menuService.createMenuItem(validateMenuItem(req.body));
  sendSuccess(res, item, { status: 201, message: 'Menu item added successfully' });
}

// PUT /api/menu/:id  (staff) - replaces all editable fields
export async function update(req, res) {
  const id = menuIdFrom(req);
  const item = await menuService.updateMenuItem(id, validateMenuItem(req.body));
  sendSuccess(res, item, { message: 'Menu item updated successfully' });
}

// DELETE /api/menu/:id  (staff)
export async function remove(req, res) {
  await menuService.deleteMenuItem(menuIdFrom(req));
  sendSuccess(res, null, { message: 'Menu item deleted successfully' });
}

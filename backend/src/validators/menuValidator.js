// Checks the body of POST /api/menu and PUT /api/menu/:id.
// Returns clean data, or throws a 400 error listing every problem.

import { MENU_CATEGORIES, LIMITS } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { checkText, checkOneOf, cleanString } from './helpers.js';

export function validateMenuItem(body) {
  if (!body || typeof body !== 'object') {
    throw ApiError.badRequest('Request body must be a JSON object');
  }

  const errors = [];

  const name = cleanString(body.name);
  const description = cleanString(body.description);
  const category = cleanString(body.category);
  const imageUrl = cleanString(body.imageUrl) || '';
  const { price, available } = body;

  checkText(errors, 'name', name, { label: 'Name', min: 2, max: 60 });
  checkText(errors, 'description', description, { label: 'Description', min: 5, max: 240 });
  checkOneOf(errors, 'category', category, MENU_CATEGORIES, 'Category');

  if (typeof price !== 'number' || !Number.isFinite(price)) {
    errors.push({ field: 'price', message: 'Price must be a number' });
  } else if (price <= 0 || price > LIMITS.maxPrice) {
    errors.push({ field: 'price', message: `Price must be more than 0 and at most ${LIMITS.maxPrice}` });
  } else if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) {
    errors.push({ field: 'price', message: 'Price can have at most 2 decimal places' });
  }

  if (typeof available !== 'boolean') {
    errors.push({ field: 'available', message: 'Available must be true or false' });
  }

  if (imageUrl && !/^https:\/\/\S+$/i.test(imageUrl)) {
    errors.push({ field: 'imageUrl', message: 'Image URL must start with https://' });
  }

  if (errors.length > 0) {
    throw ApiError.badRequest('Please correct the highlighted menu item fields', errors);
  }

  return {
    name,
    description,
    category,
    price: Math.round(price * 100) / 100,
    available,
    imageUrl
  };
}

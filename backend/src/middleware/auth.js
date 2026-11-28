// Protects staff-only routes.
// The browser sends:  Authorization: Bearer <token>
// We check the token's signature with JWT_SECRET (which only the server knows).

import { ApiError } from '../utils/ApiError.js';
import { verifyToken } from '../services/authService.js';

function readToken(req) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  return type === 'Bearer' && token ? token : null;
}

// Route requires a logged-in staff member. Otherwise: 401 (not logged in) or 403 (wrong role).
export function requireStaff(req, res, next) {
  const token = readToken(req);
  if (!token) throw ApiError.unauthorized('Staff login required');

  const user = verifyToken(token);
  if (user.role !== 'staff') throw ApiError.forbidden();

  req.user = user;
  next();
}

// Route works for everyone, but staff get extra detail (e.g. customer contact on an order).
export function optionalStaff(req, res, next) {
  const token = readToken(req);
  if (token) {
    try {
      const user = verifyToken(token);
      if (user.role === 'staff') req.user = user;
    } catch {
      // An expired token on a public page is not an error - treat the visitor as a customer.
    }
  }
  next();
}

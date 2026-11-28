import * as authService from '../services/authService.js';
import { validateLogin } from '../validators/authValidator.js';
import { sendSuccess } from '../utils/response.js';

// POST /api/auth/login
export async function login(req, res) {
  const { username, password } = validateLogin(req.body);
  const result = await authService.login(username, password);
  sendSuccess(res, result, { message: 'Logged in successfully' });
}

// GET /api/auth/me  (staff) - lets the frontend check that a saved token is still valid
export function me(req, res) {
  sendSuccess(res, { user: req.user });
}

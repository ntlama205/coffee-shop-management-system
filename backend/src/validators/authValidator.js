import { ApiError } from '../utils/ApiError.js';

export function validateLogin(body) {
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  const errors = [];
  if (!username) errors.push({ field: 'username', message: 'Username is required' });
  if (!password) errors.push({ field: 'password', message: 'Password is required' });
  if (username.length > 40 || password.length > 128) {
    errors.push({ field: 'username', message: 'Username or password is too long' });
  }

  if (errors.length > 0) {
    throw ApiError.badRequest('Please enter your username and password', errors);
  }

  return { username, password };
}

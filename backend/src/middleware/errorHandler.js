// The last stop for every error. It turns errors into the standard JSON shape:
//   { "success": false, "message": "...", "errors": [ { field, message } ] }
// Unexpected errors are logged on the server, but users only ever see a safe message
// (never a stack trace or database details).

import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Express recognises an error handler because it has 4 parameters.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  // Broken JSON in the request body
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body is not valid JSON' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large' });
  }
  if (error.message === 'Not allowed by CORS') {
    return res.status(403).json({ success: false, message: 'This website is not allowed to use the API' });
  }

  if (error instanceof ApiError) {
    const body = { success: false, message: error.message };
    if (error.errors?.length) body.errors = error.errors;
    return res.status(error.statusCode).json(body);
  }

  // Redis connection problems that happen in the middle of a request
  const redisProblem = /redis|ECONNREFUSED|ECONNRESET|ClientClosed|socket/i.test(`${error.name} ${error.message}`);
  if (redisProblem) {
    console.error('[database error]', error.message);
    return res.status(503).json({ success: false, message: 'Database unavailable. Please try again shortly.' });
  }

  console.error('[server error]', error);
  return res.status(500).json({ success: false, message: 'Something went wrong on our side. Please try again.' });
}

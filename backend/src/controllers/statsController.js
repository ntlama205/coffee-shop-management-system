import { getSummary } from '../services/statsService.js';
import { businessDate, isValidDateString } from '../utils/dates.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

// GET /api/stats/summary?date=2026-11-08&days=7  (staff)
export async function summary(req, res) {
  const date = req.query.date || businessDate();
  if (!isValidDateString(date)) throw ApiError.badRequest('Date must be written as YYYY-MM-DD');

  const days = req.query.days ? Number(req.query.days) : 7;
  if (!Number.isInteger(days) || days < 1 || days > 31) {
    throw ApiError.badRequest('days must be a whole number from 1 to 31');
  }

  sendSuccess(res, await getSummary(date, days));
}

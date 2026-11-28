import { Router } from 'express';
import * as stats from '../controllers/statsController.js';
import { requireStaff } from '../middleware/auth.js';

const router = Router();

router.get('/summary', requireStaff, stats.summary);

export default router;

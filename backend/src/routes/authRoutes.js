import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { requireStaff } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimits.js';

const router = Router();

router.post('/login', loginLimiter, auth.login);
router.get('/me', requireStaff, auth.me);

export default router;

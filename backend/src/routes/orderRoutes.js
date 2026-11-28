import { Router } from 'express';
import * as orders from '../controllers/orderController.js';
import { requireStaff, optionalStaff } from '../middleware/auth.js';
import { orderLimiter } from '../middleware/rateLimits.js';

const router = Router();

// Public - customers
router.post('/', orderLimiter, orders.create);
router.get('/track/:orderNumber', orders.track); // must come before "/:id"
router.get('/:id', optionalStaff, orders.getOne);

// Staff only
router.get('/', requireStaff, orders.list);
router.patch('/:id/status', requireStaff, orders.updateStatus);

export default router;

import { Router } from 'express';
import * as menu from '../controllers/menuController.js';
import { requireStaff } from '../middleware/auth.js';

const router = Router();

// Public - anyone can view the menu
router.get('/', menu.list);
router.get('/categories', menu.categories);
router.get('/:id', menu.getOne);

// Staff only
router.post('/', requireStaff, menu.create);
router.put('/:id', requireStaff, menu.update);
router.delete('/:id', requireStaff, menu.remove);

export default router;

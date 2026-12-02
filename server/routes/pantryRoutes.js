import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getPantry,
  snoozePantryItem,
  markPantryDepleted,
} from '../controllers/pantryController.js';

const router = Router();

router.use(protect);
router.get('/', getPantry);
router.patch('/:id/snooze', snoozePantryItem);
router.patch('/:id/depleted', markPantryDepleted);

export default router;

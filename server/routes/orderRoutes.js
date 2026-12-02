import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { placeOrder, getMyOrders } from '../controllers/orderController.js';

const router = Router();

router.use(protect);
router.post('/', placeOrder);
router.get('/my', getMyOrders);

export default router;

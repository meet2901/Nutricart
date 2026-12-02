import { Router } from 'express';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import {
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminGetOrders,
  adminUpdateOrderStatus,
  adminGetAnalytics,
} from '../controllers/adminController.js';

const router = Router();

router.use(protect, requireAdmin);

router.post('/products', adminCreateProduct);
router.put('/products/:id', adminUpdateProduct);
router.delete('/products/:id', adminDeleteProduct);

router.get('/orders', adminGetOrders);
router.patch('/orders/:id/status', adminUpdateOrderStatus);

router.get('/analytics', adminGetAnalytics);

export default router;

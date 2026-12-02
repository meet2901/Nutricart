import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { generateMealToCart } from '../controllers/aiController.js';

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many AI plan requests. Please try again in 15 minutes.' },
});

const router = Router();

router.post('/meal-to-cart', aiLimiter, generateMealToCart);

export default router;

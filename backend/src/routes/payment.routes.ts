import { Router } from 'express';
import { PaymentController } from '../controllers/payment.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { csrfAndOriginMiddleware } from '../middleware/csrf.middleware';

const router = Router();

router.get('/status', PaymentController.getStatus);
router.post('/razorpay/create-order', authMiddleware, csrfAndOriginMiddleware, PaymentController.createRazorpayOrder);
router.post('/razorpay/verify', authMiddleware, csrfAndOriginMiddleware, PaymentController.verifyRazorpayPayment);

export default router;

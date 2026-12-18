import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { csrfAndOriginMiddleware } from '../middleware/csrf.middleware';
import { authRateLimiter } from '../middleware/rateLimit.middleware';

const router = Router();

router.post('/register', authRateLimiter, csrfAndOriginMiddleware, AuthController.register);
router.post('/login', authRateLimiter, csrfAndOriginMiddleware, AuthController.login);
router.post('/logout', authMiddleware, csrfAndOriginMiddleware, AuthController.logout);
router.get('/me', authMiddleware, AuthController.me);
router.patch('/profile', authMiddleware, csrfAndOriginMiddleware, AuthController.updateProfile);
router.post('/change-password', authMiddleware, csrfAndOriginMiddleware, AuthController.changePassword);

export default router;

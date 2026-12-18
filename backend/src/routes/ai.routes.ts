import { Router } from 'express';
import { AiController } from '../controllers/ai.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { csrfAndOriginMiddleware } from '../middleware/csrf.middleware';

const router = Router();

router.post('/statement', authMiddleware, csrfAndOriginMiddleware, AiController.generateStatement);

export default router;

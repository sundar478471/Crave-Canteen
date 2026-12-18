import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { csrfAndOriginMiddleware } from '../middleware/csrf.middleware';
import { requireRole, STAFF_ROLES } from '../middleware/role.middleware';

const router = Router();

router.post('/send-whatsapp', authMiddleware, csrfAndOriginMiddleware, requireRole(STAFF_ROLES), NotificationController.sendWhatsapp);

export default router;

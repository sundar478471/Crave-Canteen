import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole, ADMIN_ROLES } from '../middleware/role.middleware';

const router = Router();

router.use(authMiddleware);
router.use(requireRole(ADMIN_ROLES));

router.get('/dashboard', AdminController.getDashboardStats);
router.get('/audit-logs', AdminController.getAuditLogs);

export default router;

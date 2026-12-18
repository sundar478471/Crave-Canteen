import { Router } from 'express';
import { ReportController } from '../controllers/report.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { csrfAndOriginMiddleware } from '../middleware/csrf.middleware';
import { requireRole, ADMIN_ROLES } from '../middleware/role.middleware';

const router = Router();

router.post('/send-email', authMiddleware, csrfAndOriginMiddleware, requireRole(ADMIN_ROLES), ReportController.sendReportEmail);

export default router;

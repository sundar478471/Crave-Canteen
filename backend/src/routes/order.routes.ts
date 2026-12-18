import { Router } from 'express';
import { OrderController } from '../controllers/order.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { csrfAndOriginMiddleware } from '../middleware/csrf.middleware';
import { requireRole, STAFF_ROLES, ADMIN_ROLES } from '../middleware/role.middleware';

const router = Router();

router.use(authMiddleware);
router.use(csrfAndOriginMiddleware);

router.get('/', OrderController.listOrders);
router.post('/', OrderController.createOrder);
router.post('/verify-arrival', requireRole(STAFF_ROLES), OrderController.verifyArrival);
router.post('/verify-collection', requireRole(STAFF_ROLES), OrderController.verifyCollection);

router.get('/:id', OrderController.getOrder);
router.post('/:id/cancel', OrderController.cancelOrder);
router.post('/:id/verify-arrival', requireRole(STAFF_ROLES), OrderController.verifyArrival);
router.post('/:id/prepare', requireRole(STAFF_ROLES), OrderController.startPreparing);
router.post('/:id/ready', requireRole(STAFF_ROLES), OrderController.markReady);
router.post('/:id/verify-collection', requireRole(STAFF_ROLES), OrderController.verifyCollection);
router.post('/:id/reactivate', requireRole(ADMIN_ROLES), OrderController.reactivateOrder);

export default router;

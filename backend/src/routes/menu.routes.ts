import { Router } from 'express';
import { MenuController } from '../controllers/menu.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { csrfAndOriginMiddleware } from '../middleware/csrf.middleware';
import { requireRole, STAFF_ROLES } from '../middleware/role.middleware';

const router = Router();

router.get('/', MenuController.getMenuItems);
router.get('/categories', MenuController.listCategories);
router.post('/categories', authMiddleware, csrfAndOriginMiddleware, requireRole(STAFF_ROLES), MenuController.createCategory);
router.get('/inventory/movements', authMiddleware, requireRole(STAFF_ROLES), MenuController.listInventoryMovements);
router.get('/:id', MenuController.getFoodItem);
router.post('/', authMiddleware, csrfAndOriginMiddleware, requireRole(STAFF_ROLES), MenuController.createFoodItem);
router.put('/:id', authMiddleware, csrfAndOriginMiddleware, requireRole(STAFF_ROLES), MenuController.updateFoodItem);
router.post('/:id/stock', authMiddleware, csrfAndOriginMiddleware, requireRole(STAFF_ROLES), MenuController.adjustStock);

export default router;

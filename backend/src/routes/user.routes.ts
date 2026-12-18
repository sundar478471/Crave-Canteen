import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { csrfAndOriginMiddleware } from '../middleware/csrf.middleware';
import { requireRole, ADMIN_ROLES } from '../middleware/role.middleware';

const router = Router();

router.use(authMiddleware);
router.use(csrfAndOriginMiddleware);
router.use(requireRole(ADMIN_ROLES));

router.get('/', UserController.listUsers);
router.post('/', UserController.createUser);
router.patch('/:id/status', UserController.updateStatus);
router.patch('/:id', UserController.updateUser);
router.delete('/:id', UserController.deleteUser);

export default router;

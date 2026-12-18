import { Request, Response, NextFunction } from 'express';
import { MenuService } from '../services/menu/menu.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export class MenuController {
  static getMenuItems(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const includeInactive = req.query.includeInactive === 'true' && Boolean(req.user && ['STAFF', 'KITCHEN_STAFF', 'CANTEEN_MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(req.user.role));
      const items = MenuService.listMenu(includeInactive);
      res.json({ items });
    } catch (e) {
      next(e);
    }
  }

  static getFoodItem(req: Request, res: Response, next: NextFunction): void {
    try {
      const item = MenuService.getFoodItem(String(req.params.id));
      if (!item) {
        res.status(404).json({ error: 'Food item not found' });
        return;
      }
      res.json({ item });
    } catch (e) {
      next(e);
    }
  }

  static createFoodItem(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const item = MenuService.createFoodItem(req.body || {}, { id: req.user!.id, role: req.user!.role }, req.ip);
      res.status(201).json({ item });
    } catch (e) {
      next(e);
    }
  }

  static updateFoodItem(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const item = MenuService.updateFoodItem(String(req.params.id), req.body || {}, { id: req.user!.id, role: req.user!.role }, req.ip);
      res.json({ item });
    } catch (e) {
      next(e);
    }
  }

  static adjustStock(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const item = MenuService.adjustStock(String(req.params.id), req.body || {}, { id: req.user!.id, role: req.user!.role }, req.ip);
      res.json({ item });
    } catch (e) {
      next(e);
    }
  }

  static listCategories(_req: Request, res: Response, next: NextFunction): void {
    try {
      res.json({ categories: MenuService.listCategories() });
    } catch (e) {
      next(e);
    }
  }

  static createCategory(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const category = MenuService.createCategory(req.body || {}, { id: req.user!.id, role: req.user!.role }, req.ip);
      res.status(201).json({ category });
    } catch (e) {
      next(e);
    }
  }

  static listInventoryMovements(req: Request, res: Response, next: NextFunction): void {
    try {
      const limit = parseInt(String(req.query.limit || '100'), 10);
      res.json({ movements: MenuService.listInventoryMovements(limit) });
    } catch (e) {
      next(e);
    }
  }
}

import { Response, NextFunction } from 'express';
import { getDb } from '../db/database';
import { AuditService } from '../services/audit/audit.service';
import { OrderService } from '../services/orders/order.service';
import { PaymentAdapter } from '../services/payment/payment.adapter';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export class AdminController {
  static getDashboardStats(_req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      OrderService.expireStaleOrders();
      const db = getDb();

      const orderStats = db.prepare(`
        SELECT
          COUNT(*) as totalOrders,
          SUM(CASE WHEN status IN ('Booked', 'Arrived', 'Preparing', 'Ready') THEN 1 ELSE 0 END) as activeOrders,
          SUM(CASE WHEN status = 'Collected' THEN 1 ELSE 0 END) as completedOrders,
          SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelledOrders,
          SUM(CASE WHEN status = 'Expired' THEN 1 ELSE 0 END) as expiredOrders,
          COALESCE(SUM(CASE WHEN status = 'Collected' THEN total_amount ELSE 0 END), 0) as collectedOrderValue
        FROM orders
      `).get() as Record<string, number>;

      const invStats = db.prepare(`
        SELECT
          COUNT(*) as totalItems,
          SUM(CASE WHEN f.is_active = 1 AND (i.stock_quantity - i.reserved_quantity) > 0 THEN 1 ELSE 0 END) as availableItems,
          SUM(CASE WHEN (i.stock_quantity - i.reserved_quantity) <= 0 THEN 1 ELSE 0 END) as outOfStockItems,
          SUM(CASE WHEN (i.stock_quantity - i.reserved_quantity) > 0 AND (i.stock_quantity - i.reserved_quantity) <= i.low_stock_threshold THEN 1 ELSE 0 END) as lowStockItems,
          COALESCE(SUM(i.stock_quantity), 0) as totalUnitsInStock,
          COALESCE(SUM(i.reserved_quantity), 0) as totalUnitsReserved
        FROM food_items f
        JOIN inventory i ON i.food_item_id = f.id
      `).get() as Record<string, number>;

      const userStats = db.prepare(`
        SELECT
          COUNT(*) as totalUsers,
          SUM(CASE WHEN role_name IN ('STUDENT', 'FACULTY') THEN 1 ELSE 0 END) as customerCount,
          SUM(CASE WHEN role_name IN ('STAFF', 'KITCHEN_STAFF', 'COUNTER_STAFF', 'CANTEEN_MANAGER', 'ADMIN') THEN 1 ELSE 0 END) as staffCount
        FROM users
      `).get() as Record<string, number>;

      res.json({
        orders: {
          total: Number(orderStats.totalOrders || 0),
          active: Number(orderStats.activeOrders || 0),
          completed: Number(orderStats.completedOrders || 0),
          cancelled: Number(orderStats.cancelledOrders || 0),
          expired: Number(orderStats.expiredOrders || 0),
          collectedOrderValue: Number(orderStats.collectedOrderValue || 0),
        },
        inventory: {
          totalItems: Number(invStats.totalItems || 0),
          availableItems: Number(invStats.availableItems || 0),
          outOfStockItems: Number(invStats.outOfStockItems || 0),
          lowStockItems: Number(invStats.lowStockItems || 0),
          totalUnitsInStock: Number(invStats.totalUnitsInStock || 0),
          totalUnitsReserved: Number(invStats.totalUnitsReserved || 0),
        },
        users: {
          total: Number(userStats.totalUsers || 0),
          customers: Number(userStats.customerCount || 0),
          staff: Number(userStats.staffCount || 0),
        },
        integrations: {
          payment: PaymentAdapter.getStatus(),
          notifications: { whatsapp: 'NOT_INTEGRATED', email: process.env.SMTP_USER ? 'CONFIGURED' : 'DISABLED' },
        },
      });
    } catch (e) {
      next(e);
    }
  }

  static getAuditLogs(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const limit = parseInt(String(req.query.limit || '100'), 10);
      res.json({ logs: AuditService.list(limit) });
    } catch (e) {
      next(e);
    }
  }
}

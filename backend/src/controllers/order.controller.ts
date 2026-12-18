import { Response, NextFunction } from 'express';
import { OrderService } from '../services/orders/order.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export class OrderController {
  static listOrders(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const orders = OrderService.listOrders(req.user!);
      res.json({ orders });
    } catch (e) {
      next(e);
    }
  }

  static getOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const order = OrderService.getOrderById(String(req.params.id), req.user!);
      res.json({ order });
    } catch (e) {
      next(e);
    }
  }

  static createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const idempotencyKey =
        (req.headers['idempotency-key'] as string | undefined) ||
        req.body?.clientRequestId ||
        req.body?.idempotencyKey;

      const result = OrderService.createOrder(
        req.user!,
        {
          items: req.body?.items,
          pickupTimeSlot: req.body?.pickupTimeSlot,
          pickupLocation: req.body?.pickupLocation,
          paymentMethod: req.body?.paymentMethod,
        },
        idempotencyKey,
        req.ip
      );

      res.status(result.replayed ? 200 : 201).json(result);
    } catch (e) {
      next(e);
    }
  }

  static verifyArrival(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const orderId = req.params.id ? String(req.params.id) : req.body?.orderId;
      const { token, expectedVersion } = req.body || {};
      const order = OrderService.verifyArrival(
        { token, orderId, expectedVersion },
        req.user!,
        req.ip
      );
      res.json({ success: true, order });
    } catch (e) {
      next(e);
    }
  }

  static startPreparing(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const order = OrderService.startPreparing(
        String(req.params.id),
        req.body?.expectedVersion,
        req.user!,
        req.ip
      );
      res.json({ success: true, order });
    } catch (e) {
      next(e);
    }
  }

  static markReady(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const order = OrderService.markReady(
        String(req.params.id),
        req.body?.expectedVersion,
        req.user!,
        req.ip
      );
      res.json({ success: true, order });
    } catch (e) {
      next(e);
    }
  }

  static verifyCollection(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const orderId = req.params.id ? String(req.params.id) : req.body?.orderId;
      const { token, expectedVersion } = req.body || {};
      const order = OrderService.verifyCollection(
        { token, orderId, expectedVersion },
        req.user!,
        req.ip
      );
      res.json({ success: true, order });
    } catch (e) {
      next(e);
    }
  }

  static async cancelOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const order = await OrderService.cancelOrder(
        String(req.params.id),
        { reason: req.body?.reason, expectedVersion: req.body?.expectedVersion },
        req.user!,
        req.ip
      );
      res.json({ success: true, order });
    } catch (e) {
      next(e);
    }
  }

  static reactivateOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const order = OrderService.reactivateExpiredOrder(
        String(req.params.id),
        req.body?.expectedVersion,
        req.user!,
        req.ip
      );
      res.json({ success: true, order });
    } catch (e) {
      next(e);
    }
  }

  static createPosOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const order = OrderService.createPosOrder(
        req.user!,
        {
          items: req.body?.items,
          customerName: req.body?.customerName,
          paymentMethod: req.body?.paymentMethod,
          fulfillmentMode: req.body?.fulfillmentMode,
          notes: req.body?.notes,
        },
        req.ip
      );
      res.status(201).json({ success: true, order });
    } catch (e) {
      next(e);
    }
  }

  static lookupByScanRef(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const ref = String(req.query?.ref || '');
      const order = OrderService.lookupOrderByScanRef(ref, req.user!);
      res.json({ order });
    } catch (e) {
      next(e);
    }
  }

  static fulfillItems(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const order = OrderService.fulfillOrderItems(
        String(req.params.id),
        { itemIds: req.body?.itemIds, targetStatus: req.body?.targetStatus },
        req.user!,
        req.ip
      );
      res.json({ success: true, order });
    } catch (e) {
      next(e);
    }
  }

  static acceptCash(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const order = OrderService.acceptCounterCash(
        String(req.params.id),
        req.body?.expectedVersion,
        req.user!,
        req.ip
      );
      res.json({ success: true, order });
    } catch (e) {
      next(e);
    }
  }
}

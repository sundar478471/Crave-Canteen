import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { PaymentAdapter } from '../services/payment/payment.adapter';
import { RazorpayService } from '../services/payment/razorpay.service';

export class PaymentController {
  static getStatus(_req: Request, res: Response): void {
    res.json(PaymentAdapter.getStatus());
  }

  static async createRazorpayOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { orderId } = req.body || {};
      if (!orderId) {
        res.status(400).json({ error: 'orderId is required' });
        return;
      }
      const result = await RazorpayService.createCheckoutOrder(String(orderId), req.user!, req.ip);
      res.json(result);
    } catch (e) {
      next(e);
    }
  }

  static verifyRazorpayPayment(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body || {};
      const result = RazorpayService.verifyCheckoutPayment(
        { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature },
        req.user!,
        req.ip
      );
      res.json(result);
    } catch (e) {
      next(e);
    }
  }

  static handleWebhook(req: Request, res: Response, next: NextFunction): void {
    try {
      const signature = String(req.headers['x-razorpay-signature'] || '');
      const eventId = req.headers['x-razorpay-event-id'] ? String(req.headers['x-razorpay-event-id']) : undefined;
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
      const result = RazorpayService.handleWebhook(rawBody, signature, eventId);
      res.json(result);
    } catch (e) {
      next(e);
    }
  }
}

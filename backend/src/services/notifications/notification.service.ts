import { EmailService } from './email/email.service';

export class NotificationService {
  static async sendOrderNotifications(order: any, user: any, pdfBuffer: Buffer) {
    let emailPreviewUrl: string | null = null;

    if (user.email) {
      try {
        const emailRes = await EmailService.sendReceiptEmail(user.email, user.name, order.id, pdfBuffer);
        emailPreviewUrl = emailRes.previewUrl;
      } catch (err) {
        console.error('Email Dispatch Error:', err);
      }
    }

    return { emailPreviewUrl };
  }

  static async sendStatusUpdateNotifications(order: any, newStatus: string, user: any) {
    let emailPreviewUrl: string | null = null;

    if (user.email) {
      try {
        const emailRes = await EmailService.sendStatusUpdateEmail(user.email, user.name, order.id, newStatus);
        emailPreviewUrl = emailRes.previewUrl;
      } catch (err) {
        console.error('Status Update Email Error:', err);
      }
    }

    return { emailPreviewUrl };
  }
}

export class WhatsappService {
  static async sendWhatsappMessage(_phoneNumber: string, _message: string) {
    return {
      success: false,
      integrationStatus: 'NOT_INTEGRATED' as const,
      isMock: false,
      message: 'WhatsApp notification provider is NOT_INTEGRATED. No message was delivered.',
      whatsappError: 'NOT_INTEGRATED',
    };
  }
}

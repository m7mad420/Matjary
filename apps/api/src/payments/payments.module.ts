import { Module } from '@nestjs/common';
import { MarketingModule } from '../marketing/marketing.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { WhatsappModule } from '../whatsapp/whatsapp.module.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [WhatsappModule, NotificationsModule, MarketingModule],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}

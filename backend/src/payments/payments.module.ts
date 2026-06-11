import { forwardRef, Module } from '@nestjs/common';

import { CertificatesModule } from '../certificates/certificates.module';
import { EnrollmentsModule } from '../enrollments/enrollments.module';
import { NotificationsModule } from '../notifications/notifications.module';

import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { ZaloPayModule } from './zalopay/zalopay.module';

@Module({
  imports: [
    ZaloPayModule,
    EnrollmentsModule,
    NotificationsModule,
    forwardRef(() => CertificatesModule),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}

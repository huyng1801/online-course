import { Global, Module } from '@nestjs/common';

import { ZaloPayService } from './zalopay.service';

@Global()
@Module({
  providers: [ZaloPayService],
  exports: [ZaloPayService],
})
export class ZaloPayModule {}

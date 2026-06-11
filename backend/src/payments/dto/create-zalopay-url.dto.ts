import { IsEnum, IsOptional } from 'class-validator';

import { ZaloPayCheckoutMethod } from '../zalopay/zalopay-checkout-method';

export class CreateZaloPayUrlDto {
  @IsOptional()
  @IsEnum(ZaloPayCheckoutMethod)
  method?: ZaloPayCheckoutMethod;
}

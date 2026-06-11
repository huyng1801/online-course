import { CertificateTier } from '@prisma/client';
import { IsEnum, IsString, Matches } from 'class-validator';

import { IsEntityId } from '../../common/validators/is-entity-id.decorator';

export class CreateCertificateOrderDto {
  @IsEntityId()
  courseId!: string;

  @IsEnum(CertificateTier)
  tier!: CertificateTier;

  @IsString()
  @Matches(/^0x[a-fA-F0-9]{40}$/, {
    message: 'walletAddress phải là địa chỉ ví EVM hợp lệ (bắt đầu bằng 0x)',
  })
  walletAddress!: string;
}


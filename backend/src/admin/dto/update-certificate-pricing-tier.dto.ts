import { PartialType } from '@nestjs/mapped-types';

import { CreateCertificatePricingTierDto } from './create-certificate-pricing-tier.dto';

export class UpdateCertificatePricingTierDto extends PartialType(CreateCertificatePricingTierDto) {}

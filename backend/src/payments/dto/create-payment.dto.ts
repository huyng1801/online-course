import { IsEntityId } from '../../common/validators/is-entity-id.decorator';

export class CreatePaymentDto {
  @IsEntityId()
  courseId!: string;
}

import { IsEntityId } from '../../common/validators/is-entity-id.decorator';

export class IssueCertificateDto {
  @IsEntityId()
  courseId!: string;
}

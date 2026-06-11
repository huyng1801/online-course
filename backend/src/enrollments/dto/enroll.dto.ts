import { IsEntityId } from '../../common/validators/is-entity-id.decorator';

export class EnrollDto {
  @IsEntityId()
  courseId!: string;
}

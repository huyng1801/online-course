import { IsEntityId } from '../../common/validators/is-entity-id.decorator';

export class WishlistDto {
  @IsEntityId()
  courseId!: string;
}

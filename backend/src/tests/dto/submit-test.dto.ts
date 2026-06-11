import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { IsEntityId } from '../../common/validators/is-entity-id.decorator';

class SubmissionAnswerDto {
  @IsEntityId()
  questionId!: string;

  @IsEntityId()
  answerId!: string;
}

export class SubmitTestDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SubmissionAnswerDto)
  answers!: SubmissionAnswerDto[];
}

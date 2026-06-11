import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateInstructorTrustDto {
  @IsBoolean()
  isInstructorVerified!: boolean;

  @IsBoolean()
  autoApproveCourses!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  verificationNote?: string;
}

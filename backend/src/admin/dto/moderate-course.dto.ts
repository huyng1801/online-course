import { CourseStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class ModerateCourseDto {
  @IsEnum(CourseStatus)
  status!: CourseStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;
}

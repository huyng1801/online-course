import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Sent by the frontend after a successful direct upload to Cloudinary.
 * The backend stores the metadata returned by Cloudinary on the lesson.
 */
export class AttachLessonVideoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  publicId!: string;

  @IsUrl({ require_tld: false })
  @MaxLength(500)
  secureUrl!: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  thumbnailUrl?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  durationSeconds?: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  format?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  bytes?: number;
}

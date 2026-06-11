import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpsertReviewDto {
  @IsInt()
  @Min(1)
  @Max(5)
  contentRating!: number;

  @IsInt()
  @Min(1)
  @Max(5)
  instructorRating!: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  comment?: string;
}

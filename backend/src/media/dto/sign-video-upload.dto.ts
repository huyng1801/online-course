import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SignVideoUploadDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  publicIdHint?: string;
}

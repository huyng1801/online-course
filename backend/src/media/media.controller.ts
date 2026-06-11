import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';

import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

import { SignVideoUploadDto } from './dto/sign-video-upload.dto';
import { MediaService } from './media.service';

@Controller('media')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('videos/sign-upload')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  signVideoUpload(@Body() dto: SignVideoUploadDto) {
    const params = this.mediaService.signVideoUpload(dto.publicIdHint);
    return { data: params, message: 'Chữ ký tải lên Cloudinary' };
  }
}


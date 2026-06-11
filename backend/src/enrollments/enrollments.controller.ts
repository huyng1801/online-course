import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { EnrollDto } from './dto/enroll.dto';
import { UpdateProgressDto } from './dto/update-progress.dto';
import { EnrollmentsService } from './enrollments.service';

@Controller('enrollments')
@UseGuards(JwtAuthGuard)
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post()
  async enroll(@CurrentUser() user: AuthenticatedUser, @Body() dto: EnrollDto) {
    const enrollment = await this.enrollmentsService.enroll(user.id, dto.courseId);
    return { data: enrollment, message: 'Đăng ký khóa học thành công' };
  }

  @Get('me')
  async myEnrollments(@CurrentUser() user: AuthenticatedUser) {
    const items = await this.enrollmentsService.listByUser(user.id);
    return { data: items, message: 'Khóa học của tôi' };
  }

  @Get('my-courses')
  async myCourses(@CurrentUser() user: AuthenticatedUser) {
    return this.myEnrollments(user);
  }

  @Get(':id')
  async getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
  ) {
    const enrollment = await this.enrollmentsService.getOne(user.id, id);
    return { data: enrollment, message: 'Chi tiết đăng ký học' };
  }

  @Patch('courses/:courseId/progress')
  async updateProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Param('courseId', ParseEntityIdPipe) courseId: string,
    @Body() dto: UpdateProgressDto,
  ) {
    const enrollment = await this.enrollmentsService.updateProgress(
      user.id,
      courseId,
      dto.progress,
    );
    return { data: enrollment, message: 'Cập nhật tiến độ thành công' };
  }
}


import { Controller, Get, NotFoundException, Param, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { AnalyticsService } from './analytics.service';

@Controller('teacher/analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TEACHER, UserRole.ADMIN)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get()
  async overview(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.analyticsService.teacherOverview(user);
    return { data, message: 'Tổng quan phân tích giảng viên' };
  }

  @Get('courses/:courseId')
  async course(
    @CurrentUser() user: AuthenticatedUser,
    @Param('courseId', ParseEntityIdPipe) courseId: string,
  ) {
    const data = await this.analyticsService.courseAnalytics(courseId, user);
    if (!data) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
    return { data, message: 'Phân tích khóa học' };
  }
}


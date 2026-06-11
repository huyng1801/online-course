import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CourseStatus, UserRole } from '@prisma/client';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';
import { UsersService } from '../users/users.service';

import { AdminService } from './admin.service';
import { CreateCertificatePricingTierDto } from './dto/create-certificate-pricing-tier.dto';
import { ModerateCourseDto } from './dto/moderate-course.dto';
import { UpdateInstructorTrustDto } from './dto/update-instructor-trust.dto';
import { UpdateCertificatePricingTierDto } from './dto/update-certificate-pricing-tier.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly usersService: UsersService,
  ) {}

  @Get('overview')
  async overview() {
    const data = await this.adminService.getOverview();
    return { data, message: 'Tổng quan quản trị' };
  }

  @Get('courses')
  async listCourses(@Query('status') status?: CourseStatus) {
    const items = await this.adminService.listCourses(status);
    return { data: items, message: 'Danh sách khóa học quản trị' };
  }

  @Patch('users/:id/role')
  async updateUserRole(
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    const user = await this.usersService.updateRole(id, dto.role);
    return { data: UsersService.sanitize(user), message: 'Cập nhật vai trò người dùng thành công' };
  }

  @Patch('users/:id/activate')
  async activate(@Param('id', ParseEntityIdPipe) id: string) {
    const user = await this.usersService.setActive(id, true);
    return { data: UsersService.sanitize(user), message: 'Kích hoạt người dùng thành công' };
  }

  @Patch('users/:id/deactivate')
  async deactivate(@Param('id', ParseEntityIdPipe) id: string) {
    const user = await this.usersService.setActive(id, false);
    return { data: UsersService.sanitize(user), message: 'Vô hiệu hóa người dùng thành công' };
  }

  @Patch('users/:id/instructor-trust')
  async updateInstructorTrust(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: UpdateInstructorTrustDto,
  ) {
    const updated = await this.adminService.updateInstructorTrust(user.id, id, dto);
    return {
      data: UsersService.sanitize(updated),
      message: 'Cập nhật trạng thái xác thực giảng viên thành công',
    };
  }

  @Patch('courses/:id/moderate')
  async moderateCourse(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: ModerateCourseDto,
  ) {
    const course = await this.adminService.moderateCourse(user.id, id, dto.status, dto.note);
    return { data: course, message: 'Cập nhật kiểm duyệt khóa học thành công' };
  }

  @Get('course-moderation-logs')
  async moderationLogs(@Query('courseId') courseId?: string) {
    const items = await this.adminService.listModerationLogs(courseId);
    return { data: items, message: 'Lịch sử kiểm duyệt khóa học' };
  }

  @Get('certificate-pricing')
  async certificatePricing(@Query('includeInactive') includeInactive?: string) {
    const items = await this.adminService.listCertificatePricing({
      includeInactive: includeInactive !== 'false',
    });
    return { data: items, message: 'Danh sách gói giá chứng chỉ' };
  }

  @Post('certificate-pricing')
  async createCertificatePricing(@Body() dto: CreateCertificatePricingTierDto) {
    const item = await this.adminService.createCertificatePricingTier(dto);
    return { data: item, message: 'Tạo gói giá chứng chỉ thành công' };
  }

  @Patch('certificate-pricing/:id')
  async updateCertificatePricing(
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: UpdateCertificatePricingTierDto,
  ) {
    const item = await this.adminService.updateCertificatePricingTier(id, dto);
    return { data: item, message: 'Cập nhật gói giá chứng chỉ thành công' };
  }

  @Delete('certificate-pricing/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteCertificatePricing(@Param('id', ParseEntityIdPipe) id: string) {
    await this.adminService.deleteCertificatePricingTier(id);
  }
}


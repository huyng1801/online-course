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
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CourseStatus, UserRole } from '@prisma/client';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { buildPaginationMeta } from '../common/dto/pagination-query.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { CoursesService } from './courses.service';
import { CourseListQueryDto } from './dto/course-list-query.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

@Controller('courses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Public()
  @Get()
  async list(
    @Query() query: CourseListQueryDto,
    @CurrentUser() viewer: AuthenticatedUser | undefined,
  ) {
    const { items, total, page, limit } = await this.coursesService.list(query, viewer);
    return {
      data: items,
      meta: buildPaginationMeta(total, page, limit),
      message: 'Danh sách khóa học',
    };
  }

  @Public()
  @Get('slug/:slug')
  async getBySlug(
    @Param('slug') slug: string,
    @CurrentUser() viewer: AuthenticatedUser | undefined,
  ) {
    const course = await this.coursesService.findBySlug(slug, viewer);
    return { data: course, message: 'Chi tiết khóa học' };
  }

  @Get(':id')
  async getOne(@Param('id', ParseEntityIdPipe) id: string) {
    const course = await this.coursesService.getById(id);
    return { data: course, message: 'Chi tiết khóa học' };
  }

  @Post()
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateCourseDto) {
    const course = await this.coursesService.create(user.id, dto);
    return { data: course, message: 'Tạo khóa học thành công' };
  }

  @Patch(':id')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: UpdateCourseDto,
  ) {
    const course = await this.coursesService.update(id, user, dto);
    return { data: course, message: 'Cập nhật khóa học thành công' };
  }

  @Put(':id')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  async replace(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: UpdateCourseDto,
  ) {
    return this.update(user, id, dto);
  }

  @Patch(':id/status')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body('status') status: CourseStatus,
  ) {
    const course = await this.coursesService.publish(id, user, status);
    return { data: course, message: 'Cập nhật trạng thái khóa học thành công' };
  }

  @Delete(':id')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
  ) {
    await this.coursesService.remove(id, user);
  }
}


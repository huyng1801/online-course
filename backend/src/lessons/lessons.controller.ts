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
import { UserRole } from '@prisma/client';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { AttachLessonVideoDto } from './dto/attach-lesson-video.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { LessonsService } from './lessons.service';

@Controller('lessons')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Public()
  @Get()
  async listByCourse(@Query('courseId', ParseEntityIdPipe) courseId: string) {
    const items = await this.lessonsService.listByCourse(courseId);
    return { data: items, message: 'Danh sách bài học' };
  }

  @Get(':id')
  async getOne(@Param('id', ParseEntityIdPipe) id: string) {
    const lesson = await this.lessonsService.getById(id);
    return { data: lesson, message: 'Chi tiết bài học' };
  }

  @Post()
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateLessonDto) {
    const lesson = await this.lessonsService.create(user, dto);
    return { data: lesson, message: 'Tạo bài học thành công' };
  }

  @Patch(':id')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: UpdateLessonDto,
  ) {
    const lesson = await this.lessonsService.update(id, user, dto);
    return { data: lesson, message: 'Cập nhật bài học thành công' };
  }

  @Put(':id')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  async replace(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: UpdateLessonDto,
  ) {
    return this.update(user, id, dto);
  }

  @Patch(':id/video')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  async attachVideo(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: AttachLessonVideoDto,
  ) {
    const lesson = await this.lessonsService.attachVideo(id, user, dto);
    return { data: lesson, message: 'Đã gắn video cho bài học' };
  }

  @Delete(':id')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
  ) {
    await this.lessonsService.remove(id, user);
  }
}


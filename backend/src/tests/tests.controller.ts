import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { CreateTestDto } from './dto/create-test.dto';
import { SubmitTestDto } from './dto/submit-test.dto';
import { TestsService } from './tests.service';

@Controller('tests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TestsController {
  constructor(private readonly testsService: TestsService) {}

  @Get()
  async listByCourse(@Query('courseId', ParseEntityIdPipe) courseId: string) {
    const items = await this.testsService.listByCourse(courseId);
    return { data: items, message: 'Danh sách bài kiểm tra' };
  }

  @Get(':id')
  async getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
  ) {
    const test = await this.testsService.getForViewer(id, user);
    return { data: test, message: 'Chi tiết bài kiểm tra' };
  }

  @Post()
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTestDto) {
    const test = await this.testsService.create(user, dto);
    return { data: test, message: 'Tạo bài kiểm tra thành công' };
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  async submit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: SubmitTestDto,
  ) {
    const result = await this.testsService.submit(user.id, id, dto);
    return { data: result, message: 'Nộp bài kiểm tra thành công' };
  }

  @Get(':id/submissions/me')
  async mySubmissions(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
  ) {
    const items = await this.testsService.listMySubmissions(user.id, id);
    return { data: items, message: 'Bài nộp của tôi' };
  }

  @Delete(':id')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
  ) {
    await this.testsService.remove(id, user);
  }
}


import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  PaginationQueryDto,
  buildPaginationMeta,
} from '../common/dto/pagination-query.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    const me = await this.usersService.getById(user.id);
    return { data: UsersService.sanitize(me), message: 'Hồ sơ người dùng hiện tại' };
  }

  @Get()
  @Roles(UserRole.ADMIN)
  async list(@Query() query: PaginationQueryDto & { role?: UserRole; search?: string }) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const { items, total } = await this.usersService.list({
      skip: (page - 1) * limit,
      take: limit,
      role: query.role,
      search: query.search,
    });

    return {
      data: items.map(UsersService.sanitize),
      meta: buildPaginationMeta(total, page, limit),
      message: 'Danh sách người dùng',
    };
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  async getOne(@Param('id', ParseEntityIdPipe) id: string) {
    const user = await this.usersService.getById(id);
    return { data: UsersService.sanitize(user), message: 'Chi tiết người dùng' };
  }
}


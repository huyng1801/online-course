import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  DefaultValuePipe,
} from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('me')
  async mine(
    @CurrentUser() user: AuthenticatedUser,
    @Query('unreadOnly') unreadOnly?: string,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take = 20,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip = 0,
  ) {
    const result = await this.notificationsService.listMine(user.id, {
      unreadOnly: unreadOnly === 'true' || unreadOnly === '1',
      take,
      skip,
    });
    return {
      data: result.items,
      meta: { total: result.total, unread: result.unread, take: result.take, skip: result.skip },
      message: 'Thông báo của tôi',
    };
  }

  @Get('me/unread-count')
  async unreadCount(@CurrentUser() user: AuthenticatedUser) {
    const result = await this.notificationsService.unreadCount(user.id);
    return { data: result, message: 'Số thông báo chưa đọc' };
  }

  @Patch(':id/read')
  async markRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
  ) {
    const item = await this.notificationsService.markRead(user.id, id);
    return { data: item, message: 'Đã đánh dấu thông báo là đã đọc' };
  }

  @Post('read-all')
  async markAllRead(@CurrentUser() user: AuthenticatedUser) {
    const result = await this.notificationsService.markAllRead(user.id);
    return { data: result, message: 'Đã đánh dấu tất cả thông báo là đã đọc' };
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
  ) {
    await this.notificationsService.remove(user.id, id);
    return { data: null, message: 'Đã xóa thông báo' };
  }
}


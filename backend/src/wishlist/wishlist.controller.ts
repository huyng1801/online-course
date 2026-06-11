import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { WishlistDto } from './dto/wishlist.dto';
import { WishlistService } from './wishlist.service';

@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get('me')
  async mine(@CurrentUser() user: AuthenticatedUser) {
    const items = await this.wishlistService.list(user.id);
    return { data: items, message: 'Danh sách yêu thích của tôi' };
  }

  @Post()
  async add(@CurrentUser() user: AuthenticatedUser, @Body() dto: WishlistDto) {
    const item = await this.wishlistService.add(user.id, dto.courseId);
    return { data: item, message: 'Đã thêm vào danh sách yêu thích' };
  }

  @Delete(':courseId')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('courseId', ParseEntityIdPipe) courseId: string,
  ) {
    await this.wishlistService.remove(user.id, courseId);
    return { data: null, message: 'Đã xóa khỏi danh sách yêu thích' };
  }
}


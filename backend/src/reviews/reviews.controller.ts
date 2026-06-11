import { Body, Controller, Delete, Get, Param, Put, UseGuards } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { UpsertReviewDto } from './dto/upsert-review.dto';
import { ReviewsService } from './reviews.service';

@Controller('courses/:courseId/reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get()
  async list(@Param('courseId', ParseEntityIdPipe) courseId: string) {
    const data = await this.reviewsService.listByCourse(courseId);
    return { data, message: 'Đánh giá khóa học' };
  }

  @UseGuards(JwtAuthGuard)
  @Put('me')
  async upsert(
    @CurrentUser() user: AuthenticatedUser,
    @Param('courseId', ParseEntityIdPipe) courseId: string,
    @Body() dto: UpsertReviewDto,
  ) {
    const review = await this.reviewsService.upsert(user.id, courseId, dto);
    return { data: review, message: 'Lưu đánh giá thành công' };
  }

  @UseGuards(JwtAuthGuard)
  @Delete('me')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('courseId', ParseEntityIdPipe) courseId: string,
  ) {
    await this.reviewsService.remove(user.id, courseId);
    return { data: null, message: 'Xóa đánh giá thành công' };
  }
}


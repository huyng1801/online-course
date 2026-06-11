import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';

import { CreatePaymentDto } from './dto/create-payment.dto';
import { CreateZaloPayUrlDto } from './dto/create-zalopay-url.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('orders')
  async createOrder(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreatePaymentDto) {
    const payment = await this.paymentsService.createOrder(user.id, dto);
    return { data: payment, message: 'Đã tạo đơn thanh toán' };
  }

  @Post(':id/pay')
  @HttpCode(HttpStatus.OK)
  async simulatePay(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
  ) {
    const payment = await this.paymentsService.simulatePay(user.id, id);
    return { data: payment, message: 'Thanh toán thành công' };
  }

  @Post(':id/zalopay-url')
  @HttpCode(HttpStatus.OK)
  async createZaloPayUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Body() dto: CreateZaloPayUrlDto,
    @Req() req: Request,
  ) {
    const ip = this.resolveClientIp(req);
    const data = await this.paymentsService.createZaloPayPaymentUrl(user.id, id, ip, dto.method);
    return { data, message: 'Đã tạo liên kết thanh toán ZaloPay' };
  }

  @Public()
  @Get('zalopay/return')
  async zaloPayReturn(@Query() query: Record<string, unknown>) {
    const data = await this.paymentsService.handleZaloPayReturn(query);
    return { data, message: data.paid ? 'Thanh toán ZaloPay thành công' : 'Thanh toán ZaloPay thất bại' };
  }

  @Public()
  @Post('zalopay/callback')
  @HttpCode(HttpStatus.OK)
  async zaloPayCallback(@Body() body: Record<string, unknown>) {
    return this.paymentsService.handleZaloPayCallback(body);
  }

  @Get('me')
  async myPayments(@CurrentUser() user: AuthenticatedUser) {
    const items = await this.paymentsService.listMyPayments(user.id);
    return { data: items, message: 'Lịch sử thanh toán của tôi' };
  }

  private resolveClientIp(req: Request): string {
    const forwardedFor = req.headers['x-forwarded-for'];
    const fromForwarded = Array.isArray(forwardedFor)
      ? forwardedFor[0]
      : forwardedFor?.split(',')[0];
    const ip = (fromForwarded ?? req.socket.remoteAddress ?? '127.0.0.1').trim();

    if (!ip || ip === '::1') {
      return '127.0.0.1';
    }

    return ip.replace(/^::ffff:/i, '');
  }
}


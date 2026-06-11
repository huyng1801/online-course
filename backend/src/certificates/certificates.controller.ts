import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ParseEntityIdPipe } from '../common/pipes/parse-entity-id.pipe';
import { PaymentsService } from '../payments/payments.service';

import { CertificatesService } from './certificates.service';
import { CreateCertificateOrderDto } from './dto/create-certificate-order.dto';
import { IssueCertificateDto } from './dto/issue-certificate.dto';

@Controller('certificates')
export class CertificatesController {
  constructor(
    private readonly certificatesService: CertificatesService,
    private readonly paymentsService: PaymentsService,
  ) {}

  @Public()
  @Get('pricing')
  async pricing() {
    const data = await this.certificatesService.getPricingCatalog();
    return { data, message: 'Bảng giá chứng chỉ' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('orders')
  async createOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCertificateOrderDto,
  ) {
    const payment = await this.paymentsService.createCertificateOrder(user.id, dto);
    return { data: payment, message: 'Đã tạo đơn chứng chỉ NFT' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('issue')
  async issue(@CurrentUser() user: AuthenticatedUser, @Body() dto: IssueCertificateDto) {
    const cert = await this.certificatesService.issue(user.id, dto.courseId);
    return { data: cert, message: 'Đã cấp chứng chỉ' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async myCertificates(@CurrentUser() user: AuthenticatedUser) {
    const items = await this.certificatesService.listMyCertificates(user.id);
    return { data: items, message: 'Chứng chỉ của tôi' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('my-certificates')
  async myCertificatesAlias(@CurrentUser() user: AuthenticatedUser) {
    return this.myCertificates(user);
  }

  @Public()
  @Get('verify/hash/:hash')
  async verifyByHash(@Param('hash') hash: string) {
    const result = await this.certificatesService.verifyByHash(hash);
    return { data: result, message: 'Xác minh chứng chỉ' };
  }

  @Public()
  @Get('verify/code/:code')
  async verifyByCode(@Param('code') code: string) {
    const result = await this.certificatesService.verifyByCode(code);
    return { data: result, message: 'Xác minh chứng chỉ' };
  }

  @Public()
  @Get('verify/:hash')
  async verifyByHashAlias(@Param('hash') hash: string) {
    return this.verifyByHash(hash);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/pdf')
  async downloadPdf(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseEntityIdPipe) id: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const pdf = await this.certificatesService.generatePdf(id, user);
    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${pdf.filename}"`,
      'Content-Length': pdf.buffer.length,
    });
    return new StreamableFile(pdf.buffer);
  }
}


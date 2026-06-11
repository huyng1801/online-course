import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomUUID } from 'crypto';

export interface ZaloPayCreateOrderInput {
  paymentReference: string;
  amount: number;
  description: string;
  ipAddress: string;
  userId: string;
  courseId: string;
  bankCode?: string;
  preferredPaymentMethods?: string[];
}

export interface ZaloPayCreateOrderResult {
  orderUrl: string;
  appTransId: string;
  orderToken?: string;
  qrCodeUrl?: string;
  zpTransToken?: string;
  provider: 'ZALOPAY';
}

export interface ZaloPayReturnVerificationResult {
  appTransId: string;
  paymentReference: string;
  paid: boolean;
  validSignature: boolean;
  providerData: Record<string, string>;
  providerMessage: string;
}

type ZaloPayCallbackPayload = {
  data?: string;
  mac?: string;
  [key: string]: unknown;
};

@Injectable()
export class ZaloPayService {
  private readonly logger = new Logger(ZaloPayService.name);

  readonly appId: string;
  readonly key1: string;
  readonly key2: string;
  readonly endpoint: string;
  readonly callbackUrl: string;
  readonly redirectUrl: string;

  constructor(private readonly config: ConfigService) {
    this.appId =
      (config.get<string>('ZALOPAY_APP_ID') ?? config.get<string>('ZALOPAY_APPID') ?? '').trim();
    this.key1 =
      (config.get<string>('ZALOPAY_KEY1') ?? config.get<string>('ZALOPAY_KEY_1') ?? '').trim();
    this.key2 =
      (config.get<string>('ZALOPAY_KEY2') ?? config.get<string>('ZALOPAY_KEY_2') ?? '').trim();
    this.endpoint = this.resolveEndpoint();
    this.callbackUrl =
      (config.get<string>('ZALOPAY_CALLBACK_URL') ?? '').trim() ||
      `${this.resolveBackendBaseUrl()}/api/v1/payments/zalopay/callback`;
    const frontendBaseUrl =
      (config.get<string>('FRONTEND_URL') ?? '').trim() || 'http://127.0.0.1:3000';
    this.redirectUrl =
      (config.get<string>('ZALOPAY_REDIRECT_URL') ?? '').trim() ||
      `${frontendBaseUrl.replace(/\/$/, '')}/payments/zalopay-return`;

    if (this.isConfigured()) {
      this.logger.log(`ZaloPay đã khởi tạo endpoint ${this.endpoint}`);
    } else {
      this.logger.warn('ZaloPay chưa được cấu hình đầy đủ (thiếu ZALOPAY_APP_ID, ZALOPAY_KEY1, ZALOPAY_KEY2)');
    }
  }

  isConfigured(): boolean {
    return Boolean(this.appId && this.key1 && this.key2);
  }

  assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new BadRequestException(
        'Thiếu cấu hình ZaloPay (ZALOPAY_APP_ID, ZALOPAY_KEY1, ZALOPAY_KEY2)',
      );
    }
  }

  async createOrder(input: ZaloPayCreateOrderInput): Promise<ZaloPayCreateOrderResult> {
    this.assertConfigured();

    const appTransId = `${this.currentDatePrefix()}_${input.paymentReference}`;
    const appTime = Date.now();
    const preferredPaymentMethods = Array.isArray(input.preferredPaymentMethods)
      ? input.preferredPaymentMethods.filter((item) => typeof item === 'string' && item.trim().length > 0)
      : [];
    const embedDataObject = {
      paymentReference: input.paymentReference,
      userId: input.userId,
      courseId: input.courseId,
      redirecturl: this.redirectUrl,
      preferred_payment_method: preferredPaymentMethods,
      nonce: randomUUID(),
    };

    const embedData = JSON.stringify(embedDataObject);
    const item = JSON.stringify([]);
    const macData = `${this.appId}|${appTransId}|${input.userId}|${Math.round(input.amount)}|${appTime}|${embedData}|${item}`;
    const mac = this.hmacSha256(this.key1, macData);

    const form = new URLSearchParams({
      app_id: this.appId,
      app_user: input.userId,
      app_time: String(appTime),
      amount: String(Math.round(input.amount)),
      app_trans_id: appTransId,
      item,
      embed_data: embedData,
      description: input.description,
      bank_code: input.bankCode ?? '',
      callback_url: this.callbackUrl,
      mac,
      title: input.description,
      phone: '',
      email: '',
      address: '',
      ip_address: input.ipAddress || '127.0.0.1',
      device_info: '',
      sub_app_id: '',
      redirect_url: this.redirectUrl,
    });

    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });

    const bodyText = await response.text();
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(bodyText) as Record<string, unknown>;
    } catch {
      throw new BadRequestException('Không đọc được phản hồi từ cổng thanh toán ZaloPay');
    }

    const returnCode = Number(payload.return_code ?? payload.returncode ?? -1);
    const returnMessage = String(payload.return_message ?? payload.returnmessage ?? 'Lỗi không xác định');

    if (!response.ok || returnCode !== 1) {
      throw new BadRequestException(`ZaloPay từ chối tạo giao dịch: ${returnMessage}`);
    }

    const orderUrl = String(payload.order_url ?? payload.orderurl ?? '');
    if (!orderUrl) {
      throw new BadRequestException('ZaloPay không trả về đường dẫn thanh toán');
    }
    return {
      orderUrl,
      appTransId,
      orderToken: this.stringOrUndefined(payload.order_token),
      qrCodeUrl: this.stringOrUndefined(payload.qr_code),
      zpTransToken: this.stringOrUndefined(payload.zp_trans_token),
      provider: 'ZALOPAY',
    };
  }

  verifyReturnPayload(query: Record<string, string>): ZaloPayReturnVerificationResult {
    this.assertConfigured();

    const appTransId = query.apptransid || query.app_trans_id || '';
    if (!appTransId) {
      throw new BadRequestException('Thiếu app_trans_id trong phản hồi ZaloPay');
    }

    const [_, paymentReference] = appTransId.split('_', 2);
    if (!paymentReference) {
      throw new BadRequestException('Không đọc được payment reference từ app_trans_id');
    }

    const rawData = query.data || query.rawdata || '';
    const mac = (query.mac || '').toLowerCase();

    let validSignature = false;
    if (rawData && mac) {
      validSignature = this.hmacSha256(this.key2, rawData).toLowerCase() === mac;
    }

    const redirectChecksum = (query.checksum || '').toLowerCase();
    if (!validSignature && redirectChecksum) {
      const appId = query.appid || query.app_id || '';
      const pmcId = query.pmcid || query.pmc_id || '';
      const bankCode = query.bankcode || query.bank_code || '';
      const amount = query.amount || '0';
      const discountAmount = query.discountamount || query.discount_amount || '0';
      const status = query.status || query.return_code || query.returncode || '';

      const checksumPayload = `${appId}|${appTransId}|${pmcId}|${bankCode}|${amount}|${discountAmount}|${status}`;
      validSignature = this.hmacSha256(this.key2, checksumPayload).toLowerCase() === redirectChecksum;
    }

    let paid = false;
    const status = (query.status || query.return_code || query.returncode || '').toLowerCase();
    if (['1', 'success', 'succeeded', 'paid'].includes(status)) {
      paid = true;
    }

    return {
      appTransId,
      paymentReference,
      paid,
      validSignature,
      providerData: { ...query },
      providerMessage: String(
        query.return_message || query.message || (paid ? 'Thanh toán thành công' : 'Thanh toán thất bại'),
      ),
    };
  }

  verifyCallbackPayload(payload: ZaloPayCallbackPayload): {
    validSignature: boolean;
    paid: boolean;
    appTransId?: string;
    paymentReference?: string;
    providerData: Record<string, string>;
  } {
    this.assertConfigured();

    const data = typeof payload.data === 'string' ? payload.data : '';
    const mac = typeof payload.mac === 'string' ? payload.mac.toLowerCase() : '';
    const computed = data ? this.hmacSha256(this.key2, data).toLowerCase() : '';
    const validSignature = Boolean(data && mac && computed === mac);

    let parsedData: Record<string, unknown> = {};
    if (data) {
      try {
        parsedData = JSON.parse(data) as Record<string, unknown>;
      } catch {
        parsedData = {};
      }
    }

    const appTransId = String(parsedData.app_trans_id ?? '');
    const [_, paymentReference] = appTransId.split('_', 2);

    const status = Number(parsedData.status ?? parsedData.return_code ?? 0);
    const paid = status === 1;

    const providerData: Record<string, string> = {
      data,
      mac: mac || '',
      app_trans_id: appTransId,
      status: String(status),
    };

    return {
      validSignature,
      paid,
      appTransId: appTransId || undefined,
      paymentReference: paymentReference || undefined,
      providerData,
    };
  }

  private resolveEndpoint(): string {
    const explicit = (this.config.get<string>('ZALOPAY_CREATE_ORDER_URL') ?? '').trim();
    if (explicit) {
      return explicit;
    }

    const testMode = (this.config.get<string>('ZALOPAY_TEST_MODE') ?? '').trim().toLowerCase();
    if (testMode === 'false' || testMode === '0') {
      return 'https://openapi.zalopay.vn/v2/create';
    }
    return 'https://sb-openapi.zalopay.vn/v2/create';
  }

  private resolveBackendBaseUrl(): string {
    const explicit = (this.config.get<string>('BACKEND_PUBLIC_URL') ?? '').trim();
    if (explicit) {
      return explicit.replace(/\/$/, '');
    }

    const port = this.config.get<string>('PORT') ?? '4000';
    return `http://127.0.0.1:${port}`;
  }

  private hmacSha256(secret: string, payload: string): string {
    return createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
  }

  private currentDatePrefix(): string {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yy}${mm}${dd}`;
  }

  private stringOrUndefined(value: unknown): string | undefined {
    if (value === undefined || value === null) {
      return undefined;
    }
    const asString = String(value).trim();
    return asString ? asString : undefined;
  }

}

import { api } from './client';
import type {
  Payment,
  ZaloPayCheckoutMethod,
  ZaloPayPaymentUrl,
  ZaloPayReturnResult,
} from '@/types/api';

export const paymentsApi = {
  createOrder(body: { courseId: string; amount?: number; currency?: string }) {
    return api.post<Payment>('/payments/orders', body);
  },
  pay(id: string) {
    return api.post<Payment>(`/payments/${id}/pay`);
  },
  createZaloPayUrl(id: string, method?: ZaloPayCheckoutMethod) {
    return api.post<ZaloPayPaymentUrl>(`/payments/${id}/zalopay-url`, method ? { method } : {});
  },
  zaloPayReturn(params: Record<string, string>) {
    return api.get<ZaloPayReturnResult>('/payments/zalopay/return', { params });
  },
  myPayments() {
    return api.get<Payment[]>('/payments/me');
  },
};

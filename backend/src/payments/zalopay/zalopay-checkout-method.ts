export enum ZaloPayCheckoutMethod {
  ALL = 'ALL',
  AUTO = 'AUTO',
  QR = 'QR',
  ATM = 'ATM',
  CARD = 'CARD',
  ZALOPAY_APP = 'ZALOPAY_APP',
  VIETQR = 'VIETQR',
  INTERNATIONAL_CARD = 'INTERNATIONAL_CARD',
  DOMESTIC_CARD = 'DOMESTIC_CARD',
  ZALOPAY_WALLET = 'ZALOPAY_WALLET',
  BNPL = 'BNPL',
}

export function mapCheckoutMethodToPreferredPaymentMethods(
  method: ZaloPayCheckoutMethod = ZaloPayCheckoutMethod.ALL,
): string[] {
  switch (method) {
    case ZaloPayCheckoutMethod.ALL:
    case ZaloPayCheckoutMethod.AUTO:
      return [];
    case ZaloPayCheckoutMethod.VIETQR:
    case ZaloPayCheckoutMethod.QR:
      return ['vietqr'];
    case ZaloPayCheckoutMethod.CARD:
    case ZaloPayCheckoutMethod.INTERNATIONAL_CARD:
      return ['international_card'];
    case ZaloPayCheckoutMethod.ATM:
    case ZaloPayCheckoutMethod.DOMESTIC_CARD:
      return ['domestic_card', 'account'];
    case ZaloPayCheckoutMethod.ZALOPAY_APP:
    case ZaloPayCheckoutMethod.ZALOPAY_WALLET:
      return ['zalopay_wallet'];
    case ZaloPayCheckoutMethod.BNPL:
      return ['bnpl'];
    default:
      return [];
  }
}

export function mapCheckoutMethodToBankCode(_method?: ZaloPayCheckoutMethod): string {
  // For ZaloPay Gateway flow, keep bank_code empty and steer UI via preferred_payment_method.
  return '';
}

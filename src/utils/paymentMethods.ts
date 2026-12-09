export type PaymentMethodId =
  | 'mobile_banking'
  | 'momo'
  | 'zalopay'
  | 'atm_napas'
  | 'vietqr'
  | 'direct_cash';

export interface PaymentMethodConfig {
  id: PaymentMethodId;
  label: string;
  selectLabel: string;
  badgeLabel: string;
  flowType: 'vietqr_proof' | 'otp_gateway' | 'direct_counter';
  description: string;
  enabled: boolean;
}

/**
 * Danh sách 6 phương thức thanh toán đã được tích hợp và cấu hình hoạt động
 * đồng bộ trên toàn hệ thống KTX.
 */
export const PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: 'mobile_banking',
    label: 'Ngân hàng di động (Mobile Banking)',
    selectLabel: '1. Ngân hàng di động (Mobile Banking)',
    badgeLabel: 'Mobile Banking',
    flowType: 'otp_gateway',
    description: 'Thanh toán trực tiếp qua ứng dụng Ngân hàng di động và xác thực SmartOTP.',
    enabled: true,
  },
  {
    id: 'momo',
    label: 'Ví điện tử MoMo',
    selectLabel: '2. Ví điện tử MoMo',
    badgeLabel: 'MoMo',
    flowType: 'otp_gateway',
    description: 'Thanh toán qua tài khoản Ví điện tử MoMo với xác thực OTP 6 chữ số.',
    enabled: true,
  },
  {
    id: 'zalopay',
    label: 'Ví điện tử ZaloPay',
    selectLabel: '3. Ví điện tử ZaloPay',
    badgeLabel: 'ZaloPay',
    flowType: 'otp_gateway',
    description: 'Thanh toán qua tài khoản Ví điện tử ZaloPay với xác thực OTP 6 chữ số.',
    enabled: true,
  },
  {
    id: 'atm_napas',
    label: 'Thẻ ATM nội địa (NAPAS)',
    selectLabel: '4. Thẻ ATM nội địa (NAPAS)',
    badgeLabel: 'NAPAS ATM',
    flowType: 'otp_gateway',
    description: 'Thanh toán qua thẻ ghi nợ nội địa NAPAS liên kết ngân hàng và xác thực OTP.',
    enabled: true,
  },
  {
    id: 'vietqr',
    label: 'Quét mã QR (VietQR)',
    selectLabel: '5. Quét mã QR (VietQR)',
    badgeLabel: 'VietQR',
    flowType: 'vietqr_proof',
    description: 'Quét mã VietQR, chuyển khoản đúng nội dung và tải ảnh biên lai để Kế toán KTX đối soát.',
    enabled: true,
  },
  {
    id: 'direct_cash',
    label: 'Thanh toán trực tiếp tại KTX',
    selectLabel: '6. Thanh toán trực tiếp tại KTX (Sinh viên vui lòng đến trực tiếp KTX để nộp tiền)',
    badgeLabel: 'Trực tiếp KTX',
    flowType: 'direct_counter',
    description: 'Sinh viên vui lòng đến trực tiếp KTX để nộp tiền tại Phòng Tài chính – Kế toán KTX và nhận biên nhận.',
    enabled: true,
  },
];

export interface SupportedBank {
  code: string;
  shortName: string;
  fullName: string;
  mobileApp: string;
}

export const SUPPORTED_BANKS: SupportedBank[] = [
  { code: 'VCB', shortName: 'Vietcombank', fullName: 'Ngân hàng TMCP Ngoại thương Việt Nam', mobileApp: 'VCB Digibank' },
  { code: 'BIDV', shortName: 'BIDV', fullName: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam', mobileApp: 'BIDV SmartBanking' },
  { code: 'CTG', shortName: 'VietinBank', fullName: 'Ngân hàng TMCP Công Thương Việt Nam', mobileApp: 'VietinBank iPay' },
  { code: 'MB', shortName: 'MB Bank', fullName: 'Ngân hàng TMCP Quân đội', mobileApp: 'MBBank App' },
  { code: 'TCB', shortName: 'Techcombank', fullName: 'Ngân hàng TMCP Kỹ thương Việt Nam', mobileApp: 'Techcombank Mobile' },
  { code: 'AGR', shortName: 'Agribank', fullName: 'Ngân hàng Nông nghiệp và PTNT Việt Nam', mobileApp: 'Agribank Plus' },
  { code: 'ACB', shortName: 'ACB', fullName: 'Ngân hàng TMCP Á Châu', mobileApp: 'ACB ONE' },
  { code: 'VPB', shortName: 'VPBank', fullName: 'Ngân hàng TMCP Việt Nam Thịnh Vượng', mobileApp: 'VPBank NEO' },
  { code: 'TPB', shortName: 'TPBank', fullName: 'Ngân hàng TMCP Tiên Phong', mobileApp: 'TPBank App' },
  { code: 'STB', shortName: 'Sacombank', fullName: 'Ngân hàng TMCP Sài Gòn Thương Tín', mobileApp: 'Sacombank Pay' },
  { code: 'HDB', shortName: 'HDBank', fullName: 'Ngân hàng TMCP Phát triển TP.HCM', mobileApp: 'HDBank App' },
  { code: 'VIB', shortName: 'VIB', fullName: 'Ngân hàng TMCP Quốc tế Việt Nam', mobileApp: 'MyVIB' },
];

export const ACTIVE_PAYMENT_METHODS = PAYMENT_METHODS.filter((m) => m.enabled);

export const DEFAULT_PAYMENT_METHOD_LABEL = PAYMENT_METHODS[0].label;

export function getPaymentMethodByLabel(label?: string | null): PaymentMethodConfig | undefined {
  if (!label) return undefined;
  return PAYMENT_METHODS.find(
    (m) => label === m.label || label.startsWith(m.label)
  );
}


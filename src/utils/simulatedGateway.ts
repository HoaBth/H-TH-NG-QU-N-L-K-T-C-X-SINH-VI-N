import { HoaDon } from '../types';
import { PaymentMethodId, getPaymentMethodByLabel } from './paymentMethods';

export type GatewayMethodId = Exclude<PaymentMethodId, 'direct_cash'>;

export type GatewayOutcomeStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';

export type GatewayTestScenario =
  | 'auto_success'
  | 'simulate_failure'
  | 'simulate_cancel';

export interface GatewaySandboxConfig {
  scenario: GatewayTestScenario;
  failureReason: string;
  updatedAt?: string;
}

export interface GatewayInvoiceItem {
  maHoaDon: string;
  loaiHoaDon: string;
  kyThanhToan: string;
  maPhong?: string | null;
  hanNop: string;
  soTien: number;
  moTaChiTiet: string[];
}

export interface SimulatedGatewaySession {
  sessionId: string;
  orderCode: string;
  maHoaDons: string[];
  invoices: GatewayInvoiceItem[];
  maSV: string;
  tenSinhVien: string;
  soTien: number;
  noiDungThanhToan: string;
  phuongThucId: GatewayMethodId;
  phuongThucLabel: string;
  selectedBankCode?: string;
  selectedBankName?: string;
  createdAt: string;
  expiresAt: number;
  status: GatewayOutcomeStatus;
  transactionId?: string;
  receiptCode?: string;
  completedAt?: string;
  failureReason?: string;
  syncedToDorm: boolean;
  isAdminTestMode?: boolean;
  isSyntheticTestOrder?: boolean;
}

export interface GatewayReturnFeedback {
  type: 'success' | 'error' | 'warning';
  message: string;
}

export const GATEWAY_FAILURE_REASONS = [
  'Tài khoản / Thẻ không đủ số dư để thực hiện giao dịch',
  'Ngân hàng phát hành / Ví điện tử từ chối cấp phép giao dịch',
  'Hết thời gian chờ xác thực giao dịch (Timeout)',
  'Thông tin thẻ hoặc tài khoản chưa kích hoạt thanh toán trực tuyến',
];

export const KTX_RECEIVING_ACCOUNT = {
  bankName: 'BIDV — Chi nhánh Cầu Giấy',
  accountNumber: '21510008889999',
  accountHolder: 'BAN QUAN LY KTX SINH VIEN',
};

const SESSION_STORAGE_KEY = 'ktx_simulated_gateway_session_v1';
const SANDBOX_CONFIG_STORAGE_KEY = 'ktx_gateway_sandbox_config_v1';
const URL_QUERY_PARAM = 'payment_session';

export const DEFAULT_GATEWAY_SANDBOX_CONFIG: GatewaySandboxConfig = {
  scenario: 'auto_success',
  failureReason: GATEWAY_FAILURE_REASONS[0],
};

export function loadGatewaySandboxConfig(): GatewaySandboxConfig {
  try {
    const raw = window.localStorage.getItem(SANDBOX_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_GATEWAY_SANDBOX_CONFIG;
    const parsed = JSON.parse(raw) as Partial<GatewaySandboxConfig>;
    if (
      parsed.scenario !== 'auto_success' &&
      parsed.scenario !== 'simulate_failure' &&
      parsed.scenario !== 'simulate_cancel'
    ) {
      return DEFAULT_GATEWAY_SANDBOX_CONFIG;
    }
    return {
      scenario: parsed.scenario,
      failureReason: parsed.failureReason || GATEWAY_FAILURE_REASONS[0],
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return DEFAULT_GATEWAY_SANDBOX_CONFIG;
  }
}

export function saveGatewaySandboxConfig(config: GatewaySandboxConfig): void {
  try {
    window.localStorage.setItem(SANDBOX_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildGatewaySession(params: {
  bills: HoaDon[];
  maSV: string;
  tenSinhVien: string;
  phuongThucId: GatewayMethodId;
  phuongThucLabel: string;
  selectedBankCode?: string;
  selectedBankName?: string;
  isAdminTestMode?: boolean;
  isSyntheticTestOrder?: boolean;
}): SimulatedGatewaySession {
  const unpaidBills = params.isSyntheticTestOrder
    ? params.bills
    : params.bills.filter((b) => b.trangThai === 'Chưa thanh toán');
  const now = Date.now();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const sessionId = `${params.isAdminTestMode ? 'TESTPGW' : 'PGW'}-${now
    .toString()
    .slice(-6)}-${rand}`;
  const orderCode = `${params.isAdminTestMode ? 'TEST-KTX' : 'KTX'}-${now
    .toString()
    .slice(-6)}${rand.toString().slice(0, 2)}`;

  const invoices: GatewayInvoiceItem[] = unpaidBills.map((b) => ({
    maHoaDon: b.maHoaDon,
    loaiHoaDon: b.loaiHoaDon,
    kyThanhToan: b.thangNam || b.hocKy,
    maPhong: b.maPhong || null,
    hanNop: b.hanNop,
    soTien: b.tongTien,
    moTaChiTiet: b.chiTiet.map((c) => c.tenKhoanPhi),
  }));

  const soTien = invoices.reduce((sum, item) => sum + item.soTien, 0);
  const maHoaDons = invoices.map((item) => item.maHoaDon);
  const noiDungThanhToan = `Thanh toan KTX ${params.maSV} ${maHoaDons.join(' ')}`.trim();

  return {
    sessionId,
    orderCode,
    maHoaDons,
    invoices,
    maSV: params.maSV,
    tenSinhVien: params.tenSinhVien,
    soTien,
    noiDungThanhToan,
    phuongThucId: params.phuongThucId,
    phuongThucLabel: params.phuongThucLabel,
    selectedBankCode: params.selectedBankCode,
    selectedBankName: params.selectedBankName,
    createdAt: new Date().toISOString(),
    expiresAt: now + 15 * 60 * 1000,
    status: 'PENDING',
    syncedToDorm: false,
    isAdminTestMode: Boolean(params.isAdminTestMode),
    isSyntheticTestOrder: Boolean(params.isSyntheticTestOrder),
  };
}

export function normalizeGatewayMethodId(labelOrId: string): GatewayMethodId {
  if (
    labelOrId === 'mobile_banking' ||
    labelOrId === 'momo' ||
    labelOrId === 'zalopay' ||
    labelOrId === 'atm_napas' ||
    labelOrId === 'vietqr'
  ) {
    return labelOrId;
  }
  const cfg = getPaymentMethodByLabel(labelOrId);
  if (cfg && cfg.id !== 'direct_cash') {
    return cfg.id;
  }
  return 'mobile_banking';
}

export function saveGatewaySession(session: SimulatedGatewaySession | null): void {
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function loadGatewaySession(): SimulatedGatewaySession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SimulatedGatewaySession;
    if (!parsed || !parsed.sessionId || !Array.isArray(parsed.maHoaDons)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getGatewaySessionIdFromUrl(): string | null {
  try {
    const url = new URL(window.location.href);
    return url.searchParams.get(URL_QUERY_PARAM);
  } catch {
    return null;
  }
}

export function pushGatewayUrl(sessionId: string): void {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set(URL_QUERY_PARAM, sessionId);
    window.history.pushState({ paymentSessionId: sessionId }, '', url.toString());
  } catch {
    // Ignore history API restrictions if any
  }
}

export function clearGatewayUrl(): void {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has(URL_QUERY_PARAM)) {
      url.searchParams.delete(URL_QUERY_PARAM);
      window.history.pushState({}, '', url.toString());
    }
  } catch {
    // Ignore history API restrictions if any
  }
}

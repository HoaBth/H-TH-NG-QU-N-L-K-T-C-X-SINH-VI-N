import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FlaskConical,
  Loader2,
  Lock,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Wallet,
  XCircle,
} from 'lucide-react';
import { VietQrSvg } from '../common/VietQrSvg';
import { formatDateVN, formatVND, nowString } from '../../utils/format';
import { ACTIVE_PAYMENT_METHODS, SUPPORTED_BANKS } from '../../utils/paymentMethods';
import {
  GATEWAY_FAILURE_REASONS,
  GatewayMethodId,
  GatewayReturnFeedback,
  KTX_RECEIVING_ACCOUNT,
  SimulatedGatewaySession,
  loadGatewaySandboxConfig,
} from '../../utils/simulatedGateway';

interface SimulatedPaymentGatewayProps {
  session: SimulatedGatewaySession;
  allowAdminTestControls?: boolean;
  onUpdateSession: (next: SimulatedGatewaySession) => void;
  onCompleteSuccess: (params: {
    session: SimulatedGatewaySession;
    detailedMethod: string;
    transactionId: string;
  }) => {
    success: boolean;
    message?: string;
    receiptCode?: string;
    paidAt?: string;
  };
  onReturnToPortal: (feedback?: GatewayReturnFeedback) => void;
}

const GATEWAY_METHODS = ACTIVE_PAYMENT_METHODS.filter(
  (m): m is (typeof ACTIVE_PAYMENT_METHODS)[number] & { id: GatewayMethodId } =>
    m.id !== 'direct_cash'
);

export const SimulatedPaymentGateway: React.FC<SimulatedPaymentGatewayProps> = ({
  session,
  allowAdminTestControls = false,
  onUpdateSession,
  onCompleteSuccess,
  onReturnToPortal,
}) => {
  const isAdminTest = Boolean(allowAdminTestControls && session.isAdminTestMode);

  const [methodId, setMethodId] = useState<GatewayMethodId>(session.phuongThucId);
  const [step, setStep] = useState<1 | 2>(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Bank & Wallet inputs
  const [selectedBankCode, setSelectedBankCode] = useState<string>(
    session.selectedBankCode || SUPPORTED_BANKS[0].code
  );
  const [mobileAccount, setMobileAccount] = useState('');
  const [momoPhone, setMomoPhone] = useState('');
  const [zaloPayPhone, setZaloPayPhone] = useState('');
  const [atmCardNumber, setAtmCardNumber] = useState('');
  const [atmHolderName, setAtmHolderName] = useState('');
  const [atmIssueDate, setAtmIssueDate] = useState('');

  // Step 2 OTP / QR verification
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [vietQrConfirmed, setVietQrConfirmed] = useState(false);

  // Admin/Developer Test Mode only
  const [adminFailureReason, setAdminFailureReason] = useState(
    GATEWAY_FAILURE_REASONS[0]
  );

  // Countdown timer
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000))
  );

  const processingLockRef = useRef(false);

  useEffect(() => {
    if (session.status !== 'PENDING') return;
    const timer = window.setInterval(() => {
      const diff = Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000));
      setRemainingSeconds(diff);
      if (diff === 0 && session.status === 'PENDING') {
        onUpdateSession({
          ...session,
          status: 'FAILED',
          transactionId: `FAIL-EXP-${Date.now().toString().slice(-6)}`,
          completedAt: nowString(),
          failureReason: 'Phiên thanh toán đã hết thời gian hiệu lực (15 phút).',
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session, onUpdateSession]);

  const activeMethodCfg =
    GATEWAY_METHODS.find((m) => m.id === methodId) || GATEWAY_METHODS[0];
  const selectedBank =
    SUPPORTED_BANKS.find((b) => b.code === selectedBankCode) || SUPPORTED_BANKS[0];

  const minutesStr = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secondsStr = String(remainingSeconds % 60).padStart(2, '0');

  const handleCopy = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleSwitchMethod = (nextId: GatewayMethodId) => {
    if (isProcessing || session.status !== 'PENDING') return;
    const nextCfg = GATEWAY_METHODS.find((m) => m.id === nextId);
    setMethodId(nextId);
    setStep(1);
    setErrorMsg(null);
    setOtpInput('');
    setGeneratedOtp('');
    setVietQrConfirmed(false);
    if (nextCfg) {
      onUpdateSession({
        ...session,
        phuongThucId: nextId,
        phuongThucLabel: nextCfg.label,
      });
    }
  };

  const handleFillSampleInput = () => {
    setErrorMsg(null);
    if (methodId === 'mobile_banking') {
      setMobileAccount('0912345678');
    } else if (methodId === 'momo') {
      setMomoPhone('0912345678');
    } else if (methodId === 'zalopay') {
      setZaloPayPhone('0912345678');
    } else if (methodId === 'atm_napas') {
      setAtmCardNumber('9704 1500 1234 5678');
      setAtmHolderName(
        session.tenSinhVien
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/Đ/g, 'D')
          .toUpperCase() || 'SINH VIEN KTX'
      );
      setAtmIssueDate('08/23');
    }
  };

  const generateFreshOtp = () => {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(otp);
    setOtpInput('');
    setErrorMsg(null);
  };

  const handleContinueToVerification = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (methodId === 'mobile_banking') {
      if (mobileAccount.trim().length < 6) {
        setErrorMsg(
          `Vui lòng nhập Số điện thoại hoặc Số tài khoản ${selectedBank.shortName} (tối thiểu 6 ký tự).`
        );
        return;
      }
    } else if (methodId === 'momo') {
      const clean = momoPhone.replace(/\s+/g, '');
      if (!/^0\d{9}$/.test(clean)) {
        setErrorMsg(
          'Vui lòng nhập đúng số điện thoại Ví điện tử MoMo (10 chữ số, bắt đầu bằng 0).'
        );
        return;
      }
    } else if (methodId === 'zalopay') {
      const clean = zaloPayPhone.replace(/\s+/g, '');
      if (!/^0\d{9}$/.test(clean)) {
        setErrorMsg(
          'Vui lòng nhập đúng số điện thoại Ví điện tử ZaloPay (10 chữ số, bắt đầu bằng 0).'
        );
        return;
      }
    } else if (methodId === 'atm_napas') {
      const cleanCard = atmCardNumber.replace(/\s+/g, '');
      if (!/^\d{12,19}$/.test(cleanCard)) {
        setErrorMsg('Số thẻ ATM nội địa NAPAS phải gồm 12–19 chữ số.');
        return;
      }
      if (atmHolderName.trim().length < 4) {
        setErrorMsg('Vui lòng nhập Tên chủ thẻ in trên thẻ (không dấu).');
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(atmIssueDate.trim())) {
        setErrorMsg('Vui lòng nhập Ngày phát hành theo định dạng MM/YY (VD: 08/23).');
        return;
      }
    }

    if (methodId !== 'vietqr') {
      generateFreshOtp();
    } else {
      setVietQrConfirmed(false);
    }
    setStep(2);
  };

  const buildDetailedMethodLabel = () => {
    if (methodId === 'mobile_banking' || methodId === 'atm_napas') {
      return `${activeMethodCfg.label} (${selectedBank.shortName})`;
    }
    return activeMethodCfg.label;
  };

  const generateTransactionId = () => {
    const prefixMap: Record<GatewayMethodId, string> = {
      mobile_banking: `MB-${selectedBank.code}`,
      momo: 'MOMO',
      zalopay: 'ZLP',
      atm_napas: `NAPAS-${selectedBank.code}`,
      vietqr: 'VIETQR',
    };
    const stamp = Date.now().toString().slice(-6);
    const rand = Math.floor(100 + Math.random() * 900);
    return `${prefixMap[methodId]}-${stamp}${rand}`;
  };

  const executeTransactionCompletion = (forcedScenario?: 'auto_success' | 'simulate_failure' | 'simulate_cancel', customFailureReason?: string) => {
    if (processingLockRef.current || isProcessing) return;
    if (session.status !== 'PENDING' || session.syncedToDorm) {
      setErrorMsg('Giao dịch này đã được xử lý trước đó, không thể xác nhận lại.');
      return;
    }

    processingLockRef.current = true;
    setIsProcessing(true);
    setErrorMsg(null);

    const sandboxConfig = loadGatewaySandboxConfig();
    const effectiveScenario = forcedScenario || sandboxConfig.scenario;

    window.setTimeout(() => {
      if (effectiveScenario === 'simulate_failure') {
        const failId = `FAIL-${Date.now().toString().slice(-6)}`;
        setIsProcessing(false);
        processingLockRef.current = false;
        onUpdateSession({
          ...session,
          phuongThucId: methodId,
          phuongThucLabel: buildDetailedMethodLabel(),
          status: 'FAILED',
          transactionId: failId,
          completedAt: nowString(),
          failureReason:
            customFailureReason ||
            sandboxConfig.failureReason ||
            GATEWAY_FAILURE_REASONS[0],
          syncedToDorm: false,
        });
        return;
      }

      if (effectiveScenario === 'simulate_cancel') {
        setIsProcessing(false);
        processingLockRef.current = false;
        onUpdateSession({
          ...session,
          phuongThucId: methodId,
          phuongThucLabel: buildDetailedMethodLabel(),
          status: 'CANCELLED',
          completedAt: nowString(),
          failureReason:
            'Giao dịch đã bị hủy bởi cổng thanh toán trong quá trình xử lý.',
          syncedToDorm: false,
        });
        return;
      }

      const transactionId = generateTransactionId();
      const detailedMethod = buildDetailedMethodLabel();
      const syncRes = onCompleteSuccess({
        session,
        detailedMethod,
        transactionId,
      });

      setIsProcessing(false);
      processingLockRef.current = false;

      if (!syncRes.success) {
        onUpdateSession({
          ...session,
          status: 'FAILED',
          transactionId,
          completedAt: nowString(),
          failureReason:
            syncRes.message ||
            'Không thể đồng bộ hóa đơn về hệ thống KTX (có thể hóa đơn đã được thanh toán trước đó).',
          syncedToDorm: false,
        });
        return;
      }

      onUpdateSession({
        ...session,
        phuongThucId: methodId,
        phuongThucLabel: detailedMethod,
        selectedBankCode: selectedBank.code,
        selectedBankName: selectedBank.shortName,
        status: 'SUCCESS',
        transactionId,
        receiptCode: syncRes.receiptCode,
        completedAt: syncRes.paidAt || nowString(),
        syncedToDorm: true,
      });
    }, 650);
  };

  // Realistic payment confirmation handler
  const handleConfirmPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (processingLockRef.current || isProcessing) return;
    if (session.status !== 'PENDING' || session.syncedToDorm) {
      setErrorMsg('Giao dịch này đã được xử lý trước đó.');
      return;
    }

    setErrorMsg(null);

    if (methodId === 'vietqr') {
      if (!vietQrConfirmed) {
        setErrorMsg(
          'Vui lòng xác nhận bạn đã hoàn tất quét mã VietQR để tiếp tục xử lý thanh toán.'
        );
        return;
      }
    } else {
      if (!otpInput.trim() || otpInput.trim().length < 6) {
        setErrorMsg('Vui lòng nhập đầy đủ mã OTP gồm 6 chữ số.');
        return;
      }
      if (otpInput.trim() !== generatedOtp) {
        setErrorMsg(
          'Mã OTP không chính xác. Vui lòng kiểm tra lại mã xác thực và nhập lại.'
        );
        return;
      }
    }

    executeTransactionCompletion();
  };

  const handleUserCancel = () => {
    if (processingLockRef.current || isProcessing) return;
    if (session.status !== 'PENDING' || session.syncedToDorm) {
      onReturnToPortal();
      return;
    }
    onUpdateSession({
      ...session,
      status: 'CANCELLED',
      completedAt: nowString(),
      failureReason: 'Người dùng đã hủy giao dịch trên cổng thanh toán.',
      syncedToDorm: false,
    });
  };

  const handleRetryPayment = () => {
    if (session.syncedToDorm || session.status === 'SUCCESS') return;
    setErrorMsg(null);
    setStep(1);
    setOtpInput('');
    setGeneratedOtp('');
    setVietQrConfirmed(false);
    onUpdateSession({
      ...session,
      status: 'PENDING',
      expiresAt: Date.now() + 15 * 60 * 1000,
      transactionId: undefined,
      failureReason: undefined,
      completedAt: undefined,
    });
  };

  const handleExitToDorm = () => {
    if (session.status === 'SUCCESS') {
      onReturnToPortal({
        type: 'success',
        message: session.isSyntheticTestOrder
          ? `Kiểm thử thành công ${formatVND(session.soTien)} qua ${session.phuongThucLabel} (Mã GD: ${session.transactionId || '—'}). Dữ liệu sinh viên thật không bị thay đổi.`
          : `Thanh toán thành công ${formatVND(session.soTien)} qua ${session.phuongThucLabel} (Mã GD: ${session.transactionId || '—'}${session.receiptCode ? ` · Biên nhận: ${session.receiptCode}` : ''}). Trạng thái hóa đơn đã được cập nhật thành "Đã thanh toán".`,
      });
    } else if (session.status === 'FAILED') {
      onReturnToPortal({
        type: 'error',
        message: `Giao dịch trên cổng thanh toán thất bại (${session.failureReason || 'Lỗi xử lý'}). Hóa đơn vẫn giữ nguyên trạng thái "Chưa thanh toán".`,
      });
    } else {
      onReturnToPortal({
        type: 'warning',
        message:
          'Giao dịch thanh toán đã bị hủy. Hóa đơn vẫn giữ nguyên trạng thái "Chưa thanh toán".',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6FB] text-slate-900 flex flex-col">
      {/* Standalone External Payment Gateway Header */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded bg-[#0F295E] text-white flex items-center justify-center font-bold text-sm">
              U
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-[#0F295E] whitespace-nowrap">
              UniPay Gateway
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="font-mono whitespace-nowrap">
              Đơn hàng: <strong className="text-slate-900">{session.orderCode}</strong>
            </span>
            {session.status === 'PENDING' && (
              <span className="inline-flex items-center gap-1 font-mono text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded whitespace-nowrap">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Hết hạn sau {minutesStr}:{secondsStr}
                </span>
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={
              session.status === 'PENDING' ? handleUserCancel : handleExitToDorm
            }
            className="px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              {session.status === 'PENDING'
                ? 'Hủy & Quay lại KTX'
                : 'Quay về hệ thống KTX'}
            </span>
          </button>
        </div>
      </header>

      {/* Academic Sandbox Disclaimer Bar */}
      <div className="bg-[#0F295E] text-blue-50 px-4 sm:px-8 py-2 text-xs">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-blue-200 shrink-0" />
            <span>
              Cổng thanh toán điện tử mô phỏng (Sandbox phục vụ bài tập lớn) — Không kết nối ngân hàng thật và không phát sinh giao dịch tiền thật.
            </span>
          </div>
          <span className="font-mono text-[11px] text-blue-200">
            Phiên: {session.sessionId}
          </span>
        </div>
      </div>

      {/* Main Standalone Gateway Workspace */}
      <main className="flex-1 px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Admin / Developer Test Mode Controls — NEVER rendered for Students */}
          {isAdminTest && session.status === 'PENDING' && (
            <div className="bg-slate-900 text-slate-100 border border-slate-700 rounded-lg p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold flex items-center gap-2 text-amber-300">
                  <FlaskConical className="w-4 h-4" />
                  <span>
                    Chế độ kiểm thử dành cho Quản trị viên / Nhà phát triển (Không hiển thị cho sinh viên)
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {session.isSyntheticTestOrder ? 'Đơn hàng mẫu Sandbox' : 'Hóa đơn KTX thực tế'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-5">
                  <label className="block text-[11px] text-slate-300 mb-1">
                    Lý do lỗi khi kiểm thử kịch bản thất bại:
                  </label>
                  <select
                    disabled={isProcessing}
                    value={adminFailureReason}
                    onChange={(e) => setAdminFailureReason(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-xs text-white"
                  >
                    {GATEWAY_FAILURE_REASONS.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-7 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => executeTransactionCompletion('auto_success')}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Kích hoạt Thành công</span>
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() =>
                      executeTransactionCompletion('simulate_failure', adminFailureReason)
                    }
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded inline-flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Kích hoạt Thất bại</span>
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => executeTransactionCompletion('simulate_cancel')}
                    className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded inline-flex items-center gap-1.5"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Kích hoạt Hủy giao dịch</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Invoice & Transaction Information */}
            <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <h2 className="text-sm font-bold text-[#0F295E]">
                  Thông tin đơn hàng & Hóa đơn KTX
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đơn vị thụ hưởng: Ban Quản lý Ký túc xá Sinh viên
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Mã sinh viên:</span>
                  <strong className="font-mono text-slate-900">{session.maSV}</strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Họ tên sinh viên:</span>
                  <strong className="text-slate-900">{session.tenSinhVien}</strong>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-slate-500 shrink-0">Mã hóa đơn:</span>
                  <strong className="font-mono text-right text-[#0F295E] break-all">
                    {session.maHoaDons.join(', ')}
                  </strong>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-slate-500 shrink-0">Phương thức:</span>
                  <strong className="text-right text-slate-900">
                    {buildDetailedMethodLabel()}
                  </strong>
                </div>
                <div className="pt-1">
                  <span className="text-slate-500 block mb-1">Nội dung thanh toán:</span>
                  <div className="bg-slate-50 border border-slate-200 rounded px-3 py-2 font-mono text-[11px] text-slate-800 break-all">
                    {session.noiDungThanhToan}
                  </div>
                </div>
              </div>

              {/* Itemized Invoices */}
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Chi tiết hóa đơn ({session.invoices.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded bg-slate-50/50">
                  {session.invoices.map((inv) => (
                    <div key={inv.maHoaDon} className="p-2.5 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#0F295E]">
                          {inv.maHoaDon}
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          {formatVND(inv.soTien)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {inv.loaiHoaDon} · {inv.kyThanhToan}
                        {inv.maPhong ? ` · Phòng ${inv.maPhong}` : ''} · Hạn{' '}
                        {formatDateVN(inv.hanNop)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Grand Total */}
              <div className="border-t border-slate-200 pt-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">
                  Tổng tiền thanh toán
                </span>
                <span className="text-xl font-bold font-mono text-[#0F295E]">
                  {formatVND(session.soTien)}
                </span>
              </div>
            </aside>

            {/* Right Column: Realistic Checkout Flow OR Outcome Screen */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
              {/* OUTCOME 1: SUCCESS */}
              {session.status === 'SUCCESS' && (
                <div className="space-y-5">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h1 className="text-base font-bold text-emerald-950">
                        Thanh toán thành công
                      </h1>
                      <p className="text-xs text-emerald-800 mt-1">
                        {session.isSyntheticTestOrder
                          ? 'Giao dịch kiểm thử đã hoàn tất thành công trên cổng thanh toán mô phỏng.'
                          : 'Giao dịch đã hoàn tất và được đồng bộ về Hệ thống Quản lý KTX. Hóa đơn của bạn đã cập nhật trạng thái Đã thanh toán.'}
                      </p>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Mã giao dịch:</span>
                      <strong className="font-mono text-[#0F295E]">
                        {session.transactionId}
                      </strong>
                    </div>
                    {session.receiptCode && (
                      <div className="px-4 py-2.5 flex justify-between gap-2">
                        <span className="text-slate-500">Số biên nhận KTX:</span>
                        <strong className="font-mono text-slate-900">
                          {session.receiptCode}
                        </strong>
                      </div>
                    )}
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Thời gian thanh toán:</span>
                      <strong className="font-mono text-slate-900">
                        {session.completedAt}
                      </strong>
                    </div>
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Phương thức thanh toán:</span>
                      <strong className="text-slate-900">{session.phuongThucLabel}</strong>
                    </div>
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Mã hóa đơn:</span>
                      <strong className="font-mono text-slate-900">
                        {session.maHoaDons.join(', ')}
                      </strong>
                    </div>
                    <div className="px-4 py-3 flex justify-between gap-2 bg-slate-50">
                      <span className="font-semibold text-slate-700">
                        Số tiền đã thanh toán:
                      </span>
                      <strong className="font-mono text-base text-emerald-700">
                        {formatVND(session.soTien)}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={handleExitToDorm}
                      className="px-5 py-2.5 bg-[#0F295E] hover:bg-[#0A1D44] text-white text-xs sm:text-sm font-semibold rounded inline-flex items-center gap-2"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Quay về hệ thống KTX</span>
                    </button>
                  </div>
                </div>
              )}

              {/* OUTCOME 2: FAILED (Shown only when failure actually happens) */}
              {session.status === 'FAILED' && (
                <div className="space-y-5">
                  <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 flex items-start gap-3">
                    <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <h1 className="text-base font-bold text-rose-950">
                        Thanh toán thất bại
                      </h1>
                      <p className="text-xs text-rose-800 mt-1">
                        Giao dịch không thành công. Hóa đơn trong hệ thống KTX vẫn giữ nguyên trạng thái <strong>Chưa thanh toán</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Mã tham chiếu giao dịch:</span>
                      <strong className="font-mono text-rose-700">
                        {session.transactionId || '—'}
                      </strong>
                    </div>
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Thời gian xử lý:</span>
                      <strong className="font-mono text-slate-900">
                        {session.completedAt || nowString()}
                      </strong>
                    </div>
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Chi tiết lỗi:</span>
                      <strong className="text-right text-rose-800">
                        {session.failureReason}
                      </strong>
                    </div>
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Trạng thái hóa đơn KTX:</span>
                      <strong className="text-amber-800">Chưa thanh toán</strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={handleExitToDorm}
                      className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded"
                    >
                      Quay về hệ thống KTX
                    </button>
                    <button
                      type="button"
                      onClick={handleRetryPayment}
                      className="px-5 py-2 bg-[#0F295E] hover:bg-[#0A1D44] text-white text-xs font-semibold rounded inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Thử thanh toán lại</span>
                    </button>
                  </div>
                </div>
              )}

              {/* OUTCOME 3: CANCELLED (Shown only when user or gateway cancels) */}
              {session.status === 'CANCELLED' && (
                <div className="space-y-5">
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                    <Ban className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <h1 className="text-base font-bold text-amber-950">
                        Giao dịch đã bị hủy
                      </h1>
                      <p className="text-xs text-amber-900 mt-1">
                        Giao dịch thanh toán chưa hoàn tất và đã bị hủy. Hóa đơn trong hệ thống KTX vẫn giữ nguyên trạng thái <strong>Chưa thanh toán</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Mã phiên giao dịch:</span>
                      <strong className="font-mono text-slate-900">
                        {session.sessionId}
                      </strong>
                    </div>
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Thời gian hủy:</span>
                      <strong className="font-mono text-slate-900">
                        {session.completedAt || nowString()}
                      </strong>
                    </div>
                    <div className="px-4 py-2.5 flex justify-between gap-2">
                      <span className="text-slate-500">Trạng thái hóa đơn KTX:</span>
                      <strong className="text-amber-800">Chưa thanh toán</strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={handleExitToDorm}
                      className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded"
                    >
                      Quay về hệ thống KTX
                    </button>
                    <button
                      type="button"
                      onClick={handleRetryPayment}
                      className="px-5 py-2 bg-[#0F295E] hover:bg-[#0A1D44] text-white text-xs font-semibold rounded inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Thanh toán lại</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ACTIVE REALISTIC CHECKOUT FLOW (PENDING) */}
              {session.status === 'PENDING' && (
                <>
                  {/* Method Switcher */}
                  <div className="space-y-2 border-b border-slate-200 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h1 className="text-sm font-bold text-[#0F295E]">
                        0{step}.{' '}
                        {step === 1
                          ? 'Chọn & nhập thông tin thanh toán'
                          : methodId === 'vietqr'
                          ? 'Xác nhận chuyển khoản VietQR'
                          : 'Xác thực OTP & Hoàn tất thanh toán'}
                      </h1>
                      <span className="text-xs text-slate-500">Bước {step} / 2</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
                      {GATEWAY_METHODS.map((m) => {
                        const active = methodId === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={isProcessing}
                            onClick={() => handleSwitchMethod(m.id)}
                            className={`px-2.5 py-2 rounded border text-left transition-colors ${
                              active
                                ? 'border-[#0F295E] bg-blue-50 text-[#0F295E] ring-1 ring-[#0F295E]'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              {m.id === 'mobile_banking' && (
                                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                              )}
                              {(m.id === 'momo' || m.id === 'zalopay') && (
                                <Wallet className="w-3.5 h-3.5 shrink-0" />
                              )}
                              {m.id === 'atm_napas' && (
                                <CreditCard className="w-3.5 h-3.5 shrink-0" />
                              )}
                              {m.id === 'vietqr' && (
                                <QrCode className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span className="text-[11px] font-semibold truncate">
                                {m.badgeLabel}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded px-3.5 py-2.5 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* STEP 1: Method-Specific Details */}
                  {step === 1 && (
                    <form onSubmit={handleContinueToVerification} className="space-y-4 text-xs">
                      {methodId === 'mobile_banking' && (
                        <>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="font-semibold text-slate-700">
                                Chọn ngân hàng Mobile Banking{' '}
                                <span className="text-rose-600">*</span>
                              </label>
                              <span className="text-[11px] text-slate-500">
                                Đang chọn:{' '}
                                <strong className="text-[#0F295E]">
                                  {selectedBank.shortName}
                                </strong>
                              </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                              {SUPPORTED_BANKS.map((b) => {
                                const active = selectedBankCode === b.code;
                                return (
                                  <button
                                    key={b.code}
                                    type="button"
                                    onClick={() => setSelectedBankCode(b.code)}
                                    className={`p-2 rounded border text-left transition-colors ${
                                      active
                                        ? 'border-[#0F295E] bg-blue-50 ring-1 ring-[#0F295E]'
                                        : 'border-slate-200 bg-white hover:bg-slate-50'
                                    }`}
                                  >
                                    <div className="font-bold text-[#0F295E]">
                                      {b.shortName}
                                    </div>
                                    <div className="text-[10px] text-slate-500 truncate">
                                      {b.mobileApp}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="font-semibold text-slate-700">
                                Số tài khoản / SĐT đăng nhập {selectedBank.mobileApp}{' '}
                                <span className="text-rose-600">*</span>
                              </label>
                              <button
                                type="button"
                                onClick={handleFillSampleInput}
                                className="text-[11px] font-semibold text-[#0F295E] hover:underline"
                              >
                                Điền dữ liệu mẫu
                              </button>
                            </div>
                            <input
                              type="text"
                              value={mobileAccount}
                              onChange={(e) => setMobileAccount(e.target.value)}
                              placeholder="VD: 0912345678 hoặc 1018899001"
                              className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs"
                            />
                          </div>
                        </>
                      )}

                      {methodId === 'momo' && (
                        <div className="space-y-3">
                          <div className="bg-pink-50 border border-pink-200 rounded-lg p-3.5 flex items-center justify-between gap-3">
                            <div>
                              <div className="font-bold text-pink-900">
                                Ví điện tử MoMo
                              </div>
                              <div className="text-[11px] text-pink-800 mt-0.5">
                                Nhập số điện thoại đăng ký ví MoMo để nhận mã OTP xác nhận thanh toán.
                              </div>
                            </div>
                            <Wallet className="w-6 h-6 text-pink-700 shrink-0" />
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="font-semibold text-slate-700">
                                Số điện thoại Ví MoMo <span className="text-rose-600">*</span>
                              </label>
                              <button
                                type="button"
                                onClick={handleFillSampleInput}
                                className="text-[11px] font-semibold text-[#0F295E] hover:underline"
                              >
                                Điền SĐT mẫu
                              </button>
                            </div>
                            <input
                              type="tel"
                              value={momoPhone}
                              onChange={(e) => setMomoPhone(e.target.value)}
                              placeholder="VD: 0912345678"
                              className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {methodId === 'zalopay' && (
                        <div className="space-y-3">
                          <div className="bg-sky-50 border border-sky-200 rounded-lg p-3.5 flex items-center justify-between gap-3">
                            <div>
                              <div className="font-bold text-sky-900">
                                Ví điện tử ZaloPay
                              </div>
                              <div className="text-[11px] text-sky-800 mt-0.5">
                                Nhập số điện thoại liên kết ZaloPay để nhận mã OTP xác nhận thanh toán.
                              </div>
                            </div>
                            <Wallet className="w-6 h-6 text-sky-700 shrink-0" />
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="font-semibold text-slate-700">
                                Số điện thoại Ví ZaloPay{' '}
                                <span className="text-rose-600">*</span>
                              </label>
                              <button
                                type="button"
                                onClick={handleFillSampleInput}
                                className="text-[11px] font-semibold text-[#0F295E] hover:underline"
                              >
                                Điền SĐT mẫu
                              </button>
                            </div>
                            <input
                              type="tel"
                              value={zaloPayPhone}
                              onChange={(e) => setZaloPayPhone(e.target.value)}
                              placeholder="VD: 0912345678"
                              className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {methodId === 'atm_napas' && (
                        <>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="font-semibold text-slate-700">
                                Chọn ngân hàng phát hành thẻ ATM NAPAS{' '}
                                <span className="text-rose-600">*</span>
                              </label>
                              <span className="text-[11px] text-slate-500">
                                Đang chọn:{' '}
                                <strong className="text-[#0F295E]">
                                  {selectedBank.shortName}
                                </strong>
                              </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                              {SUPPORTED_BANKS.map((b) => {
                                const active = selectedBankCode === b.code;
                                return (
                                  <button
                                    key={b.code}
                                    type="button"
                                    onClick={() => setSelectedBankCode(b.code)}
                                    className={`p-2 rounded border text-left transition-colors ${
                                      active
                                        ? 'border-[#0F295E] bg-blue-50 ring-1 ring-[#0F295E]'
                                        : 'border-slate-200 bg-white hover:bg-slate-50'
                                    }`}
                                  >
                                    <div className="font-bold text-[#0F295E]">
                                      {b.shortName}
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-mono">
                                      NAPAS · {b.code}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="sm:col-span-2">
                              <div className="flex items-center justify-between mb-1">
                                <label className="font-semibold text-slate-700">
                                  Số thẻ ATM nội địa (12–19 chữ số){' '}
                                  <span className="text-rose-600">*</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={handleFillSampleInput}
                                  className="text-[11px] font-semibold text-[#0F295E] hover:underline"
                                >
                                  Điền thông tin thẻ mẫu
                                </button>
                              </div>
                              <input
                                type="text"
                                value={atmCardNumber}
                                onChange={(e) => setAtmCardNumber(e.target.value)}
                                placeholder="9704 1500 1234 5678"
                                className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                Tên chủ thẻ (không dấu){' '}
                                <span className="text-rose-600">*</span>
                              </label>
                              <input
                                type="text"
                                value={atmHolderName}
                                onChange={(e) =>
                                  setAtmHolderName(e.target.value.toUpperCase())
                                }
                                placeholder="BUI DUC NAM"
                                className="w-full px-3 py-2 border border-slate-300 rounded text-xs uppercase"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                Ngày phát hành (MM/YY){' '}
                                <span className="text-rose-600">*</span>
                              </label>
                              <input
                                type="text"
                                maxLength={5}
                                value={atmIssueDate}
                                onChange={(e) => setAtmIssueDate(e.target.value)}
                                placeholder="08/23"
                                className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs"
                              />
                            </div>
                          </div>
                        </>
                      )}

                      {methodId === 'vietqr' && (
                        <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                          <div className="sm:col-span-5 text-center space-y-1.5">
                            <div className="text-[11px] font-bold text-[#0F295E]">
                              VietQR · NAPAS 24/7
                            </div>
                            <VietQrSvg
                              payload={`VIETQR|${KTX_RECEIVING_ACCOUNT.accountNumber}|${session.soTien}|${session.noiDungThanhToan}`}
                            />
                            <div className="text-[11px] text-slate-600">
                              Quét mã bằng ứng dụng Ngân hàng
                            </div>
                          </div>

                          <div className="sm:col-span-7 space-y-2 text-xs">
                            <div>
                              <span className="text-slate-500 block text-[11px]">
                                Ngân hàng thụ hưởng:
                              </span>
                              <strong className="text-slate-900">
                                {KTX_RECEIVING_ACCOUNT.bankName}
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[11px]">
                                Chủ tài khoản:
                              </span>
                              <strong className="text-slate-900">
                                {KTX_RECEIVING_ACCOUNT.accountHolder}
                              </strong>
                            </div>
                            <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded px-2.5 py-1.5">
                              <div>
                                <span className="text-slate-500 block text-[10px]">
                                  Số tài khoản:
                                </span>
                                <strong className="font-mono text-[#0F295E]">
                                  {KTX_RECEIVING_ACCOUNT.accountNumber}
                                </strong>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    'gw_stk',
                                    KTX_RECEIVING_ACCOUNT.accountNumber
                                  )
                                }
                                className="px-2 py-1 border border-slate-200 rounded text-[11px] inline-flex items-center gap-1"
                              >
                                {copiedKey === 'gw_stk' ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                <span>
                                  {copiedKey === 'gw_stk' ? 'Đã chép' : 'Chép'}
                                </span>
                              </button>
                            </div>
                            <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded px-2.5 py-1.5">
                              <div>
                                <span className="text-slate-500 block text-[10px]">
                                  Số tiền thanh toán:
                                </span>
                                <strong className="font-mono text-rose-700 text-sm">
                                  {formatVND(session.soTien)}
                                </strong>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy('gw_amt', String(session.soTien))
                                }
                                className="px-2 py-1 border border-slate-200 rounded text-[11px] inline-flex items-center gap-1"
                              >
                                {copiedKey === 'gw_amt' ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                <span>
                                  {copiedKey === 'gw_amt' ? 'Đã chép' : 'Chép'}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={handleUserCancel}
                          className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold rounded"
                        >
                          Hủy thanh toán
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 bg-[#0F295E] hover:bg-[#0A1D44] text-white font-semibold rounded inline-flex items-center gap-1.5"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>
                            {methodId === 'vietqr'
                              ? 'Tôi đã quét mã QR — Tiếp tục'
                              : 'Tiếp tục & Nhận mã OTP'}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* STEP 2: Realistic OTP / QR Confirmation & Single Primary Button */}
                  {step === 2 && (
                    <form onSubmit={handleConfirmPaymentSubmit} className="space-y-4 text-xs">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Phương thức thanh toán:</span>
                          <strong className="text-[#0F295E]">
                            {buildDetailedMethodLabel()}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Số tiền giao dịch:</span>
                          <strong className="font-mono text-sm text-[#0F295E]">
                            {formatVND(session.soTien)}
                          </strong>
                        </div>
                      </div>

                      {methodId !== 'vietqr' ? (
                        <div className="space-y-3">
                          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 text-emerald-950 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-bold flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                                <span>Mã OTP xác thực giao dịch (SMS / SmartOTP)</span>
                              </div>
                              <button
                                type="button"
                                disabled={isProcessing}
                                onClick={generateFreshOtp}
                                className="text-[11px] font-semibold text-[#0F295E] hover:underline inline-flex items-center gap-1"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Gửi lại mã OTP</span>
                              </button>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span>
                                Mã OTP gồm 6 chữ số của giao dịch này:{' '}
                                <strong className="inline-block px-2 py-0.5 bg-white border border-emerald-300 rounded font-mono text-sm tracking-widest text-[#0F295E]">
                                  {generatedOtp}
                                </strong>
                              </span>
                              <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => {
                                  setOtpInput(generatedOtp);
                                  setErrorMsg(null);
                                }}
                                className="text-[11px] font-semibold text-[#0F295E] hover:underline"
                              >
                                Điền nhanh OTP
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              Nhập mã OTP 6 chữ số <span className="text-rose-600">*</span>
                            </label>
                            <input
                              type="text"
                              maxLength={6}
                              disabled={isProcessing}
                              value={otpInput}
                              onChange={(e) => {
                                setOtpInput(e.target.value.replace(/\D/g, ''));
                                if (errorMsg) setErrorMsg(null);
                              }}
                              placeholder="••••••"
                              className="w-full px-4 py-2.5 border border-slate-300 rounded font-mono text-center text-lg tracking-[0.4em] font-bold"
                              autoFocus
                            />
                          </div>
                        </div>
                      ) : (
                        <label className="flex items-start gap-2.5 bg-blue-50 border border-blue-200 rounded-lg p-3.5 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={isProcessing}
                            checked={vietQrConfirmed}
                            onChange={(e) => {
                              setVietQrConfirmed(e.target.checked);
                              if (errorMsg) setErrorMsg(null);
                            }}
                            className="mt-0.5"
                          />
                          <span className="text-slate-800 leading-relaxed">
                            Tôi xác nhận đã hoàn tất chuyển khoản bằng mã <strong>VietQR</strong> cho hóa đơn{' '}
                            <strong className="font-mono">{session.maHoaDons.join(', ')}</strong> với số tiền{' '}
                            <strong className="font-mono">{formatVND(session.soTien)}</strong>.
                          </span>
                        </label>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => {
                              setStep(1);
                              setErrorMsg(null);
                            }}
                            className="px-3.5 py-2 border border-slate-300 rounded text-slate-700 font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Quay lại</span>
                          </button>
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={handleUserCancel}
                            className="px-3.5 py-2 text-slate-600 hover:text-rose-700 font-semibold"
                          >
                            Hủy giao dịch
                          </button>
                        </div>

                        <button
                          type="submit"
                          disabled={isProcessing}
                          className="px-5 py-2.5 bg-[#0F295E] hover:bg-[#0A1D44] disabled:bg-[#0F295E]/70 text-white text-xs sm:text-sm font-semibold rounded inline-flex items-center gap-2"
                        >
                          {isProcessing ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Đang xử lý giao dịch...</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                Xác nhận thanh toán {formatVND(session.soTien)}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

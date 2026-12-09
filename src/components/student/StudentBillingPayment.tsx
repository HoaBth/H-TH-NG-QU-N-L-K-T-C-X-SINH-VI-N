import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Printer,
  QrCode,
  CheckCircle2,
  X,
  Upload,
  Copy,
  Check,
  ShieldCheck,
  FileImage,
  ArrowLeft,
  Clock,
  AlertCircle,
  Building2,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDorm } from '../../context/DormContext';
import { HoaDon, TepDinhKem } from '../../types';
import {
  AlertBanner,
  FeedbackBanner,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import {
  AttachmentPreviewData,
  AttachmentPreviewModal,
} from '../common/AttachmentPreviewModal';
import { VietQrSvg } from '../common/VietQrSvg';
import { formatDateVN, formatVND, getStudentCode } from '../../utils/format';
import {
  ACTIVE_PAYMENT_METHODS,
  DEFAULT_PAYMENT_METHOD_LABEL,
  PaymentMethodConfig,
  SUPPORTED_BANKS,
  getPaymentMethodByLabel,
} from '../../utils/paymentMethods';
import {
  GatewayReturnFeedback,
  KTX_RECEIVING_ACCOUNT,
  SimulatedGatewaySession,
  buildGatewaySession,
  normalizeGatewayMethodId,
} from '../../utils/simulatedGateway';

const BANK_INFO = KTX_RECEIVING_ACCOUNT;

interface StudentBillingPaymentProps {
  onStartPaymentGateway?: (session: SimulatedGatewaySession) => void;
  externalBanner?: GatewayReturnFeedback | null;
  onClearExternalBanner?: () => void;
}

export const StudentBillingPayment: React.FC<StudentBillingPaymentProps> = ({
  onStartPaymentGateway,
  externalBanner,
  onClearExternalBanner,
}) => {
  const { currentUser } = useAuth();
  const { hoaDons, payInvoices, submitTransferProof, submitDirectCounterPayment } =
    useDorm();

  const maSV = getStudentCode(currentUser);
  const myBills = hoaDons.filter((h) => h.maSV === maSV);
  const unpaidBills = myBills.filter((h) => h.trangThai === 'Chưa thanh toán');
  const pendingVerifyBills = myBills.filter((h) => h.trangThai === 'Chờ đối soát');

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    unpaidBills.map((b) => b.maHoaDon)
  );
  const [paymentMethod, setPaymentMethod] = useState(DEFAULT_PAYMENT_METHOD_LABEL);
  const [isGatewayOpen, setIsGatewayOpen] = useState(false);
  const [receiptBill, setReceiptBill] = useState<HoaDon | null>(null);
  const [attachmentPreview, setAttachmentPreview] =
    useState<AttachmentPreviewData | null>(null);
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  // 5. VietQR proof states
  const [maGiaoDich, setMaGiaoDich] = useState('');
  const [receiptFile, setReceiptFile] = useState<TepDinhKem | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // 1-4. OTP Gateway states (Mobile Banking, MoMo, ZaloPay, ATM NAPAS)
  const [gatewayStep, setGatewayStep] = useState<1 | 2>(1);
  const [mobileBank, setMobileBank] = useState('Vietcombank');
  const [mobileAccount, setMobileAccount] = useState('');
  const [momoPhone, setMomoPhone] = useState('');
  const [zaloPayPhone, setZaloPayPhone] = useState('');
  const [atmBank, setAtmBank] = useState('Vietcombank');
  const [atmCardNumber, setAtmCardNumber] = useState('');
  const [atmHolderName, setAtmHolderName] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');

  // 6. Direct payment at KTX counter states
  const [directPayType, setDirectPayType] = useState<'Tiền mặt' | 'Quẹt thẻ POS tại quầy'>('Tiền mặt');

  const [modalError, setModalError] = useState<string | null>(null);

  const selectedMethodCfg =
    getPaymentMethodByLabel(paymentMethod) || ACTIVE_PAYMENT_METHODS[0];
  const selectedBills = unpaidBills.filter((b) => selectedIds.includes(b.maHoaDon));
  const selectedTotal = selectedBills.reduce((s, b) => s + b.tongTien, 0);
  const transferContent = `KTX ${maSV} ${selectedBills.map((b) => b.maHoaDon).join(' ')}`.trim();

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1600);
  };

  useEffect(() => {
    if (externalBanner) {
      setBanner({
        type: externalBanner.type,
        message: externalBanner.message,
      });
    }
  }, [externalBanner]);

  useEffect(() => {
    const unpaidSet = new Set(unpaidBills.map((b) => b.maHoaDon));
    setSelectedIds((prev) => prev.filter((id) => unpaidSet.has(id)));
  }, [hoaDons]);

  const resetModalStates = () => {
    setMaGiaoDich('');
    setReceiptFile(null);
    setGatewayStep(1);
    setMobileAccount('');
    setMomoPhone('');
    setZaloPayPhone('');
    setAtmCardNumber('');
    setAtmHolderName('');
    setGeneratedOtp('');
    setOtpInput('');
    setDirectPayType('Tiền mặt');
    setModalError(null);
  };

  const handleOpenGateway = (
    targetBills?: HoaDon[],
    options?: {
      forceManualProofModal?: boolean;
      overrideMethod?: PaymentMethodConfig;
    }
  ) => {
    setBanner(null);
    onClearExternalBanner?.();

    const candidateBills = (targetBills || selectedBills).filter(
      (b) => b.trangThai === 'Chưa thanh toán'
    );
    if (candidateBills.length === 0) {
      setBanner({
        type: 'warning',
        message: 'Vui lòng đánh dấu ít nhất một hóa đơn chưa thanh toán để tiếp tục.',
      });
      return;
    }

    const effectiveMethod = options?.overrideMethod || selectedMethodCfg;

    if (
      effectiveMethod.id === 'direct_cash' ||
      options?.forceManualProofModal
    ) {
      resetModalStates();
      setIsGatewayOpen(true);
      return;
    }

    if (onStartPaymentGateway) {
      const bankName =
        effectiveMethod.id === 'mobile_banking'
          ? mobileBank
          : effectiveMethod.id === 'atm_napas'
          ? atmBank
          : undefined;
      const bankObj = bankName
        ? SUPPORTED_BANKS.find((b) => b.shortName === bankName)
        : undefined;

      const session = buildGatewaySession({
        bills: candidateBills,
        maSV,
        tenSinhVien: currentUser?.hoTenHienThi || maSV,
        phuongThucId: normalizeGatewayMethodId(effectiveMethod.id),
        phuongThucLabel: effectiveMethod.label,
        selectedBankCode: bankObj?.code,
        selectedBankName: bankObj?.shortName,
      });
      onStartPaymentGateway(session);
      return;
    }

    resetModalStates();
    setIsGatewayOpen(true);
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setModalError('Tệp biên lai vượt quá 5MB. Vui lòng chọn ảnh/PDF dung lượng nhỏ hơn.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setReceiptFile({
        tenFile: file.name,
        loaiFile: file.type || 'image/png',
        kichThuocKB: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
      });
      setModalError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitVietQrProof = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (maGiaoDich.trim().length < 4) {
      setModalError(
        'Vui lòng nhập Mã giao dịch ngân hàng (tối thiểu 4 ký tự) hiển thị trên biên lai chuyển khoản trước khi gửi.'
      );
      return;
    }
    if (!receiptFile) {
      setModalError(
        'Vui lòng tải lên ảnh chụp màn hình hoặc biên lai chuyển khoản thành công để Kế toán KTX đối soát.'
      );
      return;
    }
    const res = submitTransferProof({
      maHoaDons: selectedBills.map((b) => b.maHoaDon),
      phuongThuc: selectedMethodCfg.label,
      maGiaoDich,
      anhChuyenKhoan: receiptFile,
    });
    if (!res.success) {
      setModalError(res.message || 'Không thể gửi chứng từ đối soát.');
      return;
    }
    setIsGatewayOpen(false);
    setSelectedIds([]);
    setBanner({
      type: 'success',
      message: res.message || '',
    });
  };

  const handleSubmitDirectCounter = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const res = submitDirectCounterPayment({
      maHoaDons: selectedBills.map((b) => b.maHoaDon),
      ghiChu: directPayType,
    });
    if (!res.success) {
      setModalError(res.message || 'Không thể đăng ký nộp tiền tại quầy.');
      return;
    }
    setIsGatewayOpen(false);
    setSelectedIds([]);
    setBanner({
      type: 'success',
      message: res.message || '',
    });
  };

  const handleRequestGatewayOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (selectedMethodCfg.id === 'mobile_banking') {
      const cleanAccount = mobileAccount.trim();
      if (cleanAccount.length < 6) {
        setModalError(
          `Vui lòng nhập Số điện thoại hoặc Số tài khoản Mobile Banking ${mobileBank} (tối thiểu 6 ký tự).`
        );
        return;
      }
    } else if (selectedMethodCfg.id === 'momo') {
      const cleanPhone = momoPhone.replace(/\s+/g, '');
      if (!/^0\d{9}$/.test(cleanPhone)) {
        setModalError(
          'Vui lòng nhập đúng số điện thoại đăng ký Ví điện tử MoMo (10 chữ số, bắt đầu bằng 0).'
        );
        return;
      }
    } else if (selectedMethodCfg.id === 'zalopay') {
      const cleanPhone = zaloPayPhone.replace(/\s+/g, '');
      if (!/^0\d{9}$/.test(cleanPhone)) {
        setModalError(
          'Vui lòng nhập đúng số điện thoại đăng ký Ví điện tử ZaloPay (10 chữ số, bắt đầu bằng 0).'
        );
        return;
      }
    } else if (selectedMethodCfg.id === 'atm_napas') {
      const cleanCard = atmCardNumber.replace(/\s+/g, '');
      if (!/^\d{12,19}$/.test(cleanCard)) {
        setModalError('Số thẻ ATM nội địa NAPAS phải gồm 12–19 chữ số.');
        return;
      }
      if (atmHolderName.trim().length < 4) {
        setModalError('Vui lòng nhập đầy đủ Tên chủ thẻ in trên thẻ ATM.');
        return;
      }
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(otp);
    setOtpInput('');
    setGatewayStep(2);
  };

  const handleVerifyOtpAndPay = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!otpInput.trim() || otpInput.trim() !== generatedOtp) {
      setModalError(
        'Mã OTP xác thực không chính xác. Giao dịch chưa được thực hiện — vui lòng kiểm tra lại mã 6 chữ số.'
      );
      return;
    }

    let refCode = '';
    let detailedMethod = selectedMethodCfg.label;

    if (selectedMethodCfg.id === 'mobile_banking') {
      refCode = `MBANK-${Date.now().toString().slice(-6)}`;
      detailedMethod = `${selectedMethodCfg.label} (${mobileBank})`;
    } else if (selectedMethodCfg.id === 'momo') {
      refCode = `MOMO-${Date.now().toString().slice(-6)}`;
    } else if (selectedMethodCfg.id === 'zalopay') {
      refCode = `ZLP-${Date.now().toString().slice(-6)}`;
    } else {
      refCode = `NAPAS-${Date.now().toString().slice(-6)}`;
      detailedMethod = `${selectedMethodCfg.label} (${atmBank})`;
    }

    const res = payInvoices(
      selectedBills.map((b) => b.maHoaDon),
      detailedMethod,
      refCode
    );
    if (!res.success) {
      setModalError(res.message || 'Giao dịch thất bại.');
      return;
    }
    setIsGatewayOpen(false);
    setSelectedIds([]);
    setBanner({
      type: 'success',
      message: res.message || '',
    });
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Hóa đơn & Thanh toán phí KTX trực tuyến"
        subtitle="Hỗ trợ 6 phương thức đã tích hợp: Mobile Banking, MoMo, ZaloPay, ATM NAPAS, VietQR và Thanh toán trực tiếp tại KTX"
      />

      <AlertBanner
        banner={banner}
        onClose={() => {
          setBanner(null);
          onClearExternalBanner?.();
        }}
      />

      {pendingVerifyBills.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-lg px-4 py-3 text-xs flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Bạn có {pendingVerifyBills.length} hóa đơn đang ở trạng thái "Chờ đối soát".</strong>{' '}
            Yêu cầu chuyển khoản / nộp tiền tại quầy KTX đã được ghi nhận để Bộ phận Kế toán đối soát, xác nhận thu tiền và xuất biên nhận (không bị tính quá hạn trong thời gian chờ xác nhận).
          </div>
        </div>
      )}

      {/* Summary & Payment Method Selector */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="text-xs">
            <span className="text-slate-500 block">Đã chọn thanh toán:</span>
            <strong className="text-sm sm:text-base text-[#1B366B] font-tabular">
              {selectedBills.length} hóa đơn · {formatVND(selectedTotal)}
            </strong>
          </div>

          <button
            type="button"
            disabled={selectedBills.length === 0}
            onClick={() => handleOpenGateway()}
            className="px-5 py-2.5 bg-[#1B366B] hover:bg-[#142952] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded flex items-center gap-2 shrink-0"
          >
            <CreditCard className="w-4 h-4" />
            <span>
              {selectedMethodCfg.id === 'direct_cash'
                ? `Đăng ký nộp trực tiếp tại KTX (${formatVND(selectedTotal)})`
                : `Thanh toán ngay (${formatVND(selectedTotal)})`}
            </span>
          </button>
        </div>

        <div>
          <div className="text-xs font-semibold text-slate-700 mb-2">
            Chọn phương thức thanh toán (nhấn vào từng phương thức để xem chi tiết):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {ACTIVE_PAYMENT_METHODS.map((m, idx) => {
              const isSelected = selectedMethodCfg.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.label)}
                  className={`text-left p-3 rounded-lg border transition-colors flex items-start gap-2.5 ${
                    isSelected
                      ? 'border-[#1B366B] bg-[#EBF3FF]/80 ring-1 ring-[#1B366B]'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#1B366B] text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {m.id === 'mobile_banking' && <Smartphone className="w-4 h-4" />}
                    {(m.id === 'momo' || m.id === 'zalopay') && <Wallet className="w-4 h-4" />}
                    {m.id === 'atm_napas' && <CreditCard className="w-4 h-4" />}
                    {m.id === 'vietqr' && <QrCode className="w-4 h-4" />}
                    {m.id === 'direct_cash' && <Building2 className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#1B366B] leading-snug">
                      {idx + 1}. {m.label}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                      {m.id === 'direct_cash'
                        ? 'Sinh viên vui lòng đến trực tiếp KTX để nộp tiền'
                        : m.badgeLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Panel rendered immediately on clicking each method */}
        {selectedMethodCfg.id === 'mobile_banking' && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#1B366B]">
                Danh sách ngân hàng hỗ trợ Ngân hàng di động (Mobile Banking) — Chọn ngân hàng của bạn:
              </span>
              <span className="text-[11px] text-slate-600">
                Đang chọn: <strong className="text-[#1B366B]">{mobileBank}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {SUPPORTED_BANKS.map((b) => {
                const active = mobileBank === b.shortName;
                return (
                  <button
                    key={b.code}
                    type="button"
                    onClick={() => setMobileBank(b.shortName)}
                    className={`p-2 rounded border text-left transition-colors ${
                      active
                        ? 'border-[#1B366B] bg-[#EBF3FF] ring-1 ring-[#1B366B]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#1B366B]">{b.shortName}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {b.code}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">{b.mobileApp}</div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-[11px] text-slate-600">
                Chọn ngân hàng hỗ trợ Mobile Banking của bạn rồi nhấn tiếp tục để nhập tài khoản và xác thực SmartOTP.
              </span>
              <button
                type="button"
                disabled={selectedBills.length === 0}
                onClick={() => handleOpenGateway()}
                className="px-4 py-1.5 bg-[#1B366B] hover:bg-[#142952] disabled:bg-slate-300 text-white rounded font-semibold shrink-0"
              >
                Thanh toán qua {mobileBank}
              </button>
            </div>
          </div>
        )}

        {selectedMethodCfg.id === 'atm_napas' && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#1B366B]">
                Danh sách ngân hàng phát hành Thẻ ATM nội địa (NAPAS) — Chọn ngân hàng phát hành thẻ:
              </span>
              <span className="text-[11px] text-slate-600">
                Đang chọn: <strong className="text-[#1B366B]">{atmBank}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {SUPPORTED_BANKS.map((b) => {
                const active = atmBank === b.shortName;
                return (
                  <button
                    key={b.code}
                    type="button"
                    onClick={() => setAtmBank(b.shortName)}
                    className={`p-2 rounded border text-left transition-colors ${
                      active
                        ? 'border-[#1B366B] bg-[#EBF3FF] ring-1 ring-[#1B366B]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#1B366B]">{b.shortName}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-[#1B366B]">
                        NAPAS
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">{b.fullName}</div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-[11px] text-slate-600">
                Chọn ngân hàng phát hành thẻ ATM nội địa NAPAS của bạn rồi nhấn tiếp tục để chuyển sang cổng thanh toán mô phỏng.
              </span>
              <button
                type="button"
                disabled={selectedBills.length === 0}
                onClick={() => handleOpenGateway()}
                className="px-4 py-1.5 bg-[#1B366B] hover:bg-[#142952] disabled:bg-slate-300 text-white rounded font-semibold shrink-0"
              >
                Thanh toán thẻ NAPAS {atmBank}
              </button>
            </div>
          </div>
        )}

        {selectedMethodCfg.id === 'vietqr' && (
          <div className="bg-[#EBF3FF]/70 border border-blue-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-4 text-center space-y-1.5">
              <div className="text-[11px] font-bold text-[#0A2259] uppercase tracking-wider">
                Quét mã QR (VietQR · NAPAS 24/7)
              </div>
              <VietQrSvg
                payload={`VIETQR|${BANK_INFO.accountNumber}|${selectedTotal}|${transferContent || `KTX ${maSV}`}`}
              />
              <div className="text-[11px] text-slate-600">
                Mở ứng dụng Ngân hàng bất kỳ để quét mã QR thanh toán
              </div>
            </div>
            <div className="md:col-span-8 space-y-2 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 block text-[11px]">Ngân hàng thụ hưởng:</span>
                  <strong className="text-slate-900">{BANK_INFO.bankName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Chủ tài khoản:</span>
                  <strong className="text-slate-900">{BANK_INFO.accountHolder}</strong>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded px-2.5 py-1.5">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Số tài khoản:</span>
                    <strong className="font-mono text-[#1B366B]">{BANK_INFO.accountNumber}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('inline_stk', BANK_INFO.accountNumber)}
                    className="px-2 py-1 text-[11px] border border-slate-200 rounded hover:bg-slate-50 inline-flex items-center gap-1"
                  >
                    {copiedField === 'inline_stk' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedField === 'inline_stk' ? 'Đã chép' : 'Chép'}</span>
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded px-2.5 py-1.5">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Số tiền thanh toán:</span>
                    <strong className="font-mono text-rose-700 text-sm">{formatVND(selectedTotal)}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('inline_amount', String(selectedTotal))}
                    className="px-2 py-1 text-[11px] border border-slate-200 rounded hover:bg-slate-50 inline-flex items-center gap-1"
                  >
                    {copiedField === 'inline_amount' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedField === 'inline_amount' ? 'Đã chép' : 'Chép'}</span>
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded px-2.5 py-1.5">
                <div className="min-w-0">
                  <span className="text-slate-500 block text-[10px]">Nội dung chuyển khoản:</span>
                  <strong className="font-mono text-[#1B366B] break-all">
                    {transferContent || `KTX ${maSV}`}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('inline_memo', transferContent || `KTX ${maSV}`)}
                  className="px-2 py-1 text-[11px] border border-slate-200 rounded hover:bg-slate-50 inline-flex items-center gap-1 shrink-0"
                >
                  {copiedField === 'inline_memo' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedField === 'inline_memo' ? 'Đã chép' : 'Chép'}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-600">
                  {selectedBills.length === 0
                    ? 'Vui lòng đánh dấu ít nhất 1 hóa đơn ở bảng bên dưới để tạo đúng số tiền thanh toán.'
                    : 'Thanh toán qua Cổng VietQR mô phỏng hoặc tải ảnh biên lai chuyển khoản để Kế toán đối soát.'}
                </span>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={selectedBills.length === 0}
                    onClick={() =>
                      handleOpenGateway(undefined, { forceManualProofModal: true })
                    }
                    className="px-3 py-1.5 border border-[#1B366B] bg-white hover:bg-slate-50 disabled:border-slate-300 disabled:text-slate-400 text-[#1B366B] rounded text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải biên lai đối soát</span>
                  </button>
                  <button
                    type="button"
                    disabled={selectedBills.length === 0}
                    onClick={() => handleOpenGateway()}
                    className="px-3.5 py-1.5 bg-[#1B366B] hover:bg-[#142952] disabled:bg-slate-300 text-white rounded text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Thanh toán qua Cổng VietQR</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {(selectedMethodCfg.id === 'momo' || selectedMethodCfg.id === 'zalopay') && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong className="text-[#1B366B] block">{selectedMethodCfg.label}</strong>
              <span className="text-slate-600">{selectedMethodCfg.description}</span>
            </div>
            <button
              type="button"
              disabled={selectedBills.length === 0}
              onClick={() => handleOpenGateway()}
              className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] disabled:bg-slate-300 text-white rounded font-semibold shrink-0"
            >
              Thanh toán qua {selectedMethodCfg.badgeLabel}
            </button>
          </div>
        )}

        {selectedMethodCfg.id === 'direct_cash' && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 text-amber-950">
              <strong className="block text-sm">
                Thanh toán trực tiếp tại KTX — Sinh viên vui lòng đến trực tiếp KTX để nộp tiền
              </strong>
              <div>
                Địa điểm: Phòng Tài chính – Kế toán KTX (Tầng 1, Nhà Điều hành KTX) · Giờ làm việc: Thứ 2 – Thứ 6 (08:00–11:30 & 13:30–17:00).
              </div>
            </div>
            <button
              type="button"
              disabled={selectedBills.length === 0}
              onClick={() => handleOpenGateway()}
              className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] disabled:bg-slate-300 text-white rounded font-semibold shrink-0"
            >
              Đăng ký phiếu nộp tại KTX
            </button>
          </div>
        )}
      </div>

      {/* Bills Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3 w-8">Chọn</th>
              <th className="py-2.5 px-3 font-semibold">Mã hóa đơn</th>
              <th className="py-2.5 px-3 font-semibold">Kỳ / Phòng</th>
              <th className="py-2.5 px-3 font-semibold">Chi tiết khoản thu</th>
              <th className="py-2.5 px-3 font-semibold">Tổng tiền</th>
              <th className="py-2.5 px-3 font-semibold">Hạn nộp</th>
              <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
              <th className="py-2.5 px-3 font-semibold text-right">Biên nhận / Minh chứng</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {myBills.map((hd) => {
              const isPaid = hd.trangThai === 'Đã thanh toán';
              const isUnpaid = hd.trangThai === 'Chưa thanh toán';
              return (
                <tr key={hd.maHoaDon} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3">
                    {isUnpaid && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(hd.maHoaDon)}
                        onChange={() => toggleSelect(hd.maHoaDon)}
                      />
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-[#1B366B]">
                    {hd.maHoaDon}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold">{hd.thangNam || hd.hocKy}</div>
                    <div className="text-[11px] text-slate-500">
                      {hd.maPhong ? `Phòng ${hd.maPhong}` : hd.loaiHoaDon}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-[11px] text-slate-600 space-y-0.5">
                    {hd.chiTiet.map((c, idx) => (
                      <div key={idx}>
                        • {c.tenKhoanPhi}: <strong>{formatVND(c.thanhTien)}</strong>
                      </div>
                    ))}
                    {hd.phuongThuc && (
                      <div className="text-slate-700 pt-0.5">
                        Phương thức: <strong>{hd.phuongThuc}</strong>
                      </div>
                    )}
                    {hd.maGiaoDich && (
                      <div className="text-[#1B366B] font-mono">
                        Mã GD/Phiếu: <strong>{hd.maGiaoDich}</strong>
                        {hd.ngayGuiDoiSoat && ` · Gửi lúc ${hd.ngayGuiDoiSoat}`}
                      </div>
                    )}
                    {hd.lyDoTuChoiDoiSoat && (
                      <div className="text-rose-700 bg-rose-50 border border-rose-200 rounded px-2 py-1 mt-1">
                        <strong>Từ chối xác nhận:</strong> {hd.lyDoTuChoiDoiSoat}. Vui lòng kiểm tra và thanh toán lại.
                      </div>
                    )}
                    {hd.lyDoHuy && (
                      <div className="text-rose-700 mt-0.5 italic">{hd.lyDoHuy}</div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                    {formatVND(hd.tongTien)}
                  </td>
                  <td className="py-2.5 px-3 font-mono">{formatDateVN(hd.hanNop)}</td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={hd.trangThai} />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                      {isUnpaid && (
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenGateway([hd], {
                              overrideMethod:
                                selectedMethodCfg.id === 'direct_cash'
                                  ? ACTIVE_PAYMENT_METHODS[0]
                                  : selectedMethodCfg,
                            })
                          }
                          className="px-2.5 py-1 bg-[#1B366B] hover:bg-[#142952] text-white rounded font-semibold inline-flex items-center gap-1"
                        >
                          <CreditCard className="w-3 h-3" />
                          <span>Thanh toán ngay</span>
                        </button>
                      )}
                      {hd.anhChuyenKhoan && (
                        <button
                          type="button"
                          onClick={() =>
                            setAttachmentPreview({
                              file: hd.anhChuyenKhoan!,
                              title: `Biên lai chuyển khoản - ${hd.maHoaDon}`,
                              subtitle: `Mã GD: ${hd.maGiaoDich || '—'}`,
                              documentType: 'general',
                              metaLines: [
                                { label: 'Mã hóa đơn', value: hd.maHoaDon },
                                { label: 'Sinh viên', value: `${currentUser?.hoTenHienThi || ''} (${hd.maSV})` },
                                { label: 'Số tiền', value: formatVND(hd.tongTien) },
                                { label: 'Mã giao dịch', value: hd.maGiaoDich || '—' },
                              ],
                            })
                          }
                          className="px-2.5 py-1 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded font-semibold inline-flex items-center gap-1"
                        >
                          <FileImage className="w-3 h-3" />
                          <span>Biên lai CK</span>
                        </button>
                      )}
                      {isPaid && (
                        <button
                          type="button"
                          onClick={() => setReceiptBill(hd)}
                          className="px-2.5 py-1 border border-blue-200 bg-[#EBF3FF] text-[#1B366B] rounded font-semibold inline-flex items-center gap-1"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Biên nhận</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {myBills.length === 0 && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-500">
                  Bạn hiện chưa có hóa đơn nào trong hệ thống.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Payment Modal across all 6 active methods */}
      {isGatewayOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-bold text-[#1B366B] flex items-center gap-1.5">
                {selectedMethodCfg.id === 'vietqr' ? (
                  <QrCode className="w-4 h-4" />
                ) : selectedMethodCfg.id === 'direct_cash' ? (
                  <Building2 className="w-4 h-4" />
                ) : selectedMethodCfg.id === 'mobile_banking' ? (
                  <Smartphone className="w-4 h-4" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>{selectedMethodCfg.label}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsGatewayOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="bg-rose-50 border border-rose-300 text-rose-900 rounded p-3 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            {/* 5. VietQR */}
            {selectedMethodCfg.id === 'vietqr' && (
              <form onSubmit={handleSubmitVietQrProof} className="space-y-4">
                <div className="bg-[#EBF3FF]/70 border border-blue-200 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 text-center space-y-1.5">
                    <div className="text-[11px] font-bold text-[#0A2259] uppercase tracking-wider">
                      VietQR · NAPAS 24/7
                    </div>
                    <VietQrSvg
                      payload={`VIETQR|${BANK_INFO.accountNumber}|${selectedTotal}|${transferContent}`}
                    />
                    <div className="text-[11px] text-slate-600">
                      Quét bằng ứng dụng Ngân hàng
                    </div>
                  </div>

                  <div className="sm:col-span-7 space-y-2 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Ngân hàng thụ hưởng:</span>
                      <strong className="text-slate-900">{BANK_INFO.bankName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Chủ tài khoản:</span>
                      <strong className="text-slate-900">{BANK_INFO.accountHolder}</strong>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded px-2.5 py-1.5">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Số tài khoản:</span>
                        <strong className="font-mono text-[#1B366B]">{BANK_INFO.accountNumber}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('stk', BANK_INFO.accountNumber)}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        {copiedField === 'stk' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedField === 'stk' ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded px-2.5 py-1.5">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Số tiền chính xác:</span>
                        <strong className="font-mono text-rose-700 text-sm">{formatVND(selectedTotal)}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('amount', String(selectedTotal))}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        {copiedField === 'amount' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedField === 'amount' ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded px-2.5 py-1.5">
                      <div className="min-w-0">
                        <span className="text-slate-500 block text-[10px]">Nội dung chuyển khoản:</span>
                        <strong className="font-mono text-[#1B366B] break-all">{transferContent}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('memo', transferContent)}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded hover:bg-slate-50 inline-flex items-center gap-1 shrink-0"
                      >
                        {copiedField === 'memo' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedField === 'memo' ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3 space-y-3 text-xs">
                  <div className="font-bold text-[#1B366B]">
                    Xác nhận sau khi bạn đã chuyển khoản thành công:
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Mã giao dịch / Số tham chiếu ngân hàng <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={maGiaoDich}
                      onChange={(e) => setMaGiaoDich(e.target.value)}
                      placeholder="VD: FT26248910283 hoặc MB99182736"
                      className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs uppercase"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Ảnh chụp biên lai chuyển khoản <span className="text-rose-600">*</span>
                    </label>
                    <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-[#1B366B] rounded-lg p-3 cursor-pointer bg-slate-50 transition-colors">
                      <Upload className="w-4 h-4 text-[#1B366B]" />
                      <span className="font-medium text-slate-700">
                        {receiptFile
                          ? `Đã chọn: ${receiptFile.tenFile} (${receiptFile.kichThuocKB} KB)`
                          : 'Chọn ảnh chụp màn hình / biên lai (.png, .jpg, .pdf)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleReceiptUpload}
                        className="hidden"
                      />
                    </label>
                    {receiptFile?.dataUrl && receiptFile.loaiFile.startsWith('image/') && (
                      <div className="mt-2 flex items-center gap-3 bg-slate-50 border border-slate-200 rounded p-2">
                        <img
                          src={receiptFile.dataUrl}
                          alt="Xem trước biên lai"
                          className="w-14 h-14 object-cover rounded border border-slate-300"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold truncate">{receiptFile.tenFile}</div>
                          <div className="text-[11px] text-slate-500">{receiptFile.kichThuocKB} KB</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReceiptFile(null)}
                          className="text-rose-600 hover:underline font-semibold"
                        >
                          Xóa
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded p-2.5 text-[11px] text-amber-900">
                    Lưu ý: Sau khi gửi, hóa đơn sẽ chuyển sang trạng thái <strong>Chờ đối soát</strong>. Bộ phận Kế toán KTX đối soát sao kê ngân hàng, xác nhận thu tiền và xuất biên nhận.
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsGatewayOpen(false)}
                      className="px-4 py-2 border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] text-white rounded text-xs font-semibold flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Tôi đã chuyển khoản — Gửi đối soát</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* 6. Thanh toán trực tiếp tại KTX */}
            {selectedMethodCfg.id === 'direct_cash' && (
              <form onSubmit={handleSubmitDirectCounter} className="space-y-4 text-xs">
                <div className="bg-blue-50 border border-blue-200 rounded-lg px-3.5 py-2.5 text-[#1B366B] font-semibold">
                  Sinh viên vui lòng đến trực tiếp KTX để nộp tiền tại quầy Tài chính – Kế toán.
                </div>

                <div className="bg-[#EBF3FF] border border-blue-200 rounded-lg p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Tổng tiền nộp tại quầy KTX:</span>
                    <strong className="text-lg font-mono text-[#1B366B]">
                      {formatVND(selectedTotal)}
                    </strong>
                  </div>
                  <div className="border-t border-blue-200 pt-2 space-y-1 text-slate-700">
                    <div>
                      <strong>Địa điểm:</strong> Phòng Tài chính – Kế toán KTX (Tầng 1, Nhà Điều hành KTX)
                    </div>
                    <div>
                      <strong>Giờ làm việc:</strong> Thứ 2 – Thứ 6 (Sáng 08:00–11:30 · Chiều 13:30–17:00)
                    </div>
                    <div>
                      <strong>Hóa đơn đối chiếu:</strong>{' '}
                      <span className="font-mono font-semibold">
                        {selectedBills.map((b) => b.maHoaDon).join(', ')}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Hình thức nộp tại quầy KTX
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Tiền mặt', 'Quẹt thẻ POS tại quầy'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setDirectPayType(opt)}
                        className={`py-2 px-3 rounded border font-semibold ${
                          directPayType === opt
                            ? 'border-[#1B366B] bg-[#EBF3FF] text-[#1B366B]'
                            : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded p-2.5 text-[11px] text-amber-900">
                  Sau khi bấm xác nhận đăng ký nộp trực tiếp, hệ thống cấp mã phiếu quầy và chuyển hóa đơn sang <strong>Chờ đối soát</strong>. Khi bạn nộp tiền tại quầy, Kế toán KTX sẽ xác nhận đã nhận tiền và xuất biên nhận điện tử.
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsGatewayOpen(false)}
                    className="px-4 py-2 border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] text-white rounded text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Đăng ký nộp trực tiếp tại KTX</span>
                  </button>
                </div>
              </form>
            )}

            {/* 1-4. Authenticated OTP Gateways (Mobile Banking, MoMo, ZaloPay, ATM NAPAS) */}
            {selectedMethodCfg.flowType === 'otp_gateway' &&
              (gatewayStep === 1 ? (
                <form onSubmit={handleRequestGatewayOtp} className="space-y-3.5 text-xs">
                  <div className="bg-[#EBF3FF] border border-blue-200 rounded p-3 flex items-center justify-between">
                    <div>
                      <div className="text-slate-600">Số tiền thanh toán</div>
                      <div className="text-lg font-bold text-[#1B366B] font-mono">
                        {formatVND(selectedTotal)}
                      </div>
                    </div>
                    <div className="text-right text-[11px] text-slate-600">
                      <div>{selectedBills.length} hóa đơn</div>
                      <div className="font-mono font-semibold">{maSV}</div>
                    </div>
                  </div>

                  {selectedMethodCfg.id === 'mobile_banking' && (
                    <>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1.5">
                          Danh sách ngân hàng hỗ trợ Mobile Banking <span className="text-rose-600">*</span>
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
                          {SUPPORTED_BANKS.map((b) => {
                            const active = mobileBank === b.shortName;
                            return (
                              <button
                                key={b.code}
                                type="button"
                                onClick={() => setMobileBank(b.shortName)}
                                className={`p-2 rounded border text-left transition-colors ${
                                  active
                                    ? 'border-[#1B366B] bg-[#EBF3FF] ring-1 ring-[#1B366B]'
                                    : 'border-slate-200 bg-white hover:bg-slate-50'
                                }`}
                              >
                                <div className="font-bold text-[#1B366B] text-[11px]">{b.shortName}</div>
                                <div className="text-[10px] text-slate-500 truncate">{b.mobileApp}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Số điện thoại / Tài khoản đăng nhập {mobileBank}{' '}
                          <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={mobileAccount}
                          onChange={(e) => setMobileAccount(e.target.value)}
                          placeholder="VD: 0912345678 hoặc số tài khoản nguồn"
                          className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs"
                        />
                      </div>
                    </>
                  )}

                  {selectedMethodCfg.id === 'momo' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Số điện thoại đăng ký Ví điện tử MoMo{' '}
                        <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="tel"
                        value={momoPhone}
                        onChange={(e) => setMomoPhone(e.target.value)}
                        placeholder="VD: 0912345678"
                        className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs"
                      />
                    </div>
                  )}

                  {selectedMethodCfg.id === 'zalopay' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Số điện thoại đăng ký Ví điện tử ZaloPay{' '}
                        <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="tel"
                        value={zaloPayPhone}
                        onChange={(e) => setZaloPayPhone(e.target.value)}
                        placeholder="VD: 0912345678"
                        className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs"
                      />
                    </div>
                  )}

                  {selectedMethodCfg.id === 'atm_napas' && (
                    <>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1.5">
                          Danh sách ngân hàng phát hành thẻ (NAPAS){' '}
                          <span className="text-rose-600">*</span>
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-1">
                          {SUPPORTED_BANKS.map((b) => {
                            const active = atmBank === b.shortName;
                            return (
                              <button
                                key={b.code}
                                type="button"
                                onClick={() => setAtmBank(b.shortName)}
                                className={`p-2 rounded border text-left transition-colors ${
                                  active
                                    ? 'border-[#1B366B] bg-[#EBF3FF] ring-1 ring-[#1B366B]'
                                    : 'border-slate-200 bg-white hover:bg-slate-50'
                                }`}
                              >
                                <div className="font-bold text-[#1B366B] text-[11px]">{b.shortName}</div>
                                <div className="text-[10px] text-slate-500 font-mono">NAPAS · {b.code}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Số thẻ ATM nội địa (12–19 số){' '}
                          <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={atmCardNumber}
                          onChange={(e) => setAtmCardNumber(e.target.value)}
                          placeholder="9704 1234 5678 9012"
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
                          onChange={(e) => setAtmHolderName(e.target.value.toUpperCase())}
                          placeholder="BUI DUC NAM"
                          className="w-full px-3 py-2 border border-slate-300 rounded text-xs uppercase"
                        />
                      </div>
                    </>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsGatewayOpen(false)}
                      className="px-4 py-2 border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] text-white rounded text-xs font-semibold"
                    >
                      Tiếp tục & Nhận mã OTP xác thực
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtpAndPay} className="space-y-4 text-xs">
                  <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-3.5 space-y-1.5 text-emerald-950">
                    <div className="font-bold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>
                        {selectedMethodCfg.id === 'mobile_banking'
                          ? `Xác thực SmartOTP (${mobileBank})`
                          : 'Tin nhắn xác thực giao dịch (SMS / SmartOTP)'}
                      </span>
                    </div>
                    <p>
                      Mã OTP xác nhận thanh toán số tiền <strong>{formatVND(selectedTotal)}</strong> qua{' '}
                      <strong>
                        {selectedMethodCfg.id === 'mobile_banking'
                          ? `Mobile Banking ${mobileBank} (${mobileAccount})`
                          : selectedMethodCfg.id === 'momo'
                          ? `Ví điện tử MoMo (${momoPhone})`
                          : selectedMethodCfg.id === 'zalopay'
                          ? `Ví điện tử ZaloPay (${zaloPayPhone})`
                          : `Thẻ ATM NAPAS (${atmBank})`}
                      </strong>{' '}
                      của bạn là:{' '}
                      <span className="inline-block px-2 py-0.5 bg-white border border-emerald-400 rounded font-mono font-bold text-sm tracking-widest text-[#1B366B]">
                        {generatedOtp}
                      </span>
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nhập mã OTP 6 chữ số để hoàn tất giao dịch{' '}
                      <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••••"
                      className="w-full px-4 py-2.5 border border-slate-300 rounded font-mono text-center text-lg tracking-[0.4em] font-bold"
                      autoFocus
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setGatewayStep(1);
                        setModalError(null);
                      }}
                      className="px-3 py-2 border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Quay lại</span>
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Xác nhận thanh toán</span>
                    </button>
                  </div>
                </form>
              ))}
          </div>
        </div>
      )}

      {/* Printable Electronic Receipt Modal */}
      {receiptBill && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 no-print">
              <h3 className="text-sm font-bold text-[#1B366B]">Biên nhận thanh toán điện tử</h3>
              <button
                onClick={() => setReceiptBill(null)}
                className="p-1 text-slate-400 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs border border-slate-300 rounded p-4">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <div className="font-bold text-sm text-[#1B366B]">
                  BAN QUẢN LÝ KÝ TÚC XÁ SINH VIÊN
                </div>
                <div className="font-bold text-base mt-1">BIÊN NHẬN THU TIỀN ĐIỆN TỬ</div>
                <div className="font-mono text-slate-500">
                  Số biên nhận: {receiptBill.soBienNhan || receiptBill.maHoaDon}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  Sinh viên: <strong>{currentUser?.hoTenHienThi}</strong>
                </div>
                <div>
                  Mã SV: <strong className="font-mono">{receiptBill.maSV}</strong>
                </div>
                <div>
                  Mã hóa đơn: <strong className="font-mono">{receiptBill.maHoaDon}</strong>
                </div>
                <div>
                  Ngày thu: <strong className="font-mono">{receiptBill.ngayThanhToan}</strong>
                </div>
                <div className="col-span-2">
                  Phương thức: <strong>{receiptBill.phuongThuc}</strong>
                  {receiptBill.maGiaoDich && (
                    <span className="ml-2 font-mono text-slate-600">
                      (Mã GD: {receiptBill.maGiaoDich})
                    </span>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-2 space-y-1">
                {receiptBill.chiTiet.map((c, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{c.tenKhoanPhi}</span>
                    <span className="font-mono font-semibold">{formatVND(c.thanhTien)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-300 pt-2 flex justify-between text-sm font-bold text-[#1B366B]">
                <span>TỔNG CỘNG ĐÃ THANH TOÁN</span>
                <span className="font-mono">{formatVND(receiptBill.tongTien)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-[#1B366B] text-white text-xs font-semibold rounded flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In biên nhận</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <AttachmentPreviewModal
        preview={attachmentPreview}
        onClose={() => setAttachmentPreview(null)}
      />
    </div>
  );
};

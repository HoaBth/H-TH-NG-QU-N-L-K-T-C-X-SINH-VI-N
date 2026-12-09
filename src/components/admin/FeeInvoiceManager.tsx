import React, { useEffect, useState } from 'react';
import {
  Receipt,
  Plus,
  BellRing,
  Calculator,
  CheckCircle2,
  XCircle,
  FileImage,
  ShieldCheck,
  RotateCcw,
  Printer,
  CreditCard,
  X,
  FlaskConical,
  ExternalLink,
} from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import { HoaDon, KhoanPhi } from '../../types';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import {
  AttachmentPreviewData,
  AttachmentPreviewModal,
} from '../common/AttachmentPreviewModal';
import { formatDateVN, formatVND, nowString, todayISO } from '../../utils/format';
import { ACTIVE_PAYMENT_METHODS } from '../../utils/paymentMethods';
import {
  DEFAULT_GATEWAY_SANDBOX_CONFIG,
  GATEWAY_FAILURE_REASONS,
  GatewayMethodId,
  GatewayReturnFeedback,
  GatewaySandboxConfig,
  GatewayTestScenario,
  SimulatedGatewaySession,
  buildGatewaySession,
  loadGatewaySandboxConfig,
  saveGatewaySandboxConfig,
} from '../../utils/simulatedGateway';

interface FeeInvoiceManagerProps {
  onStartAdminGatewayTest?: (session: SimulatedGatewaySession) => void;
  externalBanner?: GatewayReturnFeedback | null;
  onClearExternalBanner?: () => void;
}

export const FeeInvoiceManager: React.FC<FeeInvoiceManagerProps> = ({
  onStartAdminGatewayTest,
  externalBanner,
  onClearExternalBanner,
}) => {
  const {
    khoanPhis,
    hoaDons,
    phongs,
    hopDongs,
    sinhViens,
    getStudentByMaSV,
    saveKhoanPhi,
    toggleKhoanPhi,
    generateMonthlyRoomBills,
    createSupplementaryBill,
    payInvoices,
    verifyTransferPayment,
    revertInvoicePayment,
    sendNotification,
  } = useDorm();

  const [tab, setTab] = useState<'invoices' | 'verify' | 'catalog' | 'debt' | 'gateway_test'>('invoices');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);
  const [sandboxConfig, setSandboxConfig] = useState<GatewaySandboxConfig>(() =>
    loadGatewaySandboxConfig()
  );
  const [testMethodId, setTestMethodId] = useState<GatewayMethodId>('mobile_banking');
  const [testTargetInvoiceId, setTestTargetInvoiceId] = useState<string>('SYNTHETIC');
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [attachmentPreview, setAttachmentPreview] =
    useState<AttachmentPreviewData | null>(null);
  const [collectTarget, setCollectTarget] = useState<HoaDon | null>(null);
  const [collectMethod, setCollectMethod] = useState<string>('Thanh toán trực tiếp tại KTX');
  const [collectRef, setCollectRef] = useState<string>('');
  const [receiptBill, setReceiptBill] = useState<HoaDon | null>(null);

  useEffect(() => {
    if (externalBanner) {
      setBanner({
        type: externalBanner.type,
        message: externalBanner.message,
      });
      setTab('gateway_test');
    }
  }, [externalBanner]);

  // Monthly room bill generator states
  const activeRooms = phongs.filter((p) =>
    hopDongs.some((h) => h.maPhong === p.maPhong && h.trangThai === 'Hiệu lực')
  );
  const [selectedPhong, setSelectedPhong] = useState(activeRooms[0]?.maPhong || 'B-105');
  const currentRoom = phongs.find((p) => p.maPhong === selectedPhong);
  const [thangNam, setThangNam] = useState('09/2026');
  const [hocKy, setHocKy] = useState('Học kỳ I (2026-2027)');
  const [dienMoi, setDienMoi] = useState<number>((currentRoom?.chiSoDienCu || 0) + 120);
  const [nuocMoi, setNuocMoi] = useState<number>((currentRoom?.chiSoNuocCu || 0) + 10);
  const [hanNop, setHanNop] = useState('2026-09-15');

  // Supplementary fee states
  const [psMaSV, setPsMaSV] = useState(sinhViens[0]?.maSV || '');
  const [psTen, setPsTen] = useState('');
  const [psTien, setPsTien] = useState(100000);

  // Fee catalog states
  const [kpMa, setKpMa] = useState('');
  const [kpTen, setKpTen] = useState('');
  const [kpLoai, setKpLoai] = useState<KhoanPhi['loaiPhi']>('Cố định');
  const [kpGia, setKpGia] = useState(100000);
  const [kpDvt, setKpDvt] = useState('VNĐ/tháng');

  const occupantsInSelectedRoom = hopDongs.filter(
    (h) => h.maPhong === selectedPhong && h.trangThai === 'Hiệu lực'
  ).length;

  const handleRoomChange = (maPhong: string) => {
    setSelectedPhong(maPhong);
    const r = phongs.find((p) => p.maPhong === maPhong);
    if (r) {
      setDienMoi(r.chiSoDienCu + 100);
      setNuocMoi(r.chiSoNuocCu + 8);
    }
  };

  const handleGenerateRoomBills = (e: React.FormEvent) => {
    e.preventDefault();
    const res = generateMonthlyRoomBills({
      maPhong: selectedPhong,
      thangNam,
      hocKy,
      chiSoDienMoi: dienMoi,
      chiSoNuocMoi: nuocMoi,
      hanNop,
    });
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
  };

  const handleCreateSupp = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createSupplementaryBill({
      maSV: psMaSV,
      tenKhoanPhi: psTen,
      soTien: psTien,
      hanNop,
    });
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) setPsTen('');
  };

  const handleAddKhoanPhi = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveKhoanPhi(
      {
        maKhoanPhi: kpMa.trim().toUpperCase(),
        tenKhoanPhi: kpTen.trim(),
        loaiPhi: kpLoai,
        donGia: kpGia,
        donViTinh: kpDvt,
        ngayHieuLuc: '2026-09-01',
        trangThai: 'Áp dụng',
      },
      true
    );
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) {
      setKpMa('');
      setKpTen('');
    }
  };

  const debtBills = hoaDons.filter((h) => h.trangThai === 'Chưa thanh toán');
  const pendingVerifyBills = hoaDons.filter((h) => h.trangThai === 'Chờ đối soát');
  const totalDebtAmount = debtBills.reduce((sum, h) => sum + h.tongTien, 0);

  return (
    <div className="space-y-4">
      <PageTitle
        title="Quản lý khoản phí, hóa đơn & công nợ"
        subtitle="Thiết lập biểu phí, lập hóa đơn phòng, đối soát chứng từ chuyển khoản và đôn đốc công nợ"
      />

      <AlertBanner
        banner={banner}
        onClose={() => {
          setBanner(null);
          onClearExternalBanner?.();
        }}
      />

      {pendingVerifyBills.length > 0 && tab !== 'verify' && (
        <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <strong>Có {pendingVerifyBills.length} giao dịch đang chờ đối soát & xác nhận thu tiền!</strong>{' '}
            Vui lòng kiểm tra chứng từ Quét mã QR (VietQR) hoặc phiếu nộp trực tiếp tại quầy KTX để hoàn tất và xuất biên nhận.
          </div>
          <button
            type="button"
            onClick={() => setTab('verify')}
            className="px-3.5 py-1.5 bg-[#1B366B] text-white font-semibold rounded"
          >
            Đối soát ngay ({pendingVerifyBills.length})
          </button>
        </div>
      )}

      <div className="flex flex-wrap border-b border-slate-200 gap-1">
        <button
          onClick={() => setTab('invoices')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 ${
            tab === 'invoices'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600'
          }`}
        >
          Hóa đơn & Lập phiếu thu ({hoaDons.length})
        </button>
        <button
          onClick={() => setTab('verify')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 flex items-center gap-1.5 ${
            tab === 'verify'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600'
          }`}
        >
          <span>Đối soát & Xác nhận thu</span>
          {pendingVerifyBills.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold leading-none">
              {pendingVerifyBills.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab('debt')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 ${
            tab === 'debt'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600'
          }`}
        >
          Theo dõi công nợ ({debtBills.length})
        </button>
        <button
          onClick={() => setTab('catalog')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 ${
            tab === 'catalog'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600'
          }`}
        >
          Danh mục khoản phí ({khoanPhis.length})
        </button>
        <button
          onClick={() => setTab('gateway_test')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 inline-flex items-center gap-1.5 ${
            tab === 'gateway_test'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600'
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Kiểm thử cổng TT (Admin)</span>
        </button>
      </div>

      {tab === 'invoices' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Monthly Utility Split Generator matching Hình III-18 */}
            <form
              onSubmit={handleGenerateRoomBills}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-sm font-bold text-[#1B366B] flex items-center gap-1.5">
                  <Calculator className="w-4 h-4" />
                  <span>Lập hóa đơn định kỳ theo phòng (Chia đều điện nước)</span>
                </h3>
                <span className="text-xs font-semibold text-blue-800 bg-[#EBF3FF] px-2 py-0.5 rounded">
                  Đang ở: {occupantsInSelectedRoom} SV
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <FieldLabel label="Chọn phòng" required />
                  <select
                    value={selectedPhong}
                    onChange={(e) => handleRoomChange(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white font-mono font-bold"
                  >
                    {phongs.map((p) => (
                      <option key={p.maPhong} value={p.maPhong}>
                        {p.maPhong} (Điện cũ: {p.chiSoDienCu} / Nước cũ: {p.chiSoNuocCu})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <FieldLabel label="Tháng/Năm" required />
                  <input
                    type="text"
                    value={thangNam}
                    onChange={(e) => setThangNam(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                  />
                </div>
                <div>
                  <FieldLabel label="Hạn nộp" required />
                  <input
                    type="date"
                    value={hanNop}
                    onChange={(e) => setHanNop(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <FieldLabel label={`Chỉ số điện mới (Cũ: ${currentRoom?.chiSoDienCu || 0})`} required />
                  <input
                    type="number"
                    value={dienMoi}
                    onChange={(e) => setDienMoi(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                  />
                </div>
                <div>
                  <FieldLabel label={`Chỉ số nước mới (Cũ: ${currentRoom?.chiSoNuocCu || 0})`} required />
                  <input
                    type="number"
                    value={nuocMoi}
                    onChange={(e) => setNuocMoi(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                  />
                </div>
                <div>
                  <FieldLabel label="Học kỳ" required />
                  <input
                    type="text"
                    value={hocKy}
                    onChange={(e) => setHocKy(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>

              <div className="text-xs bg-slate-50 border border-slate-200 rounded p-2.5 text-slate-600">
                Công thức tự động: <strong>Tiền điện nước mỗi SV</strong> = (Tổng tiền điện + Tổng tiền nước phòng {selectedPhong}) ÷{' '}
                <strong>{occupantsInSelectedRoom || 1} SV</strong> đang có hợp đồng Hiệu lực.{' '}
                <span className="text-slate-500">
                  (Tiền phòng đã thu một lần vào đầu kỳ, hóa đơn định kỳ hàng tháng không thu lại tiền phòng.)
                </span>
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center gap-1.5"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Phát hành hóa đơn cho phòng {selectedPhong}</span>
              </button>
            </form>

            {/* Supplementary Fee form */}
            <form
              onSubmit={handleCreateSupp}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3.5"
            >
              <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2">
                Ghi nhận khoản phí phát sinh cá nhân
              </h3>
              <div>
                <FieldLabel label="Sinh viên" required />
                <select
                  value={psMaSV}
                  onChange={(e) => setPsMaSV(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white"
                >
                  {sinhViens.map((s) => (
                    <option key={s.maSV} value={s.maSV}>
                      {s.maSV} - {s.hoTen}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel label="Nội dung khoản thu phát sinh" required />
                <input
                  type="text"
                  value={psTen}
                  onChange={(e) => setPsTen(e.target.value)}
                  placeholder="VD: Làm mất chìa khóa phòng / Vệ sinh..."
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  required
                />
              </div>
              <div>
                <FieldLabel label="Số tiền (VNĐ)" required />
                <input
                  type="number"
                  min={1000}
                  step={10000}
                  value={psTien}
                  onChange={(e) => setPsTien(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded"
              >
                Tạo hóa đơn phát sinh
              </button>
            </form>
          </div>

          {/* All invoices table */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Mã hóa đơn</th>
                  <th className="py-2.5 px-3 font-semibold">Sinh viên / Phòng</th>
                  <th className="py-2.5 px-3 font-semibold">Loại / Kỳ</th>
                  <th className="py-2.5 px-3 font-semibold">Chi tiết các khoản</th>
                  <th className="py-2.5 px-3 font-semibold">Tổng tiền</th>
                  <th className="py-2.5 px-3 font-semibold">Hạn nộp</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hoaDons.map((hd) => {
                  const sv = getStudentByMaSV(hd.maSV);
                  return (
                    <tr key={hd.maHoaDon} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#1B366B]">
                        {hd.maHoaDon}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold">{sv?.hoTen || hd.maSV}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {hd.maSV} · {hd.maPhong || '—'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div>{hd.loaiHoaDon}</div>
                        <div className="text-[11px] text-slate-500">{hd.thangNam || hd.hocKy}</div>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-600 space-y-0.5">
                        {hd.chiTiet.map((c, i) => (
                          <div key={i}>
                            • {c.tenKhoanPhi}: <strong>{formatVND(c.thanhTien)}</strong>
                          </div>
                        ))}
                        {hd.phuongThuc && (
                          <div className="text-slate-700">
                            PT: <strong>{hd.phuongThuc}</strong>
                          </div>
                        )}
                        {hd.maGiaoDich && (
                          <div className="text-[#1B366B] font-mono">
                            Mã GD/Phiếu: <strong>{hd.maGiaoDich}</strong>
                          </div>
                        )}
                        {hd.soBienNhan && (
                          <div className="text-emerald-700 font-mono">
                            Biên nhận: <strong>{hd.soBienNhan}</strong>
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                        {formatVND(hd.tongTien)}
                      </td>
                      <td className="py-2.5 px-3 font-mono">{formatDateVN(hd.hanNop)}</td>
                      <td className="py-2.5 px-3 space-y-1">
                        <div>
                          <StatusBadge label={hd.trangThai} />
                        </div>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {hd.trangThai === 'Chưa thanh toán' && (
                            <button
                              type="button"
                              onClick={() => {
                                setCollectTarget(hd);
                                setCollectMethod('Thanh toán trực tiếp tại KTX');
                                setCollectRef('');
                              }}
                              className="px-2 py-0.5 bg-[#1B366B] hover:bg-[#142952] text-white text-[11px] font-semibold rounded inline-flex items-center gap-1"
                            >
                              <CreditCard className="w-3 h-3" />
                              <span>Thu tiền</span>
                            </button>
                          )}
                          {hd.trangThai === 'Đã thanh toán' && (
                            <button
                              type="button"
                              onClick={() => setReceiptBill(hd)}
                              className="px-2 py-0.5 border border-blue-200 bg-[#EBF3FF] text-[#1B366B] text-[11px] font-semibold rounded inline-flex items-center gap-1"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Biên nhận</span>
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
                                    { label: 'Sinh viên', value: `${sv?.hoTen || hd.maSV} (${hd.maSV})` },
                                    { label: 'Số tiền', value: formatVND(hd.tongTien) },
                                    { label: 'Mã giao dịch', value: hd.maGiaoDich || '—' },
                                  ],
                                })
                              }
                              className="px-2 py-0.5 border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold rounded inline-flex items-center gap-1"
                            >
                              <FileImage className="w-3 h-3 text-[#1B366B]" />
                              <span>Biên lai CK</span>
                            </button>
                          )}
                          {(hd.trangThai === 'Đã thanh toán' || hd.trangThai === 'Chờ đối soát') && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = revertInvoicePayment(hd.maHoaDon);
                                setBanner({
                                  type: res.success ? 'warning' : 'error',
                                  message: res.message || '',
                                });
                              }}
                              className="px-2 py-0.5 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-semibold rounded inline-flex items-center gap-1"
                              title="Hoàn tác trạng thái về Chưa thanh toán"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Hoàn tác chưa nộp</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'verify' && (
        <div className="space-y-4">
          <div className="bg-[#EBF3FF] border border-blue-200 rounded-lg p-3.5 text-xs text-[#1B366B] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Kế toán KTX đối soát <strong>Quét mã QR (VietQR)</strong> (Mã GD + Ảnh biên lai với sao kê BIDV <strong>21510008889999</strong>) và xác nhận thu tiền cho các phiếu <strong>Thanh toán trực tiếp tại KTX</strong> trước khi xuất biên nhận.
            </span>
          </div>

          {pendingVerifyBills.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
              Hiện không có giao dịch chuyển khoản hay phiếu nộp trực tiếp nào đang chờ xác nhận.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingVerifyBills.map((hd) => {
                const sv = getStudentByMaSV(hd.maSV);
                return (
                  <div
                    key={hd.maHoaDon}
                    className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-sm text-[#1B366B]">
                            {hd.maHoaDon}
                          </span>
                          <StatusBadge label={hd.trangThai} />
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-semibold">
                            {hd.loaiHoaDon}
                          </span>
                        </div>
                        <div className="text-slate-700">
                          Sinh viên: <strong>{sv?.hoTen || hd.maSV}</strong> ({hd.maSV}) ·{' '}
                          {hd.maPhong ? `Phòng ${hd.maPhong}` : hd.hocKy}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Phương thức: <strong>{hd.phuongThuc}</strong> · Mã giao dịch:{' '}
                          <strong className="font-mono text-[#1B366B]">{hd.maGiaoDich || '—'}</strong> · Gửi lúc:{' '}
                          <span className="font-mono">{hd.ngayGuiDoiSoat || '—'}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-slate-500">Số tiền cần đối soát</div>
                        <div className="text-lg font-bold font-mono text-rose-700">
                          {formatVND(hd.tongTien)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-[11px] text-slate-600 space-y-0.5">
                        {hd.chiTiet.map((c, idx) => (
                          <div key={idx}>
                            • {c.tenKhoanPhi}: <strong>{formatVND(c.thanhTien)}</strong>
                          </div>
                        ))}
                      </div>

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
                                { label: 'Sinh viên', value: `${sv?.hoTen || hd.maSV} (${hd.maSV})` },
                                { label: 'Số tiền', value: formatVND(hd.tongTien) },
                                { label: 'Mã giao dịch', value: hd.maGiaoDich || '—' },
                              ],
                            })
                          }
                          className="px-3 py-1.5 border border-[#1B366B] bg-[#EBF3FF] text-[#1B366B] rounded text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <FileImage className="w-3.5 h-3.5" />
                          <span>Xem biên lai chuyển khoản</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <input
                        type="text"
                        value={rejectReasons[hd.maHoaDon] || ''}
                        onChange={(e) =>
                          setRejectReasons((prev) => ({
                            ...prev,
                            [hd.maHoaDon]: e.target.value,
                          }))
                        }
                        placeholder="Nhập lý do nếu từ chối (VD: Chưa thấy tiền vào sao kê / Sai số tiền...)"
                        className="flex-1 min-w-[220px] px-3 py-1.5 border border-slate-300 rounded text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = verifyTransferPayment(
                            hd.maHoaDon,
                            'Từ chối',
                            rejectReasons[hd.maHoaDon]
                          );
                          setBanner({
                            type: res.success ? 'warning' : 'error',
                            message: res.message || '',
                          });
                        }}
                        className="px-3.5 py-1.5 border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Từ chối</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = verifyTransferPayment(hd.maHoaDon, 'Đã thanh toán');
                          setBanner({
                            type: res.success ? 'success' : 'error',
                            message: res.message || '',
                          });
                        }}
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Xác nhận đã nhận tiền</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'debt' && (
        <div className="space-y-4">
          <div className="bg-[#EBF3FF] border border-blue-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-[#1B366B]">
              Tổng công nợ đang theo dõi: <strong className="font-mono">{formatVND(totalDebtAmount)}</strong> ({debtBills.length} hóa đơn chưa thu)
            </div>
            <button
              onClick={() => {
                const svIds = Array.from(new Set(debtBills.map((d) => d.maSV)));
                if (svIds.length === 0) return;
                const res = sendNotification({
                  tieuDe: '[Nhắc phí] Đề nghị hoàn tất hóa đơn KTX còn tồn đọng',
                  noiDung: 'Ban Quản lý KTX nhắc nhở bạn vui lòng thanh toán các hóa đơn đang chờ thanh toán tại mục Hóa đơn & Thanh toán.',
                  loai: 'Nhắc nhở tự động',
                  kenhGui: ['In-app', 'Email', 'Zalo OA'],
                  doiTuongNhanLabel: `${svIds.length} sinh viên có công nợ`,
                  danhSachMaSV: svIds,
                });
                setBanner({ type: 'success', message: res.message || '' });
              }}
              className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center gap-1.5"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Gửi thông báo nhắc nợ hàng loạt</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Mã hóa đơn</th>
                  <th className="py-2.5 px-3 font-semibold">Sinh viên</th>
                  <th className="py-2.5 px-3 font-semibold">Phòng</th>
                  <th className="py-2.5 px-3 font-semibold">Số tiền nợ</th>
                  <th className="py-2.5 px-3 font-semibold">Hạn nộp</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Thao tác thu tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {debtBills.map((d) => {
                  const sv = getStudentByMaSV(d.maSV);
                  return (
                    <tr key={d.maHoaDon} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#1B366B]">
                        {d.maHoaDon}
                      </td>
                      <td className="py-2.5 px-3 font-semibold">
                        {sv?.hoTen} ({d.maSV})
                      </td>
                      <td className="py-2.5 px-3 font-mono">{d.maPhong || '—'}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-rose-700">
                        {formatVND(d.tongTien)}
                      </td>
                      <td className="py-2.5 px-3 font-mono">{formatDateVN(d.hanNop)}</td>
                      <td className="py-2.5 px-3">
                        <StatusBadge label={d.trangThai} />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setCollectTarget(d);
                            setCollectMethod('Thanh toán trực tiếp tại KTX');
                            setCollectRef('');
                          }}
                          className="px-2.5 py-1 bg-[#1B366B] hover:bg-[#142952] text-white rounded text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <CreditCard className="w-3 h-3" />
                          <span>Thu tại KTX</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleAddKhoanPhi}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3"
          >
            <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2">
              Thêm khoản phí mới
            </h3>
            <div>
              <FieldLabel label="Mã khoản phí" required />
              <input
                type="text"
                value={kpMa}
                onChange={(e) => setKpMa(e.target.value)}
                placeholder="VD: KP-GUIXE"
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs font-mono"
                required
              />
            </div>
            <div>
              <FieldLabel label="Tên khoản phí" required />
              <input
                type="text"
                value={kpTen}
                onChange={(e) => setKpTen(e.target.value)}
                placeholder="Phí gửi xe máy theo tháng"
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <FieldLabel label="Loại phí" />
                <select
                  value={kpLoai}
                  onChange={(e) => setKpLoai(e.target.value as KhoanPhi['loaiPhi'])}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs bg-white"
                >
                  <option value="Cố định">Cố định</option>
                  <option value="Điện nước">Điện nước</option>
                  <option value="Phát sinh">Phát sinh</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Đơn vị tính" />
                <input
                  type="text"
                  value={kpDvt}
                  onChange={(e) => setKpDvt(e.target.value)}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
                />
              </div>
            </div>
            <div>
              <FieldLabel label="Đơn giá (VNĐ)" required />
              <input
                type="number"
                value={kpGia}
                onChange={(e) => setKpGia(Number(e.target.value))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs font-mono"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 bg-[#1B366B] text-white text-xs font-semibold rounded flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm khoản phí</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Mã</th>
                  <th className="py-2.5 px-3 font-semibold">Tên khoản phí</th>
                  <th className="py-2.5 px-3 font-semibold">Loại</th>
                  <th className="py-2.5 px-3 font-semibold">Đơn giá</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {khoanPhis.map((kp) => (
                  <tr key={kp.maKhoanPhi} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono font-bold">{kp.maKhoanPhi}</td>
                    <td className="py-2.5 px-3 font-semibold">{kp.tenKhoanPhi}</td>
                    <td className="py-2.5 px-3">{kp.loaiPhi}</td>
                    <td className="py-2.5 px-3 font-mono">
                      {formatVND(kp.donGia)} / {kp.donViTinh}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge label={kp.trangThai} />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => toggleKhoanPhi(kp.maKhoanPhi)}
                        className="px-2.5 py-1 border border-slate-300 rounded hover:bg-slate-100 font-semibold"
                      >
                        {kp.trangThai === 'Áp dụng' ? 'Ngừng' : 'Áp dụng'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'gateway_test' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          {/* Sandbox Scenario Config */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-[#1B366B] flex items-center gap-1.5">
                <FlaskConical className="w-4 h-4" />
                <span>Chế độ kiểm thử kịch bản cổng thanh toán (Admin / Developer)</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">
                Cấu hình kịch bản phản hồi của cổng thanh toán mô phỏng khi sinh viên xác thực OTP và nhấn Xác nhận thanh toán. Giao diện sinh viên không hiển thị công cụ kiểm thử này.
              </p>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    value: 'auto_success' as GatewayTestScenario,
                    title: 'Thanh toán thành công (Mặc định — Luồng thực tế)',
                    desc: 'Khi sinh viên nhập đúng mã OTP và xác nhận, cổng thanh toán xử lý thành công và cập nhật hóa đơn sang Đã thanh toán.',
                  },
                  {
                    value: 'simulate_failure' as GatewayTestScenario,
                    title: 'Mô phỏng Thanh toán thất bại',
                    desc: 'Sau khi xác thực OTP, cổng thanh toán trả về lỗi giao dịch theo lý do bên dưới và giữ nguyên hóa đơn Chưa thanh toán.',
                  },
                  {
                    value: 'simulate_cancel' as GatewayTestScenario,
                    title: 'Mô phỏng Hủy giao dịch từ cổng thanh toán',
                    desc: 'Sau khi xác nhận, phiên thanh toán chuyển sang trạng thái Đã hủy và giữ nguyên hóa đơn Chưa thanh toán.',
                  },
                ]
              ).map((opt) => {
                const active = sandboxConfig.scenario === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                      active
                        ? 'border-[#1B366B] bg-[#EBF3FF]/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="sandboxScenario"
                      checked={active}
                      onChange={() =>
                        setSandboxConfig((prev) => ({
                          ...prev,
                          scenario: opt.value,
                        }))
                      }
                      className="mt-0.5"
                    />
                    <div>
                      <div className="font-bold text-[#1B366B]">{opt.title}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{opt.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>

            {sandboxConfig.scenario === 'simulate_failure' && (
              <div>
                <FieldLabel label="Lý do lỗi giả lập trả về từ cổng thanh toán" />
                <select
                  value={sandboxConfig.failureReason}
                  onChange={(e) =>
                    setSandboxConfig((prev) => ({
                      ...prev,
                      failureReason: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded bg-white text-xs"
                >
                  {GATEWAY_FAILURE_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  const resetCfg = {
                    ...DEFAULT_GATEWAY_SANDBOX_CONFIG,
                    updatedAt: nowString(),
                  };
                  setSandboxConfig(resetCfg);
                  saveGatewaySandboxConfig(resetCfg);
                  setBanner({
                    type: 'success',
                    message:
                      'Đã khôi phục chế độ mặc định: Thanh toán thành công khi xác thực đúng OTP.',
                  });
                }}
                className="px-3.5 py-2 border border-slate-300 rounded font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Khôi phục mặc định</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextCfg = { ...sandboxConfig, updatedAt: nowString() };
                  setSandboxConfig(nextCfg);
                  saveGatewaySandboxConfig(nextCfg);
                  setBanner({
                    type: 'success',
                    message: `Đã lưu cấu hình kịch bản cổng thanh toán (${
                      nextCfg.scenario === 'auto_success'
                        ? 'Thành công mặc định'
                        : nextCfg.scenario === 'simulate_failure'
                        ? 'Mô phỏng Thất bại'
                        : 'Mô phỏng Hủy giao dịch'
                    }).`,
                  });
                }}
                className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] text-white font-semibold rounded inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Lưu cấu hình kiểm thử</span>
              </button>
            </div>
          </div>

          {/* Direct Admin/Developer Sandbox Launcher */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-[#1B366B]">
                Chạy thử cổng thanh toán (Sandbox Admin)
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">
                Mở trực tiếp cổng thanh toán ở chế độ kiểm thử với thanh công cụ kích hoạt Thành công / Thất bại / Hủy giao dịch.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <FieldLabel label="Nguồn hóa đơn kiểm thử" />
                <select
                  value={testTargetInvoiceId}
                  onChange={(e) => setTestTargetInvoiceId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded bg-white text-xs"
                >
                  <option value="SYNTHETIC">
                    Đơn hàng mẫu Sandbox (HDN-TEST-001 · 450.000 đ — không ảnh hưởng dữ liệu thật)
                  </option>
                  {debtBills.map((b) => (
                    <option key={b.maHoaDon} value={b.maHoaDon}>
                      {b.maHoaDon} · {b.maSV} · {formatVND(b.tongTien)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel label="Phương thức khởi tạo mặc định" />
                <select
                  value={testMethodId}
                  onChange={(e) => setTestMethodId(e.target.value as GatewayMethodId)}
                  className="w-full px-3 py-2 border border-slate-300 rounded bg-white text-xs"
                >
                  {ACTIVE_PAYMENT_METHODS.filter((m) => m.id !== 'direct_cash').map(
                    (m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!onStartAdminGatewayTest) return;
                const methodCfg =
                  ACTIVE_PAYMENT_METHODS.find((m) => m.id === testMethodId) ||
                  ACTIVE_PAYMENT_METHODS[0];
                const isSynthetic = testTargetInvoiceId === 'SYNTHETIC';
                const realBill = debtBills.find(
                  (b) => b.maHoaDon === testTargetInvoiceId
                );
                const targetBill: HoaDon = realBill || {
                  maHoaDon: 'HDN-TEST-001',
                  maSV: 'SV-SANDBOX',
                  loaiHoaDon: 'Định kỳ',
                  hocKy: 'Học kỳ I (2026-2027)',
                  chiTiet: [
                    {
                      maKhoanPhi: 'KP-TEST',
                      tenKhoanPhi: 'Kiểm thử thanh toán tiền phòng KTX',
                      soLuong: 1,
                      donGia: 450000,
                      thanhTien: 450000,
                    },
                  ],
                  tongTien: 450000,
                  hanNop: todayISO(),
                  ngayTao: todayISO(),
                  trangThai: 'Chưa thanh toán',
                };
                const targetStudent = realBill
                  ? getStudentByMaSV(realBill.maSV)
                  : undefined;

                const session = buildGatewaySession({
                  bills: [targetBill],
                  maSV: targetBill.maSV,
                  tenSinhVien:
                    targetStudent?.hoTen || 'Tài khoản Kiểm thử (Admin/Dev)',
                  phuongThucId: testMethodId,
                  phuongThucLabel: methodCfg.label,
                  isAdminTestMode: true,
                  isSyntheticTestOrder: isSynthetic || !realBill,
                });
                onStartAdminGatewayTest(session);
              }}
              className="w-full px-4 py-2.5 bg-[#1B366B] hover:bg-[#142952] text-white font-semibold rounded inline-flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Mở Cổng thanh toán ở Chế độ Kiểm thử</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal xác nhận thu tiền (6 phương thức, mặc định Thanh toán trực tiếp tại KTX) */}
      {collectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-bold text-[#1B366B] flex items-center gap-1.5">
                <CreditCard className="w-4 h-4" />
                <span>Xác nhận thu tiền hóa đơn {collectTarget.maHoaDon}</span>
              </h3>
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#EBF3FF] border border-blue-200 rounded p-3 space-y-1">
              <div>
                Sinh viên:{' '}
                <strong>
                  {getStudentByMaSV(collectTarget.maSV)?.hoTen || collectTarget.maSV} ({collectTarget.maSV})
                </strong>
              </div>
              <div>
                Số tiền thu:{' '}
                <strong className="font-mono text-rose-700 text-sm">
                  {formatVND(collectTarget.tongTien)}
                </strong>
              </div>
            </div>

            <div>
              <FieldLabel label="Phương thức thanh toán" required />
              <select
                value={collectMethod}
                onChange={(e) => setCollectMethod(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white text-xs font-semibold"
              >
                {ACTIVE_PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.label}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel label="Mã giao dịch / Số phiếu thu (tùy chọn)" />
              <input
                type="text"
                value={collectRef}
                onChange={(e) => setCollectRef(e.target.value)}
                placeholder="VD: QUAY-KTX-01 hoặc FT26248..."
                className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs uppercase"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                className="px-4 py-2 border border-slate-300 rounded font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = payInvoices(
                    [collectTarget.maHoaDon],
                    collectMethod,
                    collectRef.trim() || undefined
                  );
                  setBanner({
                    type: res.success ? 'success' : 'error',
                    message: res.message || '',
                  });
                  if (res.success && res.data) {
                    const updatedPreview: HoaDon = {
                      ...collectTarget,
                      trangThai: 'Đã thanh toán',
                      phuongThuc: collectMethod,
                      soBienNhan: res.data.receiptCode,
                      maGiaoDich: collectRef.trim().toUpperCase() || res.data.receiptCode,
                      ngayThanhToan: new Date().toLocaleString('vi-VN'),
                    };
                    setCollectTarget(null);
                    setReceiptBill(updatedPreview);
                  } else {
                    setCollectTarget(null);
                  }
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Xác nhận thu & Xuất biên nhận</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Electronic Receipt Modal for Admin */}
      {receiptBill && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 no-print">
              <h3 className="text-sm font-bold text-[#1B366B]">Biên nhận thanh toán điện tử</h3>
              <button
                type="button"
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
                  Sinh viên:{' '}
                  <strong>{getStudentByMaSV(receiptBill.maSV)?.hoTen || receiptBill.maSV}</strong>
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
                      (Mã GD/Phiếu: {receiptBill.maGiaoDich})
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
                type="button"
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

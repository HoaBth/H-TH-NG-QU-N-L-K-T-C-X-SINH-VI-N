import React, { useState } from 'react';
import {
  FilePlus2,
  AlertTriangle,
  XCircle,
  BedDouble,
  Clock,
  CheckCircle2,
  CreditCard,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDorm } from '../../context/DormContext';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { formatDateVN, formatVND, getStudentCode } from '../../utils/format';
import { calculateRoomPaymentDeadline } from '../../utils/workingDays';

export const StudentRegistration: React.FC<{ onNavigate: (viewId: string) => void }> = ({
  onNavigate,
}) => {
  const { currentUser } = useAuth();
  const {
    dotDangKys,
    donDangKys,
    hoaDons,
    giuongs,
    phongs,
    customHolidays,
    getStudentByMaSV,
    getActiveContractByMaSV,
    getStudentHighestPriority,
    submitRegistrationApp,
    cancelRegistrationApp,
  } = useDorm();

  const maSV = getStudentCode(currentUser);
  const sv = getStudentByMaSV(maSV);
  const activeHD = getActiveContractByMaSV(maSV);
  const openPeriods = dotDangKys.filter(
    (d) => d.trangThai === 'Đang mở' && d.loaiDot !== 'Gia hạn'
  );

  const [selectedDotId, setSelectedDotId] = useState(openPeriods[0]?.maDot || '');
  const [nguyenVong, setNguyenVong] = useState('');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  const myApps = donDangKys.filter((d) => d.maSV === maSV);
  const priorityLevel = getStudentHighestPriority(maSV);

  const allocHighlight = myApps.find(
    (d) =>
      d.trangThai === 'Đã xếp phòng' ||
      d.trangThaiXacNhanPhong === 'Chờ thanh toán giữ phòng' ||
      d.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng' ||
      d.trangThaiXacNhanPhong === 'Đã hủy do quá hạn'
  );
  const highlightBed = allocHighlight?.maGiuong
    ? giuongs.find((g) => g.maGiuong === allocHighlight.maGiuong)
    : undefined;
  const highlightRoom = highlightBed
    ? phongs.find((p) => p.maPhong === highlightBed.maPhong)
    : undefined;
  const highlightInvoice = allocHighlight
    ? hoaDons.find(
        (h) =>
          h.maHoaDon === allocHighlight.maHoaDonGiuPhong ||
          h.maDonDangKy === allocHighlight.maDon
      )
    : undefined;
  const highlightDeadlineBreakdown = allocHighlight?.ngayThongBaoXepPhong
    ? calculateRoomPaymentDeadline(
        allocHighlight.ngayThongBaoXepPhong,
        3,
        customHolidays
      )
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const res = submitRegistrationApp(maSV, selectedDotId, nguyenVong);
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) setNguyenVong('');
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Đăng ký ở Ký túc xá"
        subtitle="Nộp đơn đăng ký lưu trú trong thời gian mở cổng và theo dõi kết quả xếp phòng, thời hạn thanh toán giữ phòng"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      {/* Room Confirmation & 3-Working-Day Payment Deadline Banner */}
      {allocHighlight && (
        <div
          className={`rounded-lg border-2 p-4 space-y-2.5 text-xs ${
            allocHighlight.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng'
              ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
              : allocHighlight.trangThaiXacNhanPhong === 'Đã hủy do quá hạn'
              ? 'bg-rose-50 border-rose-300 text-rose-950'
              : 'bg-[#EBF3FF] border-[#1B366B] text-slate-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-sm flex items-center gap-2 text-[#1B366B]">
              {allocHighlight.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <BedDouble className="w-4 h-4" />
              )}
              <span>
                {allocHighlight.trangThaiXacNhanPhong === 'Đã hủy do quá hạn'
                  ? `Kết quả xếp phòng đã bị hủy do quá hạn (${allocHighlight.maDon})`
                  : `Thông báo kết quả xếp phòng (${allocHighlight.maDon})`}
              </span>
            </div>
            <StatusBadge
              label={
                allocHighlight.trangThaiXacNhanPhong || allocHighlight.trangThai
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white/80 border border-slate-200 rounded p-3">
            <div>
              <span className="text-slate-500 block">Phòng / Giường được xếp:</span>
              <strong className="font-mono text-[#1B366B]">
                {highlightRoom
                  ? `Phòng ${highlightRoom.maPhong} · Giường ${highlightBed?.soThuTu}`
                  : allocHighlight.maGiuong || 'Đã giải phóng'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">Email nhận thông báo:</span>
              <strong className="font-mono">{sv?.email || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">
                {allocHighlight.hanGiaHanMoi
                  ? 'Hạn thanh toán (đã gia hạn):'
                  : 'Hạn thanh toán (03 ngày làm việc):'}
              </span>
              <strong className="font-mono text-rose-700">
                {allocHighlight.hanGiaHanMoi || allocHighlight.hanThanhToanXepPhong
                  ? formatDateVN(
                      (allocHighlight.hanGiaHanMoi ||
                        allocHighlight.hanThanhToanXepPhong)!
                    )
                  : '—'}
              </strong>
            </div>
          </div>

          {allocHighlight.trangThaiXacNhanPhong === 'Chờ thanh toán giữ phòng' &&
            (highlightInvoice?.trangThai === 'Chờ đối soát' ? (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 bg-amber-50 border border-amber-300 rounded p-3 text-amber-950">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Clock className="w-3.5 h-3.5 text-amber-700" />
                    <span>
                      Đã gửi biên lai chuyển khoản (Mã GD: {highlightInvoice.maGiaoDich || '—'}) — Đang chờ Kế toán KTX đối soát
                    </span>
                  </div>
                  <div className="text-[11px] text-amber-900">
                    Vị trí giường của bạn được tạm giữ an toàn trong khi Ban Quản lý kiểm tra sao kê và xác nhận thu tiền.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('sv-billing')}
                  className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded inline-flex items-center gap-1.5 shrink-0"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Xem hóa đơn & minh chứng</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="space-y-0.5 text-slate-700">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-[#1B366B]" />
                    <span>
                      Quy định: Thanh toán trong vòng 03 ngày làm việc kể từ ngày làm việc tiếp theo (không tính Thứ Bảy, Chủ nhật và ngày nghỉ lễ).
                    </span>
                  </div>
                  {highlightDeadlineBreakdown &&
                    highlightDeadlineBreakdown.skippedDays.length > 0 && (
                      <div className="text-[11px] text-slate-500">
                        Ngày không tính:{' '}
                        {highlightDeadlineBreakdown.skippedDays
                          .map((s) => `${formatDateVN(s.date)} (${s.reason})`)
                          .join(', ')}
                      </div>
                    )}
                  {allocHighlight.lyDoGiaHanDuocChapThuan && (
                    <div className="text-[11px] text-emerald-700 font-semibold">
                      Lý do gia hạn được chấp thuận: {allocHighlight.lyDoGiaHanDuocChapThuan}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('sv-billing')}
                  className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded inline-flex items-center gap-1.5 shrink-0"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>
                    Thanh toán giữ phòng ngay (
                    {formatVND(highlightInvoice?.tongTien || highlightRoom?.donGia || 0)})
                  </span>
                </button>
              </div>
            ))}

          {allocHighlight.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng' && (
            <div className="text-emerald-800 font-medium">
              Bạn đã hoàn thành thanh toán trong thời hạn quy định ({allocHighlight.ngayXacNhanGiuPhong || 'Đã ghi nhận'}) và đã chính thức trở thành sinh viên đang ở KTX.
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2">
            Thông tin nộp đơn đăng ký mới
          </h3>

          {sv?.trangThaiHoSo !== 'Đầy đủ' ? (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 p-4 rounded text-xs space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Hồ sơ cá nhân chưa đầy đủ</span>
              </div>
              <p>
                Bạn cần cập nhật đầy đủ thông tin cá nhân (Giới tính, SĐT, Địa chỉ, Liên hệ khẩn cấp) trước khi hệ thống cho phép gửi đơn đăng ký.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('sv-profile')}
                className="px-3 py-1.5 bg-[#1B366B] text-white font-semibold rounded"
              >
                Đi tới Hồ sơ cá nhân
              </button>
            </div>
          ) : activeHD ? (
            <div className="bg-[#EBF3FF] border border-blue-200 text-[#1B366B] p-4 rounded text-xs space-y-2">
              <div className="font-bold">Bạn hiện là Sinh viên đang ở KTX</div>
              <p>
                Mã lưu trú <strong>{activeHD.maHopDong}</strong> (Phòng {activeHD.maPhong}). Nếu có nhu cầu ở tiếp kỳ sau, vui lòng sử dụng chức năng{' '}
                <strong>Lưu trú & Gia hạn</strong>.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('sv-contract')}
                className="px-3 py-1.5 bg-[#1B366B] text-white font-semibold rounded"
              >
                Chuyển sang Lưu trú & Gia hạn
              </button>
            </div>
          ) : openPeriods.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 text-slate-600 p-4 rounded text-xs">
              Hiện tại không có đợt đăng ký ở mới hoặc bổ sung nào đang mở.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <FieldLabel label="Đợt đăng ký đang mở" required />
                <select
                  value={selectedDotId}
                  onChange={(e) => setSelectedDotId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white font-medium"
                >
                  {openPeriods.map((d) => (
                    <option key={d.maDot} value={d.maDot}>
                      {d.tenDot} (Đóng: {formatDateVN(d.thoiGianDong)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-1">
                <div>
                  <span className="text-slate-500">Mức ưu tiên hiện tại của bạn:</span>{' '}
                  <strong className="text-[#1B366B]">
                    {priorityLevel <= 6
                      ? `Ưu tiên Mức ${priorityLevel} (Đã xác nhận)`
                      : 'Không thuộc đối tượng ưu tiên (Mức 7)'}
                  </strong>
                </div>
                <p className="text-[11px] text-slate-500">
                  Lưu ý: Sau khi được xếp phòng, bạn cần thanh toán tiền phòng giữ chỗ trong vòng 03 ngày làm việc để chính thức trở thành sinh viên đang ở KTX.
                </p>
              </div>

              <div>
                <FieldLabel label="Ghi chú nguyện vọng (Không bắt buộc)" />
                <textarea
                  rows={3}
                  value={nguyenVong}
                  onChange={(e) => setNguyenVong(e.target.value)}
                  placeholder="VD: Mong muốn ở tầng thấp vì lý do sức khỏe..."
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center justify-center gap-1.5"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>Gửi đơn đăng ký KTX</span>
              </button>
            </form>
          )}
        </div>

        {/* Submitted Applications Tracker */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-[#1B366B] uppercase">
            Lịch sử đơn đăng ký của bạn ({myApps.length})
          </div>
          <div className="divide-y divide-slate-100">
            {myApps.map((d) => {
              const dot = dotDangKys.find((x) => x.maDot === d.maDot);
              const effDeadline = d.hanGiaHanMoi || d.hanThanhToanXepPhong;
              return (
                <div key={d.maDon} className="p-4 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#1B366B]">
                      {d.maDon} · {dot?.tenDot || d.maDot}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        label={
                          d.trangThai === 'Danh sách chờ' && d.thuTuDanhSachCho
                            ? `Danh sách chờ (#${d.thuTuDanhSachCho})`
                            : d.trangThai
                        }
                      />
                      {d.trangThaiXacNhanPhong && (
                        <StatusBadge label={d.trangThaiXacNhanPhong} />
                      )}
                    </div>
                  </div>
                  <div className="text-slate-600">
                    Thời điểm nộp: <span className="font-mono">{d.thoiDiemNop.replace('T', ' ')}</span> ·{' '}
                    Mức ưu tiên: <strong>{d.mucUuTien <= 6 ? `Mức ${d.mucUuTien}` : 'Thường (7)'}</strong>
                  </div>
                  {d.maGiuong && (
                    <div className="text-emerald-700 font-semibold">
                      Đã được xếp giường: {d.maGiuong}
                      {effDeadline && ` · Hạn TT giữ phòng: ${formatDateVN(effDeadline)}`}
                    </div>
                  )}
                  {d.lyDoTuChoi && (
                    <div className="text-rose-700 bg-rose-50 p-2 rounded">
                      Lý do: {d.lyDoTuChoi}
                    </div>
                  )}
                  {(d.trangThai === 'Chờ duyệt' || d.trangThai === 'Danh sách chờ') && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const res = cancelRegistrationApp(d.maDon);
                          setBanner({
                            type: res.success ? 'success' : 'error',
                            message: res.message || '',
                          });
                        }}
                        className="px-2.5 py-1 border border-rose-200 bg-rose-50 text-rose-700 rounded font-semibold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Hủy đơn</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {myApps.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500">
                Bạn chưa có đơn đăng ký KTX nào.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

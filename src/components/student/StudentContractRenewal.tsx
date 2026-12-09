import React, { useState } from 'react';
import { RefreshCw, LogOut, AlertTriangle, BedDouble } from 'lucide-react';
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

export const StudentContractRenewal: React.FC<{ onNavigate: (viewId: string) => void }> = ({
  onNavigate,
}) => {
  const { currentUser } = useAuth();
  const {
    hopDongs,
    dotDangKys,
    donGiaHans,
    donTraPhongs,
    checkRenewalEligibility,
    submitRenewalRequest,
    submitEarlyCheckout,
  } = useDorm();

  const maSV = getStudentCode(currentUser);
  const myContracts = hopDongs.filter((h) => h.maSV === maSV);
  const activeContract = myContracts.find((h) => h.trangThai === 'Hiệu lực');
  const openRenewalPeriod = dotDangKys.find(
    (d) => d.loaiDot === 'Gia hạn' && d.trangThai === 'Đang mở'
  );
  const eligibility = checkRenewalEligibility(maSV);
  const myRenewals = donGiaHans.filter((g) => g.maSV === maSV);
  const myCheckouts = donTraPhongs.filter((t) => t.maSV === maSV);

  const [earlyDate, setEarlyDate] = useState('2026-09-15');
  const [earlyReason, setEarlyReason] = useState('');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  const handleRenew = () => {
    if (!activeContract || !openRenewalPeriod) return;
    const res = submitRenewalRequest(activeContract.maHopDong, openRenewalPeriod.maDot);
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
  };

  const handleEarlyCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeContract) return;
    const res = submitEarlyCheckout(activeContract.maHopDong, earlyDate, earlyReason);
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) setEarlyReason('');
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Thông tin lưu trú & Gia hạn / Trả phòng"
        subtitle="Theo dõi trạng thái lưu trú hiện tại, kiểm tra điều kiện gia hạn tự động hoặc đăng ký trả phòng sớm"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      {!activeContract && (
        <div className="bg-[#EBF3FF] border border-blue-200 text-[#1B366B] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <BedDouble className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <strong>Bạn chưa ở trạng thái Sinh viên đang ở KTX.</strong> Sau khi đăng ký, được duyệt xếp phòng và nộp đủ tiền phòng giữ chỗ trước hạn, hệ thống sẽ tự động kích hoạt lưu trú tại đây.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sv-register')}
            className="px-3.5 py-1.5 bg-[#1B366B] text-white font-semibold rounded shrink-0"
          >
            Xem đăng ký / xếp phòng
          </button>
        </div>
      )}

      {activeContract && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Renewal Card */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-[#1B366B] flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4" />
                <span>Gia hạn lưu trú ({activeContract.maHopDong})</span>
              </h3>
              <StatusBadge label="Đang ở (Hiệu lực)" />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded border border-slate-200">
              <div>
                <span className="text-slate-500">Phòng đang ở:</span>{' '}
                <strong className="font-mono">
                  {activeContract.maPhong} ({activeContract.maGiuong})
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Hết hạn hiện tại:</span>{' '}
                <strong className="font-mono">{formatDateVN(activeContract.ngayKetThuc)}</strong>
              </div>
            </div>

            {/* Automatic Eligibility Check */}
            <div className="space-y-2 text-xs">
              <div className="font-bold text-slate-700">
                Kiểm tra điều kiện gia hạn tự động:
              </div>
              <div
                className={`p-2.5 rounded border flex items-center justify-between ${
                  eligibility.hasDebt
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <span>
                  1. Công nợ phí KTX:{' '}
                  <strong>
                    {eligibility.hasDebt
                      ? `Còn ${eligibility.unpaidBills.length} hóa đơn chưa thanh toán`
                      : 'Không còn nợ phí'}
                  </strong>
                </span>
                {eligibility.hasDebt && (
                  <button
                    onClick={() => onNavigate('sv-billing')}
                    className="underline font-bold"
                  >
                    Thanh toán ngay
                  </button>
                )}
              </div>

              <div
                className={`p-2.5 rounded border ${
                  eligibility.hasViolations
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                2. Kỷ luật nội quy:{' '}
                <strong>
                  {eligibility.hasViolations
                    ? `Có ${eligibility.violations.length} biên bản vi phạm`
                    : 'Không có vi phạm nội quy'}
                </strong>
              </div>
            </div>

            {!eligibility.eligible && (
              <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded p-2.5 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Do còn vướng điều kiện, đơn gia hạn của bạn sẽ chuyển sang{' '}
                  <strong>Chờ xem xét</strong> để Quản lý KTX đánh giá thủ công.
                </span>
              </div>
            )}

            {openRenewalPeriod ? (
              <button
                type="button"
                onClick={handleRenew}
                className="w-full py-2.5 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded"
              >
                Gửi đơn gia hạn sang {openRenewalPeriod.hocKy} ({openRenewalPeriod.namHoc})
              </button>
            ) : (
              <div className="text-xs text-slate-500">
                Hiện chưa có đợt gia hạn nào đang mở.
              </div>
            )}

            {myRenewals.length > 0 && (
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="text-xs font-bold text-slate-700">Đơn gia hạn đã gửi:</div>
                {myRenewals.map((g) => (
                  <div
                    key={g.maDon}
                    className="flex items-center justify-between text-xs p-2 border border-slate-200 rounded"
                  >
                    <div>
                      <span className="font-mono font-bold">{g.maDon}</span> · {g.hocKyMoi} (
                      {g.namHocMoi})
                      {g.lyDoXemXet && (
                        <span className="text-rose-700 ml-1">({g.lyDoXemXet})</span>
                      )}
                    </div>
                    <StatusBadge label={g.trangThai} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Early Checkout Request Card */}
          <form
            onSubmit={handleEarlyCheckout}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3.5"
          >
            <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2 flex items-center gap-1.5">
              <LogOut className="w-4 h-4" />
              <span>Đăng ký trả phòng sớm</span>
            </h3>

            <div>
              <FieldLabel label="Ngày dự kiến trả phòng" required />
              <input
                type="date"
                value={earlyDate}
                onChange={(e) => setEarlyDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                required
              />
            </div>

            <div>
              <FieldLabel label="Lý do trả phòng sớm" required />
              <textarea
                rows={3}
                value={earlyReason}
                onChange={(e) => setEarlyReason(e.target.value)}
                placeholder="VD: Chuyển ra ở cùng gia đình / Đi thực tập xa..."
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold rounded"
            >
              Gửi yêu cầu trả phòng sớm
            </button>

            {myCheckouts.length > 0 && (
              <div className="border-t border-slate-200 pt-2 space-y-1.5">
                {myCheckouts.map((c) => (
                  <div
                    key={c.maDonTra}
                    className="flex items-center justify-between text-xs p-2 bg-slate-50 rounded border border-slate-200"
                  >
                    <span>
                      {c.maDonTra} · Dự kiến {formatDateVN(c.ngayDuKienTra)}
                    </span>
                    <StatusBadge label={c.trangThai} />
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* Stay History Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
        <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-[#1B366B] uppercase">
          Lịch sử lưu trú tại KTX ({myContracts.length})
        </div>
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="py-2 px-3">Mã lưu trú</th>
              <th className="py-2 px-3">Phòng / Giường</th>
              <th className="py-2 px-3">Học kỳ</th>
              <th className="py-2 px-3">Thời hạn</th>
              <th className="py-2 px-3">Đơn giá phòng</th>
              <th className="py-2 px-3">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {myContracts.map((h) => (
              <tr key={h.maHopDong}>
                <td className="py-2.5 px-3 font-mono font-bold text-[#1B366B]">{h.maHopDong}</td>
                <td className="py-2.5 px-3 font-mono">
                  {h.maPhong} ({h.maGiuong})
                </td>
                <td className="py-2.5 px-3">
                  {h.hocKy} ({h.namHoc})
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {formatDateVN(h.ngayBatDau)} → {formatDateVN(h.ngayKetThuc)}
                </td>
                <td className="py-2.5 px-3 font-mono">{formatVND(h.donGia)}/tháng</td>
                <td className="py-2.5 px-3">
                  <StatusBadge label={h.trangThai === 'Hiệu lực' ? 'Đang ở (Hiệu lực)' : h.trangThai} />
                </td>
              </tr>
            ))}
            {myContracts.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-500">
                  Bạn chưa có lịch sử lưu trú nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

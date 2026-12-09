import React, { useState } from 'react';
import { BellRing, ShieldAlert, Check, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDorm } from '../../context/DormContext';
import {
  AlertBanner,
  FeedbackBanner,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { formatVND, getStudentCode } from '../../utils/format';
import { getStudentVisibleNotifications } from '../../utils/studentNotifications';

export const StudentNotificationsViolations: React.FC = () => {
  const { currentUser } = useAuth();
  const {
    thongBaos,
    bienBans,
    hopDongs,
    donDangKys,
    hoaDons,
    phongs,
    giuongs,
    markNotificationRead,
    submitViolationAppeal,
  } = useDorm();

  const maSV = getStudentCode(currentUser);
  const { awaitingPayment, notifications: myNotifs } = getStudentVisibleNotifications({
    maSV,
    thongBaos,
    hopDongs,
    donDangKys,
    hoaDons,
    phongs,
    giuongs,
    email: currentUser?.email,
  });
  const myViolations = bienBans.filter((b) => b.maSV === maSV);

  const [appealMap, setAppealMap] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  return (
    <div className="space-y-5">
      <PageTitle
        title={awaitingPayment ? 'Hộp thư thông báo' : 'Hộp thư thông báo & Biên bản vi phạm'}
        subtitle={
          awaitingPayment
            ? 'Theo dõi thông báo nộp tiền phòng, thời hạn thanh toán, nhắc nhở và kết quả xác nhận giữ phòng'
            : 'Xem các thông báo từ Ban Quản lý KTX, nhắc phí, kết quả xét duyệt và phản hồi biên bản vi phạm nếu cần xem xét lại'
        }
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Notifications Inbox */}
        <div
          className={`${
            awaitingPayment ? 'lg:col-span-12' : 'lg:col-span-7'
          } bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden`}
        >
          <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-[#1B366B] uppercase flex items-center gap-1.5">
            <BellRing className="w-4 h-4" />
            <span>Hộp thư thông báo ({myNotifs.length})</span>
          </div>
          <div className="divide-y divide-slate-100">
            {myNotifs.map((tb) => {
              const isRead = tb.daDocByMaSV.includes(maSV);
              return (
                <div
                  key={tb.maThongBao}
                  className={`p-4 text-xs space-y-1.5 ${
                    isRead ? 'bg-white' : 'bg-[#EBF3FF]/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={isRead ? 'font-semibold text-slate-800' : 'font-bold text-[#1B366B]'}>
                      {!isRead && '● '}
                      {tb.tieuDe}
                    </span>
                    <StatusBadge label={tb.loai} />
                  </div>
                  <p className="text-slate-700 leading-relaxed">{tb.noiDung}</p>
                  <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                    <span className="font-mono">
                      {tb.ngayGui} · Kênh: {tb.kenhGui.join(', ')}
                    </span>
                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(tb.maThongBao, maSV)}
                        className="px-2.5 py-1 bg-white border border-blue-200 text-[#1B366B] rounded font-semibold inline-flex items-center gap-1 hover:bg-blue-50"
                      >
                        <Check className="w-3 h-3" />
                        <span>Đánh dấu đã đọc</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {myNotifs.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500">
                {awaitingPayment
                  ? 'Hiện chưa có thông báo nào liên quan đến quy trình thanh toán tiền phòng.'
                  : 'Bạn chưa có thông báo nào trong hộp thư.'}
              </div>
            )}
          </div>
        </div>

        {/* Violations & Appeal — ẩn với SV đang ở giai đoạn Đã xếp phòng – Chờ nộp tiền */}
        {!awaitingPayment && (
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-rose-700 uppercase flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              <span>Biên bản vi phạm nội quy ({myViolations.length})</span>
            </div>
            <div className="divide-y divide-slate-100">
              {myViolations.map((bb) => (
                <div key={bb.maBienBan} className="p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-slate-900">{bb.maBienBan}</span>
                    <div className="flex gap-1">
                      <StatusBadge label={bb.hinhThucXuLy} />
                      <StatusBadge label={bb.trangThai} />
                    </div>
                  </div>
                  <div className="font-semibold text-slate-800">{bb.loaiViPham}</div>
                  <div className="text-slate-600">
                    {bb.moTa} ({bb.thoiGian})
                  </div>
                  {bb.soTienPhat && (
                    <div className="text-rose-700 font-semibold">
                      Phạt tiền: {formatVND(bb.soTienPhat)} (Hóa đơn {bb.maHoaDon})
                    </div>
                  )}

                  {bb.phanHoiSV ? (
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5 space-y-1">
                      <div>
                        <strong>Giải trình của bạn:</strong> {bb.phanHoiSV}
                      </div>
                      {bb.ketQuaXemXetLai && (
                        <div className="text-emerald-800 font-semibold">
                          Kết luận của BQL: {bb.ketQuaXemXetLai}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2 pt-1">
                      <textarea
                        rows={2}
                        value={appealMap[bb.maBienBan] || ''}
                        onChange={(e) =>
                          setAppealMap((prev) => ({
                            ...prev,
                            [bb.maBienBan]: e.target.value,
                          }))
                        }
                        placeholder="Nhập giải trình / yêu cầu xem xét lại..."
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = submitViolationAppeal(
                            bb.maBienBan,
                            appealMap[bb.maBienBan] || ''
                          );
                          setBanner({
                            type: res.success ? 'success' : 'error',
                            message: res.message || '',
                          });
                        }}
                        className="px-3 py-1.5 bg-[#1B366B] text-white rounded font-semibold inline-flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>Gửi phản hồi</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {myViolations.length === 0 && (
                <div className="p-8 text-center text-xs text-slate-500">
                  Bạn không có biên bản vi phạm nội quy nào.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

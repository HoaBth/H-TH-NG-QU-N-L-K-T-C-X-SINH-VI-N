import React from 'react';
import {
  UserCheck,
  FileSignature,
  CreditCard,
  BellRing,
  ArrowRight,
  BedDouble,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDorm } from '../../context/DormContext';
import { PageTitle, StatusBadge } from '../common/UiPrimitives';
import { formatDateVN, formatVND, getStudentCode } from '../../utils/format';
import { getStudentVisibleNotifications } from '../../utils/studentNotifications';

export const StudentDashboard: React.FC<{ onNavigate: (viewId: string) => void }> = ({
  onNavigate,
}) => {
  const { currentUser } = useAuth();
  const {
    getStudentByMaSV,
    getActiveContractByMaSV,
    getStudentHighestPriority,
    donDangKys,
    hopDongs,
    phongs,
    giuongs,
    hoaDons,
    thongBaos,
    phieuSuaChuas,
  } = useDorm();

  const maSV = getStudentCode(currentUser);
  const sv = getStudentByMaSV(maSV);
  const activeHD = getActiveContractByMaSV(maSV);
  const myApps = donDangKys.filter((d) => d.maSV === maSV);
  const pendingRoomConfirm = myApps.find(
    (d) =>
      d.trangThai === 'Đã xếp phòng' &&
      d.trangThaiXacNhanPhong === 'Chờ thanh toán giữ phòng'
  );
  const pendingRoomInvoice = pendingRoomConfirm
    ? hoaDons.find(
        (h) =>
          (h.maHoaDon === pendingRoomConfirm.maHoaDonGiuPhong ||
            h.maDonDangKy === pendingRoomConfirm.maDon) &&
          h.trangThai !== 'Đã hủy'
      )
    : undefined;
  const myUnpaidBills = hoaDons.filter(
    (h) => h.maSV === maSV && h.trangThai === 'Chưa thanh toán'
  );
  const myPendingVerifyBills = hoaDons.filter(
    (h) => h.maSV === maSV && h.trangThai === 'Chờ đối soát'
  );
  const totalUnpaid = myUnpaidBills.reduce((s, h) => s + h.tongTien, 0);
  const { notifications: myNotifs } = getStudentVisibleNotifications({
    maSV,
    thongBaos,
    hopDongs,
    donDangKys,
    hoaDons,
    phongs,
    giuongs,
    email: currentUser?.email,
  });
  const unreadNotifs = myNotifs.filter((t) => !t.daDocByMaSV.includes(maSV));
  const bestPriority = getStudentHighestPriority(maSV);

  return (
    <div className="space-y-5">
      <PageTitle
        title={`Xin chào, ${sv?.hoTen || currentUser?.hoTenHienThi}`}
        subtitle={`Mã sinh viên: ${maSV} · Lớp ${sv?.lop || '—'} · Khoa ${sv?.khoa || '—'}`}
      />

      {sv?.trangThaiHoSo === 'Chưa đầy đủ' && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Hồ sơ cá nhân chưa đầy đủ!</strong> Bạn cần bổ sung đầy đủ thông tin cá nhân và người liên hệ khẩn cấp trước khi đăng ký ở Ký túc xá.
            </div>
          </div>
          <button
            onClick={() => onNavigate('sv-profile')}
            className="px-3.5 py-1.5 bg-[#1B366B] text-white text-xs font-semibold rounded"
          >
            Hoàn thiện hồ sơ ngay
          </button>
        </div>
      )}

      {pendingRoomConfirm &&
        (pendingRoomInvoice?.trangThai === 'Chờ đối soát' ? (
          <div className="bg-amber-50 border-2 border-amber-400 text-amber-950 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <strong>
                Đã gửi chứng từ chuyển khoản giữ giường {pendingRoomConfirm.maGiuong} — Đang chờ Kế toán KTX đối soát!
              </strong>{' '}
              Mã giao dịch:{' '}
              <strong className="font-mono text-[#1B366B]">
                {pendingRoomInvoice.maGiaoDich || '—'}
              </strong>
              . Sau khi Kế toán xác nhận đã nhận tiền trên sao kê, bạn sẽ tự động chuyển thành SV đang ở.
            </div>
            <button
              onClick={() => onNavigate('sv-billing')}
              className="px-3.5 py-1.5 bg-[#1B366B] text-white text-xs font-semibold rounded"
            >
              Xem trạng thái hóa đơn
            </button>
          </div>
        ) : (
          <div className="bg-[#EBF3FF] border-2 border-[#1B366B] text-[#1B366B] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <strong>Bạn đã được xếp giường {pendingRoomConfirm.maGiuong} — Chờ thanh toán giữ phòng!</strong>{' '}
              Hạn chót thanh toán trong 03 ngày làm việc:{' '}
              <strong className="font-mono text-rose-700">
                {formatDateVN(
                  (pendingRoomConfirm.hanGiaHanMoi ||
                    pendingRoomConfirm.hanThanhToanXepPhong ||
                    '')
                )}
              </strong>{' '}
              (không tính Thứ 7, CN, ngày lễ). Nộp đủ tiền phòng trước hạn sẽ chuyển ngay thành SV đang ở.
            </div>
            <button
              onClick={() => onNavigate('sv-billing')}
              className="px-3.5 py-1.5 bg-[#1B366B] text-white text-xs font-semibold rounded"
            >
              Thanh toán giữ phòng ngay
            </button>
          </div>
        ))}

      {/* 4 status cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>HỒ SƠ & ƯU TIÊN</span>
            <UserCheck className="w-4 h-4 text-[#1B366B]" />
          </div>
          <div>
            <StatusBadge label={sv?.trangThaiHoSo || 'Chưa đầy đủ'} />
          </div>
          <p className="text-xs text-slate-600">
            {sv?.doiTuongUuTien
              ? `Ưu tiên Mức ${sv.doiTuongUuTien.mucUuTien} (${sv.doiTuongUuTien.maNhom}) · Đã tích hợp hồ sơ`
              : bestPriority <= 6
              ? `Đã xác nhận ưu tiên Mức ${bestPriority}`
              : activeHD
              ? 'Không thuộc diện ưu tiên'
              : 'Chưa có nhóm ưu tiên'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>PHÒNG & LƯU TRÚ</span>
            <BedDouble className="w-4 h-4 text-[#1B366B]" />
          </div>
          {activeHD ? (
            <>
              <div className="text-lg font-bold text-[#1B366B] font-mono">
                Phòng {activeHD.maPhong} (Đang ở)
              </div>
              <p className="text-xs text-slate-600">
                Giường {activeHD.maGiuong} · Hạn kỳ: {formatDateVN(activeHD.ngayKetThuc)}
              </p>
            </>
          ) : (
            <>
              <div className="text-sm font-bold text-slate-700">Chưa là SV đang ở</div>
              <p className="text-xs text-slate-500">
                {myApps.length > 0
                  ? `Đơn gần nhất: ${myApps[0].trangThai}`
                  : 'Chưa nộp đơn đăng ký'}
              </p>
            </>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>HÓA ĐƠN CẦN THANH TOÁN</span>
            <CreditCard className="w-4 h-4 text-rose-600" />
          </div>
          <div
            className={`text-xl font-bold font-tabular ${
              totalUnpaid > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {formatVND(totalUnpaid)}
          </div>
          <p className="text-xs text-slate-600">
            {myUnpaidBills.length} hóa đơn chưa thanh toán
            {myPendingVerifyBills.length > 0 && ` · ${myPendingVerifyBills.length} chờ đối soát`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{!activeHD && pendingRoomConfirm ? 'THÔNG BÁO' : 'THÔNG BÁO & SỬA CHỮA'}</span>
            <BellRing className="w-4 h-4 text-[#1B366B]" />
          </div>
          <div className="text-xl font-bold text-[#1B366B] font-tabular">
            {unreadNotifs.length} chưa đọc
          </div>
          <p className="text-xs text-slate-600">
            {!activeHD && pendingRoomConfirm
              ? `${myNotifs.length} thông báo từ Ban Quản lý KTX`
              : `${phieuSuaChuas.filter((p) => p.maSV === maSV).length} phiếu sửa chữa đã gửi`}
          </p>
        </div>
      </div>

      {/* Shortcuts & Latest Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-2.5">
          <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2">
            Truy cập nhanh dịch vụ KTX
          </h3>
          {(!activeHD && pendingRoomConfirm
            ? [
                { id: 'sv-profile', label: 'Hồ sơ cá nhân' },
                { id: 'sv-register', label: 'Thông tin đăng ký KTX' },
                { id: 'sv-billing', label: 'Hợp đồng & Thanh toán' },
                { id: 'sv-notifications', label: 'Thông báo' },
                { id: 'change-password', label: 'Đổi mật khẩu' },
              ]
            : [
                {
                  id: 'sv-profile',
                  label:
                    activeHD || sv?.doiTuongUuTien || bestPriority <= 6
                      ? 'Cập nhật hồ sơ cá nhân'
                      : 'Cập nhật hồ sơ & Nộp minh chứng ưu tiên',
                },
                { id: 'sv-register', label: 'Đăng ký ở Ký túc xá đợt hiện tại' },
                { id: 'sv-contract', label: 'Thông tin lưu trú, Gia hạn & Trả phòng' },
                { id: 'sv-billing', label: 'Thanh toán hóa đơn KTX trực tuyến' },
                { id: 'sv-repairs', label: 'Gửi yêu cầu sửa chữa cơ sở vật chất' },
              ]
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 border border-slate-200 rounded hover:bg-[#EBF3FF] hover:border-blue-300 text-xs sm:text-sm font-semibold text-slate-800 transition-colors"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-4 h-4 text-[#1B366B]" />
            </button>
          ))}
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h3 className="text-sm font-bold text-[#1B366B] flex items-center gap-1.5">
              <FileSignature className="w-4 h-4" />
              <span>Thông báo mới nhất từ Ban Quản lý KTX</span>
            </h3>
            <button
              onClick={() => onNavigate('sv-notifications')}
              className="text-xs font-semibold text-[#1B366B] hover:underline"
            >
              Xem tất cả
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {myNotifs.slice(0, 4).map((tb) => {
              const isRead = tb.daDocByMaSV.includes(maSV);
              return (
                <div key={tb.maThongBao} className="py-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={isRead ? 'font-medium text-slate-700' : 'font-bold text-[#1B366B]'}>
                      {!isRead && '● '}
                      {tb.tieuDe}
                    </span>
                    <StatusBadge label={tb.loai} />
                  </div>
                  <p className="text-slate-600 line-clamp-2">{tb.noiDung}</p>
                  <div className="text-[11px] font-mono text-slate-400">{tb.ngayGui}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

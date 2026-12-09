import React from 'react';
import {
  BedDouble,
  Users,
  ClipboardList,
  Receipt,
  Wrench,
  FileCheck2,
  ArrowRight,
  History,
  FileSignature,
} from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import { PageTitle, StatusBadge } from '../common/UiPrimitives';
import { formatVND } from '../../utils/format';

export const AdminOverview: React.FC<{ onNavigate: (viewId: string) => void }> = ({
  onNavigate,
}) => {
  const {
    phongs,
    giuongs,
    sinhViens,
    minhChungs,
    donDangKys,
    hopDongs,
    hoaDons,
    phieuSuaChuas,
    donGiaHans,
    donTraPhongs,
    auditLogs,
    calculateAvailableBedsCount,
  } = useDorm();

  const totalBeds = giuongs.length;
  const occupiedBeds = giuongs.filter((g) => g.trangThai === 'Đang ở').length;
  const assignedBeds = giuongs.filter((g) => g.trangThai === 'Đã xếp chỗ').length;
  const emptyBeds = calculateAvailableBedsCount();
  const pendingProofs = minhChungs.filter((m) => m.trangThai === 'Chờ xét duyệt').length;
  const pendingApps = donDangKys.filter((d) => d.trangThai === 'Chờ duyệt').length;
  const activeContracts = hopDongs.filter((h) => h.trangThai === 'Hiệu lực').length;
  const unpaidTotal = hoaDons
    .filter((h) => h.trangThai === 'Chưa thanh toán')
    .reduce((sum, h) => sum + h.tongTien, 0);
  const openRepairs = phieuSuaChuas.filter(
    (p) => p.trangThai !== 'Đã xử lý' && p.trangThai !== 'Từ chối'
  ).length;

  const quickTasks = [
    {
      label: 'Duyệt minh chứng ưu tiên',
      count: pendingProofs,
      view: 'admin-proofs',
      icon: FileCheck2,
      tone: pendingProofs > 0 ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-slate-700 bg-slate-50 border-slate-200',
    },
    {
      label: 'Xét duyệt đơn đăng ký KTX',
      count: pendingApps,
      view: 'admin-applications',
      icon: ClipboardList,
      tone: pendingApps > 0 ? 'text-blue-700 bg-blue-50 border-blue-200' : 'text-slate-700 bg-slate-50 border-slate-200',
    },
    {
      label: 'Xếp phòng & Chờ nộp tiền giữ phòng',
      count: donDangKys.filter((d) => d.trangThai === 'Đã duyệt' || d.trangThai === 'Đã xếp phòng').length,
      view: 'admin-allocation',
      icon: FileSignature,
      tone: 'text-[#1B366B] bg-[#EBF3FF] border-blue-200',
    },
    {
      label: 'Đơn gia hạn chờ xem xét',
      count: donGiaHans.filter((g) => g.trangThai === 'Chờ xem xét').length,
      view: 'admin-contracts',
      icon: History,
      tone: 'text-slate-700 bg-slate-50 border-slate-200',
    },
    {
      label: 'Hồ sơ trả phòng chờ kiểm tra',
      count: donTraPhongs.filter((t) => t.trangThai === 'Chờ kiểm tra').length,
      view: 'admin-checkout',
      icon: BedDouble,
      tone: 'text-slate-700 bg-slate-50 border-slate-200',
    },
    {
      label: 'Phiếu sửa chữa cần xử lý',
      count: openRepairs,
      view: 'admin-repairs',
      icon: Wrench,
      tone: openRepairs > 0 ? 'text-rose-700 bg-rose-50 border-rose-200' : 'text-slate-700 bg-slate-50 border-slate-200',
    },
  ];

  return (
    <div className="space-y-5">
      <PageTitle
        title="Bảng điều khiển Quản lý Ký túc xá"
        subtitle="Tổng quan vận hành theo chu trình năm học: Tài khoản → Tuyển sinh & Xếp phòng → Hợp đồng & Thu phí → Bảo trì & Kỷ luật"
      />

      {/* 4 KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>QUY MÔ PHÒNG & GIƯỜNG</span>
            <BedDouble className="w-4 h-4 text-[#1B366B]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1B366B] font-tabular">
            {occupiedBeds + assignedBeds} / {totalBeds} giường
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {phongs.length} phòng · Còn <strong>{emptyBeds}</strong> giường trống khả dụng
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>SINH VIÊN & HỢP ĐỒNG</span>
            <Users className="w-4 h-4 text-[#1B366B]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1B366B] font-tabular">
            {activeContracts} HĐ hiệu lực
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Tổng {sinhViens.length} hồ sơ SV · {pendingApps} đơn đăng ký chờ duyệt
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>CÔNG NỢ CHƯA THU</span>
            <Receipt className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-700 font-tabular">
            {formatVND(unpaidTotal)}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {hoaDons.filter((h) => h.trangThai === 'Chưa thanh toán').length} hóa đơn chưa thanh toán
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>VẬN HÀNH & BẢO TRÌ</span>
            <Wrench className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-700 font-tabular">
            {openRepairs} sự cố đang mở
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {pendingProofs} minh chứng ưu tiên chờ duyệt
          </p>
        </div>
      </div>

      {/* Work queue & Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2">
            Hàng đợi nghiệp vụ cần xử lý
          </h3>
          <div className="space-y-2">
            {quickTasks.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.view}
                  onClick={() => onNavigate(t.view)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded border text-left transition-colors hover:brightness-95 ${t.tone}`}
                >
                  <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.label}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded bg-white/90 border border-current text-xs font-bold font-tabular">
                      {t.count}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h3 className="text-sm font-bold text-[#1B366B]">
              Nhật ký thao tác hệ thống (Audit Log)
            </h3>
            <span className="text-xs text-slate-500">Ghi nhận gần nhất</span>
          </div>
          <div className="overflow-x-auto max-h-[320px] overflow-y-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="py-2 px-2.5 font-semibold">Thời gian</th>
                  <th className="py-2 px-2.5 font-semibold">Hành động</th>
                  <th className="py-2 px-2.5 font-semibold">Đối tượng</th>
                  <th className="py-2 px-2.5 font-semibold">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.slice(0, 12).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2 px-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {log.thoiGian}
                    </td>
                    <td className="py-2 px-2.5">
                      <StatusBadge label={log.hanhDong} tone="navy" />
                    </td>
                    <td className="py-2 px-2.5 font-semibold text-slate-800 whitespace-nowrap">
                      {log.doiTuong}
                    </td>
                    <td className="py-2 px-2.5 text-slate-600">{log.chiTiet}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  Home,
  UserPlus,
  Users,
  FileCheck2,
  BedDouble,
  CalendarCog,
  ClipboardList,
  LayoutGrid,
  FileSignature,
  LogOut,
  Receipt,
  Wrench,
  ShieldAlert,
  BellRing,
  BarChart3,
  KeyRound,
  UserCog,
  FilePlus2,
  CreditCard,
  X,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDorm } from '../../context/DormContext';
import { getStudentVisibleNotifications } from '../../utils/studentNotifications';
import { getStudentCode } from '../../utils/format';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  group?: string;
}

interface SidebarProps {
  activeView: string;
  onSelectView: (viewId: string) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  isMobileOpen,
  onCloseMobile,
}) => {
  const { currentUser, logout } = useAuth();
  const {
    sinhViens,
    minhChungs,
    donDangKys,
    hopDongs,
    phongs,
    giuongs,
    donGiaHans,
    donTraPhongs,
    phieuSuaChuas,
    hoaDons,
    thongBaos,
    resetAllDemoData,
  } = useDorm();

  if (!currentUser) return null;

  const isAdmin = currentUser.vaiTro === 'Quản lý KTX';

  const pendingProofs = minhChungs.filter((m) => m.trangThai === 'Chờ xét duyệt').length;
  const pendingApps = donDangKys.filter((d) => d.trangThai === 'Chờ duyệt').length;
  const waitingRoomAlloc = donDangKys.filter((d) => d.trangThai === 'Đã duyệt').length;
  const pendingContractsAndRenew = donGiaHans.filter(
    (g) => g.trangThai === 'Chờ xem xét'
  ).length;
  const pendingCheckouts = donTraPhongs.filter((t) => t.trangThai === 'Chờ kiểm tra').length;
  const pendingRepairs = phieuSuaChuas.filter(
    (p) => p.trangThai === 'Chờ xử lý' || p.trangThai === 'Đã tiếp nhận'
  ).length;
  const pendingTransferVerify = hoaDons.filter(
    (h) => h.trangThai === 'Chờ đối soát'
  ).length;

  const adminItems: NavItem[] = [
    { id: 'admin-overview', label: 'Trang chủ', icon: Home, group: 'Tổng quan & Tài khoản' },
    { id: 'admin-provision', label: 'Cấp tài khoản SV năm nhất', icon: UserPlus, group: 'Tổng quan & Tài khoản' },
    { id: 'admin-accounts', label: 'Quản lý SV & Tài khoản', icon: Users, group: 'Tổng quan & Tài khoản' },
    { id: 'admin-proofs', label: 'Duyệt minh chứng ưu tiên', icon: FileCheck2, badge: pendingProofs, group: 'Tổng quan & Tài khoản' },
    { id: 'admin-rooms', label: 'Quản lý phòng & giường', icon: BedDouble, group: 'Phòng & Tuyển sinh' },
    { id: 'admin-periods', label: 'Đợt đăng ký & Đối tượng UT', icon: CalendarCog, group: 'Phòng & Tuyển sinh' },
    { id: 'admin-applications', label: 'Xét duyệt đơn đăng ký', icon: ClipboardList, badge: pendingApps, group: 'Phòng & Tuyển sinh' },
    { id: 'admin-allocation', label: 'Xếp phòng cho sinh viên', icon: LayoutGrid, badge: waitingRoomAlloc, group: 'Phòng & Tuyển sinh' },
    { id: 'admin-contracts', label: 'Lưu trú & Gia hạn', icon: FileSignature, badge: pendingContractsAndRenew, group: 'Hợp đồng & Lưu trú' },
    { id: 'admin-checkout', label: 'Trả phòng & Thanh lý', icon: LogOut, badge: pendingCheckouts, group: 'Hợp đồng & Lưu trú' },
    { id: 'admin-fees', label: 'Quản lý phí & Công nợ', icon: Receipt, badge: pendingTransferVerify, group: 'Tài chính & Vận hành' },
    { id: 'admin-repairs', label: 'Xử lý yêu cầu sửa chữa', icon: Wrench, badge: pendingRepairs, group: 'Tài chính & Vận hành' },
    { id: 'admin-violations', label: 'Vi phạm nội quy', icon: ShieldAlert, group: 'Tài chính & Vận hành' },
    { id: 'admin-notifications', label: 'Thông báo & Nhắc nhở', icon: BellRing, group: 'Tài chính & Vận hành' },
    { id: 'admin-reports', label: 'Báo cáo & Thống kê', icon: BarChart3, group: 'Tài chính & Vận hành' },
    { id: 'change-password', label: 'Đổi mật khẩu', icon: KeyRound, group: 'Tài khoản cá nhân' },
  ];

  const svCode = getStudentCode(currentUser);
  const { awaitingPayment, notifications: visibleNotifs } =
    getStudentVisibleNotifications({
      maSV: svCode,
      thongBaos,
      hopDongs,
      donDangKys,
      hoaDons,
      phongs,
      giuongs,
      email: currentUser.email,
    });
  const isAllocatedAwaitingPayment = !isAdmin && awaitingPayment;

  const unpaidCount = hoaDons.filter(
    (h) => h.maSV === svCode && h.trangThai === 'Chưa thanh toán'
  ).length;
  const unreadNotifs = visibleNotifs.filter(
    (t) => !t.daDocByMaSV.includes(svCode)
  ).length;

  const streamlinedStudentItems: NavItem[] = [
    { id: 'sv-overview', label: 'Trang chủ', icon: Home },
    { id: 'sv-profile', label: 'Hồ sơ cá nhân', icon: UserCog },
    { id: 'sv-register', label: 'Thông tin đăng ký KTX', icon: FilePlus2 },
    { id: 'sv-billing', label: 'Hợp đồng & Thanh toán', icon: CreditCard, badge: unpaidCount },
    { id: 'sv-notifications', label: 'Thông báo', icon: BellRing, badge: unreadNotifs },
    { id: 'change-password', label: 'Đổi mật khẩu', icon: KeyRound },
    { id: 'logout', label: 'Đăng xuất', icon: LogOut },
  ];

  const currentSV = sinhViens.find((s) => s.maSV === svCode);
  const hasActiveResidence = hopDongs.some(
    (h) => h.maSV === svCode && h.trangThai === 'Hiệu lực'
  );
  const hasIntegratedPriority =
    Boolean(currentSV?.doiTuongUuTien) ||
    minhChungs.some((m) => m.maSV === svCode && m.trangThai === 'Đã xác nhận');
  const profileMenuLabel =
    hasActiveResidence || hasIntegratedPriority
      ? 'Hồ sơ cá nhân'
      : 'Hồ sơ & Đối tượng ưu tiên';

  const studentItems: NavItem[] = [
    { id: 'sv-overview', label: 'Trang chủ', icon: Home, group: 'Cổng Sinh viên' },
    { id: 'sv-profile', label: profileMenuLabel, icon: UserCog, group: 'Cổng Sinh viên' },
    { id: 'sv-register', label: 'Đăng ký ở KTX', icon: FilePlus2, group: 'Cổng Sinh viên' },
    { id: 'sv-contract', label: 'Lưu trú & Gia hạn', icon: FileSignature, group: 'Lưu trú & Tài chính' },
    { id: 'sv-billing', label: 'Hóa đơn & Thanh toán', icon: CreditCard, badge: unpaidCount, group: 'Lưu trú & Tài chính' },
    { id: 'sv-repairs', label: 'Yêu cầu sửa chữa', icon: Wrench, group: 'Hỗ trợ & Thông tin' },
    { id: 'sv-notifications', label: 'Thông báo & Vi phạm', icon: BellRing, badge: unreadNotifs, group: 'Hỗ trợ & Thông tin' },
    { id: 'change-password', label: 'Đổi mật khẩu', icon: KeyRound, group: 'Tài khoản cá nhân' },
  ];

  const items = isAdmin
    ? adminItems
    : isAllocatedAwaitingPayment
    ? streamlinedStudentItems
    : studentItems;
  const groups = Array.from(new Set(items.map((i) => i.group)));

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const isLogout = item.id === 'logout';
    const active = !isLogout && activeView === item.id;
    return (
      <button
        key={item.id}
        onClick={() => {
          if (isLogout) {
            onCloseMobile();
            logout();
            return;
          }
          onSelectView(item.id);
          onCloseMobile();
        }}
        className={`w-full flex items-center justify-between px-5 py-2.5 text-left text-[13px] transition-colors ${
          active
            ? 'bg-[#EBF3FF] text-[#0A2259] font-bold border-l-4 border-[#0A2259]'
            : isLogout
            ? 'text-rose-700 hover:bg-rose-50 border-l-4 border-transparent font-medium'
            : 'text-[#526071] hover:bg-slate-100/80 hover:text-[#0A2259] border-l-4 border-transparent font-medium'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 ${
              active
                ? 'text-[#0A2259]'
                : isLogout
                ? 'text-rose-600'
                : 'text-[#8E9AA9]'
            }`}
          />
          <span className="truncate">{item.label}</span>
        </span>
        {typeof item.badge === 'number' && item.badge > 0 && (
          <span className="ml-2 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold leading-none shrink-0">
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const content = (
    <div className="flex flex-col h-full bg-[#F8FAFC] border-r border-slate-200 w-64 select-none">
      <div className="lg:hidden flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-[#0A2259] text-white">
        <span className="text-xs font-bold uppercase tracking-wider">Danh mục chức năng</span>
        <button onClick={onCloseMobile} className="p-1 rounded hover:bg-white/10">
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 space-y-5">
        {isAllocatedAwaitingPayment ? (
          <div className="space-y-1">{items.map(renderNavButton)}</div>
        ) : (
          groups.map((grp) => (
            <div key={grp}>
              <div className="px-5 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0A2259]">
                {grp}
              </div>
              <div className="space-y-0.5">
                {items.filter((i) => i.group === grp).map(renderNavButton)}
              </div>
            </div>
          ))
        )}
      </nav>

      {!isAllocatedAwaitingPayment && (
        <div className="p-3 border-t border-slate-200 bg-white/80">
          <button
            onClick={resetAllDemoData}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-white text-[#526071] hover:text-[#0A2259] hover:bg-slate-50 text-xs font-semibold transition-colors"
            title="Khôi phục toàn bộ dữ liệu mẫu ban đầu"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục dữ liệu mẫu</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0 no-print">{content}</aside>

      {/* Mobile drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};

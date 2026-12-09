import React from 'react';
import { LogOut, Menu, Bell, UserCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDorm } from '../../context/DormContext';
import { getStudentVisibleNotifications } from '../../utils/studentNotifications';
import { getStudentCode } from '../../utils/format';

interface TopNavBarProps {
  onToggleMobileMenu: () => void;
  onNavigateNotifications: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({
  onToggleMobileMenu,
  onNavigateNotifications,
}) => {
  const { currentUser, logout } = useAuth();
  const {
    thongBaos,
    phieuSuaChuas,
    hopDongs,
    donDangKys,
    hoaDons,
    phongs,
    giuongs,
  } = useDorm();

  if (!currentUser) return null;

  const isAdmin = currentUser.vaiTro === 'Quản lý KTX';

  const svCode = getStudentCode(currentUser);

  const unreadCount = isAdmin
    ? phieuSuaChuas.filter((p) => p.trangThai === 'Chờ xử lý').length
    : getStudentVisibleNotifications({
        maSV: svCode,
        thongBaos,
        hopDongs,
        donDangKys,
        hoaDons,
        phongs,
        giuongs,
        email: currentUser.email,
      }).notifications.filter((tb) => !tb.daDocByMaSV.includes(svCode))
        .length;

  return (
    <header className="h-14 bg-[#0A2259] text-white px-3 sm:px-5 flex items-center justify-between shadow-sm shrink-0 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onToggleMobileMenu}
          className="lg:hidden p-1.5 rounded hover:bg-white/10 text-white"
          aria-label="Mở menu điều hướng"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-white p-0.5 flex items-center justify-center shrink-0 shadow-sm">
            <img
              src="/assets/aistudio/Logo_Tr__ng___i_h_c_S__ph_m_H__N_i_047a6b38.png"
              alt="Logo HNUE"
              className="w-full h-full rounded-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold tracking-wide truncate">
              HỆ THỐNG QUẢN LÝ KÝ TÚC XÁ SINH VIÊN
            </h1>
            <p className="text-[11px] text-blue-200 hidden sm:block leading-none">
              {isAdmin ? 'Phân hệ Ban Quản lý KTX' : 'Cổng thông tin Sinh viên nội trú'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <button
          onClick={onNavigateNotifications}
          className="relative p-1.5 rounded hover:bg-white/10 transition-colors"
          title={isAdmin ? 'Yêu cầu sửa chữa / Thông báo' : 'Hộp thư thông báo'}
        >
          <Bell className="w-5 h-5 text-blue-100" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>

        <div className="hidden md:flex items-center gap-2 bg-white/10 px-3 py-1 rounded text-xs">
          <UserCircle2 className="w-4 h-4 text-blue-200" />
          <span className="font-medium">
            {isAdmin ? 'Quản lý KTX' : 'Sinh viên'}: {currentUser.hoTenHienThi}
            {!isAdmin && ` (${svCode})`}
          </span>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </header>
  );
};

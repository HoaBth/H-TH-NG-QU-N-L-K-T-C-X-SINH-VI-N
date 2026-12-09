import React, { createContext, useContext, useState, useEffect } from 'react';
import { TaiKhoan } from '../types';
import { INITIAL_TAI_KHOAN } from '../data/mockData';
import { safeStorage } from '../utils/storage';
import { todayISO, validatePasswordStrength } from '../utils/format';

export interface LoginResult {
  success: boolean;
  requiresActivation?: boolean;
  requiresPasswordChange?: boolean;
  account?: TaiKhoan;
  error?: string;
}

interface AuthContextType {
  taiKhoans: TaiKhoan[];
  currentUser: TaiKhoan | null;
  isAuthenticated: boolean;
  pendingActivationAccount: TaiKhoan | null;
  login: (tenDangNhap: string, matKhau: string) => LoginResult;
  logout: () => void;
  activateAccount: (
    idTaiKhoan: string,
    matKhauMoi: string,
    xacNhanMatKhau: string,
    maXacThuc: string,
    expectedCode: string
  ) => { success: boolean; error?: string };
  cancelPendingActivation: () => void;
  changePassword: (
    matKhauCu: string,
    matKhauMoi: string,
    xacNhanMatKhau: string
  ) => { success: boolean; error?: string };
  resetPasswordByForgot: (
    tenDangNhap: string,
    email: string,
    matKhauMoi: string
  ) => { success: boolean; error?: string };
  addTaiKhoans: (newAccounts: TaiKhoan[]) => void;
  updateTaiKhoan: (idTaiKhoan: string, updater: (tk: TaiKhoan) => TaiKhoan) => void;
  resetAllPasswordsToDefault: () => void;
  resetAllDemoAuth: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_ACCOUNTS = 'ktx_v2_tai_khoan';
const STORAGE_CURRENT_ID = 'ktx_v2_current_account_id';
const STORAGE_RESTORE_PASS_FLAG = 'ktx_v2_restored_default_passwords_20261126_v2';

function hydrateStudentCodes(accounts: TaiKhoan[]): TaiKhoan[] {
  const initialMap = new Map(INITIAL_TAI_KHOAN.map((t) => [t.idTaiKhoan, t]));
  return accounts.map((tk) => {
    const def = initialMap.get(tk.idTaiKhoan);
    if (tk.idTaiKhoan === 'TK-SV099' && tk.trangThai === 'Chưa kích hoạt' && def) {
      return {
        ...tk,
        tenDangNhap: def.tenDangNhap,
        maSV: def.maSV,
        matKhau: def.matKhau,
        email: def.email,
      };
    }
    if (tk.vaiTro === 'Sinh viên' && !tk.maSV) {
      const derivedMaSV =
        def?.maSV ||
        (!tk.tenDangNhap.includes('@')
          ? tk.tenDangNhap
          : tk.idTaiKhoan.startsWith('TK-')
          ? tk.idTaiKhoan.slice(3)
          : tk.tenDangNhap.split('@')[0].toUpperCase());
      return { ...tk, maSV: derivedMaSV };
    }
    return tk;
  });
}

function restoreDefaultPasswordsList(accounts: TaiKhoan[]): TaiKhoan[] {
  const initialMap = new Map(INITIAL_TAI_KHOAN.map((t) => [t.idTaiKhoan, t]));
  const updated: TaiKhoan[] = accounts.map((tk) => {
    const def =
      initialMap.get(tk.idTaiKhoan) ||
      INITIAL_TAI_KHOAN.find(
        (d) =>
          d.tenDangNhap.toLowerCase() === tk.tenDangNhap.toLowerCase() ||
          (d.maSV && tk.maSV && d.maSV.toUpperCase() === tk.maSV.toUpperCase())
      );
    if (def) {
      return {
        ...tk,
        tenDangNhap: def.tenDangNhap,
        maSV: def.maSV,
        matKhau: def.matKhau,
        phaiDoiMatKhau: def.phaiDoiMatKhau,
        trangThai: def.trangThai,
        soLanDangNhapSai: 0,
        lyDoKhoa: undefined,
      };
    }
    const fallbackPass =
      tk.vaiTro === 'Sinh viên'
        ? tk.maSV ||
          (tk.tenDangNhap.toUpperCase().startsWith('SV')
            ? tk.tenDangNhap.toUpperCase()
            : tk.matKhau)
        : tk.matKhau;
    return {
      ...tk,
      matKhau: fallbackPass,
      soLanDangNhapSai: 0,
      trangThai: tk.trangThai === 'Khóa' ? ('Hoạt động' as const) : tk.trangThai,
      lyDoKhoa: undefined,
    };
  });

  // Ensure any missing default accounts exist
  INITIAL_TAI_KHOAN.forEach((def) => {
    if (!updated.some((u) => u.idTaiKhoan === def.idTaiKhoan)) {
      updated.push(def);
    }
  });

  return updated;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [taiKhoans, setTaiKhoans] = useState<TaiKhoan[]>(() => {
    const saved = safeStorage.getItem<TaiKhoan[]>(STORAGE_ACCOUNTS, INITIAL_TAI_KHOAN);
    const list = Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_TAI_KHOAN;
    const alreadyRestored = safeStorage.getItem<boolean>(STORAGE_RESTORE_PASS_FLAG, false);
    if (!alreadyRestored) {
      const restored = restoreDefaultPasswordsList(hydrateStudentCodes(list));
      safeStorage.setItem(STORAGE_RESTORE_PASS_FLAG, true);
      safeStorage.setItem(STORAGE_ACCOUNTS, restored);
      return restored;
    }
    const merged = hydrateStudentCodes([...list]);
    INITIAL_TAI_KHOAN.forEach((def) => {
      if (!merged.some((m) => m.idTaiKhoan === def.idTaiKhoan)) {
        merged.push(def);
      }
    });
    return merged;
  });

  const [currentAccountId, setCurrentAccountId] = useState<string | null>(() =>
    safeStorage.getItem<string | null>(STORAGE_CURRENT_ID, null)
  );

  const [pendingActivationAccount, setPendingActivationAccount] = useState<TaiKhoan | null>(null);

  useEffect(() => {
    safeStorage.setItem(STORAGE_ACCOUNTS, taiKhoans);
  }, [taiKhoans]);

  useEffect(() => {
    if (currentAccountId) {
      safeStorage.setItem(STORAGE_CURRENT_ID, currentAccountId);
    } else {
      safeStorage.removeItem(STORAGE_CURRENT_ID);
    }
  }, [currentAccountId]);

  const currentUser =
    taiKhoans.find(
      (tk) => tk.idTaiKhoan === currentAccountId && tk.trangThai === 'Hoạt động'
    ) || null;

  const login = (tenDangNhap: string, matKhau: string): LoginResult => {
    const cleanUser = tenDangNhap.trim();
    const cleanPass = matKhau.trim();
    if (!cleanUser || !cleanPass) {
      return { success: false, error: 'Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu.' };
    }

    const cleanLower = cleanUser.toLowerCase();
    const found = taiKhoans.find(
      (tk) =>
        tk.tenDangNhap.toLowerCase() === cleanLower ||
        (tk.vaiTro === 'Sinh viên' && tk.email.toLowerCase() === cleanLower)
    );
    if (!found) {
      return {
        success: false,
        error: 'Tên đăng nhập hoặc mật khẩu không chính xác.',
      };
    }

    if (found.trangThai === 'Khóa') {
      return {
        success: false,
        error: `Tài khoản đã bị khóa.${found.lyDoKhoa ? ` Lý do: ${found.lyDoKhoa}` : ' Vui lòng liên hệ Ban Quản lý KTX.'}`,
      };
    }

    if (found.trangThai === 'Ngừng sử dụng') {
      return {
        success: false,
        error: 'Tài khoản đã ngừng sử dụng.',
      };
    }

    if (found.matKhau !== cleanPass) {
      const nextFails = (found.soLanDangNhapSai || 0) + 1;
      const shouldLock = nextFails >= 5;
      setTaiKhoans((prev) =>
        prev.map((tk) =>
          tk.idTaiKhoan === found.idTaiKhoan
            ? {
                ...tk,
                soLanDangNhapSai: nextFails,
                trangThai: shouldLock ? 'Khóa' : tk.trangThai,
                lyDoKhoa: shouldLock
                  ? 'Nhập sai mật khẩu quá 5 lần liên tiếp'
                  : tk.lyDoKhoa,
              }
            : tk
        )
      );
      if (shouldLock) {
        return {
          success: false,
          error: 'Bạn đã nhập sai mật khẩu 5 lần. Tài khoản đã bị tạm khóa để bảo mật.',
        };
      }
      return {
        success: false,
        error: `Mật khẩu không chính xác (còn ${5 - nextFails} lần thử trước khi khóa tài khoản).`,
      };
    }

    // Reset failed attempts on valid password
    setTaiKhoans((prev) =>
      prev.map((tk) =>
        tk.idTaiKhoan === found.idTaiKhoan ? { ...tk, soLanDangNhapSai: 0 } : tk
      )
    );

    if (found.trangThai === 'Chưa kích hoạt') {
      setPendingActivationAccount(found);
      return {
        success: false,
        requiresActivation: true,
        account: found,
      };
    }

    setCurrentAccountId(found.idTaiKhoan);
    return {
      success: true,
      requiresPasswordChange: found.phaiDoiMatKhau,
      account: found,
    };
  };

  const activateAccount = (
    idTaiKhoan: string,
    matKhauMoi: string,
    xacNhanMatKhau: string,
    maXacThuc: string,
    expectedCode: string
  ): { success: boolean; error?: string } => {
    const strengthErr = validatePasswordStrength(matKhauMoi);
    if (strengthErr) {
      return { success: false, error: strengthErr };
    }
    if (matKhauMoi !== xacNhanMatKhau) {
      return { success: false, error: 'Xác nhận mật khẩu mới không khớp.' };
    }
    if (!maXacThuc.trim() || maXacThuc.trim() !== expectedCode.trim()) {
      return {
        success: false,
        error: 'Mã xác thực email không hợp lệ hoặc đã hết hạn.',
      };
    }

    setTaiKhoans((prev) =>
      prev.map((tk) =>
        tk.idTaiKhoan === idTaiKhoan
          ? {
              ...tk,
              matKhau: matKhauMoi,
              trangThai: 'Hoạt động',
              phaiDoiMatKhau: false,
              ngayKichHoat: todayISO(),
              soLanDangNhapSai: 0,
            }
          : tk
      )
    );
    setPendingActivationAccount(null);
    setCurrentAccountId(idTaiKhoan);
    return { success: true };
  };

  const cancelPendingActivation = () => {
    setPendingActivationAccount(null);
  };

  const changePassword = (
    matKhauCu: string,
    matKhauMoi: string,
    xacNhanMatKhau: string
  ): { success: boolean; error?: string } => {
    if (!currentUser) {
      return { success: false, error: 'Chưa đăng nhập hệ thống.' };
    }
    if (currentUser.matKhau !== matKhauCu) {
      return { success: false, error: 'Mật khẩu hiện tại không chính xác.' };
    }
    const strengthErr = validatePasswordStrength(matKhauMoi);
    if (strengthErr) {
      return { success: false, error: strengthErr };
    }
    if (matKhauMoi === matKhauCu) {
      return { success: false, error: 'Mật khẩu mới phải khác mật khẩu hiện tại.' };
    }
    if (matKhauMoi !== xacNhanMatKhau) {
      return { success: false, error: 'Xác nhận mật khẩu mới không khớp.' };
    }

    setTaiKhoans((prev) =>
      prev.map((tk) =>
        tk.idTaiKhoan === currentUser.idTaiKhoan
          ? { ...tk, matKhau: matKhauMoi, phaiDoiMatKhau: false }
          : tk
      )
    );
    return { success: true };
  };

  const resetPasswordByForgot = (
    tenDangNhap: string,
    email: string,
    matKhauMoi: string
  ): { success: boolean; error?: string } => {
    const cleanUserLower = tenDangNhap.trim().toLowerCase();
    const cleanEmailLower = email.trim().toLowerCase();
    const found = taiKhoans.find(
      (tk) =>
        (tk.tenDangNhap.toLowerCase() === cleanUserLower ||
          (tk.vaiTro === 'Sinh viên' && tk.maSV?.toLowerCase() === cleanUserLower)) &&
        tk.email.toLowerCase() === cleanEmailLower
    );
    if (!found) {
      return {
        success: false,
        error: 'Không tìm thấy tài khoản khớp với Tên đăng nhập và Email đã đăng ký.',
      };
    }
    if (found.trangThai === 'Khóa') {
      return {
        success: false,
        error: 'Tài khoản đang bị khóa, vui lòng liên hệ Ban Quản lý KTX để mở khóa.',
      };
    }
    const strengthErr = validatePasswordStrength(matKhauMoi);
    if (strengthErr) {
      return { success: false, error: strengthErr };
    }
    setTaiKhoans((prev) =>
      prev.map((tk) =>
        tk.idTaiKhoan === found.idTaiKhoan
          ? {
              ...tk,
              matKhau: matKhauMoi,
              trangThai: tk.trangThai === 'Chưa kích hoạt' ? 'Hoạt động' : tk.trangThai,
              phaiDoiMatKhau: false,
              soLanDangNhapSai: 0,
            }
          : tk
      )
    );
    return { success: true };
  };

  const logout = () => {
    setCurrentAccountId(null);
    setPendingActivationAccount(null);
  };

  const addTaiKhoans = (newAccounts: TaiKhoan[]) => {
    setTaiKhoans((prev) => [...prev, ...newAccounts]);
  };

  const updateTaiKhoan = (idTaiKhoan: string, updater: (tk: TaiKhoan) => TaiKhoan) => {
    setTaiKhoans((prev) =>
      prev.map((tk) => (tk.idTaiKhoan === idTaiKhoan ? updater(tk) : tk))
    );
  };

  const resetAllPasswordsToDefault = () => {
    setTaiKhoans((prev) => restoreDefaultPasswordsList(prev));
    setPendingActivationAccount(null);
  };

  const resetAllDemoAuth = () => {
    setTaiKhoans(INITIAL_TAI_KHOAN);
    setCurrentAccountId(null);
    setPendingActivationAccount(null);
  };

  return (
    <AuthContext.Provider
      value={{
        taiKhoans,
        currentUser,
        isAuthenticated: Boolean(currentUser),
        pendingActivationAccount,
        login,
        logout,
        activateAccount,
        cancelPendingActivation,
        changePassword,
        resetPasswordByForgot,
        addTaiKhoans,
        updateTaiKhoan,
        resetAllPasswordsToDefault,
        resetAllDemoAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

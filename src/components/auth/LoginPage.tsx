import React, { useState } from 'react';
import {
  KeyRound,
  MailCheck,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Eye,
  EyeOff,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { INITIAL_TAI_KHOAN } from '../../data/mockData';

export const LoginPage: React.FC<{ onForceChangePassword?: () => void }> = ({
  onForceChangePassword,
}) => {
  const {
    login,
    pendingActivationAccount,
    activateAccount,
    cancelPendingActivation,
    resetPasswordByForgot,
    resetAllPasswordsToDefault,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [tenDangNhap, setTenDangNhap] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submittedEmptyUser, setSubmittedEmptyUser] = useState(false);
  const [submittedEmptyPass, setSubmittedEmptyPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isDemoPanelOpen, setIsDemoPanelOpen] = useState(false);

  // First-time activation states (UC01 S-1)
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showActivateNewPass, setShowActivateNewPass] = useState(false);
  const [showActivateConfirmPass, setShowActivateConfirmPass] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState(() =>
    String(Math.floor(100000 + Math.random() * 900000))
  );

  // Forgot password states (UC01 S-3)
  const [forgotUser, setForgotUser] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotInputOtp, setForgotInputOtp] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [showForgotNewPass, setShowForgotNewPass] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const emptyUser = !tenDangNhap.trim();
    const emptyPass = !matKhau.trim();
    setSubmittedEmptyUser(emptyUser);
    setSubmittedEmptyPass(emptyPass);
    if (emptyUser || emptyPass) return;

    const res = login(tenDangNhap, matKhau);
    if (!res.success && !res.requiresActivation) {
      setErrorMsg(res.error || 'Đăng nhập thất bại.');
      return;
    }
    if (res.success && res.requiresPasswordChange && onForceChangePassword) {
      onForceChangePassword();
    }
  };

  const handleActivateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingActivationAccount) return;
    setErrorMsg(null);
    const res = activateAccount(
      pendingActivationAccount.idTaiKhoan,
      newPass,
      confirmPass,
      otpInput,
      generatedOtp
    );
    if (!res.success) {
      setErrorMsg(res.error || 'Kích hoạt thất bại.');
    }
  };

  const handleQuickFill = (u: string, p: string) => {
    setMode('login');
    cancelPendingActivation();
    setTenDangNhap(u);
    setMatKhau(p);
    setSubmittedEmptyUser(false);
    setSubmittedEmptyPass(false);
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsDemoPanelOpen(false);
  };

  const handleSendForgotOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!forgotUser.trim() || !forgotEmail.trim()) {
      setErrorMsg('Vui lòng nhập Tên đăng nhập và Email đã đăng ký.');
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setForgotOtp(code);
    setForgotStep(2);
  };

  const handleConfirmForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (forgotInputOtp.trim() !== forgotOtp) {
      setErrorMsg('Mã xác nhận email không chính xác.');
      return;
    }
    const res = resetPasswordByForgot(forgotUser, forgotEmail, forgotNewPass);
    if (!res.success) {
      setErrorMsg(res.error || 'Không thể đặt lại mật khẩu.');
      return;
    }
    setSuccessMsg('Đặt lại mật khẩu thành công! Vui lòng đăng nhập với mật khẩu mới.');
    setTenDangNhap(forgotUser);
    setMatKhau('');
    setMode('login');
    setForgotStep(1);
    setForgotInputOtp('');
    setForgotNewPass('');
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-4 overflow-hidden bg-slate-200">
      {/* Ảnh bìa mờ cổng Ký túc xá */}
      <img
        src="/assets/aistudio/IMG_7049_1cf5bf1b.JPG"
        alt="Cổng Ký túc xá Trường Đại học Sư phạm Hà Nội"
        className="absolute inset-0 w-full h-full object-cover object-center scale-105 blur-[5px] pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-slate-200/72 backdrop-blur-[2px] pointer-events-none" />

      {/* Center Stack matching HNUE reference */}
      <div className="relative z-10 w-full max-w-[440px] flex flex-col items-center">
        {/* Crest & Title */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="shadow-md rounded-full mb-3 bg-white/80 p-0.5">
            <img
              src="/assets/aistudio/Logo_Tr__ng___i_h_c_S__ph_m_H__N_i_047a6b38.png"
              alt="Logo Trường Đại học Sư phạm Hà Nội"
              className="w-[72px] h-[72px] rounded-full object-contain"
            />
          </div>
          <p className="text-xs sm:text-sm font-bold text-[#0A2259] tracking-wide uppercase">
            TRƯỜNG ĐẠI HỌC SƯ PHẠM HÀ NỘI
          </p>
          <h1 className="text-lg sm:text-xl font-bold text-[#0A2259] tracking-tight uppercase mt-0.5">
            HỆ THỐNG QUẢN LÝ KÝ TÚC XÁ
          </h1>
        </div>

        {/* Main White Login Card */}
        <div className="w-full bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-lg shadow-xl p-6 sm:p-8">
          {pendingActivationAccount ? (
            <form onSubmit={handleActivateSubmit} className="space-y-4">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-lg font-bold text-[#0A2259]">
                    KÍCH HOẠT TÀI KHOẢN
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {pendingActivationAccount.hoTenHienThi} ({pendingActivationAccount.tenDangNhap})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    cancelPendingActivation();
                    setErrorMsg(null);
                  }}
                  className="text-xs text-slate-600 hover:text-[#0A2259] flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Quay lại</span>
                </button>
              </div>

              <div className="bg-[#EBF3FF] border border-blue-200 rounded p-3 text-xs text-[#0A2259] space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <MailCheck className="w-4 h-4" />
                  <span>Mã xác thực gửi tới: {pendingActivationAccount.email}</span>
                </div>
                <div>
                  Mã OTP mô phỏng:{' '}
                  <span className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-blue-300">
                    {generatedOtp}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setGeneratedOtp(String(Math.floor(100000 + Math.random() * 900000)))
                    }
                    className="ml-2 underline font-semibold inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Gửi lại mã
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-300 text-rose-800 px-3 py-2 rounded text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="relative pt-1">
                <label className="absolute -top-1.5 left-3 px-1 bg-white text-[11px] font-medium text-slate-600 z-10">
                  Mật khẩu mới <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showActivateNewPass ? 'text' : 'password'}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự (hoa, thường, số)"
                    className="w-full pl-3.5 pr-10 py-2.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-[#0A2259]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowActivateNewPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    tabIndex={-1}
                    aria-label={showActivateNewPass ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                  >
                    {showActivateNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="relative pt-1">
                <label className="absolute -top-1.5 left-3 px-1 bg-white text-[11px] font-medium text-slate-600 z-10">
                  Xác nhận mật khẩu mới <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showActivateConfirmPass ? 'text' : 'password'}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-[#0A2259]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowActivateConfirmPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    tabIndex={-1}
                    aria-label={
                      showActivateConfirmPass ? 'Ẩn xác nhận mật khẩu' : 'Hiện xác nhận mật khẩu'
                    }
                  >
                    {showActivateConfirmPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="relative pt-1">
                <label className="absolute -top-1.5 left-3 px-1 bg-white text-[11px] font-medium text-slate-600 z-10">
                  Mã xác thực email <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="Nhập mã 6 chữ số"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md text-sm font-mono focus:outline-none focus:border-[#0A2259]"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#0A2259] hover:bg-[#071840] text-white font-semibold rounded-md text-sm transition-colors"
              >
                Kích hoạt tài khoản & Đăng nhập
              </button>
            </form>
          ) : mode === 'forgot' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h2 className="text-lg font-bold text-[#0A2259]">QUÊN MẬT KHẨU</h2>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                    setForgotStep(1);
                  }}
                  className="text-xs text-slate-600 hover:text-[#0A2259] flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Quay lại</span>
                </button>
              </div>

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-300 text-rose-800 px-3 py-2 rounded text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {forgotStep === 1 ? (
                <form onSubmit={handleSendForgotOtp} className="space-y-4">
                  <div className="relative pt-1">
                    <label className="absolute -top-1.5 left-3 px-1 bg-white text-[11px] font-medium text-slate-600 z-10">
                      Tên đăng nhập / Mã sinh viên
                    </label>
                    <input
                      type="text"
                      value={forgotUser}
                      onChange={(e) => setForgotUser(e.target.value)}
                      placeholder="VD: sv2026001@hnue.edu.vn hoặc SV2026001"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-[#0A2259]"
                    />
                  </div>
                  <div className="relative pt-1">
                    <label className="absolute -top-1.5 left-3 px-1 bg-white text-[11px] font-medium text-slate-600 z-10">
                      Email đã đăng ký
                    </label>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="sv2026001@hnue.edu.vn"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-[#0A2259]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#0A2259] hover:bg-[#071840] text-white font-semibold rounded-md text-sm"
                  >
                    Gửi mã xác nhận
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmForgot} className="space-y-4">
                  <div className="bg-[#EBF3FF] border border-blue-200 rounded p-3 text-xs text-[#0A2259]">
                    Mã khôi phục gửi về <strong>{forgotEmail}</strong>:{' '}
                    <span className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-blue-300">
                      {forgotOtp}
                    </span>
                  </div>
                  <div className="relative pt-1">
                    <label className="absolute -top-1.5 left-3 px-1 bg-white text-[11px] font-medium text-slate-600 z-10">
                      Mã xác nhận
                    </label>
                    <input
                      type="text"
                      value={forgotInputOtp}
                      onChange={(e) => setForgotInputOtp(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md text-sm font-mono focus:outline-none focus:border-[#0A2259]"
                      required
                    />
                  </div>
                  <div className="relative pt-1">
                    <label className="absolute -top-1.5 left-3 px-1 bg-white text-[11px] font-medium text-slate-600 z-10">
                      Mật khẩu mới
                    </label>
                    <div className="relative">
                      <input
                        type={showForgotNewPass ? 'text' : 'password'}
                        value={forgotNewPass}
                        onChange={(e) => setForgotNewPass(e.target.value)}
                        placeholder="Tối thiểu 8 ký tự (hoa, thường, số)"
                        className="w-full pl-3.5 pr-10 py-2.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-[#0A2259]"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotNewPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        tabIndex={-1}
                        aria-label={showForgotNewPass ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                      >
                        {showForgotNewPass ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#0A2259] hover:bg-[#071840] text-white font-semibold rounded-md text-sm"
                  >
                    Đặt lại mật khẩu
                  </button>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-[#0A2259] tracking-tight">
                  ĐĂNG NHẬP
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Cổng thông tin Ký túc xá sinh viên
                </p>
              </div>

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-300 text-rose-800 px-3 py-2 rounded text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 px-3 py-2 rounded text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Notched Floating Input: Tên đăng nhập */}
              <div className="pt-1">
                <div className="relative">
                  <label
                    className={`absolute -top-2.5 left-3 px-1.5 bg-white text-xs font-medium z-10 ${
                      submittedEmptyUser ? 'text-rose-600' : 'text-slate-600'
                    }`}
                  >
                    Tên đăng nhập
                  </label>
                  <input
                    type="text"
                    value={tenDangNhap}
                    onChange={(e) => {
                      setTenDangNhap(e.target.value);
                      if (e.target.value.trim()) setSubmittedEmptyUser(false);
                    }}
                    placeholder="Email @hnue.edu.vn (SV) hoặc tên tài khoản"
                    className={`w-full px-3.5 py-2.5 rounded-md text-sm transition-colors focus:outline-none ${
                      submittedEmptyUser
                        ? 'border border-rose-500 bg-white'
                        : tenDangNhap
                        ? 'border border-slate-300 bg-[#E8F0FE]/70 focus:border-[#0A2259]'
                        : 'border border-slate-300 bg-white focus:border-[#0A2259]'
                    }`}
                  />
                </div>
                {submittedEmptyUser && (
                  <p className="text-[11px] text-rose-600 mt-1 pl-1">
                    Tên đăng nhập là bắt buộc
                  </p>
                )}
              </div>

              {/* Notched Floating Input: Mật khẩu */}
              <div className="pt-1">
                <div className="relative">
                  <label
                    className={`absolute -top-2.5 left-3 px-1.5 bg-white text-xs font-medium z-10 ${
                      submittedEmptyPass ? 'text-rose-600' : 'text-slate-600'
                    }`}
                  >
                    Mật khẩu
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={matKhau}
                    onChange={(e) => {
                      setMatKhau(e.target.value);
                      if (e.target.value.trim()) setSubmittedEmptyPass(false);
                    }}
                    placeholder="Nhập mật khẩu"
                    className={`w-full pl-3.5 pr-10 py-2.5 rounded-md text-sm transition-colors focus:outline-none ${
                      submittedEmptyPass
                        ? 'border border-rose-500 bg-white'
                        : matKhau
                        ? 'border border-slate-300 bg-[#E8F0FE] focus:border-[#0A2259]'
                        : 'border border-slate-300 bg-white focus:border-[#0A2259]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                    tabIndex={-1}
                    aria-label="Hiện/ẩn mật khẩu"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {submittedEmptyPass && (
                  <p className="text-[11px] text-rose-600 mt-1 pl-1">
                    Mật khẩu là bắt buộc
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#0A2259] hover:bg-[#071840] text-white font-semibold rounded-md text-sm transition-colors shadow-sm"
              >
                Đăng nhập
              </button>

              <button
                type="button"
                onClick={() => setIsDemoPanelOpen(true)}
                className="w-full py-2.5 border border-slate-300 bg-white hover:bg-slate-50 text-[#0A2259] font-semibold rounded-md text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Chọn nhanh tài khoản trải nghiệm</span>
              </button>

              <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setErrorMsg(null);
                  }}
                  className="hover:text-[#0A2259] hover:underline"
                >
                  Quên mật khẩu
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="mt-4 text-[11px] text-slate-700 font-medium text-center drop-shadow-sm">
          Hệ thống Quản lý Ký túc xá Sinh viên · Trường ĐH Sư phạm Hà Nội
        </p>
      </div>

      {/* Bottom-right Quick Switch FAB matching screenshot */}
      <button
        type="button"
        onClick={() => setIsDemoPanelOpen(true)}
        className="fixed bottom-5 right-5 z-20 w-11 h-11 rounded-full bg-[#0A2259] hover:bg-[#071840] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        title="Tài khoản trải nghiệm nhanh"
        aria-label="Mở danh sách tài khoản trải nghiệm"
      >
        <SlidersHorizontal className="w-5 h-5" />
      </button>

      {/* Modal Quick Demo Accounts */}
      {isDemoPanelOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg shadow-xl max-w-lg w-full p-5 space-y-3 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 shrink-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0A2259]" />
                <h3 className="text-sm font-bold text-[#0A2259]">
                  Tài khoản mặc định & Trải nghiệm nhanh
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDemoPanelOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded p-2.5 text-xs shrink-0">
              <span className="text-slate-600">
                Nếu đã đổi mật khẩu khi thử nghiệm, bấm nút bên cạnh để đưa tất cả về mật khẩu mặc định.
              </span>
              <button
                type="button"
                onClick={() => {
                  resetAllPasswordsToDefault();
                  setErrorMsg(null);
                  setSuccessMsg(
                    'Đã khôi phục mật khẩu mặc định ban đầu cho tất cả tài khoản!'
                  );
                  setIsDemoPanelOpen(false);
                }}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#0A2259] hover:bg-[#071840] text-white font-semibold text-[11px] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Đặt lại MK mặc định</span>
              </button>
            </div>

            <div className="space-y-2 text-xs overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => handleQuickFill('admin', 'Ktx@2026')}
                className="w-full text-left p-2.5 rounded border border-blue-200 bg-[#EBF3FF] hover:bg-blue-100/70 transition-colors cursor-pointer"
              >
                <div className="font-bold text-[#0A2259] flex items-center justify-between">
                  <span>Cổng Quản lý KTX (admin)</span>
                  <KeyRound className="w-3.5 h-3.5" />
                </div>
                <div className="text-slate-600 mt-0.5 font-mono">
                  admin / Ktx@2026
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('SV2026001', 'Sv@2026001')}
                className="w-full text-left p-2.5 rounded border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="font-bold text-slate-800">
                  SV Đang ở (Hóa đơn, Sửa chữa, Gia hạn, Trả phòng)
                </div>
                <div className="text-slate-500 mt-0.5 font-mono">
                  SV2026001 / Sv@2026001 (Trần Minh Anh)
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('SV2026117', 'Sv@2026117')}
                className="w-full text-left p-2.5 rounded border border-blue-200 bg-blue-50/50 hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <div className="font-bold text-[#0A2259]">
                  SV Đã xếp phòng — Chờ nộp tiền phòng trước hạn
                </div>
                <div className="text-slate-600 mt-0.5 font-mono">
                  SV2026117 / Sv@2026117 (Bùi Đức Nam)
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('sv2026099@hnue.edu.vn', 'SV2026099')}
                className="w-full text-left p-2.5 rounded border border-amber-200 bg-amber-50/70 hover:bg-amber-50 transition-colors cursor-pointer"
              >
                <div className="font-bold text-amber-900">
                  SV Năm nhất Chưa kích hoạt
                </div>
                <div className="text-amber-800 mt-0.5 font-mono">
                  sv2026099@hnue.edu.vn / SV2026099 (Nguyễn Thị Mai)
                </div>
              </button>

              <div className="pt-2 border-t border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                  Tất cả tài khoản sinh viên khác (Mật khẩu mặc định)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {INITIAL_TAI_KHOAN.filter(
                    (tk) =>
                      !['admin', 'SV2026001', 'SV2026117', 'sv2026099@hnue.edu.vn'].includes(
                        tk.tenDangNhap
                      )
                  ).map((tk) => (
                    <button
                      key={tk.idTaiKhoan}
                      type="button"
                      onClick={() => handleQuickFill(tk.tenDangNhap, tk.matKhau)}
                      className="text-left px-2.5 py-2 rounded border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="font-semibold text-slate-800 truncate">
                        {tk.hoTenHienThi}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {tk.tenDangNhap} / {tk.matKhau}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

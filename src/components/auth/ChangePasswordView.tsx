import React, { useState } from 'react';
import { KeyRound, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
} from '../common/UiPrimitives';
import { getStudentCode } from '../../utils/format';

export const ChangePasswordView: React.FC = () => {
  const { currentUser, changePassword } = useAuth();
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const res = changePassword(oldPass, newPass, confirmPass);
    if (!res.success) {
      setBanner({ type: 'error', message: res.error || 'Đổi mật khẩu thất bại.' });
      return;
    }
    setBanner({
      type: 'success',
      message: 'Đổi mật khẩu thành công! Mật khẩu mới đã được áp dụng cho các lần đăng nhập tiếp theo.',
    });
    setOldPass('');
    setNewPass('');
    setConfirmPass('');
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Đổi mật khẩu tài khoản"
        subtitle="Cập nhật mật khẩu bảo vệ tài khoản truy cập Hệ thống Quản lý Ký túc xá"
      />

      {currentUser?.phaiDoiMatKhau && (
        <AlertBanner
          banner={{
            type: 'warning',
            message:
              'Tài khoản của bạn vừa được cấp lại mật khẩu tạm thời. Vui lòng đổi sang mật khẩu cá nhân mới để tiếp tục sử dụng an toàn.',
          }}
        />
      )}

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="max-w-xl bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
        <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-200">
          <div className="w-9 h-9 rounded bg-[#EBF3FF] text-[#1B366B] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              {currentUser?.hoTenHienThi} (
              {currentUser?.vaiTro === 'Sinh viên' &&
              getStudentCode(currentUser) !== currentUser?.tenDangNhap
                ? `${getStudentCode(currentUser)} · ${currentUser?.tenDangNhap}`
                : currentUser?.tenDangNhap}
              )
            </h3>
            <p className="text-xs text-slate-500">
              Vai trò: {currentUser?.vaiTro} · Email: {currentUser?.email}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <FieldLabel label="Mật khẩu hiện tại" required />
            <div className="relative">
              <input
                type={showOldPass ? 'text' : 'password'}
                value={oldPass}
                onChange={(e) => setOldPass(e.target.value)}
                className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#1B366B]"
                required
              />
              <button
                type="button"
                onClick={() => setShowOldPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                tabIndex={-1}
                aria-label={showOldPass ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
              >
                {showOldPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <FieldLabel label="Mật khẩu mới" required />
            <div className="relative">
              <input
                type={showNewPass ? 'text' : 'password'}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Ít nhất 8 ký tự gồm chữ hoa, chữ thường và chữ số"
                className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#1B366B]"
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                tabIndex={-1}
                aria-label={showNewPass ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
              >
                {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <FieldLabel label="Xác nhận mật khẩu mới" required />
            <div className="relative">
              <input
                type={showConfirmPass ? 'text' : 'password'}
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#1B366B]"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                tabIndex={-1}
                aria-label={
                  showConfirmPass ? 'Ẩn xác nhận mật khẩu mới' : 'Hiện xác nhận mật khẩu mới'
                }
              >
                {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs text-slate-600 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1B366B] shrink-0 mt-0.5" />
            <span>
              Quy định bảo mật: Mật khẩu mới tối thiểu 8 ký tự, chứa ít nhất 1 chữ in hoa, 1 chữ thường và 1 chữ số, đồng thời khác mật khẩu hiện tại.
            </span>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-5 py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-sm font-semibold rounded transition-colors"
            >
              Cập nhật mật khẩu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

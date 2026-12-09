import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export interface FeedbackBanner {
  type: 'success' | 'warning' | 'error' | 'info';
  message: string;
}

export const AlertBanner: React.FC<{
  banner: FeedbackBanner | null;
  onClose?: () => void;
}> = ({ banner, onClose }) => {
  if (!banner) return null;

  const styles = {
    success: 'bg-emerald-50 border-emerald-300 text-emerald-900',
    warning: 'bg-amber-50 border-amber-300 text-amber-900',
    error: 'bg-rose-50 border-rose-300 text-rose-900',
    info: 'bg-[#EBF3FF] border-blue-300 text-[#1B366B]',
  }[banner.type];

  const Icon = {
    success: CheckCircle2,
    warning: AlertTriangle,
    error: XCircle,
    info: Info,
  }[banner.type];

  return (
    <div
      role="alert"
      className={`border px-4 py-2.5 rounded-md flex items-start justify-between gap-3 text-sm ${styles}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="w-4 h-4 mt-0.5 shrink-0" />
        <span className="font-medium leading-snug">{banner.message}</span>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="opacity-60 hover:opacity-100 p-0.5 shrink-0"
          aria-label="Đóng thông báo"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export type BadgeTone = 'navy' | 'blue' | 'green' | 'amber' | 'red' | 'slate';

export const StatusBadge: React.FC<{
  label: string;
  tone?: BadgeTone;
}> = ({ label, tone }) => {
  const autoTone: BadgeTone =
    tone ||
    (() => {
      const l = label.toLowerCase();
      if (
        l.includes('hoạt động') ||
        l.includes('đầy đủ') ||
        l.includes('đã xác nhận') ||
        l.includes('đang mở') ||
        l.includes('còn trống') ||
        l.includes('trống') ||
        l.includes('đã duyệt') ||
        l.includes('hiệu lực') ||
        l.includes('đã thanh toán') ||
        l.includes('đã xử lý') ||
        l.includes('áp dụng') ||
        l.includes('đã hoàn tất') ||
        l.includes('đã thanh lý') ||
        l.includes('tốt')
      ) {
        return 'green';
      }
      if (
        l.includes('chờ') ||
        l.includes('cần bổ sung') ||
        l.includes('danh sách chờ') ||
        l.includes('đang xử lý') ||
        l.includes('đã xếp') ||
        l.includes('cảnh cáo') ||
        l.includes('nhẹ') ||
        l.includes('đã tiếp nhận') ||
        l.includes('đã phản hồi')
      ) {
        return 'amber';
      }
      if (
        l.includes('khóa') ||
        l.includes('từ chối') ||
        l.includes('quá hạn') ||
        l.includes('bảo trì') ||
        l.includes('buộc rời') ||
        l.includes('phạt') ||
        l.includes('hết hạn') ||
        l.includes('nặng') ||
        l.includes('chưa đầy đủ') ||
        l.includes('hủy') ||
        l.includes('ngừng')
      ) {
        return 'red';
      }
      if (l.includes('đang ở') || l.includes('đã có hợp đồng') || l.includes('đã quyết định')) {
        return 'blue';
      }
      return 'slate';
    })();

  const classes = {
    navy: 'bg-[#1B366B] text-white border-[#1B366B]',
    blue: 'bg-blue-50 text-blue-800 border-blue-200',
    green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    red: 'bg-rose-50 text-rose-800 border-rose-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-300',
  }[autoTone];

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border whitespace-nowrap ${classes}`}
    >
      {label}
    </span>
  );
};

export const PageTitle: React.FC<{
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}> = ({ title, subtitle, rightSlot }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 mb-4">
    <div>
      <h2 className="text-lg sm:text-xl font-bold text-[#1B366B] tracking-tight">
        {title}
      </h2>
      {subtitle && <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{subtitle}</p>}
    </div>
    {rightSlot && <div className="flex items-center gap-2 flex-wrap">{rightSlot}</div>}
  </div>
);

export const FieldLabel: React.FC<{
  label: string;
  required?: boolean;
  htmlFor?: string;
}> = ({ label, required, htmlFor }) => (
  <label
    htmlFor={htmlFor}
    className="block text-xs font-semibold text-slate-700 mb-1"
  >
    {label}
    {required && <span className="text-rose-600 ml-0.5">*</span>}
  </label>
);

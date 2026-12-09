import React, { useEffect, useState } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  Download,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { TepDinhKem } from '../../types';

export interface AttachmentPreviewData {
  file: TepDinhKem;
  title?: string;
  subtitle?: string;
  documentType?: 'priority' | 'repair' | 'general';
  metaLines?: { label: string; value: string }[];
}

interface AttachmentPreviewModalProps {
  preview: AttachmentPreviewData | null;
  onClose: () => void;
}

export const AttachmentPreviewModal: React.FC<AttachmentPreviewModalProps> = ({
  preview,
  onClose,
}) => {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
    if (!preview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preview, onClose]);

  if (!preview) return null;

  const { file, title, subtitle, documentType = 'general', metaLines = [] } = preview;
  const isImage =
    file.loaiFile.startsWith('image/') ||
    /\.(jpg|jpeg|png|webp|gif)$/i.test(file.tenFile);
  const isPdf =
    file.loaiFile === 'application/pdf' || /\.pdf$/i.test(file.tenFile);
  const hasRealImageData = Boolean(file.dataUrl && file.dataUrl.startsWith('data:image/'));
  const hasRealPdfData = Boolean(
    file.dataUrl && file.dataUrl.startsWith('data:application/pdf')
  );

  const handleDownload = () => {
    if (!file.dataUrl) return;
    const link = document.createElement('a');
    link.href = file.dataUrl;
    link.download = file.tenFile;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Xem tệp ${file.tenFile}`}
    >
      <div
        className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3 bg-[#0A2259] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded bg-white/10 flex items-center justify-center shrink-0">
              {isImage ? (
                <ImageIcon className="w-4 h-4 text-sky-200" />
              ) : (
                <FileText className="w-4 h-4 text-amber-200" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                {title || file.tenFile}
              </div>
              <div className="text-[11px] text-slate-300 flex items-center gap-2 flex-wrap">
                <span className="font-mono truncate max-w-[260px] sm:max-w-md">
                  {file.tenFile}
                </span>
                <span>·</span>
                <span className="uppercase">{isPdf ? 'PDF' : isImage ? 'Ảnh' : file.loaiFile}</span>
                <span>·</span>
                <span className="font-mono">{file.kichThuocKB} KB</span>
                {subtitle && (
                  <>
                    <span>·</span>
                    <span>{subtitle}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hasRealImageData && (
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="px-2.5 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                title={zoomed ? 'Thu nhỏ ảnh' : 'Phóng to ảnh'}
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Thu nhỏ</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Phóng to</span>
                  </>
                )}
              </button>
            )}

            {file.dataUrl && (
              <button
                type="button"
                onClick={handleDownload}
                className="px-2.5 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                title="Tải tệp xuống"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tải xuống</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded bg-white/10 hover:bg-rose-500 text-white transition-colors"
              aria-label="Đóng cửa sổ xem tệp"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-auto bg-slate-100 p-4 sm:p-6 flex items-center justify-center">
          {hasRealImageData ? (
            <div
              className={`transition-transform duration-200 ${
                zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
              onClick={() => setZoomed((z) => !z)}
            >
              <img
                src={file.dataUrl}
                alt={file.tenFile}
                className={`rounded-lg shadow-lg border border-slate-300 bg-white object-contain mx-auto ${
                  zoomed
                    ? 'max-w-none w-[960px]'
                    : 'max-h-[70vh] max-w-full'
                }`}
              />
            </div>
          ) : hasRealPdfData ? (
            <iframe
              src={file.dataUrl}
              title={file.tenFile}
              className="w-full h-[72vh] rounded-lg border border-slate-300 bg-white shadow"
            />
          ) : documentType === 'repair' ? (
            /* Realistic simulated photo preview for seeded repair attachments */
            <div className="max-w-xl w-full bg-white rounded-xl border border-slate-300 shadow-lg overflow-hidden">
              <div className="bg-slate-900 p-6 flex flex-col items-center justify-center min-h-[260px] text-center relative">
                <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono">
                  CAM-KTX · {file.tenFile}
                </div>
                <div className="w-20 h-20 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center mb-3">
                  <Wrench className="w-10 h-10 text-amber-300" />
                </div>
                <div className="text-white font-semibold text-sm">
                  {title || 'Ảnh hiện trạng sự cố cơ sở vật chất'}
                </div>
                <div className="text-slate-300 text-xs mt-1 max-w-md">
                  {subtitle || 'Ảnh chụp hiện trạng thiết bị tại phòng ký túc xá kèm phiếu báo hỏng.'}
                </div>
                <div className="mt-4 px-3 py-1 rounded-full bg-white/10 text-slate-200 text-[11px] font-mono">
                  {file.loaiFile} · {file.kichThuocKB} KB
                </div>
              </div>
              {metaLines.length > 0 && (
                <div className="p-4 bg-slate-50 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {metaLines.map((m, i) => (
                    <div key={i}>
                      <span className="text-slate-500">{m.label}:</span>{' '}
                      <strong className="text-slate-800">{m.value}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Realistic A4 scanned document preview for seeded priority proofs / PDF mocks */
            <div className="max-w-xl w-full bg-white rounded-lg border border-slate-300 shadow-lg p-6 sm:p-8 text-slate-800 relative">
              <div className="text-center border-b border-slate-300 pb-4 mb-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Cộng hòa Xã hội Chủ nghĩa Việt Nam
                </div>
                <div className="text-xs font-semibold text-slate-700 underline underline-offset-4 mt-0.5">
                  Độc lập - Tự do - Hạnh phúc
                </div>
                <div className="mt-4 text-base font-bold text-[#0A2259] uppercase">
                  {title || 'Giấy tờ minh chứng đối tượng ưu tiên'}
                </div>
                {subtitle && (
                  <div className="text-xs text-slate-500 mt-1">{subtitle}</div>
                )}
              </div>

              <div className="space-y-2.5 text-xs bg-slate-50 border border-slate-200 rounded-md p-4">
                {metaLines.map((m, i) => (
                  <div key={i} className="flex flex-wrap justify-between gap-2 border-b border-dashed border-slate-200 pb-1.5 last:border-b-0 last:pb-0">
                    <span className="text-slate-500">{m.label}:</span>
                    <strong className="text-slate-900 text-right">{m.value}</strong>
                  </div>
                ))}
                <div className="flex flex-wrap justify-between gap-2 pt-1">
                  <span className="text-slate-500">Tệp gốc lưu trữ:</span>
                  <span className="font-mono font-semibold text-[#1B366B]">
                    {file.tenFile} ({file.kichThuocKB} KB)
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-4">
                <div className="text-[11px] text-slate-500 leading-relaxed max-w-xs">
                  Tài liệu minh chứng điện tử được lưu trữ trên Hệ thống Quản lý KTX Trường ĐHSP Hà Nội phục vụ đối chiếu và xét duyệt.
                </div>
                <div className="shrink-0 border-2 border-rose-600/80 text-rose-700 rounded-md px-3 py-1.5 text-center -rotate-3 bg-rose-50/70">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Bản lưu điện tử</span>
                  </div>
                  <div className="text-[10px] font-mono font-semibold">KTX · HNUE</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>
            {hasRealImageData
              ? 'Nhấn vào ảnh hoặc nút Phóng to để xem chi tiết kích thước lớn.'
              : 'Nhấn Esc hoặc Đóng để quay lại màn hình làm việc.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#0A2259] hover:bg-[#14347D] text-white rounded font-semibold text-xs"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

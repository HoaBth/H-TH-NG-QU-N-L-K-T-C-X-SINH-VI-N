import React, { useState } from 'react';
import { Wrench, Send, RotateCcw, AlertTriangle, Eye, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDorm } from '../../context/DormContext';
import { TepDinhKem } from '../../types';
import {
  AttachmentPreviewData,
  AttachmentPreviewModal,
} from '../common/AttachmentPreviewModal';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { getStudentCode } from '../../utils/format';

export const StudentRepairTickets: React.FC = () => {
  const { currentUser } = useAuth();
  const {
    phieuSuaChuas,
    getActiveContractByMaSV,
    submitRepairTicket,
    reportRepairNotSatisfied,
  } = useDorm();

  const maSV = getStudentCode(currentUser);
  const activeHD = getActiveContractByMaSV(maSV);
  const myTickets = phieuSuaChuas.filter((p) => p.maSV === maSV);

  const [loaiSuCo, setLoaiSuCo] = useState('Điện / Chiếu sáng');
  const [moTa, setMoTa] = useState('');
  const [anh, setAnh] = useState<TepDinhKem | null>(null);
  const [reopenNoteMap, setReopenNoteMap] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);
  const [previewData, setPreviewData] = useState<AttachmentPreviewData | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setBanner({ type: 'error', message: 'Chỉ chấp nhận ảnh định dạng JPG hoặc PNG.' });
      return;
    }
    const sizeKB = Math.round(file.size / 1024);
    if (sizeKB > 5120) {
      setBanner({ type: 'error', message: 'Ảnh minh chứng không được vượt quá 5MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAnh({
        tenFile: file.name,
        loaiFile: file.type,
        kichThuocKB: sizeKB,
        dataUrl: String(reader.result),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const res = submitRepairTicket({
      maSV,
      maPhong: activeHD?.maPhong || '',
      loaiSuCo,
      moTa,
      anhMinhChung: anh,
    });
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) {
      setMoTa('');
      setAnh(null);
    }
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Gửi & Theo dõi yêu cầu sửa chữa"
        subtitle="Báo hỏng trang thiết bị trong phòng đang lưu trú và theo dõi tiến độ xử lý của bộ phận kỹ thuật"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2 mb-3 flex items-center gap-1.5">
            <Wrench className="w-4 h-4" />
            <span>Tạo phiếu báo hỏng mới</span>
          </h3>

          {!activeHD ? (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 p-3.5 rounded text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Chỉ sinh viên đang có hợp đồng lưu trú ở trạng thái <strong>Hiệu lực</strong> mới được phép gửi yêu cầu sửa chữa cơ sở vật chất phòng.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <FieldLabel label="Phòng đang lưu trú" />
                <input
                  type="text"
                  disabled
                  value={`Phòng ${activeHD.maPhong} (${activeHD.maGiuong})`}
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded text-xs font-mono font-bold text-slate-700"
                />
              </div>

              <div>
                <FieldLabel label="Loại sự cố" required />
                <select
                  value={loaiSuCo}
                  onChange={(e) => setLoaiSuCo(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white"
                >
                  <option value="Điện / Chiếu sáng">Điện / Chiếu sáng / Ổ cắm</option>
                  <option value="Hệ thống nước">Hệ thống nước / Vòi sen / Bồn rửa</option>
                  <option value="Khóa cửa">Khóa cửa / Bản lề / Cửa sổ</option>
                  <option value="Giường / Tủ / Bàn học">Giường tầng / Tủ đồ / Bàn học</option>
                  <option value="Điều hòa / Quạt / Bình nóng lạnh">
                    Điều hòa / Quạt trần / Bình nóng lạnh
                  </option>
                </select>
              </div>

              <div>
                <FieldLabel label="Mô tả chi tiết tình trạng hư hỏng" required />
                <textarea
                  rows={4}
                  value={moTa}
                  onChange={(e) => setMoTa(e.target.value)}
                  placeholder="Mô tả vị trí thiết bị và hiện tượng hư hỏng..."
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  required
                />
              </div>

              <div>
                <FieldLabel label="Ảnh minh chứng (JPG/PNG tối đa 5MB, tùy chọn)" />
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleImageChange}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50"
                />
                {anh && (
                  <div className="mt-2 space-y-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewData({
                          file: anh,
                          title: `Xem trước ảnh sự cố · Phòng ${activeHD.maPhong}`,
                          subtitle: loaiSuCo,
                          documentType: 'repair',
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[11px] text-emerald-800 font-semibold flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          Đã đính kèm: {anh.tenFile} ({anh.kichThuocKB} KB)
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Eye className="w-3 h-3" />
                        <span>Xem</span>
                      </span>
                    </button>
                    {anh.dataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewData({
                            file: anh,
                            title: `Xem trước ảnh sự cố · Phòng ${activeHD.maPhong}`,
                            subtitle: loaiSuCo,
                            documentType: 'repair',
                          })
                        }
                        className="block w-full rounded border border-slate-200 overflow-hidden bg-slate-50 cursor-pointer"
                      >
                        <img
                          src={anh.dataUrl}
                          alt={anh.tenFile}
                          className="max-h-32 mx-auto object-contain"
                        />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi yêu cầu sửa chữa</span>
              </button>
            </form>
          )}
        </div>

        {/* Submitted Tickets Right */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-[#1B366B] uppercase">
            Lịch sử phiếu sửa chữa của bạn ({myTickets.length})
          </div>
          <div className="divide-y divide-slate-100">
            {myTickets.map((p) => (
              <div key={p.maPhieu} className="p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#1B366B]">
                    {p.maPhieu} · Phòng {p.maPhong} ({p.loaiSuCo})
                  </span>
                  <StatusBadge label={p.trangThai} />
                </div>
                <p className="text-slate-700">{p.moTa}</p>
                {p.anhMinhChung && (
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewData({
                          file: p.anhMinhChung!,
                          title: `Ảnh sự cố ${p.maPhieu} · Phòng ${p.maPhong}`,
                          subtitle: p.loaiSuCo,
                          documentType: 'repair',
                          metaLines: [
                            { label: 'Mã phiếu', value: p.maPhieu },
                            { label: 'Phòng', value: p.maPhong },
                            { label: 'Loại sự cố', value: p.loaiSuCo },
                            { label: 'Ngày gửi', value: p.ngayGui },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-blue-200 bg-slate-50 hover:bg-[#EBF3FF] text-[#1B366B] text-[11px] font-semibold cursor-pointer transition-colors"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{p.anhMinhChung.tenFile}</span>
                      <Eye className="w-3 h-3 ml-1" />
                      <span>Xem ảnh</span>
                    </button>
                  </div>
                )}
                {p.nhanVienKyThuat && (
                  <div className="text-slate-600">
                    Kỹ thuật phụ trách: <strong>{p.nhanVienKyThuat}</strong> · Hẹn:{' '}
                    <span className="font-mono">{p.ngayHenDuKien}</span>
                  </div>
                )}
                {p.ketQuaXuLy && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-2 rounded">
                    <strong>Kết quả xử lý:</strong> {p.ketQuaXuLy}
                  </div>
                )}
                {p.lyDoTuChoi && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 p-2 rounded">
                    <strong>Lý do từ chối:</strong> {p.lyDoTuChoi}
                  </div>
                )}

                {p.trangThai === 'Đã xử lý' && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={reopenNoteMap[p.maPhieu] || ''}
                      onChange={(e) =>
                        setReopenNoteMap((prev) => ({
                          ...prev,
                          [p.maPhieu]: e.target.value,
                        }))
                      }
                      placeholder="Nếu vẫn còn lỗi, mô tả để báo sửa chưa đạt..."
                      className="flex-1 px-2.5 py-1 border border-slate-300 rounded text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const res = reportRepairNotSatisfied(
                          p.maPhieu,
                          reopenNoteMap[p.maPhieu] || ''
                        );
                        setBanner({
                          type: res.success ? 'success' : 'error',
                          message: res.message || '',
                        });
                      }}
                      className="px-2.5 py-1 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded font-semibold inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Báo sửa chưa đạt</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
            {myTickets.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500">
                Bạn chưa gửi yêu cầu sửa chữa nào.
              </div>
            )}
          </div>
        </div>
      </div>

      <AttachmentPreviewModal
        preview={previewData}
        onClose={() => setPreviewData(null)}
      />
    </div>
  );
};

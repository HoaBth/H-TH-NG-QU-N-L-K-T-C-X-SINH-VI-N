import React, { useState } from 'react';
import { Wrench, CheckCircle2, Clock, XCircle, Eye, Image as ImageIcon } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import { TrangThaiPhieuSuaChua } from '../../types';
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

export const RepairTicketManager: React.FC = () => {
  const { phieuSuaChuas, getStudentByMaSV, updateRepairTicketStatus } = useDorm();

  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [selectedId, setSelectedId] = useState(phieuSuaChuas[0]?.maPhieu || '');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);
  const [previewData, setPreviewData] = useState<AttachmentPreviewData | null>(null);

  // Action inputs
  const [techName, setTechName] = useState('Tổ kỹ thuật KTX - Anh Tuấn (0982.333.444)');
  const [ngayHen, setNgayHen] = useState('2026-08-26');
  const [lyDoVatTu, setLyDoVatTu] = useState('');
  const [ketQua, setKetQua] = useState('');
  const [lyDoTuChoi, setLyDoTuChoi] = useState('');
  const [isStudentFault, setIsStudentFault] = useState(false);
  const [denBuTien, setDenBuTien] = useState(150000);

  const filtered = phieuSuaChuas.filter(
    (p) => statusFilter === 'Tất cả' || p.trangThai === statusFilter
  );
  const selectedTicket =
    phieuSuaChuas.find((p) => p.maPhieu === selectedId) || filtered[0] || null;
  const selectedSV = selectedTicket
    ? getStudentByMaSV(selectedTicket.maSV)
    : undefined;

  const handleTransition = (nextStatus: TrangThaiPhieuSuaChua) => {
    if (!selectedTicket) return;
    const res = updateRepairTicketStatus(selectedTicket.maPhieu, {
      trangThai: nextStatus,
      nhanVienKyThuat: techName,
      ngayHenDuKien: ngayHen,
      lyDoChoVatTu: lyDoVatTu,
      ketQuaXuLy: ketQua,
      lyDoTuChoi: lyDoTuChoi,
      denBuSoTien: isStudentFault && nextStatus === 'Đã xử lý' ? denBuTien : 0,
      denBuNoiDung: `Đền bù hư hỏng do sinh viên (${selectedTicket.maPhieu})`,
    });
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) {
      setLyDoVatTu('');
      setKetQua('');
      setLyDoTuChoi('');
      setIsStudentFault(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Tiếp nhận & xử lý yêu cầu sửa chữa cơ sở vật chất"
        subtitle="Theo dõi sự cố phòng ở, phân công tổ kỹ thuật, cập nhật tiến độ xử lý và ghi nhận khoản đền bù nếu do lỗi sinh viên"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left table */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5 items-center justify-between">
            <span className="text-xs font-bold text-[#1B366B] uppercase">
              Danh sách phiếu sự cố ({filtered.length})
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1 border border-slate-300 rounded text-xs bg-white"
            >
              <option value="Tất cả">Tất cả trạng thái</option>
              <option value="Chờ xử lý">Chờ xử lý</option>
              <option value="Đã tiếp nhận">Đã tiếp nhận</option>
              <option value="Đang xử lý">Đang xử lý</option>
              <option value="Chờ vật tư">Chờ vật tư</option>
              <option value="Đã xử lý">Đã xử lý</option>
              <option value="Từ chối">Từ chối</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Mã phiếu</th>
                  <th className="py-2.5 px-3 font-semibold">Phòng / Sinh viên</th>
                  <th className="py-2.5 px-3 font-semibold">Loại sự cố</th>
                  <th className="py-2.5 px-3 font-semibold">Ngày gửi</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const sv = getStudentByMaSV(p.maSV);
                  const active = selectedTicket?.maPhieu === p.maPhieu;
                  return (
                    <tr
                      key={p.maPhieu}
                      onClick={() => setSelectedId(p.maPhieu)}
                      className={`cursor-pointer ${
                        active ? 'bg-[#EBF3FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono font-bold text-[#1B366B]">
                        {p.maPhieu}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold">Phòng {p.maPhong}</div>
                        <div className="text-[11px] text-slate-500">
                          {sv?.hoTen} ({p.maSV})
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-medium">{p.loaiSuCo}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                        {p.ngayGui}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusBadge label={p.trangThai} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right detail & transition panel matching Hình III-21 */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          {selectedTicket ? (
            <>
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#1B366B]">
                    Phiếu {selectedTicket.maPhieu} · Phòng {selectedTicket.maPhong}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Người gửi: {selectedSV?.hoTen} ({selectedTicket.maSV})
                  </p>
                </div>
                <StatusBadge label={selectedTicket.trangThai} />
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-1.5">
                <div>
                  <span className="text-slate-500">Loại sự cố:</span>{' '}
                  <strong>{selectedTicket.loaiSuCo}</strong>
                </div>
                <div className="text-slate-800">{selectedTicket.moTa}</div>
                {selectedTicket.anhMinhChung && (
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewData({
                          file: selectedTicket.anhMinhChung!,
                          title: `Ảnh sự cố ${selectedTicket.maPhieu} · Phòng ${selectedTicket.maPhong}`,
                          subtitle: selectedTicket.loaiSuCo,
                          documentType: 'repair',
                          metaLines: [
                            { label: 'Mã phiếu', value: selectedTicket.maPhieu },
                            { label: 'Phòng', value: selectedTicket.maPhong },
                            {
                              label: 'Sinh viên báo hỏng',
                              value: `${selectedSV?.hoTen || selectedTicket.maSV} (${selectedTicket.maSV})`,
                            },
                            { label: 'Loại sự cố', value: selectedTicket.loaiSuCo },
                            { label: 'Ngày gửi', value: selectedTicket.ngayGui },
                          ],
                        })
                      }
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded border border-blue-200 bg-white hover:bg-[#EBF3FF] text-[#1B366B] text-xs font-semibold cursor-pointer transition-colors text-left"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <ImageIcon className="w-4 h-4 shrink-0" />
                        <span className="truncate">
                          Ảnh đính kèm: {selectedTicket.anhMinhChung.tenFile}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0A2259] text-white text-[11px] shrink-0">
                        <Eye className="w-3 h-3" />
                        <span>Xem ảnh</span>
                      </span>
                    </button>
                    {selectedTicket.anhMinhChung.dataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewData({
                            file: selectedTicket.anhMinhChung!,
                            title: `Ảnh sự cố ${selectedTicket.maPhieu} · Phòng ${selectedTicket.maPhong}`,
                            subtitle: selectedTicket.loaiSuCo,
                            documentType: 'repair',
                            metaLines: [
                              { label: 'Mã phiếu', value: selectedTicket.maPhieu },
                              { label: 'Phòng', value: selectedTicket.maPhong },
                              {
                                label: 'Sinh viên báo hỏng',
                                value: `${selectedSV?.hoTen || selectedTicket.maSV} (${selectedTicket.maSV})`,
                              },
                              { label: 'Loại sự cố', value: selectedTicket.loaiSuCo },
                              { label: 'Ngày gửi', value: selectedTicket.ngayGui },
                            ],
                          })
                        }
                        className="block w-full rounded border border-slate-300 overflow-hidden bg-white cursor-pointer relative group"
                      >
                        <img
                          src={selectedTicket.anhMinhChung.dataUrl}
                          alt={selectedTicket.anhMinhChung.tenFile}
                          className="max-h-40 w-full object-contain mx-auto"
                        />
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[11px] font-medium inline-flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          Nhấn để xem lớn
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Controls based on status */}
              {selectedTicket.trangThai !== 'Đã xử lý' &&
                selectedTicket.trangThai !== 'Từ chối' && (
                  <div className="space-y-3 border-t border-slate-200 pt-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <FieldLabel label="Đơn vị / Nhân viên kỹ thuật" />
                        <input
                          type="text"
                          value={techName}
                          onChange={(e) => setTechName(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                        />
                      </div>
                      <div>
                        <FieldLabel label="Ngày hẹn dự kiến" />
                        <input
                          type="date"
                          value={ngayHen}
                          onChange={(e) => setNgayHen(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <FieldLabel label="Ghi chú kết quả / Lý do chờ vật tư / Từ chối" />
                      <input
                        type="text"
                        value={ketQua || lyDoVatTu || lyDoTuChoi}
                        onChange={(e) => {
                          setKetQua(e.target.value);
                          setLyDoVatTu(e.target.value);
                          setLyDoTuChoi(e.target.value);
                        }}
                        placeholder="Nhập nội dung cập nhật..."
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                      />
                    </div>

                    <div className="bg-amber-50 border border-amber-200 rounded p-2.5 text-xs space-y-2">
                      <label className="flex items-center gap-2 font-semibold text-amber-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isStudentFault}
                          onChange={(e) => setIsStudentFault(e.target.checked)}
                        />
                        <span>Hư hỏng do lỗi sinh viên → Tạo hóa đơn đền bù</span>
                      </label>
                      {isStudentFault && (
                        <input
                          type="number"
                          value={denBuTien}
                          onChange={(e) => setDenBuTien(Number(e.target.value))}
                          className="w-full px-2.5 py-1 border border-amber-300 rounded bg-white font-mono text-xs"
                          placeholder="Số tiền đền bù (VNĐ)"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {selectedTicket.trangThai === 'Chờ xử lý' && (
                        <button
                          type="button"
                          onClick={() => handleTransition('Đã tiếp nhận')}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded"
                        >
                          Tiếp nhận
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleTransition('Đang xử lý')}
                        className="px-3 py-1.5 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center gap-1"
                      >
                        <Wrench className="w-3 h-3" />
                        <span>Giao kỹ thuật / Đang xử lý</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTransition('Chờ vật tư')}
                        className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded flex items-center gap-1"
                      >
                        <Clock className="w-3 h-3" />
                        <span>Chờ vật tư</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTransition('Đã xử lý')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Hoàn tất xử lý</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTransition('Từ chối')}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded flex items-center gap-1"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Từ chối</span>
                      </button>
                    </div>
                  </div>
                )}

              {/* Timeline history */}
              <div className="border-t border-slate-200 pt-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">
                  Lịch sử xử lý
                </h4>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {selectedTicket.lichSuTrangThai.map((item, idx) => (
                    <div
                      key={idx}
                      className="text-xs border-l-2 border-[#1B366B] pl-2.5 py-0.5"
                    >
                      <div className="font-semibold text-slate-800">
                        {item.trangThai}{' '}
                        <span className="text-[11px] font-mono font-normal text-slate-400">
                          ({item.thoiGian})
                        </span>
                      </div>
                      <div className="text-slate-600">{item.ghiChu}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500 text-center py-8">
              Chọn một phiếu sửa chữa để xem chi tiết và xử lý.
            </p>
          )}
        </div>
      </div>

      <AttachmentPreviewModal
        preview={previewData}
        onClose={() => setPreviewData(null)}
      />
    </div>
  );
};

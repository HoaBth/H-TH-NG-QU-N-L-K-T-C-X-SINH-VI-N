import React, { useState } from 'react';
import { FileText, CheckCircle2, AlertCircle, XCircle, Eye } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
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

export const PriorityProofReview: React.FC = () => {
  const {
    minhChungs,
    doiTuongUuTiens,
    getStudentByMaSV,
    reviewPriorityProof,
  } = useDorm();

  const [statusFilter, setStatusFilter] = useState<string>('Tất cả');
  const [selectedId, setSelectedId] = useState<string>(
    minhChungs[0]?.maMinhChung || ''
  );
  const [adjustedGroup, setAdjustedGroup] = useState<string>('');
  const [reasonNote, setReasonNote] = useState<string>('');
  const [flagViolation, setFlagViolation] = useState<boolean>(false);
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);
  const [previewData, setPreviewData] = useState<AttachmentPreviewData | null>(null);

  const filteredList = minhChungs.filter(
    (m) => statusFilter === 'Tất cả' || m.trangThai === statusFilter
  );

  const selectedProof =
    minhChungs.find((m) => m.maMinhChung === selectedId) || filteredList[0] || null;

  const openProofPreview = (mc: typeof minhChungs[number]) => {
    const sv = getStudentByMaSV(mc.maSV);
    const grp = doiTuongUuTiens.find(
      (g) => g.maNhom === (mc.maNhomXacNhan || mc.maNhomDeNghi)
    );
    setPreviewData({
      file: mc.tepDinhKem,
      title: `Minh chứng ${mc.maMinhChung} · Nhóm ${mc.maNhomDeNghi}`,
      subtitle: `${sv?.hoTen || mc.maSV} (${mc.maSV})`,
      documentType: 'priority',
      metaLines: [
        { label: 'Mã minh chứng', value: mc.maMinhChung },
        { label: 'Sinh viên', value: `${sv?.hoTen || mc.maSV} (${mc.maSV})` },
        { label: 'Khoa / Lớp', value: `${sv?.khoa || '-'} · ${sv?.lop || '-'}` },
        {
          label: 'Nhóm đề nghị',
          value: `${mc.maNhomDeNghi} - ${grp?.tenNhom || ''}`,
        },
        { label: 'Ngày gửi', value: mc.ngayGui },
        { label: 'Trạng thái', value: mc.trangThai },
      ],
    });
  };

  const handleSelectRow = (id: string, defaultGroup: string) => {
    setSelectedId(id);
    setAdjustedGroup(defaultGroup);
    setReasonNote('');
    setFlagViolation(false);
  };

  const handleAction = (decision: 'Đã xác nhận' | 'Cần bổ sung' | 'Từ chối') => {
    if (!selectedProof) return;
    setBanner(null);
    const chosenGroup = adjustedGroup || selectedProof.maNhomDeNghi;
    const res = reviewPriorityProof(
      selectedProof.maMinhChung,
      decision,
      decision === 'Đã xác nhận' ? chosenGroup : null,
      reasonNote,
      flagViolation
    );
    if (!res.success) {
      setBanner({ type: 'error', message: res.message || '' });
      return;
    }
    setBanner({ type: 'success', message: res.message || '' });
    setReasonNote('');
    setFlagViolation(false);
  };

  const selectedSV = selectedProof ? getStudentByMaSV(selectedProof.maSV) : undefined;
  const proposedGrp = selectedProof
    ? doiTuongUuTiens.find((g) => g.maNhom === selectedProof.maNhomDeNghi)
    : undefined;

  return (
    <div className="space-y-4">
      <PageTitle
        title="Xét duyệt minh chứng đối tượng ưu tiên"
        subtitle="Kiểm tra giấy tờ ưu tiên, xác nhận hoặc điều chỉnh nhóm ưu tiên và tự động cập nhật điểm xét duyệt đơn KTX"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Table matching Hình III-9 */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#1B366B] uppercase">
              Danh sách hồ sơ minh chứng ({filteredList.length})
            </span>
            <div className="flex gap-1.5 flex-wrap">
              {['Tất cả', 'Chờ xét duyệt', 'Đã xác nhận', 'Cần bổ sung', 'Từ chối'].map(
                (st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                      statusFilter === st
                        ? 'bg-[#1B366B] text-white border-[#1B366B]'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Mã MC</th>
                  <th className="py-2.5 px-3 font-semibold">Sinh viên</th>
                  <th className="py-2.5 px-3 font-semibold">Nhóm đề nghị</th>
                  <th className="py-2.5 px-3 font-semibold">Ngày gửi</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Minh chứng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredList.map((mc) => {
                  const sv = getStudentByMaSV(mc.maSV);
                  const active = selectedProof?.maMinhChung === mc.maMinhChung;
                  return (
                    <tr
                      key={mc.maMinhChung}
                      onClick={() => handleSelectRow(mc.maMinhChung, mc.maNhomDeNghi)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-[#EBF3FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono font-bold text-[#1B366B]">
                        {mc.maMinhChung}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800">{sv?.hoTen || mc.maSV}</div>
                        <div className="text-[11px] font-mono text-slate-500">{mc.maSV}</div>
                      </td>
                      <td className="py-2.5 px-3 font-semibold">
                        {mc.maNhomDeNghi}
                        {mc.maNhomXacNhan && mc.maNhomXacNhan !== mc.maNhomDeNghi && (
                          <span className="text-[#1B366B] ml-1">→ {mc.maNhomXacNhan}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 font-mono">{mc.ngayGui}</td>
                      <td className="py-2.5 px-3">
                        <StatusBadge label={mc.trangThai} />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectRow(mc.maMinhChung, mc.maNhomDeNghi);
                            openProofPreview(mc);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1B366B] text-[11px] font-semibold"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Xem</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredList.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      Không có hồ sơ minh chứng nào trong bộ lọc hiện tại.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Detail Review Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          {selectedProof ? (
            <>
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#1B366B]">
                    Chi tiết minh chứng: {selectedProof.maMinhChung}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {selectedSV?.hoTen} ({selectedProof.maSV}) · {selectedSV?.khoa}
                  </p>
                </div>
                <StatusBadge label={selectedProof.trangThai} />
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-2">
                <div>
                  <span className="text-slate-500">Nhóm đề nghị:</span>{' '}
                  <strong className="text-slate-900">
                    {selectedProof.maNhomDeNghi} (Mức ưu tiên {proposedGrp?.mucUuTien})
                  </strong>
                </div>
                <div className="text-slate-700">{proposedGrp?.tenNhom}</div>
                <div className="pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => openProofPreview(selectedProof)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-blue-200 bg-white hover:bg-[#EBF3FF] text-[#1B366B] font-semibold transition-colors text-left cursor-pointer group"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 shrink-0" />
                      <span className="truncate">{selectedProof.tepDinhKem.tenFile}</span>
                      <span className="text-slate-400 font-mono shrink-0">
                        ({selectedProof.tepDinhKem.kichThuocKB} KB)
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] bg-[#0A2259] text-white px-2 py-0.5 rounded shrink-0 group-hover:bg-[#14347D]">
                      <Eye className="w-3 h-3" />
                      <span>Xem tệp</span>
                    </span>
                  </button>
                </div>
                {selectedProof.tepDinhKem.dataUrl &&
                  selectedProof.tepDinhKem.loaiFile.startsWith('image/') && (
                    <button
                      type="button"
                      onClick={() => openProofPreview(selectedProof)}
                      className="block w-full text-left group relative overflow-hidden rounded border border-slate-300 bg-white cursor-pointer"
                      title="Nhấn để phóng to ảnh minh chứng"
                    >
                      <img
                        src={selectedProof.tepDinhKem.dataUrl}
                        alt="Xem trước minh chứng"
                        className="max-h-44 w-full object-contain mx-auto transition-transform group-hover:scale-[1.02]"
                      />
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[11px] font-medium inline-flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        Nhấn để phóng to
                      </span>
                    </button>
                  )}
              </div>

              {selectedProof.lyDo && (
                <div className="text-xs bg-amber-50 border border-amber-200 text-amber-900 p-2.5 rounded">
                  <strong>Ghi chú xét duyệt trước đó:</strong> {selectedProof.lyDo}
                </div>
              )}

              <div>
                <FieldLabel label="Xác nhận / Điều chỉnh nhóm ưu tiên" />
                <select
                  value={adjustedGroup || selectedProof.maNhomXacNhan || selectedProof.maNhomDeNghi}
                  onChange={(e) => setAdjustedGroup(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white focus:outline-none focus:border-[#1B366B]"
                >
                  {doiTuongUuTiens.map((g) => (
                    <option key={g.maNhom} value={g.maNhom}>
                      [{g.maNhom} - Mức {g.mucUuTien}] {g.tenNhom}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel label="Ghi chú / Lý do (bắt buộc nếu Yêu cầu bổ sung hoặc Từ chối)" />
                <textarea
                  rows={3}
                  value={reasonNote}
                  onChange={(e) => setReasonNote(e.target.value)}
                  placeholder="Nhập nhận xét hồ sơ hoặc yêu cầu bổ sung..."
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#1B366B]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-rose-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={flagViolation}
                  onChange={(e) => setFlagViolation(e.target.checked)}
                />
                <span>Đánh dấu giả mạo / lập biên bản vi phạm nếu Từ chối</span>
              </label>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleAction('Đã xác nhận')}
                  className="py-2 px-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded flex items-center justify-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Xác nhận</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('Cần bổ sung')}
                  className="py-2 px-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded flex items-center justify-center gap-1"
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Y/c bổ sung</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('Từ chối')}
                  className="py-2 px-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded flex items-center justify-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Từ chối</span>
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500 text-center py-8">
              Chọn một hồ sơ minh chứng ở bảng bên trái để xem chi tiết và xét duyệt.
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

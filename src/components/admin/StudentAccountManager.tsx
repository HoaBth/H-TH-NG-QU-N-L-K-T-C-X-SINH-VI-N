import React, { useState } from 'react';
import { Search, Eye, KeyRound, Lock, Unlock, X, AlertTriangle, FileText, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDorm } from '../../context/DormContext';
import { SinhVien } from '../../types';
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
import { formatDateVN, getStudentCode } from '../../utils/format';

export const StudentAccountManager: React.FC = () => {
  const { taiKhoans, resetAllPasswordsToDefault } = useAuth();
  const {
    sinhViens,
    hopDongs,
    minhChungs,
    doiTuongUuTiens,
    toggleAccountLock,
    adminResetPassword,
  } = useDorm();

  const [keyword, setKeyword] = useState('');
  const [khoaFilter, setKhoaFilter] = useState('Tất cả');
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  const [viewingSV, setViewingSV] = useState<SinhVien | null>(null);
  const [lockTargetId, setLockTargetId] = useState<string | null>(null);
  const [lockReason, setLockReason] = useState('');
  const [previewData, setPreviewData] = useState<AttachmentPreviewData | null>(null);

  const khoaList = Array.from(new Set(sinhViens.map((s) => s.khoa).filter(Boolean)));

  const mergedRows = sinhViens
    .map((sv) => {
      const tk = taiKhoans.find((t) => t.idTaiKhoan === sv.idTaiKhoan);
      const activeContract = hopDongs.find(
        (h) => h.maSV === sv.maSV && h.trangThai === 'Hiệu lực'
      );
      return { sv, tk, activeContract };
    })
    .filter(({ sv, tk }) => {
      const q = keyword.trim().toLowerCase();
      const matchKeyword =
        !q ||
        sv.maSV.toLowerCase().includes(q) ||
        sv.hoTen.toLowerCase().includes(q) ||
        sv.email.toLowerCase().includes(q);
      const matchKhoa = khoaFilter === 'Tất cả' || sv.khoa === khoaFilter;
      const matchStatus = statusFilter === 'Tất cả' || tk?.trangThai === statusFilter;
      return matchKeyword && matchKhoa && matchStatus;
    });

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBatchReset = () => {
    if (selectedIds.length === 0) return;
    let ok = 0;
    selectedIds.forEach((id) => {
      const res = adminResetPassword(id);
      if (res.success) ok++;
    });
    setBanner({
      type: 'success',
      message: `Đã cấp lại mật khẩu tạm và gửi thông báo cho ${ok}/${selectedIds.length} tài khoản được chọn.`,
    });
    setSelectedIds([]);
  };

  const handleOpenLockModal = (idTaiKhoan: string) => {
    const tk = taiKhoans.find((t) => t.idTaiKhoan === idTaiKhoan);
    if (!tk) return;
    if (tk.trangThai === 'Khóa') {
      const res = toggleAccountLock(idTaiKhoan);
      setBanner({
        type: res.success ? 'success' : 'error',
        message: res.message || '',
      });
    } else {
      setLockTargetId(idTaiKhoan);
      setLockReason('');
    }
  };

  const handleConfirmLock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockTargetId) return;
    const res = toggleAccountLock(lockTargetId, lockReason);
    if (!res.success) {
      setBanner({ type: 'error', message: res.message || '' });
      return;
    }
    setBanner({ type: 'success', message: res.message || '' });
    setLockTargetId(null);
    setLockReason('');
  };

  const lockTargetTK = taiKhoans.find((t) => t.idTaiKhoan === lockTargetId);
  const lockTargetHasActiveContract = lockTargetTK
    ? hopDongs.some(
        (h) => h.maSV === getStudentCode(lockTargetTK) && h.trangThai === 'Hiệu lực'
      )
    : false;

  return (
    <div className="space-y-4">
      <PageTitle
        title="Quản lý thông tin sinh viên & tài khoản"
        subtitle="Tra cứu hồ sơ cá nhân, lịch sử lưu trú, cấp lại mật khẩu và khóa/mở khóa tài khoản sinh viên"
        rightSlot={
          <button
            type="button"
            onClick={() => {
              resetAllPasswordsToDefault();
              setBanner({
                type: 'success',
                message: 'Đã khôi phục mật khẩu mặc định ban đầu cho toàn bộ tài khoản!',
              });
            }}
            className="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-[#1B366B] rounded text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục MK mặc định tất cả</span>
          </button>
        }
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      {/* Filters bar matching Hình III-7 */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[220px]">
          <FieldLabel label="Tìm kiếm Mã SV, Họ tên, Email" />
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Nhập mã SV hoặc họ tên..."
              className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#1B366B]"
            />
          </div>
        </div>

        <div className="w-48">
          <FieldLabel label="Khoa" />
          <select
            value={khoaFilter}
            onChange={(e) => setKhoaFilter(e.target.value)}
            className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm bg-white"
          >
            <option value="Tất cả">Tất cả các khoa</option>
            {khoaList.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        <div className="w-48">
          <FieldLabel label="Trạng thái tài khoản" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm bg-white"
          >
            <option value="Tất cả">Tất cả trạng thái</option>
            <option value="Hoạt động">Hoạt động</option>
            <option value="Chưa kích hoạt">Chưa kích hoạt</option>
            <option value="Khóa">Khóa</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={handleBatchReset}
            className="px-3.5 py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Cấp lại MK ({selectedIds.length})</span>
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3 w-8">
                <input
                  type="checkbox"
                  checked={
                    mergedRows.length > 0 &&
                    mergedRows.every(({ tk }) => tk && selectedIds.includes(tk.idTaiKhoan))
                  }
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedIds(
                        mergedRows.map(({ tk }) => tk?.idTaiKhoan || '').filter(Boolean)
                      );
                    } else {
                      setSelectedIds([]);
                    }
                  }}
                />
              </th>
              <th className="py-2.5 px-3 font-semibold">Mã SV</th>
              <th className="py-2.5 px-3 font-semibold">Họ và tên</th>
              <th className="py-2.5 px-3 font-semibold">Khoa / Lớp</th>
              <th className="py-2.5 px-3 font-semibold">Email / SĐT</th>
              <th className="py-2.5 px-3 font-semibold">Phòng hiện tại</th>
              <th className="py-2.5 px-3 font-semibold">Hồ sơ</th>
              <th className="py-2.5 px-3 font-semibold">Tài khoản</th>
              <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {mergedRows.map(({ sv, tk, activeContract }) => (
              <tr key={sv.maSV} className="hover:bg-slate-50">
                <td className="py-2.5 px-3">
                  {tk && (
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(tk.idTaiKhoan)}
                      onChange={() => handleToggleSelect(tk.idTaiKhoan)}
                    />
                  )}
                </td>
                <td className="py-2.5 px-3 font-mono font-bold text-[#1B366B]">
                  {sv.maSV}
                </td>
                <td className="py-2.5 px-3 font-semibold text-slate-800">{sv.hoTen}</td>
                <td className="py-2.5 px-3 text-slate-600">
                  <div>{sv.khoa || '—'}</div>
                  <div className="text-[11px] text-slate-400">{sv.lop || '—'}</div>
                </td>
                <td className="py-2.5 px-3">
                  <div>{sv.email}</div>
                  <div className="text-[11px] font-mono text-slate-500">
                    {sv.soDienThoai || 'Chưa cập nhật'}
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  {activeContract ? (
                    <StatusBadge
                      label={`${activeContract.maPhong} (${activeContract.maGiuong.split('-').pop()})`}
                      tone="blue"
                    />
                  ) : (
                    <span className="text-slate-400">Chưa lưu trú</span>
                  )}
                </td>
                <td className="py-2.5 px-3">
                  <StatusBadge label={sv.trangThaiHoSo} />
                </td>
                <td className="py-2.5 px-3">
                  <StatusBadge label={tk?.trangThai || 'Không rõ'} />
                </td>
                <td className="py-2.5 px-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => setViewingSV(sv)}
                      className="px-2 py-1 border border-slate-300 rounded hover:bg-slate-100 text-slate-700 font-semibold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Hồ sơ</span>
                    </button>
                    {tk && (
                      <>
                        <button
                          onClick={() => {
                            const res = adminResetPassword(tk.idTaiKhoan);
                            setBanner({
                              type: res.success ? 'success' : 'error',
                              message: res.message || '',
                            });
                          }}
                          className="px-2 py-1 border border-blue-200 bg-[#EBF3FF] rounded hover:bg-blue-100 text-[#1B366B] font-semibold inline-flex items-center gap-1"
                          title="Cấp lại mật khẩu"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>Cấp MK</span>
                        </button>
                        <button
                          onClick={() => handleOpenLockModal(tk.idTaiKhoan)}
                          className={`px-2 py-1 border rounded font-semibold inline-flex items-center gap-1 ${
                            tk.trangThai === 'Khóa'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {tk.trangThai === 'Khóa' ? (
                            <>
                              <Unlock className="w-3 h-3" />
                              <span>Mở khóa</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" />
                              <span>Khóa</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Xem hồ sơ & Lịch sử lưu trú */}
      {viewingSV && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#1B366B]">
                  Hồ sơ sinh viên: {viewingSV.hoTen} ({viewingSV.maSV})
                </h3>
                <p className="text-xs text-slate-500">
                  Khoa {viewingSV.khoa || '—'} · Lớp {viewingSV.lop || '—'}
                </p>
              </div>
              <button
                onClick={() => setViewingSV(null)}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded border border-slate-200">
              <div>
                <span className="text-slate-500">Ngày sinh:</span>{' '}
                <strong className="font-mono">{viewingSV.ngaySinh}</strong>
              </div>
              <div>
                <span className="text-slate-500">Giới tính:</span>{' '}
                <strong>{viewingSV.gioiTinh || 'Chưa cập nhật'}</strong>
              </div>
              <div>
                <span className="text-slate-500">Email:</span> <strong>{viewingSV.email}</strong>
              </div>
              <div>
                <span className="text-slate-500">Số điện thoại:</span>{' '}
                <strong className="font-mono">{viewingSV.soDienThoai || 'Chưa cập nhật'}</strong>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Địa chỉ thường trú:</span>{' '}
                <strong>{viewingSV.diaChiThuongTru || 'Chưa cập nhật'}</strong>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Liên hệ khẩn cấp:</span>{' '}
                <strong>
                  {viewingSV.nguoiLienHeKhanCap.hoTen
                    ? `${viewingSV.nguoiLienHeKhanCap.hoTen} (${viewingSV.nguoiLienHeKhanCap.moiQuanHe}) - ${viewingSV.nguoiLienHeKhanCap.soDienThoai}`
                    : 'Chưa cập nhật'}
                </strong>
              </div>
              <div className="col-span-2 border-t border-slate-200 pt-2">
                <span className="text-slate-500">Đối tượng ưu tiên (tích hợp hồ sơ):</span>{' '}
                <strong className="text-[#1B366B]">
                  {viewingSV.doiTuongUuTien
                    ? `[Mức ${viewingSV.doiTuongUuTien.mucUuTien} - ${viewingSV.doiTuongUuTien.maNhom}] ${viewingSV.doiTuongUuTien.tenNhom}`
                    : 'Không thuộc diện ưu tiên'}
                </strong>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#1B366B] uppercase mb-2">
                Đối tượng ưu tiên & Minh chứng
              </h4>
              {minhChungs.filter((m) => m.maSV === viewingSV.maSV).length === 0 ? (
                <p className="text-xs text-slate-500">Không có hồ sơ ưu tiên.</p>
              ) : (
                <div className="space-y-1.5">
                  {minhChungs
                    .filter((m) => m.maSV === viewingSV.maSV)
                    .map((mc) => {
                      const grp = doiTuongUuTiens.find(
                        (g) => g.maNhom === (mc.maNhomXacNhan || mc.maNhomDeNghi)
                      );
                      return (
                        <div
                          key={mc.maMinhChung}
                          className="flex items-center justify-between gap-2 text-xs p-2.5 border border-slate-200 rounded bg-slate-50/70"
                        >
                          <div className="min-w-0 space-y-1">
                            <div>
                              <strong>{mc.maNhomXacNhan || mc.maNhomDeNghi}</strong>:{' '}
                              {grp?.tenNhom}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewData({
                                  file: mc.tepDinhKem,
                                  title: `Minh chứng ${mc.maMinhChung} · Nhóm ${mc.maNhomXacNhan || mc.maNhomDeNghi}`,
                                  subtitle: `${viewingSV.hoTen} (${viewingSV.maSV})`,
                                  documentType: 'priority',
                                  metaLines: [
                                    { label: 'Mã minh chứng', value: mc.maMinhChung },
                                    { label: 'Sinh viên', value: `${viewingSV.hoTen} (${viewingSV.maSV})` },
                                    { label: 'Nhóm ưu tiên', value: `${mc.maNhomXacNhan || mc.maNhomDeNghi} - ${grp?.tenNhom || ''}` },
                                    { label: 'Ngày gửi', value: mc.ngayGui },
                                    { label: 'Trạng thái', value: mc.trangThai },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1B366B] hover:underline cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 shrink-0" />
                              <span>{mc.tepDinhKem.tenFile}</span>
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-100 text-[#0A2259]">
                                <Eye className="w-3 h-3" />
                                Xem minh chứng
                              </span>
                            </button>
                          </div>
                          <StatusBadge label={mc.trangThai} />
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#1B366B] uppercase mb-2">
                Lịch sử lưu trú & Hợp đồng
              </h4>
              {hopDongs.filter((h) => h.maSV === viewingSV.maSV).length === 0 ? (
                <p className="text-xs text-slate-500">Sinh viên chưa có hợp đồng lưu trú nào.</p>
              ) : (
                <table className="w-full text-xs text-left border border-slate-200">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="py-1.5 px-2.5">Mã HĐ</th>
                      <th className="py-1.5 px-2.5">Phòng / Giường</th>
                      <th className="py-1.5 px-2.5">Học kỳ</th>
                      <th className="py-1.5 px-2.5">Thời hạn</th>
                      <th className="py-1.5 px-2.5">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hopDongs
                      .filter((h) => h.maSV === viewingSV.maSV)
                      .map((h) => (
                        <tr key={h.maHopDong}>
                          <td className="py-1.5 px-2.5 font-mono font-semibold">{h.maHopDong}</td>
                          <td className="py-1.5 px-2.5">
                            {h.maPhong} ({h.maGiuong})
                          </td>
                          <td className="py-1.5 px-2.5">
                            {h.hocKy} ({h.namHoc})
                          </td>
                          <td className="py-1.5 px-2.5 font-mono">
                            {formatDateVN(h.ngayBatDau)} - {formatDateVN(h.ngayKetThuc)}
                          </td>
                          <td className="py-1.5 px-2.5">
                            <StatusBadge label={h.trangThai} />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Khóa tài khoản matching Hình III-7 */}
      {lockTargetId && lockTargetTK && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmLock}
            className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-rose-700">
                Xác nhận khóa tài khoản ({lockTargetTK.tenDangNhap})
              </h3>
              <button
                type="button"
                onClick={() => setLockTargetId(null)}
                className="p-1 text-slate-400 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {lockTargetHasActiveContract && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 p-3 rounded text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Cảnh báo: Sinh viên này hiện đang có hợp đồng KTX ở trạng thái{' '}
                  <strong>Hiệu lực</strong>. Sau khi khóa, sinh viên sẽ không thể đăng nhập thanh toán hóa đơn hay gửi yêu cầu sửa chữa.
                </span>
              </div>
            )}

            <div>
              <FieldLabel label="Lý do khóa tài khoản" required />
              <textarea
                rows={3}
                value={lockReason}
                onChange={(e) => setLockReason(e.target.value)}
                placeholder="Nhập lý do cụ thể..."
                className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#1B366B]"
                required
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLockTargetId(null)}
                className="px-4 py-1.5 border border-slate-300 rounded text-xs font-semibold text-slate-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold"
              >
                Xác nhận khóa
              </button>
            </div>
          </form>
        </div>
      )}

      <AttachmentPreviewModal
        preview={previewData}
        onClose={() => setPreviewData(null)}
      />
    </div>
  );
};

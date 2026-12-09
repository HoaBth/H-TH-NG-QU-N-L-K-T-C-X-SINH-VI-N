import React, { useState } from 'react';
import { Save, Upload, FileText, Eye } from 'lucide-react';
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

export const StudentProfilePriority: React.FC = () => {
  const { currentUser } = useAuth();
  const {
    doiTuongUuTiens,
    minhChungs,
    hopDongs,
    donDangKys,
    getStudentByMaSV,
    getActiveContractByMaSV,
    updateStudentProfile,
    submitPriorityProof,
  } = useDorm();

  const maSV = getStudentCode(currentUser);
  const sv = getStudentByMaSV(maSV);
  const activeHD = getActiveContractByMaSV(maSV);
  const isResident = Boolean(activeHD);
  const isAllocatedAwaitingPayment =
    !isResident &&
    donDangKys.some(
      (d) =>
        d.maSV === maSV &&
        d.trangThai === 'Đã xếp phòng' &&
        d.trangThaiXacNhanPhong !== 'Đã hủy do quá hạn' &&
        d.trangThaiXacNhanPhong !== 'Đã xác nhận giữ phòng'
    );

  const myProofs = minhChungs.filter((m) => m.maSV === maSV);
  const approvedProof = myProofs.find((m) => m.trangThai === 'Đã xác nhận');
  const approvedGroupFromProof = approvedProof
    ? doiTuongUuTiens.find(
        (g) => g.maNhom === (approvedProof.maNhomXacNhan || approvedProof.maNhomDeNghi)
      )
    : undefined;
  const integratedPriority =
    sv?.doiTuongUuTien ||
    (approvedProof && approvedGroupFromProof
      ? {
          maNhom: approvedGroupFromProof.maNhom,
          tenNhom: approvedGroupFromProof.tenNhom,
          mucUuTien: approvedGroupFromProof.mucUuTien,
          ngayXacNhan: approvedProof.ngayXetDuyet || approvedProof.ngayGui,
          ngayHetHan: approvedProof.ngayHetHan || null,
          maMinhChung: approvedProof.maMinhChung,
        }
      : null);

  // Chỉ hiển thị khu vực gửi minh chứng ưu tiên trước khi xét duyệt/nhập KTX và khi chưa có đối tượng ưu tiên tích hợp
  const showPrioritySubmission =
    !isResident && !isAllocatedAwaitingPayment && !integratedPriority;

  const [gioiTinh, setGioiTinh] = useState<'Nam' | 'Nữ' | ''>(sv?.gioiTinh || '');
  const [khoa, setKhoa] = useState(sv?.khoa || '');
  const [nganhHoc, setNganhHoc] = useState(sv?.nganhHoc || '');
  const [lop, setLop] = useState(sv?.lop || '');
  const [soDienThoai, setSoDienThoai] = useState(sv?.soDienThoai || '');
  const [diaChi, setDiaChi] = useState(sv?.diaChiThuongTru || '');
  const [khanCapTen, setKhanCapTen] = useState(sv?.nguoiLienHeKhanCap.hoTen || '');
  const [khanCapSdt, setKhanCapSdt] = useState(sv?.nguoiLienHeKhanCap.soDienThoai || '');
  const [khanCapQh, setKhanCapQh] = useState(sv?.nguoiLienHeKhanCap.moiQuanHe || 'Bố');

  const [selectedNhom, setSelectedNhom] = useState(doiTuongUuTiens[0]?.maNhom || 'UT1');
  const [attachedFile, setAttachedFile] = useState<TepDinhKem | null>(null);
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);
  const [previewData, setPreviewData] = useState<AttachmentPreviewData | null>(null);

  const chosenGroup = doiTuongUuTiens.find((g) => g.maNhom === selectedNhom);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const res = updateStudentProfile(maSV, {
      gioiTinh,
      khoa,
      nganhHoc,
      lop,
      soDienThoai,
      diaChiThuongTru: diaChi,
      nguoiLienHeKhanCap: {
        hoTen: khanCapTen,
        soDienThoai: khanCapSdt,
        moiQuanHe: khanCapQh,
      },
    });
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      setBanner({
        type: 'error',
        message: 'Chỉ chấp nhận tệp minh chứng định dạng JPG, PNG hoặc PDF.',
      });
      return;
    }
    const sizeKB = Math.round(file.size / 1024);
    if (sizeKB > 5120) {
      setBanner({
        type: 'error',
        message: 'Dung lượng tệp vượt quá giới hạn cho phép (tối đa 5 MB).',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachedFile({
        tenFile: file.name,
        loaiFile: file.type,
        kichThuocKB: sizeKB,
        dataUrl: String(reader.result),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadProof = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const fileToSend: TepDinhKem = attachedFile || {
      tenFile: `minh_chung_${selectedNhom.toLowerCase()}_${maSV.toLowerCase()}.pdf`,
      loaiFile: 'application/pdf',
      kichThuocKB: 380,
    };
    const res = submitPriorityProof(maSV, selectedNhom, fileToSend);
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) setAttachedFile(null);
  };

  // Unused in render directly except verifying existence in context
  void hopDongs;

  return (
    <div className="space-y-4">
      <PageTitle
        title={
          showPrioritySubmission
            ? 'Hồ sơ cá nhân & Đăng ký đối tượng ưu tiên'
            : 'Hồ sơ cá nhân sinh viên'
        }
        subtitle={
          showPrioritySubmission
            ? 'Hoàn thiện đầy đủ hồ sơ bắt buộc để đủ điều kiện đăng ký ở Ký túc xá và nộp giấy tờ ưu tiên (nếu có)'
            : 'Thông tin cá nhân và đối tượng ưu tiên đã xét duyệt được tích hợp trực tiếp trong hồ sơ sinh viên'
        }
        rightSlot={
          <StatusBadge label={`Hồ sơ: ${sv?.trangThaiHoSo || 'Chưa đầy đủ'}`} />
        }
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div
        className={
          showPrioritySubmission
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
            : 'max-w-3xl'
        }
      >
        {/* Form Profile */}
        <form
          onSubmit={handleSaveProfile}
          className={`${
            showPrioritySubmission ? 'lg:col-span-6' : 'w-full'
          } bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3.5`}
        >
          <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2">
            Thông tin cá nhân sinh viên
          </h3>

          <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500">Mã sinh viên:</span>{' '}
              <strong className="font-mono">{sv?.maSV}</strong>
            </div>
            <div>
              <span className="text-slate-500">Họ và tên:</span> <strong>{sv?.hoTen}</strong>
            </div>
            <div>
              <span className="text-slate-500">Ngày sinh:</span>{' '}
              <strong className="font-mono">{sv?.ngaySinh}</strong>
            </div>
            <div>
              <span className="text-slate-500">Email:</span> <strong>{sv?.email}</strong>
            </div>
          </div>

          {/* Đối tượng ưu tiên tích hợp sẵn trong hồ sơ sinh viên */}
          <div className="bg-[#EBF3FF]/70 border border-blue-200 rounded-lg p-3.5 text-xs space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#1B366B]">
                Đối tượng ưu tiên (Tích hợp trong hồ sơ)
              </span>
              {integratedPriority ? (
                <StatusBadge label="Đã xác nhận" />
              ) : (
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-semibold">
                  {isResident ? 'Không thuộc diện ưu tiên' : 'Chưa xác nhận ưu tiên'}
                </span>
              )}
            </div>

            {integratedPriority ? (
              <div className="space-y-1 text-slate-700">
                <div>
                  Nhóm ưu tiên:{' '}
                  <strong className="text-[#1B366B]">
                    [Mức {integratedPriority.mucUuTien} - {integratedPriority.maNhom}]{' '}
                    {integratedPriority.tenNhom}
                  </strong>
                </div>
                <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                  {integratedPriority.ngayXacNhan && (
                    <span>
                      Ngày xét duyệt:{' '}
                      <strong className="font-mono">{integratedPriority.ngayXacNhan}</strong>
                    </span>
                  )}
                  {integratedPriority.ngayHetHan && (
                    <span>
                      Hiệu lực đến:{' '}
                      <strong className="font-mono">{integratedPriority.ngayHetHan}</strong>
                    </span>
                  )}
                </div>
                {approvedProof && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewData({
                          file: approvedProof.tepDinhKem,
                          title: `Minh chứng ${approvedProof.maMinhChung} · Nhóm ${integratedPriority.maNhom}`,
                          subtitle: `${sv?.hoTen || maSV} (${maSV})`,
                          documentType: 'priority',
                          metaLines: [
                            { label: 'Mã minh chứng', value: approvedProof.maMinhChung },
                            {
                              label: 'Nhóm ưu tiên',
                              value: `${integratedPriority.maNhom} - ${integratedPriority.tenNhom}`,
                            },
                            { label: 'Ngày xét duyệt', value: integratedPriority.ngayXacNhan || '—' },
                            { label: 'Trạng thái', value: approvedProof.trangThai },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-blue-300 bg-white hover:bg-blue-50 text-[#1B366B] font-semibold text-[11px]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Xem minh chứng đã duyệt ({approvedProof.tepDinhKem.tenFile})</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-600">
                {isResident
                  ? 'Sinh viên đang lưu trú tại KTX (Mức 7 - Không thuộc diện ưu tiên). Hồ sơ lưu trú đã được hoàn tất và không cần nộp thêm minh chứng ưu tiên.'
                  : isAllocatedAwaitingPayment
                  ? 'Hồ sơ đăng ký của bạn đã được xếp phòng. Thông tin ưu tiên được quản lý theo hồ sơ đã duyệt.'
                  : 'Chưa ghi nhận đối tượng ưu tiên trong hồ sơ. Nếu thuộc diện chính sách ưu tiên, vui lòng nộp minh chứng ở khung bên cạnh để Ban Quản lý xét duyệt và tích hợp vào hồ sơ.'}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Giới tính" required />
              <select
                value={gioiTinh}
                onChange={(e) => setGioiTinh(e.target.value as 'Nam' | 'Nữ' | '')}
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white"
                required
              >
                <option value="">-- Chọn giới tính --</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Số điện thoại (10 chữ số)" required />
              <input
                type="text"
                value={soDienThoai}
                onChange={(e) => setSoDienThoai(e.target.value)}
                placeholder="0912345678"
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <FieldLabel label="Khoa" required />
              <input
                type="text"
                value={khoa}
                onChange={(e) => setKhoa(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded text-xs"
                required
              />
            </div>
            <div>
              <FieldLabel label="Ngành học" />
              <input
                type="text"
                value={nganhHoc}
                onChange={(e) => setNganhHoc(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <FieldLabel label="Lớp" required />
              <input
                type="text"
                value={lop}
                onChange={(e) => setLop(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded text-xs"
                required
              />
            </div>
          </div>

          <div>
            <FieldLabel label="Địa chỉ thường trú" required />
            <input
              type="text"
              value={diaChi}
              onChange={(e) => setDiaChi(e.target.value)}
              placeholder="Số nhà, xã/phường, quận/huyện, tỉnh/thành phố"
              className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
              required
            />
          </div>

          <div className="border-t border-slate-200 pt-3">
            <h4 className="text-xs font-bold text-slate-700 mb-2">
              Người liên hệ khẩn cấp (Gia đình)
            </h4>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <FieldLabel label="Họ tên" required />
                <input
                  type="text"
                  value={khanCapTen}
                  onChange={(e) => setKhanCapTen(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                  required
                />
              </div>
              <div>
                <FieldLabel label="SĐT (10 số)" required />
                <input
                  type="text"
                  value={khanCapSdt}
                  onChange={(e) => setKhanCapSdt(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono"
                  required
                />
              </div>
              <div>
                <FieldLabel label="Quan hệ" required />
                <input
                  type="text"
                  value={khanCapQh}
                  onChange={(e) => setKhanCapQh(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center justify-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>Lưu hồ sơ cá nhân</span>
          </button>
        </form>

        {/* Right: Priority Group & Proof Submission — ONLY before resident admission & before priority approval */}
        {showPrioritySubmission && (
          <div className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handleUploadProof}
              className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3.5"
            >
              <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2">
                Đăng ký đối tượng ưu tiên & Nộp minh chứng
              </h3>

              <div>
                <FieldLabel label="Chọn nhóm đối tượng ưu tiên (Mức 1 → 6)" required />
                <select
                  value={selectedNhom}
                  onChange={(e) => setSelectedNhom(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white"
                >
                  {doiTuongUuTiens
                    .filter((g) => g.trangThai === 'Áp dụng')
                    .sort((a, b) => a.mucUuTien - b.mucUuTien)
                    .map((g) => (
                      <option key={g.maNhom} value={g.maNhom}>
                        [Mức {g.mucUuTien} - {g.maNhom}] {g.tenNhom}
                      </option>
                    ))}
                </select>
              </div>

              {chosenGroup && (
                <div className="bg-[#EBF3FF] border border-blue-200 rounded p-3 text-xs text-[#1B366B] space-y-1">
                  <div className="font-bold">Giấy tờ minh chứng gợi ý:</div>
                  <div>{chosenGroup.minhChungGoiY}</div>
                  <div className="text-[11px] text-slate-600">
                    Thời hạn hiệu lực: {chosenGroup.thoiHanHieuLuc}
                  </div>
                </div>
              )}

              <div>
                <FieldLabel label="Đính kèm tệp minh chứng (JPG, PNG, PDF tối đa 5MB)" required />
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 hover:file:bg-slate-100"
                />
                {attachedFile && (
                  <div className="mt-2 space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewData({
                          file: attachedFile,
                          title: `Xem trước tệp đã chọn (${selectedNhom})`,
                          subtitle: `${sv?.hoTen || maSV} (${maSV})`,
                          documentType: 'priority',
                        })
                      }
                      className="w-full px-3 py-2 rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs text-emerald-800 font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          Đã chọn: {attachedFile.tenFile} ({attachedFile.kichThuocKB} KB)
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] shrink-0 text-emerald-900">
                        <Eye className="w-3.5 h-3.5" />
                        <span>Xem trước</span>
                      </span>
                    </button>
                    {attachedFile.dataUrl && attachedFile.loaiFile.startsWith('image/') && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewData({
                            file: attachedFile,
                            title: `Xem trước tệp đã chọn (${selectedNhom})`,
                            subtitle: `${sv?.hoTen || maSV} (${maSV})`,
                            documentType: 'priority',
                          })
                        }
                        className="block w-full rounded border border-slate-200 overflow-hidden bg-slate-50 cursor-pointer"
                      >
                        <img
                          src={attachedFile.dataUrl}
                          alt={attachedFile.tenFile}
                          className="max-h-36 mx-auto object-contain"
                        />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Gửi minh chứng xét duyệt</span>
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-2.5">
              <h4 className="text-xs font-bold text-[#1B366B] uppercase">
                Minh chứng ưu tiên đã nộp ({myProofs.length})
              </h4>
              {myProofs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Bạn chưa nộp minh chứng đối tượng ưu tiên nào. Nếu không thuộc diện ưu tiên, bạn vẫn có thể đăng ký ở KTX bình thường (mức 7).
                </p>
              ) : (
                <div className="space-y-2">
                  {myProofs.map((mc) => {
                    const grp = doiTuongUuTiens.find(
                      (g) => g.maNhom === (mc.maNhomXacNhan || mc.maNhomDeNghi)
                    );
                    const openMyProof = () =>
                      setPreviewData({
                        file: mc.tepDinhKem,
                        title: `Minh chứng ${mc.maMinhChung} · Nhóm ${mc.maNhomXacNhan || mc.maNhomDeNghi}`,
                        subtitle: `${sv?.hoTen || maSV} (${maSV})`,
                        documentType: 'priority',
                        metaLines: [
                          { label: 'Mã minh chứng', value: mc.maMinhChung },
                          { label: 'Nhóm ưu tiên', value: `${mc.maNhomXacNhan || mc.maNhomDeNghi} - ${grp?.tenNhom || ''}` },
                          { label: 'Ngày gửi', value: mc.ngayGui },
                          { label: 'Trạng thái', value: mc.trangThai },
                        ],
                      });
                    return (
                      <div
                        key={mc.maMinhChung}
                        className="p-3 border border-slate-200 rounded text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-[#1B366B]">
                            {mc.maMinhChung} · {mc.maNhomXacNhan || mc.maNhomDeNghi}
                          </span>
                          <StatusBadge label={mc.trangThai} />
                        </div>
                        <button
                          type="button"
                          onClick={openMyProof}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-blue-200 bg-slate-50 hover:bg-[#EBF3FF] text-[#1B366B] font-medium cursor-pointer transition-colors text-left"
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{mc.tepDinhKem.tenFile}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xem</span>
                          </span>
                        </button>
                        {mc.tepDinhKem.dataUrl &&
                          mc.tepDinhKem.loaiFile.startsWith('image/') && (
                            <button
                              type="button"
                              onClick={openMyProof}
                              className="block w-full rounded border border-slate-200 overflow-hidden bg-slate-50 cursor-pointer"
                            >
                              <img
                                src={mc.tepDinhKem.dataUrl}
                                alt={mc.tepDinhKem.tenFile}
                                className="max-h-32 mx-auto object-contain"
                              />
                            </button>
                          )}
                        {mc.lyDo && (
                          <div className="text-amber-800 bg-amber-50 p-1.5 rounded">
                            Phản hồi BQL: {mc.lyDo}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <AttachmentPreviewModal
        preview={previewData}
        onClose={() => setPreviewData(null)}
      />
    </div>
  );
};

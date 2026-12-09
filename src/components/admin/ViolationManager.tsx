import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import { HinhThucXuLyViPham } from '../../types';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { formatVND, nowString } from '../../utils/format';

export const ViolationManager: React.FC = () => {
  const {
    sinhViens,
    bienBans,
    getStudentByMaSV,
    recordViolation,
    reviewViolationAppeal,
  } = useDorm();

  const [maSV, setMaSV] = useState('SV2026104');
  const [loaiViPham, setLoaiViPham] = useState(
    'Sử dụng thiết bị nấu ăn cấm (bếp từ/ấm siêu tốc công suất lớn)'
  );
  const [thoiGian, setThoiGian] = useState(nowString());
  const [moTa, setMoTa] = useState('');
  const [hinhThuc, setHinhThuc] = useState<HinhThucXuLyViPham>('Cảnh cáo');
  const [soTienPhat, setSoTienPhat] = useState(200000);
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);
  const [appealResultMap, setAppealResultMap] = useState<Record<string, string>>({});

  const priorViolations = bienBans.filter((b) => b.maSV === maSV);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordViolation({
      maSV,
      loaiViPham,
      thoiGian,
      moTa,
      hinhThucXuLy: hinhThuc,
      soTienPhat: hinhThuc === 'Phạt tiền' ? soTienPhat : undefined,
    });
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) {
      setMoTa('');
    }
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Ghi nhận & xử lý vi phạm nội quy KTX"
        subtitle="Lập biên bản vi phạm, tự động cảnh báo tái phạm, liên kết tạo hóa đơn phạt tiền hoặc buộc rời KTX"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Form Record Violation matching Hình III-22 */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3.5"
        >
          <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4" />
            <span>Lập biên bản vi phạm mới</span>
          </h3>

          <div>
            <FieldLabel label="Sinh viên vi phạm" required />
            <select
              value={maSV}
              onChange={(e) => setMaSV(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white"
            >
              {sinhViens.map((s) => (
                <option key={s.maSV} value={s.maSV}>
                  {s.maSV} - {s.hoTen}
                </option>
              ))}
            </select>
          </div>

          {priorViolations.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 p-3 rounded text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Cảnh báo tái phạm:</strong> Sinh viên này đã có{' '}
                <strong>{priorViolations.length}</strong> biên bản vi phạm trước đó trong hệ thống! Cân nhắc áp dụng mức xử lý nghiêm hơn.
              </span>
            </div>
          )}

          <div>
            <FieldLabel label="Lỗi vi phạm nội quy" required />
            <select
              value={loaiViPham}
              onChange={(e) => setLoaiViPham(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white"
            >
              <option value="Sử dụng thiết bị nấu ăn cấm (bếp từ/ấm siêu tốc công suất lớn)">
                Sử dụng thiết bị nấu ăn cấm (bếp từ/ấm siêu tốc công suất lớn)
              </option>
              <option value="Về muộn quá giờ quy định không xin phép">
                Về muộn quá giờ quy định không xin phép
              </option>
              <option value="Đưa người lạ vào phòng lưu trú qua đêm">
                Đưa người lạ vào phòng lưu trú qua đêm
              </option>
              <option value="Gây mất trật tự, ồn ào sau 23h00">
                Gây mất trật tự, ồn ào sau 23h00
              </option>
              <option value="Làm hư hỏng tài sản chung KTX">
                Làm hư hỏng tài sản chung KTX
              </option>
            </select>
          </div>

          <div>
            <FieldLabel label="Thời gian ghi nhận" required />
            <input
              type="text"
              value={thoiGian}
              onChange={(e) => setThoiGian(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
            />
          </div>

          <div>
            <FieldLabel label="Mô tả chi tiết sự việc" required />
            <textarea
              rows={3}
              value={moTa}
              onChange={(e) => setMoTa(e.target.value)}
              placeholder="Ghi rõ hiện trường, tang vật, nhân chứng..."
              className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Hình thức xử lý" required />
              <select
                value={hinhThuc}
                onChange={(e) => setHinhThuc(e.target.value as HinhThucXuLyViPham)}
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white font-semibold"
              >
                <option value="Nhắc nhở">Nhắc nhở</option>
                <option value="Cảnh cáo">Cảnh cáo</option>
                <option value="Phạt tiền">Phạt tiền (Tạo hóa đơn)</option>
                <option value="Buộc rời KTX">Buộc rời KTX (Chấm dứt HĐ)</option>
              </select>
            </div>
            {hinhThuc === 'Phạt tiền' && (
              <div>
                <FieldLabel label="Số tiền phạt (VNĐ)" required />
                <input
                  type="number"
                  min={50000}
                  step={50000}
                  value={soTienPhat}
                  onChange={(e) => setSoTienPhat(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                  required
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded"
          >
            Lưu biên bản & Gửi thông báo sinh viên
          </button>
        </form>

        {/* Violation History & Appeals Right */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-[#1B366B] uppercase">
            Lịch sử biên bản vi phạm ({bienBans.length})
          </div>

          <div className="divide-y divide-slate-100">
            {bienBans.map((bb) => {
              const sv = getStudentByMaSV(bb.maSV);
              return (
                <div key={bb.maBienBan} className="p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#1B366B] mr-2">
                        {bb.maBienBan}
                      </span>
                      <span className="font-bold text-slate-900">
                        {sv?.hoTen} ({bb.maSV})
                      </span>
                      {bb.maPhong && (
                        <span className="text-slate-500 ml-1">· Phòng {bb.maPhong}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge label={bb.hinhThucXuLy} />
                      <StatusBadge label={bb.trangThai} />
                    </div>
                  </div>

                  <div className="font-semibold text-slate-800">{bb.loaiViPham}</div>
                  <div className="text-slate-600">
                    {bb.moTa} <span className="font-mono text-slate-400">({bb.thoiGian})</span>
                  </div>
                  {bb.soTienPhat && (
                    <div className="text-rose-700 font-semibold">
                      Số tiền phạt: {formatVND(bb.soTienPhat)} (Hóa đơn {bb.maHoaDon})
                    </div>
                  )}

                  {bb.phanHoiSV && (
                    <div className="bg-amber-50 border border-amber-200 rounded p-2.5 space-y-2">
                      <div>
                        <strong className="text-amber-900">Phản hồi từ sinh viên:</strong>{' '}
                        {bb.phanHoiSV}
                      </div>
                      {bb.trangThai === 'Đã phản hồi' && (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={appealResultMap[bb.maBienBan] || ''}
                            onChange={(e) =>
                              setAppealResultMap((prev) => ({
                                ...prev,
                                [bb.maBienBan]: e.target.value,
                              }))
                            }
                            placeholder="Kết luận sau khi xem xét lại..."
                            className="flex-1 px-2.5 py-1 border border-amber-300 rounded bg-white text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const res = reviewViolationAppeal(
                                bb.maBienBan,
                                appealResultMap[bb.maBienBan] || 'Giữ nguyên quyết định xử lý.'
                              );
                              setBanner({
                                type: res.success ? 'success' : 'error',
                                message: res.message || '',
                              });
                            }}
                            className="px-3 py-1 bg-[#1B366B] text-white rounded font-semibold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Chốt quyết định</span>
                          </button>
                        </div>
                      )}
                      {bb.ketQuaXemXetLai && (
                        <div className="text-emerald-800 font-semibold">
                          Kết luận cuối cùng: {bb.ketQuaXemXetLai}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

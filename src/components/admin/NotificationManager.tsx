import React, { useState } from 'react';
import { Send, BellRing, PlayCircle } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import { KenhThongBao, LoaiThongBao } from '../../types';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';

export const NotificationManager: React.FC = () => {
  const {
    sinhViens,
    hopDongs,
    phongs,
    thongBaos,
    cauHinhNhacs,
    sendNotification,
    updateAutoReminderConfig,
    runAutoRemindersNow,
  } = useDorm();

  const [tieuDe, setTieuDe] = useState('');
  const [noiDung, setNoiDung] = useState('');
  const [loai, setLoai] = useState<LoaiThongBao>('Thường');
  const [kenhGui, setKenhGui] = useState<KenhThongBao[]>(['In-app', 'Email', 'Zalo OA']);
  const [targetType, setTargetType] = useState<
    'all' | 'active' | 'room' | 'single'
  >('all');
  const [targetPhong, setTargetPhong] = useState(phongs[0]?.maPhong || 'A-101');
  const [targetSV, setTargetSV] = useState(sinhViens[0]?.maSV || '');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  const toggleChannel = (ch: KenhThongBao) => {
    setKenhGui((prev) =>
      prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
    );
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    let danhSachMaSV: string[] = [];
    let label = 'Tất cả sinh viên';

    if (targetType === 'active') {
      danhSachMaSV = hopDongs
        .filter((h) => h.trangThai === 'Hiệu lực')
        .map((h) => h.maSV);
      label = `Sinh viên đang có HĐ Hiệu lực (${danhSachMaSV.length} SV)`;
    } else if (targetType === 'room') {
      danhSachMaSV = hopDongs
        .filter((h) => h.trangThai === 'Hiệu lực' && h.maPhong === targetPhong)
        .map((h) => h.maSV);
      label = `Phòng ${targetPhong} (${danhSachMaSV.length} SV)`;
    } else if (targetType === 'single') {
      const sv = sinhViens.find((s) => s.maSV === targetSV);
      danhSachMaSV = [targetSV];
      label = `${targetSV} - ${sv?.hoTen || ''}`;
    }

    const res = sendNotification({
      tieuDe,
      noiDung,
      loai,
      kenhGui,
      doiTuongNhanLabel: label,
      danhSachMaSV,
    });
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) {
      setTieuDe('');
      setNoiDung('');
    }
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Quản lý thông báo đa kênh & Nhắc nhở tự động"
        subtitle="Gửi thông báo trực tiếp qua In-app, Email, Zalo OA và cấu hình lịch nhắc tự động hợp đồng / hóa đơn"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Compose Form matching Hình III-23 */}
        <form
          onSubmit={handleSend}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3.5"
        >
          <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2 flex items-center gap-1.5">
            <Send className="w-4 h-4" />
            <span>Soạn & Gửi thông báo mới</span>
          </h3>

          <div>
            <FieldLabel label="Đối tượng nhận" required />
            <select
              value={targetType}
              onChange={(e) =>
                setTargetType(e.target.value as 'all' | 'active' | 'room' | 'single')
              }
              className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white"
            >
              <option value="all">Tất cả sinh viên trong hệ thống</option>
              <option value="active">Sinh viên đang có hợp đồng Hiệu lực</option>
              <option value="room">Sinh viên theo phòng cụ thể</option>
              <option value="single">Cá nhân một sinh viên</option>
            </select>
          </div>

          {targetType === 'room' && (
            <div>
              <FieldLabel label="Chọn phòng" />
              <select
                value={targetPhong}
                onChange={(e) => setTargetPhong(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white font-mono"
              >
                {phongs.map((p) => (
                  <option key={p.maPhong} value={p.maPhong}>
                    {p.maPhong} ({p.khu})
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetType === 'single' && (
            <div>
              <FieldLabel label="Chọn sinh viên" />
              <select
                value={targetSV}
                onChange={(e) => setTargetSV(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white"
              >
                {sinhViens.map((s) => (
                  <option key={s.maSV} value={s.maSV}>
                    {s.maSV} - {s.hoTen}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Phân loại" />
              <select
                value={loai}
                onChange={(e) => setLoai(e.target.value as LoaiThongBao)}
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white"
              >
                <option value="Thường">Thông báo thường</option>
                <option value="Khẩn cấp">Thông báo khẩn cấp</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Kênh gửi đa kênh" required />
              <div className="flex flex-wrap gap-2 pt-1.5 text-xs">
                {(['In-app', 'Email', 'Zalo OA'] as KenhThongBao[]).map((ch) => (
                  <label key={ch} className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={kenhGui.includes(ch)}
                      onChange={() => toggleChannel(ch)}
                    />
                    <span>{ch}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div>
            <FieldLabel label="Tiêu đề thông báo" required />
            <input
              type="text"
              value={tieuDe}
              onChange={(e) => setTieuDe(e.target.value)}
              placeholder="VD: Thông báo lịch tổng vệ sinh toàn khu KTX..."
              className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
              required
            />
          </div>

          <div>
            <FieldLabel label="Nội dung chi tiết" required />
            <textarea
              rows={4}
              value={noiDung}
              onChange={(e) => setNoiDung(e.target.value)}
              placeholder="Nhập nội dung thông báo gửi tới sinh viên..."
              className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded"
          >
            Phát hành thông báo
          </button>
        </form>

        {/* Right: Auto-reminder scheduler & Sent history */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-[#1B366B] flex items-center gap-1.5">
                <BellRing className="w-4 h-4" />
                <span>Cấu hình nhắc nhở tự động</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const res = runAutoRemindersNow();
                  setBanner({ type: 'success', message: res.message || '' });
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded flex items-center gap-1.5"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                <span>Quét & gửi nhắc tự động ngay</span>
              </button>
            </div>

            <div className="space-y-2">
              {cauHinhNhacs.map((cfg) => (
                <div
                  key={cfg.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-2.5 border border-slate-200 rounded bg-slate-50 text-xs"
                >
                  <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfg.kichHoat}
                      onChange={(e) =>
                        updateAutoReminderConfig(cfg.id, { kichHoat: e.target.checked })
                      }
                    />
                    <span>{cfg.loaiNhac}</span>
                  </label>
                  <div className="flex items-center gap-2 text-slate-600">
                    <span>Trước</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={cfg.soNgayTruoc}
                      onChange={(e) =>
                        updateAutoReminderConfig(cfg.id, {
                          soNgayTruoc: Number(e.target.value),
                        })
                      }
                      className="w-12 px-1.5 py-0.5 border border-slate-300 rounded bg-white text-center font-mono"
                    />
                    <span>ngày</span>
                    <span className="text-[11px] text-slate-400">
                      ({cfg.kenhGui.join(', ')})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-[#1B366B] uppercase">
              Lịch sử thông báo đã phát hành ({thongBaos.length})
            </div>
            <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
              {thongBaos.map((tb) => (
                <div key={tb.maThongBao} className="p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{tb.tieuDe}</span>
                    <StatusBadge label={tb.loai} />
                  </div>
                  <div className="text-slate-600">{tb.noiDung}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                    <span>
                      Người nhận: <strong>{tb.doiTuongNhanLabel}</strong> · Kênh:{' '}
                      <strong>{tb.kenhGui.join(', ')}</strong>
                    </span>
                    <span className="font-mono">{tb.ngayGui}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

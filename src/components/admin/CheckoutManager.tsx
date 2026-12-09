import React, { useState, useEffect } from 'react';
import { ClipboardCheck, CheckCircle2 } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import { KetQuaKiemTraTaiSan } from '../../types';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { formatDateVN, formatVND } from '../../utils/format';

export const CheckoutManager: React.FC = () => {
  const {
    donTraPhongs,
    hopDongs,
    phongs,
    hoaDons,
    getStudentByMaSV,
    completeCheckout,
  } = useDorm();

  const pendingList = donTraPhongs.filter((t) => t.trangThai === 'Chờ kiểm tra');
  const completedList = donTraPhongs.filter((t) => t.trangThai === 'Đã hoàn tất');

  const [selectedId, setSelectedId] = useState(pendingList[0]?.maDonTra || '');
  const [assetChecks, setAssetChecks] = useState<KetQuaKiemTraTaiSan[]>([]);
  const [xuLyTienCoc, setXuLyTienCoc] = useState<'Khấu trừ công nợ' | 'Hoàn tiền cọc'>(
    'Khấu trừ công nợ'
  );
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  const selectedReq =
    pendingList.find((t) => t.maDonTra === selectedId) || pendingList[0] || null;
  const selectedHD = selectedReq
    ? hopDongs.find((h) => h.maHopDong === selectedReq.maHopDong)
    : undefined;
  const selectedRoom = selectedHD
    ? phongs.find((p) => p.maPhong === selectedHD.maPhong)
    : undefined;
  const selectedSV = selectedReq ? getStudentByMaSV(selectedReq.maSV) : undefined;

  useEffect(() => {
    if (selectedRoom) {
      setAssetChecks(
        selectedRoom.taiSan.map((ts) => ({
          tenTaiSan: ts.tenTaiSan,
          tinhTrang: ts.tinhTrang,
          phiPhatSinh: 0,
        }))
      );
    }
  }, [selectedReq?.maDonTra]);

  const unpaidDebt = selectedReq
    ? hoaDons
        .filter(
          (h) => h.maSV === selectedReq.maSV && h.trangThai === 'Chưa thanh toán'
        )
        .reduce((sum, h) => sum + h.tongTien, 0)
    : 0;
  const damageFee = assetChecks.reduce((sum, a) => sum + (a.phiPhatSinh || 0), 0);
  const deposit = selectedHD?.tienCoc || 0;
  const netReturn = deposit - unpaidDebt - damageFee;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    const res = completeCheckout(selectedReq.maDonTra, assetChecks, xuLyTienCoc);
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Quản lý trả phòng & thanh lý hợp đồng"
        subtitle="Kiểm tra bàn giao tài sản phòng, đối soát công nợ & tiền đặt cọc trước khi giải phóng giường trống"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Queue left */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-[#1B366B] uppercase">
              Hồ sơ chờ kiểm tra trả phòng ({pendingList.length})
            </div>
            <div className="divide-y divide-slate-100">
              {pendingList.map((t) => {
                const sv = getStudentByMaSV(t.maSV);
                const hd = hopDongs.find((h) => h.maHopDong === t.maHopDong);
                const active = selectedReq?.maDonTra === t.maDonTra;
                return (
                  <button
                    key={t.maDonTra}
                    type="button"
                    onClick={() => setSelectedId(t.maDonTra)}
                    className={`w-full text-left p-3.5 transition-colors ${
                      active
                        ? 'bg-[#EBF3FF] border-l-4 border-[#1B366B]'
                        : 'hover:bg-slate-50 border-l-4 border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {sv?.hoTen || t.maSV} ({hd?.maPhong || '—'})
                      </span>
                      <StatusBadge label={t.loaiTra} />
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-1">
                      {t.maDonTra} · Dự kiến trả: {formatDateVN(t.ngayDuKienTra)}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">{t.lyDo}</div>
                  </button>
                );
              })}
              {pendingList.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500">
                  Không có hồ sơ trả phòng nào đang chờ kiểm tra.
                </div>
              )}
            </div>
          </div>

          {completedList.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
              <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700 uppercase">
                Đã hoàn tất thanh lý ({completedList.length})
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {completedList.map((c) => {
                  const sv = getStudentByMaSV(c.maSV);
                  return (
                    <div key={c.maDonTra} className="p-3 flex items-center justify-between">
                      <div>
                        <div className="font-semibold">
                          {sv?.hoTen} ({c.maSV})
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.ngayHoanTat} · {c.xuLyTienCoc}
                        </div>
                      </div>
                      <StatusBadge label={c.trangThai} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Inspection Form Right matching Hình III-17 */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
          {selectedReq && selectedHD ? (
            <form onSubmit={handleConfirm} className="space-y-4">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#1B366B] flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Kiểm tra tài sản & Thanh lý: {selectedReq.maDonTra}</span>
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Sinh viên: <strong>{selectedSV?.hoTen}</strong> ({selectedReq.maSV}) · Phòng{' '}
                    <strong>{selectedHD.maPhong}</strong> (Giường {selectedHD.maGiuong})
                  </p>
                </div>
                <StatusBadge label={selectedReq.loaiTra} />
              </div>

              <div>
                <FieldLabel label="Bảng kiểm tra hiện trạng tài sản phòng" />
                <div className="border border-slate-200 rounded overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                      <tr>
                        <th className="py-2 px-3">Hạng mục tài sản</th>
                        <th className="py-2 px-3">Tình trạng bàn giao</th>
                        <th className="py-2 px-3">Phí đền bù (VNĐ)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {assetChecks.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-medium">{item.tenTaiSan}</td>
                          <td className="py-2 px-3">
                            <select
                              value={item.tinhTrang}
                              onChange={(e) => {
                                const val = e.target.value as KetQuaKiemTraTaiSan['tinhTrang'];
                                setAssetChecks((prev) =>
                                  prev.map((a, i) =>
                                    i === idx ? { ...a, tinhTrang: val } : a
                                  )
                                );
                              }}
                              className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                            >
                              <option value="Tốt">Tốt</option>
                              <option value="Hư hỏng nhẹ">Hư hỏng nhẹ</option>
                              <option value="Hư hỏng nặng">Hư hỏng nặng</option>
                            </select>
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min={0}
                              step={10000}
                              value={item.phiPhatSinh}
                              onChange={(e) => {
                                const fee = Number(e.target.value);
                                setAssetChecks((prev) =>
                                  prev.map((a, i) =>
                                    i === idx ? { ...a, phiPhatSinh: fee } : a
                                  )
                                );
                              }}
                              className="w-28 px-2 py-1 border border-slate-300 rounded text-xs font-mono"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-600">Tiền đặt cọc hợp đồng:</span>
                  <strong className="font-mono text-slate-900">{formatVND(deposit)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Công nợ hóa đơn chưa thanh toán:</span>
                  <strong className="font-mono text-rose-700">{formatVND(unpaidDebt)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Phí hư hỏng tài sản phát sinh:</span>
                  <strong className="font-mono text-amber-700">{formatVND(damageFee)}</strong>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-300 text-sm">
                  <span className="font-bold text-[#1B366B]">
                    {netReturn >= 0 ? 'Số tiền hoàn trả sinh viên:' : 'Sinh viên cần nộp thêm:'}
                  </span>
                  <strong className="font-mono text-[#1B366B]">
                    {formatVND(Math.abs(netReturn))}
                  </strong>
                </div>
              </div>

              <div>
                <FieldLabel label="Phương án xử lý tiền cọc" required />
                <div className="flex gap-4 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="depositAction"
                      checked={xuLyTienCoc === 'Khấu trừ công nợ'}
                      onChange={() => setXuLyTienCoc('Khấu trừ công nợ')}
                    />
                    <span className="font-medium">Khấu trừ công nợ & phí phát sinh</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="depositAction"
                      checked={xuLyTienCoc === 'Hoàn tiền cọc'}
                      onChange={() => setXuLyTienCoc('Hoàn tiền cọc')}
                    />
                    <span className="font-medium">Hoàn tiền cọc toàn bộ</span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#1B366B] hover:bg-[#142952] text-white text-sm font-semibold rounded flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Xác nhận hoàn tất trả phòng & Giải phóng giường</span>
              </button>
            </form>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              Chọn một hồ sơ trả phòng bên trái để thực hiện kiểm tra tài sản và thanh lý.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

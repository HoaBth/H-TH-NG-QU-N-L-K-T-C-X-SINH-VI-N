import React, { useState } from 'react';
import { FileSignature, CheckCircle2, RefreshCw, XCircle, Info } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import {
  AlertBanner,
  FeedbackBanner,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { formatDateVN, formatVND } from '../../utils/format';

export const ContractManager: React.FC = () => {
  const {
    hopDongs,
    donGiaHans,
    getStudentByMaSV,
    checkRenewalEligibility,
    reviewRenewalRequest,
  } = useDorm();

  const [tab, setTab] = useState<'contracts' | 'renewals'>('contracts');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);
  const [conditionMap, setConditionMap] = useState<Record<string, string>>({});

  const pendingRenewalsCount = donGiaHans.filter(
    (g) => g.trangThai === 'Chờ xem xét'
  ).length;
  const activeResidentsCount = hopDongs.filter(
    (h) => h.trangThai === 'Hiệu lực'
  ).length;

  return (
    <div className="space-y-4">
      <PageTitle
        title="Quản lý Lưu trú & Gia hạn"
        subtitle="Theo dõi danh sách sinh viên đang lưu trú tại KTX (tự động kích hoạt sau khi nộp đủ tiền phòng trước hạn) và xét duyệt đơn gia hạn"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="flex border-b border-slate-200 gap-1">
        <button
          onClick={() => setTab('contracts')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 flex items-center gap-2 ${
            tab === 'contracts'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600'
          }`}
        >
          <FileSignature className="w-4 h-4" />
          <span>Sinh viên đang ở & Lưu trú ({activeResidentsCount}/{hopDongs.length})</span>
        </button>
        <button
          onClick={() => setTab('renewals')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 flex items-center gap-2 ${
            tab === 'renewals'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600'
          }`}
        >
          <RefreshCw className="w-4 h-4" />
          <span>
            Xét duyệt đơn gia hạn ({donGiaHans.length})
            {pendingRenewalsCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px]">
                {pendingRenewalsCount} chờ
              </span>
            )}
          </span>
        </button>
      </div>

      {tab === 'contracts' ? (
        <div className="space-y-4">
          <div className="bg-[#EBF3FF] border border-blue-200 rounded-lg px-4 py-3 text-xs text-[#1B366B] flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>
              Sinh viên sau khi được xếp phòng và thanh toán đủ tiền phòng giữ chỗ trong hạn 03 ngày làm việc sẽ tự động kích hoạt sang trạng thái <strong>Đang ở (Hiệu lực)</strong> tại danh sách bên dưới.
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Mã lưu trú</th>
                  <th className="py-2.5 px-3 font-semibold">Sinh viên</th>
                  <th className="py-2.5 px-3 font-semibold">Phòng / Giường</th>
                  <th className="py-2.5 px-3 font-semibold">Học kỳ / Năm học</th>
                  <th className="py-2.5 px-3 font-semibold">Thời hạn</th>
                  <th className="py-2.5 px-3 font-semibold">Đơn giá</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hopDongs.map((h) => {
                  const sv = getStudentByMaSV(h.maSV);
                  return (
                    <tr key={h.maHopDong} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#1B366B]">
                        {h.maHopDong}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800">{sv?.hoTen || h.maSV}</div>
                        <div className="text-[11px] font-mono text-slate-500">{h.maSV}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        {h.maPhong} ({h.maGiuong.split('-').pop()})
                      </td>
                      <td className="py-2.5 px-3">
                        {h.hocKy} ({h.namHoc})
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">
                        {formatDateVN(h.ngayBatDau)} → {formatDateVN(h.ngayKetThuc)}
                      </td>
                      <td className="py-2.5 px-3 font-tabular font-semibold">
                        {formatVND(h.donGia)}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusBadge label={h.trangThai === 'Hiệu lực' ? 'Đang ở (Hiệu lực)' : h.trangThai} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Mã đơn / Lưu trú</th>
                <th className="py-2.5 px-3 font-semibold">Sinh viên</th>
                <th className="py-2.5 px-3 font-semibold">Gia hạn đến</th>
                <th className="py-2.5 px-3 font-semibold">Lý do cần xem xét</th>
                <th className="py-2.5 px-3 font-semibold">Điều kiện kèm theo</th>
                <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                <th className="py-2.5 px-3 font-semibold text-right">Xử lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donGiaHans.map((g) => {
                const sv = getStudentByMaSV(g.maSV);
                const elig = checkRenewalEligibility(g.maSV);
                return (
                  <tr key={g.maDon} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-bold text-[#1B366B]">{g.maDon}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{g.maHopDong}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold">{sv?.hoTen || g.maSV}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{g.maSV}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      {g.hocKyMoi} ({g.namHocMoi})
                    </td>
                    <td className="py-2.5 px-3">
                      {g.lyDoXemXet ? (
                        <div className="space-y-0.5">
                          <StatusBadge label={g.lyDoXemXet} tone="red" />
                          {elig.hasDebt && (
                            <div className="text-[11px] text-rose-700">
                              Còn {elig.unpaidBills.length} hóa đơn chưa đóng
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-emerald-700 font-semibold">Đủ điều kiện</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {g.trangThai === 'Chờ xem xét' ? (
                        <input
                          type="text"
                          value={conditionMap[g.maDon] || ''}
                          onChange={(e) =>
                            setConditionMap((prev) => ({
                              ...prev,
                              [g.maDon]: e.target.value,
                            }))
                          }
                          placeholder="VD: Đóng đủ nợ trước 10/09..."
                          className="w-full px-2 py-1 border border-slate-300 rounded text-xs"
                        />
                      ) : (
                        <span className="text-slate-600">
                          {g.dieuKien || g.ghiChuTuChoi || g.nguoiDuyet || '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge label={g.trangThai} />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {g.trangThai === 'Chờ xem xét' && (
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => {
                              const res = reviewRenewalRequest(
                                g.maDon,
                                'Đã duyệt',
                                conditionMap[g.maDon] || 'Cam kết hoàn thành nghĩa vụ trong 7 ngày'
                              );
                              setBanner({
                                type: res.success ? 'success' : 'error',
                                message: res.message || '',
                              });
                            }}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Duyệt</span>
                          </button>
                          <button
                            onClick={() => {
                              const res = reviewRenewalRequest(
                                g.maDon,
                                'Từ chối',
                                undefined,
                                conditionMap[g.maDon] || 'Không hoàn thành công nợ/vi phạm theo quy định'
                              );
                              setBanner({
                                type: res.success ? 'success' : 'error',
                                message: res.message || '',
                              });
                            }}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-semibold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Từ chối</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

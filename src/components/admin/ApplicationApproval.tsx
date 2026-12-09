import React, { useState } from 'react';
import { CheckCheck, Download, XCircle, CheckCircle2, ArrowUpCircle, X } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { exportToCsv } from '../../utils/format';

export const ApplicationApproval: React.FC = () => {
  const {
    dotDangKys,
    getStudentByMaSV,
    getRankedApplications,
    batchApproveToQuota,
    approveSingleApp,
    rejectSingleApp,
    promoteWaitingListApp,
  } = useDorm();

  const nonRenewalPeriods = dotDangKys.filter((d) => d.loaiDot !== 'Gia hạn');
  const [selectedDotId, setSelectedDotId] = useState(
    nonRenewalPeriods[0]?.maDot || ''
  );
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);
  const [rejectModalDonId, setRejectModalDonId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const selectedDot = nonRenewalPeriods.find((d) => d.maDot === selectedDotId);
  const rankedApps = selectedDot ? getRankedApplications(selectedDot.maDot) : [];

  const totalQuota = selectedDot?.chiTieu ?? 0;
  const approvedCount = rankedApps.filter(
    (d) =>
      d.trangThai === 'Đã duyệt' ||
      d.trangThai === 'Đã xếp phòng' ||
      d.trangThai === 'Đã có hợp đồng'
  ).length;
  const pendingCount = rankedApps.filter((d) => d.trangThai === 'Chờ duyệt').length;
  const waitlistCount = rankedApps.filter((d) => d.trangThai === 'Danh sách chờ').length;

  const handleBatchApprove = () => {
    if (!selectedDot) return;
    const res = batchApproveToQuota(selectedDot.maDot);
    setBanner({
      type: res.success ? 'success' : 'warning',
      message: res.message || '',
    });
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalDonId) return;
    const res = rejectSingleApp(rejectModalDonId, rejectReason);
    if (!res.success) {
      setBanner({ type: 'error', message: res.message || '' });
      return;
    }
    setBanner({ type: 'success', message: res.message || '' });
    setRejectModalDonId(null);
    setRejectReason('');
  };

  const handleExport = () => {
    exportToCsv(
      `ket_qua_xet_duyet_${selectedDotId}.csv`,
      ['Thứ tự', 'Mã đơn', 'Mã SV', 'Họ tên', 'Mức ưu tiên', 'Thời điểm nộp', 'Trạng thái', 'Thứ tự DS chờ'],
      rankedApps.map((d, idx) => {
        const sv = getStudentByMaSV(d.maSV);
        return [
          idx + 1,
          d.maDon,
          d.maSV,
          sv?.hoTen || '',
          d.mucUuTien === 7 ? 'Không ưu tiên (7)' : `Mức ${d.mucUuTien}`,
          d.thoiDiemNop,
          d.trangThai,
          d.thuTuDanhSachCho || '',
        ];
      })
    );
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Xét duyệt đơn đăng ký theo thứ tự ưu tiên"
        subtitle="Hệ thống tự động xếp hạng theo Mức ưu tiên (1 → 7) và Thời điểm nộp đơn sớm hơn"
        rightSlot={
          <button
            onClick={handleExport}
            className="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất danh sách</span>
          </button>
        }
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      {/* Period selector & 3 KPI boxes matching Hình III-13 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
        <div className="lg:col-span-5">
          <FieldLabel label="Chọn đợt đăng ký cần xét duyệt" />
          <select
            value={selectedDotId}
            onChange={(e) => setSelectedDotId(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded text-sm bg-white font-medium"
          >
            {nonRenewalPeriods.map((d) => (
              <option key={d.maDot} value={d.maDot}>
                {d.tenDot} ({d.trangThai})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-7 grid grid-cols-3 gap-3">
          <div className="border border-slate-200 rounded p-2.5 bg-slate-50 text-center">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Chỉ tiêu</div>
            <div className="text-lg font-bold text-[#1B366B] font-tabular">{totalQuota}</div>
          </div>
          <div className="border border-slate-200 rounded p-2.5 bg-slate-50 text-center">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Tổng số đơn</div>
            <div className="text-lg font-bold text-slate-800 font-tabular">
              {rankedApps.length}
            </div>
          </div>
          <div className="border border-blue-200 rounded p-2.5 bg-[#EBF3FF] text-center">
            <div className="text-[11px] font-semibold text-[#1B366B] uppercase">
              Đã duyệt / Chờ
            </div>
            <div className="text-lg font-bold text-[#1B366B] font-tabular">
              {approvedCount} / {pendingCount + waitlistCount}
            </div>
          </div>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#EBF3FF] border border-blue-200 rounded-lg px-4 py-2.5">
        <div className="text-xs text-[#1B366B]">
          <strong>Quy tắc sắp xếp:</strong> Ưu tiên mức 1 → 6 (minh chứng đã xác nhận & còn hạn), sau đó đến đơn thường (mức 7) theo thời điểm nộp tăng dần.
        </div>
        <button
          onClick={handleBatchApprove}
          disabled={pendingCount === 0}
          className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] disabled:bg-slate-400 text-white text-xs font-semibold rounded flex items-center gap-1.5"
        >
          <CheckCheck className="w-4 h-4" />
          <span>Duyệt đến hết chỉ tiêu ({Math.max(0, totalQuota - approvedCount)} suất còn lại)</span>
        </button>
      </div>

      {/* Ranked Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3 font-semibold">Hạng</th>
              <th className="py-2.5 px-3 font-semibold">Mã đơn</th>
              <th className="py-2.5 px-3 font-semibold">Sinh viên</th>
              <th className="py-2.5 px-3 font-semibold">Giới tính / Khoa</th>
              <th className="py-2.5 px-3 font-semibold">Mức ưu tiên</th>
              <th className="py-2.5 px-3 font-semibold">Thời điểm nộp</th>
              <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
              <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rankedApps.map((d, idx) => {
              const sv = getStudentByMaSV(d.maSV);
              return (
                <tr key={d.maDon} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-600">#{idx + 1}</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#1B366B]">
                    {d.maDon}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-800">{sv?.hoTen || d.maSV}</div>
                    <div className="text-[11px] font-mono text-slate-500">{d.maSV}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {sv?.gioiTinh || '—'} · {sv?.khoa || '—'}
                  </td>
                  <td className="py-2.5 px-3">
                    {d.mucUuTien <= 6 ? (
                      <StatusBadge label={`Ưu tiên mức ${d.mucUuTien}`} tone="navy" />
                    ) : (
                      <span className="text-slate-500">Không ưu tiên (Mức 7)</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                    {d.thoiDiemNop.replace('T', ' ')}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusBadge
                      label={
                        d.trangThai === 'Danh sách chờ' && d.thuTuDanhSachCho
                          ? `DS chờ #${d.thuTuDanhSachCho}`
                          : d.trangThai
                      }
                    />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {d.trangThai === 'Chờ duyệt' && (
                        <>
                          <button
                            onClick={() => {
                              const res = approveSingleApp(d.maDon);
                              setBanner({
                                type: res.success ? 'success' : 'error',
                                message: res.message || '',
                              });
                            }}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Duyệt</span>
                          </button>
                          <button
                            onClick={() => {
                              setRejectModalDonId(d.maDon);
                              setRejectReason('');
                            }}
                            className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-semibold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Từ chối</span>
                          </button>
                        </>
                      )}
                      {d.trangThai === 'Danh sách chờ' && (
                        <button
                          onClick={() => {
                            const res = promoteWaitingListApp(d.maDon);
                            setBanner({
                              type: res.success ? 'success' : 'warning',
                              message: res.message || '',
                            });
                          }}
                          className="px-2 py-1 bg-[#1B366B] hover:bg-[#142952] text-white rounded font-semibold inline-flex items-center gap-1"
                        >
                          <ArrowUpCircle className="w-3 h-3" />
                          <span>Gọi duyệt</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Reject Reason Modal */}
      {rejectModalDonId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReject}
            className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-rose-700">
                Từ chối đơn đăng ký {rejectModalDonId}
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalDonId(null)}
                className="p-1 text-slate-400 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <FieldLabel label="Lý do từ chối" required />
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Nhập lý do gửi thông báo cho sinh viên..."
                className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalDonId(null)}
                className="px-4 py-1.5 border border-slate-300 rounded text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold"
              >
                Xác nhận từ chối
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

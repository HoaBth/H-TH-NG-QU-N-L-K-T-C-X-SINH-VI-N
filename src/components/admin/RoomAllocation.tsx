import React, { useState } from 'react';
import {
  BedDouble,
  CheckCircle2,
  RefreshCw,
  Clock,
  CalendarOff,
  ShieldCheck,
  Users,
  X,
  Plus,
  Trash2,
} from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { formatDateVN, todayISO } from '../../utils/format';
import {
  addCalendarDaysISO,
  calculateRoomPaymentDeadline,
  OFFICIAL_VIETNAM_HOLIDAYS,
} from '../../utils/workingDays';

export const RoomAllocation: React.FC = () => {
  const {
    donDangKys,
    phongs,
    giuongs,
    hoaDons,
    customHolidays,
    getStudentByMaSV,
    assignBedToStudent,
    approvePaymentExtensionExcuse,
    processOverdueRoomAllocations,
    addCustomHoliday,
    removeCustomHoliday,
  } = useDorm();

  const allocatableApps = donDangKys.filter(
    (d) => d.trangThai === 'Đã duyệt' || d.trangThai === 'Đã xếp phòng'
  );
  const waitlistApps = donDangKys
    .filter((d) => d.trangThai === 'Danh sách chờ')
    .sort((a, b) => (a.thuTuDanhSachCho ?? 9999) - (b.thuTuDanhSachCho ?? 9999));

  const [selectedDonId, setSelectedDonId] = useState<string>(
    allocatableApps[0]?.maDon || ''
  );
  const [selectedBedId, setSelectedBedId] = useState<string>('');
  const [toaFilter, setToaFilter] = useState<string>('Tất cả');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  // Overdue check & holiday config states
  const [checkDate, setCheckDate] = useState<string>(todayISO());
  const [showHolidaysModal, setShowHolidaysModal] = useState(false);
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');

  // Approved excuse modal states
  const [excuseDonId, setExcuseDonId] = useState<string | null>(null);
  const [excuseReason, setExcuseReason] = useState('');
  const [excuseNewDeadline, setExcuseNewDeadline] = useState(
    addCalendarDaysISO(todayISO(), 7)
  );

  const activeDon =
    allocatableApps.find((d) => d.maDon === selectedDonId) || allocatableApps[0] || null;
  const activeSV = activeDon ? getStudentByMaSV(activeDon.maSV) : undefined;
  const deadlinePreview = calculateRoomPaymentDeadline(todayISO(), 3, customHolidays);

  const filteredRooms = phongs.filter((p) => {
    const matchToa = toaFilter === 'Tất cả' || p.toaNha === toaFilter;
    return matchToa;
  });

  const handleConfirmAssign = () => {
    if (!activeDon || !selectedBedId) {
      setBanner({
        type: 'warning',
        message: 'Vui lòng chọn sinh viên và một giường trống trên sơ đồ phòng.',
      });
      return;
    }
    const res = assignBedToStudent(activeDon.maDon, selectedBedId);
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) {
      setSelectedBedId('');
    }
  };

  const handleRunOverdueScan = (targetDate?: string) => {
    const d = targetDate || checkDate;
    const res = processOverdueRoomAllocations(d);
    setBanner({
      type:
        res.data && res.data.cancelledCount > 0 ? 'warning' : 'info',
      message: res.message || '',
    });
  };

  const handleSubmitExcuse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!excuseDonId) return;
    const res = approvePaymentExtensionExcuse(excuseDonId, excuseReason, excuseNewDeadline);
    setBanner({
      type: res.success ? 'success' : 'error',
      message: res.message || '',
    });
    if (res.success) {
      setExcuseDonId(null);
      setExcuseReason('');
    }
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Xếp phòng & Thời hạn xác nhận giữ phòng"
        subtitle="Phân bổ giường phù hợp giới tính, gửi thông báo kết quả xếp phòng và áp dụng thời hạn thanh toán 03 ngày làm việc (không tính Thứ 7, CN, ngày lễ)"
        rightSlot={
          <button
            type="button"
            onClick={() => setShowHolidaysModal(true)}
            className="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded flex items-center gap-1.5"
          >
            <CalendarOff className="w-3.5 h-3.5 text-[#1B366B]" />
            <span>Ngày nghỉ lễ ({Object.keys(OFFICIAL_VIETNAM_HOLIDAYS).length + customHolidays.length})</span>
          </button>
        }
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      {/* Overdue Check & Waitlist Auto-Transfer Control Bar */}
      <div className="bg-[#EBF3FF] border border-blue-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#1B366B] space-y-0.5 max-w-2xl">
          <div className="font-bold flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>Kiểm tra quá hạn thanh toán 03 ngày làm việc & Chuyển suất Danh sách chờ</span>
          </div>
          <p className="text-slate-700">
            Sinh viên chưa thanh toán giữ phòng sau hạn 03 ngày làm việc mà không có lý do được chấp thuận sẽ tự động bị hủy kết quả xếp phòng, giải phóng giường và chuyển cho sinh viên tiếp theo trong danh sách chờ ({waitlistApps.length} SV đang chờ).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={checkDate}
            onChange={(e) => setCheckDate(e.target.value)}
            className="px-2.5 py-1.5 border border-blue-300 rounded text-xs bg-white font-mono"
            aria-label="Ngày kiểm tra quá hạn"
          />
          <button
            type="button"
            onClick={() => {
              const simDate = addCalendarDaysISO(todayISO(), 6);
              setCheckDate(simDate);
              handleRunOverdueScan(simDate);
            }}
            className="px-3 py-1.5 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded"
          >
            Giả lập +6 ngày & Quét quá hạn
          </button>
          <button
            type="button"
            onClick={() => handleRunOverdueScan()}
            className="px-3.5 py-1.5 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded"
          >
            Quét quá hạn ngày đang chọn
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left panel: Approved/Assigned students + Waitlist Queue */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-[#1B366B] uppercase">
              Sinh viên chờ xếp phòng / Đã xếp ({allocatableApps.length})
            </div>
            <div className="divide-y divide-slate-100 max-h-[430px] overflow-y-auto">
              {allocatableApps.map((d) => {
                const sv = getStudentByMaSV(d.maSV);
                const isSelected = activeDon?.maDon === d.maDon;
                const effectiveDeadline = d.hanGiaHanMoi || d.hanThanhToanXepPhong;
                const linkedBill = hoaDons.find(
                  (h) =>
                    (h.maHoaDon === d.maHoaDonGiuPhong || h.maDonDangKy === d.maDon) &&
                    h.trangThai !== 'Đã hủy'
                );

                return (
                  <div
                    key={d.maDon}
                    className={`p-3.5 transition-colors border-l-4 ${
                      isSelected
                        ? 'bg-[#EBF3FF] border-[#1B366B]'
                        : 'hover:bg-slate-50 border-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDonId(d.maDon);
                        setSelectedBedId('');
                        setBanner(null);
                      }}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {sv?.hoTen || d.maSV}
                        </span>
                        <StatusBadge label={d.trangThai} />
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1 font-mono">
                        {d.maSV} · {sv?.gioiTinh || 'Chưa rõ GT'} · {sv?.khoa}
                      </div>
                      {d.maGiuong && (
                        <div className="text-[11px] font-semibold text-[#1B366B] mt-1">
                          Giường đang giữ: {d.maGiuong}
                        </div>
                      )}
                      {d.trangThaiXacNhanPhong && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <StatusBadge label={d.trangThaiXacNhanPhong} />
                          {linkedBill && (
                            <span className="text-[11px] font-mono text-slate-500">
                              ({linkedBill.maHoaDon})
                            </span>
                          )}
                        </div>
                      )}
                      {effectiveDeadline && (
                        <div className="text-[11px] text-slate-700 mt-1 font-mono">
                          Hạn TT giữ phòng: <strong>{formatDateVN(effectiveDeadline)}</strong>
                        </div>
                      )}
                      {d.lyDoGiaHanDuocChapThuan && (
                        <div className="text-[11px] text-emerald-700 mt-1 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
                          Lý do được chấp thuận: {d.lyDoGiaHanDuocChapThuan}
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500 mt-1 italic line-clamp-2">
                        Ghi chú: {d.nguyenVong}
                      </div>
                    </button>

                    {d.trangThai === 'Đã xếp phòng' &&
                      d.trangThaiXacNhanPhong === 'Chờ thanh toán giữ phòng' && (
                        <div className="mt-2 pt-2 border-t border-slate-200/70 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setExcuseDonId(d.maDon);
                              setExcuseReason(d.lyDoGiaHanDuocChapThuan || '');
                              setExcuseNewDeadline(
                                addCalendarDaysISO(
                                  effectiveDeadline || todayISO(),
                                  3
                                )
                              );
                            }}
                            className="px-2.5 py-1 bg-white border border-blue-300 hover:bg-blue-50 text-[#1B366B] rounded text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <ShieldCheck className="w-3 h-3" />
                            <span>Chấp thuận lý do gia hạn</span>
                          </button>
                        </div>
                      )}
                  </div>
                );
              })}
              {allocatableApps.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500">
                  Hiện không có sinh viên nào ở trạng thái Đã duyệt hoặc Đã xếp phòng.
                </div>
              )}
            </div>
          </div>

          {/* Waitlist Queue Preview */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="p-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-[#1B366B] uppercase flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>Danh sách chờ nhận suất ({waitlistApps.length})</span>
            </div>
            <div className="divide-y divide-slate-100 max-h-[220px] overflow-y-auto">
              {waitlistApps.map((w) => {
                const wSV = getStudentByMaSV(w.maSV);
                return (
                  <div key={w.maDon} className="p-3 text-xs flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-900">
                        #{w.thuTuDanhSachCho || '—'} · {wSV?.hoTen || w.maSV}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {w.maSV} · {wSV?.gioiTinh || '—'} · Ưu tiên {w.mucUuTien}
                      </div>
                    </div>
                    <StatusBadge label="Danh sách chờ" />
                  </div>
                );
              })}
              {waitlistApps.length === 0 && (
                <div className="p-4 text-center text-xs text-slate-500">
                  Danh sách chờ hiện đang trống.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right panel: Room & Bed interactive grid */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-40">
                <FieldLabel label="Lọc theo tòa nhà" />
                <select
                  value={toaFilter}
                  onChange={(e) => setToaFilter(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs bg-white"
                >
                  <option value="Tất cả">Tất cả tòa</option>
                  <option value="A">Tòa A (Nam)</option>
                  <option value="B">Tòa B (Nữ)</option>
                  <option value="C">Tòa C (Nữ)</option>
                </select>
              </div>
              {activeSV && (
                <div className="text-xs bg-slate-50 border border-slate-200 rounded px-3 py-1.5">
                  Đang chọn: <strong>{activeSV.hoTen}</strong> ({activeSV.gioiTinh || '—'})
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!activeDon || !selectedBedId}
              onClick={handleConfirmAssign}
              className="px-4 py-2 bg-[#1B366B] hover:bg-[#142952] disabled:bg-slate-300 text-white text-xs font-semibold rounded flex items-center gap-1.5"
            >
              {activeDon?.maGiuong ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Xếp lại giường ({selectedBedId || '...'})</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Xác nhận xếp phòng ({selectedBedId || '...'})</span>
                </>
              )}
            </button>
          </div>

          {/* 3-Working-Day Calculation Preview */}
          <div className="bg-slate-50 border border-slate-200 rounded p-2.5 text-[11px] text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <div>
              Khi xếp phòng hôm nay (<strong>{formatDateVN(deadlinePreview.notifDate)}</strong>), thời hạn thanh toán <strong>03 ngày làm việc</strong> tính từ ngày làm việc tiếp theo (<strong>{formatDateVN(deadlinePreview.startWorkingDate)}</strong>) đến hết{' '}
              <strong className="text-[#1B366B] font-mono">
                {formatDateVN(deadlinePreview.deadlineDate)}
              </strong>.
            </div>
            {deadlinePreview.skippedDays.length > 0 && (
              <div className="text-slate-500">
                Đã bỏ qua:{' '}
                {deadlinePreview.skippedDays
                  .map((s) => `${formatDateVN(s.date)} (${s.reason})`)
                  .join(', ')}
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400" />
              Trống (Có thể chọn)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#1B366B]" />
              Đang chọn
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-100 border border-amber-400" />
              Đã xếp chỗ (Chờ TT)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-blue-100 border border-blue-400" />
              Đang ở
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-slate-200 border border-slate-400" />
              Bảo trì
            </span>
          </div>

          {/* Room Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredRooms.map((room) => {
              const beds = giuongs.filter((g) => g.maPhong === room.maPhong);
              const genderMismatch =
                activeSV?.gioiTinh && activeSV.gioiTinh !== room.gioiTinhPhong;
              const isMaint = room.trangThai === 'Đang bảo trì';

              return (
                <div
                  key={room.maPhong}
                  className={`border rounded-lg p-3.5 ${
                    isMaint || genderMismatch
                      ? 'border-slate-200 bg-slate-50/70 opacity-75'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <BedDouble className="w-4 h-4 text-[#1B366B]" />
                      <span className="font-mono font-bold text-sm text-[#1B366B]">
                        {room.maPhong}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        ({room.gioiTinhPhong} · {room.loaiPhong})
                      </span>
                    </div>
                    <StatusBadge label={room.trangThai} />
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {beds.map((bed) => {
                      const isPicked = selectedBedId === bed.maGiuong;
                      const clickable = bed.trangThai === 'Trống' && !isMaint;
                      return (
                        <button
                          key={bed.maGiuong}
                          type="button"
                          disabled={!clickable}
                          onClick={() => setSelectedBedId(bed.maGiuong)}
                          className={`py-1.5 px-1 rounded border text-[11px] font-semibold transition-colors ${
                            isPicked
                              ? 'bg-[#1B366B] text-white border-[#1B366B]'
                              : bed.trangThai === 'Trống'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                              : bed.trangThai === 'Đã xếp chỗ'
                              ? 'bg-amber-50 text-amber-800 border-amber-300 cursor-not-allowed'
                              : bed.trangThai === 'Đang ở'
                              ? 'bg-blue-50 text-blue-800 border-blue-300 cursor-not-allowed'
                              : 'bg-slate-100 text-slate-500 border-slate-300 cursor-not-allowed'
                          }`}
                        >
                          G{bed.soThuTu}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal: Chấp thuận lý do gia hạn thanh toán */}
      {excuseDonId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitExcuse}
            className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-[#1B366B]">
                Chấp thuận lý do gia hạn giữ phòng ({excuseDonId})
              </h3>
              <button
                type="button"
                onClick={() => setExcuseDonId(null)}
                className="p-1 text-slate-400 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <FieldLabel label="Lý do chính đáng được chấp thuận" required />
              <textarea
                rows={3}
                value={excuseReason}
                onChange={(e) => setExcuseReason(e.target.value)}
                placeholder="VD: Sinh viên nhập viện / Chờ giải ngân học bổng địa phương..."
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                required
              />
            </div>
            <div>
              <FieldLabel label="Hạn thanh toán gia hạn mới" required />
              <input
                type="date"
                value={excuseNewDeadline}
                onChange={(e) => setExcuseNewDeadline(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-mono"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExcuseDonId(null)}
                className="px-4 py-1.5 border border-slate-300 rounded text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#1B366B] hover:bg-[#142952] text-white rounded text-xs font-semibold"
              >
                Lưu chấp thuận gia hạn
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Lịch ngày nghỉ lễ theo quy định */}
      {showHolidaysModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-[#1B366B]">
                Danh mục ngày nghỉ lễ (không tính vào hạn 03 ngày làm việc)
              </h3>
              <button
                type="button"
                onClick={() => setShowHolidaysModal(false)}
                className="p-1 text-slate-400 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2 items-end">
              <div className="w-40">
                <FieldLabel label="Ngày nghỉ bổ sung" />
                <input
                  type="date"
                  value={newHolidayDate}
                  onChange={(e) => setNewHolidayDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono"
                />
              </div>
              <div className="flex-1">
                <FieldLabel label="Tên ngày nghỉ lễ" />
                <input
                  type="text"
                  value={newHolidayName}
                  onChange={(e) => setNewHolidayName(e.target.value)}
                  placeholder="VD: Ngày thành lập trường"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = addCustomHoliday(newHolidayDate, newHolidayName);
                  setBanner({ type: res.success ? 'success' : 'error', message: res.message || '' });
                  if (res.success) {
                    setNewHolidayDate('');
                    setNewHolidayName('');
                  }
                }}
                className="px-3 py-1.5 bg-[#1B366B] text-white text-xs font-semibold rounded inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm</span>
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto border border-slate-200 rounded divide-y divide-slate-100 text-xs">
              {customHolidays.map((h) => (
                <div key={h.date} className="px-3 py-2 flex items-center justify-between bg-[#EBF3FF]/50">
                  <div>
                    <span className="font-mono font-bold text-[#1B366B]">{formatDateVN(h.date)}</span>{' '}
                    — <span>{h.name}</span>{' '}
                    <span className="text-[10px] text-blue-700 font-semibold">(Bổ sung)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCustomHoliday(h.date)}
                    className="text-rose-600 hover:text-rose-800 p-1"
                    title="Xóa ngày nghỉ"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {Object.entries(OFFICIAL_VIETNAM_HOLIDAYS)
                .filter(([d]) => d.startsWith('2026') || d.startsWith('2027'))
                .map(([date, name]) => (
                  <div key={date} className="px-3 py-2 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-semibold text-slate-700">
                        {formatDateVN(date)}
                      </span>{' '}
                      — <span className="text-slate-600">{name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">Quy định NN</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

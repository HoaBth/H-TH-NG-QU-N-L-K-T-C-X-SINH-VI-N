import React, { useState } from 'react';
import { FileSpreadsheet, Printer, BarChart3 } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import { FieldLabel, PageTitle, StatusBadge } from '../common/UiPrimitives';
import { exportToCsv, formatVND } from '../../utils/format';

type ReportKind = 'rooms' | 'students' | 'finance' | 'violations';

export const StatisticsReports: React.FC = () => {
  const { phongs, giuongs, hopDongs, hoaDons, bienBans, getStudentByMaSV } = useDorm();

  const [reportType, setReportType] = useState<ReportKind>('rooms');
  const [fromDate, setFromDate] = useState('2026-01-01');
  const [toDate, setToDate] = useState('2026-12-31');
  const [khuFilter, setKhuFilter] = useState('Tất cả');

  const filteredRooms = phongs.filter(
    (p) => khuFilter === 'Tất cả' || p.toaNha === khuFilter
  );

  // Room & bed statistics
  const roomRows = filteredRooms.map((p) => {
    const beds = giuongs.filter((g) => g.maPhong === p.maPhong);
    const dangO = beds.filter((g) => g.trangThai === 'Đang ở').length;
    const daXep = beds.filter((g) => g.trangThai === 'Đã xếp chỗ').length;
    const trong = beds.filter((g) => g.trangThai === 'Trống').length;
    const baoTri = beds.filter((g) => g.trangThai === 'Bảo trì').length;
    return { p, total: beds.length, dangO, daXep, trong, baoTri };
  });

  const totalBeds = roomRows.reduce((s, r) => s + r.total, 0);
  const totalOccupied = roomRows.reduce((s, r) => s + r.dangO + r.daXep, 0);
  const totalEmpty = roomRows.reduce((s, r) => s + r.trong, 0);
  const totalMaint = roomRows.reduce((s, r) => s + r.baoTri, 0);

  // Finance statistics
  const paidBills = hoaDons.filter((h) => h.trangThai === 'Đã thanh toán');
  const unpaidBills = hoaDons.filter((h) => h.trangThai === 'Chưa thanh toán');
  const totalCollected = paidBills.reduce((s, h) => s + h.tongTien, 0);
  const totalReceivable = unpaidBills.reduce((s, h) => s + h.tongTien, 0);

  const handleExportExcel = () => {
    if (reportType === 'rooms') {
      exportToCsv(
        'bao_cao_phong_giuong_ktx.csv',
        ['Mã phòng', 'Khu', 'Tổng giường', 'Đang ở', 'Đã xếp chỗ', 'Trống', 'Bảo trì'],
        roomRows.map((r) => [
          r.p.maPhong,
          r.p.khu,
          r.total,
          r.dangO,
          r.daXep,
          r.trong,
          r.baoTri,
        ])
      );
    } else if (reportType === 'students') {
      exportToCsv(
        'bao_cao_sinh_vien_luu_tru.csv',
        ['Mã HĐ', 'Mã SV', 'Họ tên', 'Phòng', 'Học kỳ', 'Trạng thái HĐ'],
        hopDongs.map((h) => [
          h.maHopDong,
          h.maSV,
          getStudentByMaSV(h.maSV)?.hoTen || '',
          h.maPhong,
          `${h.hocKy} ${h.namHoc}`,
          h.trangThai,
        ])
      );
    } else if (reportType === 'finance') {
      exportToCsv(
        'bao_cao_thu_phi_cong_no.csv',
        ['Mã HĐN', 'Mã SV', 'Họ tên', 'Phòng', 'Tổng tiền', 'Hạn nộp', 'Trạng thái', 'Phương thức thanh toán', 'Số biên nhận'],
        hoaDons.map((h) => [
          h.maHoaDon,
          h.maSV,
          getStudentByMaSV(h.maSV)?.hoTen || '',
          h.maPhong || '',
          h.tongTien,
          h.hanNop,
          h.trangThai,
          h.phuongThuc || '',
          h.soBienNhan || '',
        ])
      );
    } else {
      exportToCsv(
        'bao_cao_vi_pham_noi_quy.csv',
        ['Mã BB', 'Mã SV', 'Họ tên', 'Lỗi vi phạm', 'Hình thức', 'Trạng thái'],
        bienBans.map((b) => [
          b.maBienBan,
          b.maSV,
          getStudentByMaSV(b.maSV)?.hoTen || '',
          b.loaiViPham,
          b.hinhThucXuLy,
          b.trangThai,
        ])
      );
    }
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Tra cứu & lập báo cáo thống kê"
        subtitle="Thống kê tình hình sử dụng phòng giường, sinh viên nội trú, doanh thu & công nợ, vi phạm nội quy"
        rightSlot={
          <div className="flex gap-2 no-print">
            <button
              onClick={handleExportExcel}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Xuất Excel (CSV)</span>
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Xuất PDF / In</span>
            </button>
          </div>
        }
      />

      {/* Filter Bar matching Hình III-24 */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print">
        <div>
          <FieldLabel label="Loại báo cáo" required />
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportKind)}
            className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs bg-white font-semibold"
          >
            <option value="rooms">Tình hình phòng & giường</option>
            <option value="students">Sinh viên nội trú theo hợp đồng</option>
            <option value="finance">Thu phí & Công nợ hóa đơn</option>
            <option value="violations">Tình hình vi phạm nội quy</option>
          </select>
        </div>
        <div>
          <FieldLabel label="Từ ngày" required />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs"
          />
        </div>
        <div>
          <FieldLabel label="Đến ngày" required />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs"
          />
        </div>
        <div>
          <FieldLabel label="Khu / Tòa nhà" />
          <select
            value={khuFilter}
            onChange={(e) => setKhuFilter(e.target.value)}
            className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs bg-white"
          >
            <option value="Tất cả">Toàn bộ các khu</option>
            <option value="A">Khu A (Nam)</option>
            <option value="B">Khu B (Nữ)</option>
            <option value="C">Khu C (Nữ)</option>
          </select>
        </div>
      </div>

      {/* Report Views */}
      {reportType === 'rooms' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">TỔNG SỐ GIƯỜNG</div>
              <div className="text-xl font-bold text-[#1B366B] font-tabular">{totalBeds}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">ĐANG Ở / ĐÃ XẾP</div>
              <div className="text-xl font-bold text-blue-700 font-tabular">{totalOccupied}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">GIƯỜNG TRỐNG</div>
              <div className="text-xl font-bold text-emerald-700 font-tabular">{totalEmpty}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">BẢO TRÌ</div>
              <div className="text-xl font-bold text-rose-700 font-tabular">{totalMaint}</div>
            </div>
          </div>

          {/* Visual Bar Chart matching Hình III-24 */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-[#1B366B] flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" />
              <span>Biểu đồ tỷ lệ lấp đầy theo từng phòng</span>
            </h3>
            <div className="space-y-2.5">
              {roomRows.map((r) => {
                const pct = r.total > 0 ? Math.round(((r.dangO + r.daXep) / r.total) * 100) : 0;
                return (
                  <div key={r.p.maPhong} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="font-mono font-bold text-slate-800">
                        {r.p.maPhong} ({r.p.khu})
                      </span>
                      <span className="font-tabular text-slate-600">
                        {r.dangO + r.daXep}/{r.total} giường ({pct}%)
                      </span>
                    </div>
                    <div className="h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                      <div
                        className={`h-full transition-all ${
                          r.p.trangThai === 'Đang bảo trì' ? 'bg-rose-400' : 'bg-[#1B366B]'
                        }`}
                        style={{ width: `${r.p.trangThai === 'Đang bảo trì' ? 100 : pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Mã phòng</th>
                  <th className="py-2.5 px-3">Khu / Loại</th>
                  <th className="py-2.5 px-3">Tổng giường</th>
                  <th className="py-2.5 px-3">Đang ở</th>
                  <th className="py-2.5 px-3">Đã xếp chỗ</th>
                  <th className="py-2.5 px-3">Trống</th>
                  <th className="py-2.5 px-3">Bảo trì</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roomRows.map((r) => (
                  <tr key={r.p.maPhong}>
                    <td className="py-2 px-3 font-mono font-bold text-[#1B366B]">{r.p.maPhong}</td>
                    <td className="py-2 px-3">
                      {r.p.khu} · {r.p.loaiPhong}
                    </td>
                    <td className="py-2 px-3 font-tabular">{r.total}</td>
                    <td className="py-2 px-3 font-tabular font-semibold text-blue-700">{r.dangO}</td>
                    <td className="py-2 px-3 font-tabular text-amber-700">{r.daXep}</td>
                    <td className="py-2 px-3 font-tabular font-semibold text-emerald-700">{r.trong}</td>
                    <td className="py-2 px-3 font-tabular text-rose-700">{r.baoTri}</td>
                    <td className="py-2 px-3">
                      <StatusBadge label={r.p.trangThai} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reportType === 'students' && (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Mã HĐ</th>
                <th className="py-2.5 px-3">Sinh viên</th>
                <th className="py-2.5 px-3">Phòng / Giường</th>
                <th className="py-2.5 px-3">Học kỳ</th>
                <th className="py-2.5 px-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hopDongs.map((h) => {
                const sv = getStudentByMaSV(h.maSV);
                return (
                  <tr key={h.maHopDong}>
                    <td className="py-2 px-3 font-mono font-bold">{h.maHopDong}</td>
                    <td className="py-2 px-3">
                      {sv?.hoTen} ({h.maSV})
                    </td>
                    <td className="py-2 px-3 font-mono">
                      {h.maPhong} ({h.maGiuong})
                    </td>
                    <td className="py-2 px-3">
                      {h.hocKy} ({h.namHoc})
                    </td>
                    <td className="py-2 px-3">
                      <StatusBadge label={h.trangThai} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {reportType === 'finance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white border border-slate-200 rounded p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">ĐÃ THU THỰC TẾ</div>
              <div className="text-xl font-bold text-emerald-700 font-tabular">
                {formatVND(totalCollected)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">CÔNG NỢ CHƯA THU</div>
              <div className="text-xl font-bold text-rose-700 font-tabular">
                {formatVND(totalReceivable)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">TỔNG SỐ HÓA ĐƠN</div>
              <div className="text-xl font-bold text-[#1B366B] font-tabular">{hoaDons.length}</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Mã HĐN</th>
                  <th className="py-2.5 px-3">Sinh viên</th>
                  <th className="py-2.5 px-3">Loại</th>
                  <th className="py-2.5 px-3">Tổng tiền</th>
                  <th className="py-2.5 px-3">Phương thức / Biên nhận</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hoaDons.map((h) => (
                  <tr key={h.maHoaDon}>
                    <td className="py-2 px-3 font-mono font-bold">{h.maHoaDon}</td>
                    <td className="py-2 px-3">
                      {getStudentByMaSV(h.maSV)?.hoTen} ({h.maSV})
                    </td>
                    <td className="py-2 px-3">{h.loaiHoaDon}</td>
                    <td className="py-2 px-3 font-mono font-bold">{formatVND(h.tongTien)}</td>
                    <td className="py-2 px-3 text-[11px] text-slate-600">
                      <div>{h.phuongThuc || '—'}</div>
                      {h.soBienNhan && (
                        <div className="font-mono text-emerald-700">{h.soBienNhan}</div>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <StatusBadge label={h.trangThai} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reportType === 'violations' && (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Mã BB</th>
                <th className="py-2.5 px-3">Sinh viên</th>
                <th className="py-2.5 px-3">Lỗi vi phạm</th>
                <th className="py-2.5 px-3">Hình thức xử lý</th>
                <th className="py-2.5 px-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bienBans.map((b) => (
                <tr key={b.maBienBan}>
                  <td className="py-2 px-3 font-mono font-bold">{b.maBienBan}</td>
                  <td className="py-2 px-3">
                    {getStudentByMaSV(b.maSV)?.hoTen} ({b.maSV})
                  </td>
                  <td className="py-2 px-3">{b.loaiViPham}</td>
                  <td className="py-2 px-3">
                    <StatusBadge label={b.hinhThucXuLy} />
                  </td>
                  <td className="py-2 px-3">
                    <StatusBadge label={b.trangThai} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

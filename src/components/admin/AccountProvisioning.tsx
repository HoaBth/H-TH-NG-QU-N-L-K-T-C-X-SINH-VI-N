import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, UserPlus, Download, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDorm, BulkStudentInput } from '../../context/DormContext';
import { SAMPLE_IMPORT_CSV } from '../../data/mockData';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { exportToCsv, isValidHnueEmail, getStudentCode } from '../../utils/format';

interface ParsedRow extends BulkStudentInput {
  rowNum: number;
  status: 'Hợp lệ' | 'Lỗi' | 'Đã tồn tại';
  errorReason: string;
}

export const AccountProvisioning: React.FC = () => {
  const { taiKhoans } = useAuth();
  const { sinhViens, createSingleStudentAccount, createBulkStudentAccounts } = useDorm();

  const [activeTab, setActiveTab] = useState<'bulk' | 'single'>('bulk');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  // Bulk import states
  const [fileName, setFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Single account states
  const [maSV, setMaSV] = useState('');
  const [hoTen, setHoTen] = useState('');
  const [ngaySinh, setNgaySinh] = useState('');
  const [email, setEmail] = useState('');
  const [gioiTinh, setGioiTinh] = useState<'Nam' | 'Nữ' | ''>('');
  const [khoa, setKhoa] = useState('');
  const [nganhHoc, setNganhHoc] = useState('');
  const [lop, setLop] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const parseCsvText = (text: string, name: string) => {
    const lines = text
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      setBanner({
        type: 'error',
        message: 'Tệp CSV không có dữ liệu hoặc thiếu dòng tiêu đề.',
      });
      return;
    }

    const existingCodes = new Set<string>([
      ...taiKhoans.map((t) => getStudentCode(t).toUpperCase()).filter(Boolean),
      ...sinhViens.map((s) => s.maSV.toUpperCase()),
    ]);
    const existingEmails = new Set<string>([
      ...taiKhoans.map((t) => t.tenDangNhap.toLowerCase()),
      ...taiKhoans.map((t) => t.email.toLowerCase()),
      ...sinhViens.map((s) => s.email.toLowerCase()),
    ]);
    const seenInFile = new Set<string>();
    const seenEmailsInFile = new Set<string>();
    const rows: ParsedRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const [cMaSV = '', cHoTen = '', cNgaySinh = '', cEmail = '', cGioiTinh = '', cKhoa = '', cNganh = '', cLop = ''] = cols;
      const upperMa = cMaSV.toUpperCase();
      const lowerEmail = cEmail.toLowerCase();
      const errs: string[] = [];

      if (!upperMa) errs.push('Thiếu Mã SV');
      if (!cHoTen) errs.push('Thiếu Họ tên');
      if (!/^\d{2}\/\d{2}\/\d{4}$/.test(cNgaySinh)) errs.push('Sai định dạng ngày sinh dd/MM/yyyy');
      if (!isValidHnueEmail(lowerEmail)) {
        errs.push('Email trường phải có đuôi @hnue.edu.vn');
      }
      if (upperMa && seenInFile.has(upperMa)) errs.push('Trùng Mã SV trong file');
      if (lowerEmail && seenEmailsInFile.has(lowerEmail)) errs.push('Trùng Email trong file');
      if (upperMa) seenInFile.add(upperMa);
      if (lowerEmail) seenEmailsInFile.add(lowerEmail);

      let status: ParsedRow['status'] = 'Hợp lệ';
      let errorReason = 'Sẵn sàng khởi tạo';

      if (errs.length > 0) {
        status = 'Lỗi';
        errorReason = errs.join('; ');
      } else if (existingCodes.has(upperMa) || existingEmails.has(lowerEmail)) {
        status = 'Đã tồn tại';
        errorReason = existingCodes.has(upperMa)
          ? 'Mã SV đã có tài khoản trong hệ thống'
          : 'Email @hnue.edu.vn đã được cấp cho tài khoản khác';
      }

      rows.push({
        rowNum: i,
        maSV: upperMa,
        hoTen: cHoTen,
        ngaySinh: cNgaySinh,
        email: lowerEmail,
        gioiTinh: cGioiTinh === 'Nam' || cGioiTinh === 'Nữ' ? cGioiTinh : '',
        khoa: cKhoa,
        nganhHoc: cNganh,
        lop: cLop,
        status,
        errorReason,
      });
    }

    setFileName(name);
    setParsedRows(rows);
    setBanner(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setBanner({
        type: 'warning',
        message: 'Hệ thống trình duyệt hỗ trợ đọc trực tiếp định dạng .CSV (UTF-8). Bạn có thể xuất Excel sang .CSV hoặc nhấn "Nạp file mẫu CSV".',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      parseCsvText(String(reader.result || ''), file.name);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleLoadSampleCsv = () => {
    parseCsvText(SAMPLE_IMPORT_CSV, 'ds_sinh_vien_nam_nhat_2026.csv');
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob(['\uFEFF' + SAMPLE_IMPORT_CSV], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau_nhap_sv_nam_nhat.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportErrorRows = () => {
    const errRows = parsedRows.filter((r) => r.status === 'Lỗi' || r.status === 'Đã tồn tại');
    if (errRows.length === 0) return;
    exportToCsv(
      'dong_loi_cap_tai_khoan.csv',
      ['Dòng', 'Mã SV', 'Họ tên', 'Ngày sinh', 'Email', 'Trạng thái', 'Nguyên nhân'],
      errRows.map((r) => [r.rowNum, r.maSV, r.hoTen, r.ngaySinh, r.email, r.status, r.errorReason])
    );
  };

  const handleBulkCreate = () => {
    const valid = parsedRows.filter((r) => r.status === 'Hợp lệ');
    const res = createBulkStudentAccounts(valid);
    if (!res.success) {
      setBanner({ type: 'error', message: res.message || 'Không thể tạo tài khoản.' });
      return;
    }
    setBanner({ type: 'success', message: res.message || 'Tạo tài khoản thành công.' });
    // Re-evaluate rows status
    setParsedRows((prev) =>
      prev.map((r) =>
        r.status === 'Hợp lệ'
          ? { ...r, status: 'Đã tồn tại', errorReason: 'Đã tạo tài khoản thành công' }
          : r
      )
    );
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const errs: Record<string, string> = {};
    if (!maSV.trim()) errs.maSV = 'Mã sinh viên không được để trống.';
    if (!hoTen.trim()) errs.hoTen = 'Họ tên không được để trống.';
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(ngaySinh.trim())) {
      errs.ngaySinh = 'Ngày sinh phải theo định dạng dd/MM/yyyy.';
    }
    if (!isValidHnueEmail(email.trim())) {
      errs.email = 'Email sinh viên phải là Gmail của trường có đuôi @hnue.edu.vn.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const normalizedMaSV = maSV.trim().toUpperCase();
    const normalizedEmail = email.trim().toLowerCase();
    const res = createSingleStudentAccount({
      maSV: normalizedMaSV,
      hoTen,
      ngaySinh,
      email: normalizedEmail,
      gioiTinh,
      khoa,
      nganhHoc,
      lop,
    });
    if (!res.success) {
      setBanner({ type: 'error', message: res.message || 'Lỗi tạo tài khoản.' });
      return;
    }
    setBanner({
      type: 'success',
      message: `${res.message} Tên đăng nhập: ${normalizedEmail} · Mật khẩu mặc định lần đầu là Mã sinh viên (${normalizedMaSV}).`,
    });
    setMaSV('');
    setHoTen('');
    setNgaySinh('');
    setEmail('');
    setGioiTinh('');
    setKhoa('');
    setNganhHoc('');
    setLop('');
    setFieldErrors({});
  };

  const validCount = parsedRows.filter((r) => r.status === 'Hợp lệ').length;
  const errorCount = parsedRows.filter((r) => r.status === 'Lỗi').length;
  const existCount = parsedRows.filter((r) => r.status === 'Đã tồn tại').length;
  const recentUnactivated = taiKhoans.filter((t) => t.vaiTro === 'Sinh viên').slice(-6).reverse();

  return (
    <div className="space-y-4">
      <PageTitle
        title="Cấp tài khoản sinh viên năm nhất"
        subtitle="Khởi tạo tài khoản hàng loạt từ danh sách trúng tuyển hoặc cấp đơn lẻ"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      {/* Tabs matching Hình III-5 / III-6 */}
      <div className="flex border-b border-slate-200 gap-1">
        <button
          onClick={() => {
            setActiveTab('bulk');
            setBanner(null);
          }}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'bulk'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Nhập từ file CSV / Excel</span>
        </button>
        <button
          onClick={() => {
            setActiveTab('single');
            setBanner(null);
          }}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'single'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <span>Tạo từng tài khoản</span>
        </button>
      </div>

      {activeTab === 'bulk' ? (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-dashed border-slate-300 rounded-lg p-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-800">
                Tải lên tệp danh sách sinh viên (.CSV UTF-8)
              </div>
              <p className="text-xs text-slate-500">
                Các cột yêu cầu: <code className="font-mono">MaSV, HoTen, NgaySinh (dd/MM/yyyy), Email (@hnue.edu.vn), GioiTinh, Khoa, NganhHoc, Lop</code>
              </p>
              <p className="text-xs text-[#1B366B] font-medium">
                Tên đăng nhập là tài khoản Gmail trường đuôi <code className="font-mono">@hnue.edu.vn</code>; mật khẩu mặc định là <code className="font-mono">Mã sinh viên</code>.
              </p>
              {fileName && (
                <p className="text-xs font-semibold text-[#1B366B]">
                  Đã nạp tệp: {fileName} ({parsedRows.length} dòng)
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Chọn file CSV</span>
              </button>
              <button
                type="button"
                onClick={handleLoadSampleCsv}
                className="px-3.5 py-2 bg-[#EBF3FF] hover:bg-blue-100 text-[#1B366B] border border-blue-200 text-xs font-semibold rounded"
              >
                Nạp file mẫu (5 SV)
              </button>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="px-3 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải mẫu CSV</span>
              </button>
            </div>
          </div>

          {parsedRows.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded border border-blue-200 bg-[#EBF3FF] text-xs">
                <div className="flex flex-wrap items-center gap-4 font-semibold">
                  <span className="text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    {validCount} dòng hợp lệ
                  </span>
                  <span className="text-rose-700 flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" />
                    {errorCount} dòng lỗi
                  </span>
                  <span className="text-amber-700">{existCount} đã có tài khoản</span>
                </div>

                <div className="flex items-center gap-2">
                  {(errorCount > 0 || existCount > 0) && (
                    <button
                      type="button"
                      onClick={handleExportErrorRows}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-50 font-semibold"
                    >
                      Xuất dòng lỗi
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={validCount === 0}
                    onClick={handleBulkCreate}
                    className="px-4 py-1.5 bg-[#1B366B] hover:bg-[#142952] disabled:bg-slate-300 text-white font-semibold rounded"
                  >
                    Tạo tài khoản ({validCount})
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Dòng</th>
                      <th className="py-2.5 px-3 font-semibold">Mã SV</th>
                      <th className="py-2.5 px-3 font-semibold">Họ tên</th>
                      <th className="py-2.5 px-3 font-semibold">Ngày sinh</th>
                      <th className="py-2.5 px-3 font-semibold">Email</th>
                      <th className="py-2.5 px-3 font-semibold">Khoa / Lớp</th>
                      <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                      <th className="py-2.5 px-3 font-semibold">Ghi chú kiểm tra</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((r) => (
                      <tr key={r.rowNum} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono">{r.rowNum}</td>
                        <td className="py-2 px-3 font-mono font-semibold">{r.maSV || '—'}</td>
                        <td className="py-2 px-3 font-medium">{r.hoTen || '—'}</td>
                        <td className="py-2 px-3 font-mono">{r.ngaySinh || '—'}</td>
                        <td className="py-2 px-3">{r.email || '—'}</td>
                        <td className="py-2 px-3">
                          {r.khoa || '—'} {r.lop ? `(${r.lop})` : ''}
                        </td>
                        <td className="py-2 px-3">
                          <StatusBadge
                            label={r.status}
                            tone={
                              r.status === 'Hợp lệ'
                                ? 'green'
                                : r.status === 'Lỗi'
                                ? 'red'
                                : 'amber'
                            }
                          />
                        </td>
                        <td className="py-2 px-3 text-slate-600">{r.errorReason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2 mb-3">
              Biểu mẫu cấp tài khoản sinh viên đơn lẻ
            </h3>
            <div className="mb-4 px-3 py-2 rounded border border-blue-200 bg-[#EBF3FF]/70 text-xs text-[#1B366B]">
              Tên đăng nhập của sinh viên là tài khoản Gmail trường đuôi{' '}
              <span className="font-mono font-semibold">@hnue.edu.vn</span>; mật khẩu mặc định là{' '}
              <span className="font-mono font-semibold">Mã sinh viên</span>.
            </div>
            <form onSubmit={handleSingleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <FieldLabel label="Mã sinh viên" required />
                  <input
                    type="text"
                    value={maSV}
                    onChange={(e) => setMaSV(e.target.value)}
                    placeholder="VD: SV2026401"
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm font-mono focus:outline-none focus:border-[#1B366B]"
                  />
                  {fieldErrors.maSV && (
                    <p className="text-xs text-rose-600 mt-1">{fieldErrors.maSV}</p>
                  )}
                </div>
                <div>
                  <FieldLabel label="Ngày sinh (dd/MM/yyyy)" required />
                  <input
                    type="text"
                    value={ngaySinh}
                    onChange={(e) => setNgaySinh(e.target.value)}
                    placeholder="VD: 15/05/2008"
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm font-mono focus:outline-none focus:border-[#1B366B]"
                  />
                  {fieldErrors.ngaySinh && (
                    <p className="text-xs text-rose-600 mt-1">{fieldErrors.ngaySinh}</p>
                  )}
                </div>
              </div>

              <div>
                <FieldLabel label="Họ và tên sinh viên" required />
                <input
                  type="text"
                  value={hoTen}
                  onChange={(e) => setHoTen(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#1B366B]"
                />
                {fieldErrors.hoTen && (
                  <p className="text-xs text-rose-600 mt-1">{fieldErrors.hoTen}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <FieldLabel label="Email trường (@hnue.edu.vn)" required />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sv2026401@hnue.edu.vn"
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#1B366B]"
                  />
                  {fieldErrors.email && (
                    <p className="text-xs text-rose-600 mt-1">{fieldErrors.email}</p>
                  )}
                </div>
                <div>
                  <FieldLabel label="Giới tính" />
                  <select
                    value={gioiTinh}
                    onChange={(e) => setGioiTinh(e.target.value as 'Nam' | 'Nữ' | '')}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm bg-white focus:outline-none focus:border-[#1B366B]"
                  >
                    <option value="">-- Chọn giới tính --</option>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <FieldLabel label="Khoa" />
                  <input
                    type="text"
                    value={khoa}
                    onChange={(e) => setKhoa(e.target.value)}
                    placeholder="Toán - Tin"
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                  />
                </div>
                <div>
                  <FieldLabel label="Ngành học" />
                  <input
                    type="text"
                    value={nganhHoc}
                    onChange={(e) => setNganhHoc(e.target.value)}
                    placeholder="Sư phạm Toán"
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                  />
                </div>
                <div>
                  <FieldLabel label="Lớp" />
                  <input
                    type="text"
                    value={lop}
                    onChange={(e) => setLop(e.target.value)}
                    placeholder="K76-Toan1"
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-sm font-semibold rounded"
              >
                Tạo tài khoản
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2 mb-3">
              Tài khoản sinh viên gần nhất
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-2.5 font-semibold">Mã SV</th>
                    <th className="py-2 px-2.5 font-semibold">Họ tên</th>
                    <th className="py-2 px-2.5 font-semibold">Tên đăng nhập (@hnue.edu.vn)</th>
                    <th className="py-2 px-2.5 font-semibold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentUnactivated.map((tk) => (
                    <tr key={tk.idTaiKhoan}>
                      <td className="py-2 px-2.5 font-mono font-semibold">
                        {getStudentCode(tk)}
                      </td>
                      <td className="py-2 px-2.5">{tk.hoTenHienThi}</td>
                      <td className="py-2 px-2.5 text-slate-600 font-mono">{tk.tenDangNhap}</td>
                      <td className="py-2 px-2.5">
                        <StatusBadge label={tk.trangThai} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

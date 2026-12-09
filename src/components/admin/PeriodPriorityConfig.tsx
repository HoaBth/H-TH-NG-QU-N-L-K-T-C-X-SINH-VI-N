import React, { useState } from 'react';
import { CalendarPlus, ListOrdered, AlertTriangle, Trash2, Edit2 } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import { DoiTuongUuTien, LoaiDotDangKy } from '../../types';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { formatDateVN } from '../../utils/format';

export const PeriodPriorityConfig: React.FC = () => {
  const {
    dotDangKys,
    doiTuongUuTiens,
    calculateAvailableBedsCount,
    createDotDangKy,
    toggleDotTrangThai,
    savePriorityGroup,
    deletePriorityGroup,
  } = useDorm();

  const [tab, setTab] = useState<'periods' | 'priorities'>('periods');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  const availableBeds = calculateAvailableBedsCount();

  // Period form
  const [tenDot, setTenDot] = useState('');
  const [loaiDot, setLoaiDot] = useState<LoaiDotDangKy>('Bổ sung');
  const [hocKy, setHocKy] = useState('Học kỳ I');
  const [namHoc, setNamHoc] = useState('2026-2027');
  const [thoiGianMo, setThoiGianMo] = useState('2026-09-20');
  const [thoiGianDong, setThoiGianDong] = useState('2026-09-30');
  const [hanNopMinhChung, setHanNopMinhChung] = useState('2026-09-28');
  const [chiTieu, setChiTieu] = useState<number>(availableBeds);

  // Priority group form
  const [editingGroup, setEditingGroup] = useState<DoiTuongUuTien | null>(null);
  const [maNhom, setMaNhom] = useState('');
  const [tenNhom, setTenNhom] = useState('');
  const [mucUuTien, setMucUuTien] = useState(1);
  const [minhChungGoiY, setMinhChungGoiY] = useState('');
  const [thoiHanHieuLuc, setThoiHanHieuLuc] = useState('Theo khóa học');

  const handleCreatePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const res = createDotDangKy({
      tenDot,
      loaiDot,
      hocKy,
      namHoc,
      thoiGianMo,
      thoiGianDong,
      hanNopMinhChung,
      chiTieu: loaiDot === 'Gia hạn' ? null : chiTieu,
      trangThai: 'Đang mở',
    });
    if (!res.success) {
      setBanner({ type: 'error', message: res.message || '' });
      return;
    }
    setBanner({ type: 'success', message: res.message || '' });
    setTenDot('');
  };

  const handleEditGroup = (g: DoiTuongUuTien) => {
    setEditingGroup(g);
    setMaNhom(g.maNhom);
    setTenNhom(g.tenNhom);
    setMucUuTien(g.mucUuTien);
    setMinhChungGoiY(g.minhChungGoiY);
    setThoiHanHieuLuc(g.thoiHanHieuLuc);
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const res = savePriorityGroup(
      {
        maNhom: maNhom.trim().toUpperCase(),
        tenNhom: tenNhom.trim(),
        mucUuTien,
        minhChungGoiY: minhChungGoiY.trim(),
        thoiHanHieuLuc: thoiHanHieuLuc.trim(),
        trangThai: 'Áp dụng',
      },
      !editingGroup
    );
    if (!res.success) {
      setBanner({ type: 'error', message: res.message || '' });
      return;
    }
    setBanner({ type: 'success', message: res.message || '' });
    setEditingGroup(null);
    setMaNhom('');
    setTenNhom('');
    setMinhChungGoiY('');
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Thiết lập đợt đăng ký & Đối tượng ưu tiên"
        subtitle="Cấu hình thời gian mở/đóng cổng đăng ký KTX, chỉ tiêu giường trống và 6 mức đối tượng ưu tiên"
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      <div className="flex border-b border-slate-200 gap-1">
        <button
          onClick={() => setTab('periods')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 flex items-center gap-2 ${
            tab === 'periods'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600'
          }`}
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Đợt đăng ký ({dotDangKys.length})</span>
        </button>
        <button
          onClick={() => setTab('priorities')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 flex items-center gap-2 ${
            tab === 'priorities'
              ? 'border-[#1B366B] text-[#1B366B] bg-[#EBF3FF]/60'
              : 'border-transparent text-slate-600'
          }`}
        >
          <ListOrdered className="w-4 h-4" />
          <span>Danh mục đối tượng ưu tiên ({doiTuongUuTiens.length})</span>
        </button>
      </div>

      {tab === 'periods' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Form create period matching Hình III-11 */}
          <form
            onSubmit={handleCreatePeriod}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3.5"
          >
            <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2">
              Tạo đợt đăng ký mới
            </h3>

            <div>
              <FieldLabel label="Tên đợt đăng ký" required />
              <input
                type="text"
                value={tenDot}
                onChange={(e) => setTenDot(e.target.value)}
                placeholder="VD: Đợt đăng ký bổ sung HK I 2026-2027"
                className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Loại đợt" required />
                <select
                  value={loaiDot}
                  onChange={(e) => {
                    const val = e.target.value as LoaiDotDangKy;
                    setLoaiDot(val);
                    if (val === 'Bổ sung') setChiTieu(availableBeds);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm bg-white"
                >
                  <option value="Đăng ký mới">Đăng ký mới</option>
                  <option value="Gia hạn">Gia hạn</option>
                  <option value="Bổ sung">Bổ sung</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Học kỳ / Năm học" required />
                <div className="flex gap-1.5">
                  <select
                    value={hocKy}
                    onChange={(e) => setHocKy(e.target.value)}
                    className="w-1/2 px-2 py-2 border border-slate-300 rounded text-xs bg-white"
                  >
                    <option value="Học kỳ I">Học kỳ I</option>
                    <option value="Học kỳ II">Học kỳ II</option>
                    <option value="Học kỳ Hè">Học kỳ Hè</option>
                  </select>
                  <input
                    type="text"
                    value={namHoc}
                    onChange={(e) => setNamHoc(e.target.value)}
                    className="w-1/2 px-2 py-2 border border-slate-300 rounded text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Ngày mở" required />
                <input
                  type="date"
                  value={thoiGianMo}
                  onChange={(e) => setThoiGianMo(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                  required
                />
              </div>
              <div>
                <FieldLabel label="Ngày đóng" required />
                <input
                  type="date"
                  value={thoiGianDong}
                  onChange={(e) => setThoiGianDong(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Chỉ tiêu tiếp nhận" />
                {loaiDot === 'Gia hạn' ? (
                  <div className="px-3 py-2 border border-slate-200 bg-slate-50 rounded text-xs font-semibold text-slate-600">
                    Không giới hạn (Theo HĐ hiện có)
                  </div>
                ) : (
                  <input
                    type="number"
                    min={1}
                    value={chiTieu}
                    onChange={(e) => setChiTieu(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm font-mono"
                  />
                )}
              </div>
              <div>
                <FieldLabel label="Hạn nộp minh chứng UT" required />
                <input
                  type="date"
                  value={hanNopMinhChung}
                  onChange={(e) => setHanNopMinhChung(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                />
              </div>
            </div>

            {loaiDot !== 'Gia hạn' && chiTieu > availableBeds && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 p-2.5 rounded text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Lưu ý: Chỉ tiêu ({chiTieu} chỗ) đang lớn hơn số giường trống khả dụng hiện tại ({availableBeds} giường).
                </span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-sm font-semibold rounded"
            >
              Lưu & Mở đợt đăng ký
            </button>
          </form>

          {/* List periods */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Mã / Tên đợt</th>
                  <th className="py-2.5 px-3 font-semibold">Loại</th>
                  <th className="py-2.5 px-3 font-semibold">Thời gian</th>
                  <th className="py-2.5 px-3 font-semibold">Chỉ tiêu</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dotDangKys.map((d) => (
                  <tr key={d.maDot} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-bold text-[#1B366B]">{d.maDot}</div>
                      <div className="font-medium text-slate-800">{d.tenDot}</div>
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{d.loaiDot}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                      {formatDateVN(d.thoiGianMo)} → {formatDateVN(d.thoiGianDong)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold font-tabular">
                      {d.chiTieu === null ? 'Không giới hạn' : `${d.chiTieu} chỗ`}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge label={d.trangThai} />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => {
                          const next = d.trangThai === 'Đang mở' ? 'Đã đóng' : 'Đang mở';
                          const res = toggleDotTrangThai(d.maDot, next);
                          setBanner({
                            type: res.success ? 'success' : 'error',
                            message: res.message || '',
                          });
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                          d.trangThai === 'Đang mở'
                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {d.trangThai === 'Đang mở' ? 'Đóng đợt' : 'Mở đợt'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveGroup}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3"
          >
            <h3 className="text-sm font-bold text-[#1B366B] border-b border-slate-200 pb-2">
              {editingGroup
                ? `Sửa đối tượng ${editingGroup.maNhom}`
                : 'Thêm nhóm đối tượng ưu tiên'}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Mã nhóm" required />
                <input
                  type="text"
                  value={maNhom}
                  disabled={Boolean(editingGroup)}
                  onChange={(e) => setMaNhom(e.target.value)}
                  placeholder="UT7"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm font-mono disabled:bg-slate-100"
                  required
                />
              </div>
              <div>
                <FieldLabel label="Thứ tự mức (1 cao nhất)" required />
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={mucUuTien}
                  onChange={(e) => setMucUuTien(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <FieldLabel label="Tên nhóm đối tượng" required />
              <textarea
                rows={2}
                value={tenNhom}
                onChange={(e) => setTenNhom(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs"
                required
              />
            </div>

            <div>
              <FieldLabel label="Giấy tờ minh chứng gợi ý" />
              <textarea
                rows={2}
                value={minhChungGoiY}
                onChange={(e) => setMinhChungGoiY(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>

            <div>
              <FieldLabel label="Thời hạn hiệu lực" />
              <input
                type="text"
                value={thoiHanHieuLuc}
                onChange={(e) => setThoiHanHieuLuc(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2 bg-[#1B366B] text-white text-xs font-semibold rounded"
              >
                {editingGroup ? 'Cập nhật nhóm' : 'Thêm nhóm'}
              </button>
              {editingGroup && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingGroup(null);
                    setMaNhom('');
                    setTenNhom('');
                    setMinhChungGoiY('');
                  }}
                  className="px-3 py-2 border border-slate-300 text-xs rounded"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Mức</th>
                  <th className="py-2.5 px-3 font-semibold">Mã</th>
                  <th className="py-2.5 px-3 font-semibold">Tên nhóm & Minh chứng gợi ý</th>
                  <th className="py-2.5 px-3 font-semibold">Hiệu lực</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...doiTuongUuTiens]
                  .sort((a, b) => a.mucUuTien - b.mucUuTien)
                  .map((g) => (
                    <tr key={g.maNhom} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold font-mono text-[#1B366B]">
                        Mức {g.mucUuTien}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold">{g.maNhom}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800">{g.tenNhom}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Gợi ý: {g.minhChungGoiY}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{g.thoiHanHieuLuc}</td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleEditGroup(g)}
                          className="p-1 text-[#1B366B] hover:bg-blue-50 rounded mr-1"
                          title="Chỉnh sửa"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const res = deletePriorityGroup(g.maNhom);
                            setBanner({
                              type: res.success ? 'success' : 'error',
                              message: res.message || '',
                            });
                          }}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

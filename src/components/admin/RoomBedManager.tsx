import React, { useState } from 'react';
import { Plus, Wrench, BedDouble, Edit3, PackageCheck, X } from 'lucide-react';
import { useDorm } from '../../context/DormContext';
import { Phong, TaiSanPhong } from '../../types';
import {
  AlertBanner,
  FeedbackBanner,
  FieldLabel,
  PageTitle,
  StatusBadge,
} from '../common/UiPrimitives';
import { formatVND } from '../../utils/format';

export const RoomBedManager: React.FC = () => {
  const {
    phongs,
    giuongs,
    addRoom,
    updateRoom,
    toggleRoomMaintenance,
    toggleBedMaintenance,
    updateRoomAssets,
    calculateAvailableBedsCount,
  } = useDorm();

  const [toaFilter, setToaFilter] = useState('Tất cả');
  const [tangFilter, setTangFilter] = useState('Tất cả');
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Phong | null>(null);
  const [detailRoomCode, setDetailRoomCode] = useState<string | null>(null);

  // Room form state
  const [maPhong, setMaPhong] = useState('');
  const [toaNha, setToaNha] = useState<'A' | 'B' | 'C'>('A');
  const [tang, setTang] = useState(1);
  const [loaiPhong, setLoaiPhong] = useState<'Phòng 4 giường' | 'Phòng 6 giường' | 'Phòng 8 giường'>('Phòng 4 giường');
  const [gioiTinhPhong, setGioiTinhPhong] = useState<'Nam' | 'Nữ'>('Nam');
  const [soGiuong, setSoGiuong] = useState(4);
  const [donGia, setDonGia] = useState(450000);

  // New asset input
  const [newAssetName, setNewAssetName] = useState('');

  const openAddModal = () => {
    setEditingRoom(null);
    setMaPhong('');
    setToaNha('A');
    setTang(1);
    setLoaiPhong('Phòng 4 giường');
    setGioiTinhPhong('Nam');
    setSoGiuong(4);
    setDonGia(450000);
    setIsRoomModalOpen(true);
  };

  const openEditModal = (p: Phong) => {
    setEditingRoom(p);
    setMaPhong(p.maPhong);
    setToaNha(p.toaNha);
    setTang(p.tang);
    setLoaiPhong(p.loaiPhong);
    setGioiTinhPhong(p.gioiTinhPhong);
    setSoGiuong(p.soGiuong);
    setDonGia(p.donGia);
    setIsRoomModalOpen(true);
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const khu = `Khu ${toaNha} - ${gioiTinhPhong}`;
    if (editingRoom) {
      const res = updateRoom(editingRoom.maPhong, {
        toaNha,
        khu,
        tang,
        loaiPhong,
        gioiTinhPhong,
        soGiuong,
        donGia,
      });
      if (!res.success) {
        setBanner({ type: 'error', message: res.message || '' });
        return;
      }
      setBanner({ type: 'success', message: res.message || '' });
      setIsRoomModalOpen(false);
    } else {
      const res = addRoom({
        maPhong,
        toaNha,
        khu,
        tang,
        loaiPhong,
        gioiTinhPhong,
        soGiuong,
        donGia,
        chiSoDienCu: 0,
        chiSoNuocCu: 0,
        taiSan: [
          {
            id: `TS-${Date.now()}`,
            tenTaiSan: `Giường tầng thép (${soGiuong} chỗ)`,
            tinhTrang: 'Tốt',
          },
          {
            id: `TS-${Date.now() + 1}`,
            tenTaiSan: 'Tủ quần áo cá nhân',
            tinhTrang: 'Tốt',
          },
        ],
      });
      if (!res.success) {
        setBanner({ type: 'error', message: res.message || '' });
        return;
      }
      setBanner({ type: 'success', message: res.message || '' });
      setIsRoomModalOpen(false);
    }
  };

  const filteredRooms = phongs.filter((p) => {
    const matchToa = toaFilter === 'Tất cả' || p.toaNha === toaFilter;
    const matchTang = tangFilter === 'Tất cả' || String(p.tang) === tangFilter;
    const matchStatus = statusFilter === 'Tất cả' || p.trangThai === statusFilter;
    return matchToa && matchTang && matchStatus;
  });

  const detailRoom = phongs.find((p) => p.maPhong === detailRoomCode) || null;
  const detailBeds = detailRoom
    ? giuongs.filter((g) => g.maPhong === detailRoom.maPhong)
    : [];

  return (
    <div className="space-y-4">
      <PageTitle
        title="Quản lý phòng & giường ký túc xá"
        subtitle={`Tổng số ${phongs.length} phòng · ${giuongs.length} giường · Hiện còn ${calculateAvailableBedsCount()} giường trống khả dụng`}
        rightSlot={
          <button
            onClick={openAddModal}
            className="px-3.5 py-2 bg-[#1B366B] hover:bg-[#142952] text-white text-xs font-semibold rounded flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm phòng mới</span>
          </button>
        }
      />

      <AlertBanner banner={banner} onClose={() => setBanner(null)} />

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm flex flex-wrap gap-3 items-end">
        <div className="w-40">
          <FieldLabel label="Tòa nhà" />
          <select
            value={toaFilter}
            onChange={(e) => setToaFilter(e.target.value)}
            className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm bg-white"
          >
            <option value="Tất cả">Tất cả các tòa</option>
            <option value="A">Tòa A (Nam)</option>
            <option value="B">Tòa B (Nữ)</option>
            <option value="C">Tòa C</option>
          </select>
        </div>

        <div className="w-36">
          <FieldLabel label="Tầng" />
          <select
            value={tangFilter}
            onChange={(e) => setTangFilter(e.target.value)}
            className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm bg-white"
          >
            <option value="Tất cả">Tất cả tầng</option>
            <option value="1">Tầng 1</option>
            <option value="2">Tầng 2</option>
            <option value="3">Tầng 3</option>
          </select>
        </div>

        <div className="w-44">
          <FieldLabel label="Trạng thái phòng" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm bg-white"
          >
            <option value="Tất cả">Tất cả trạng thái</option>
            <option value="Còn trống">Còn trống</option>
            <option value="Đã xếp chỗ">Đã xếp chỗ</option>
            <option value="Đang bảo trì">Đang bảo trì</option>
          </select>
        </div>
      </div>

      {/* Rooms table matching Hình III-10 */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3 font-semibold">Mã phòng</th>
              <th className="py-2.5 px-3 font-semibold">Khu / Tầng</th>
              <th className="py-2.5 px-3 font-semibold">Loại phòng</th>
              <th className="py-2.5 px-3 font-semibold">Giới tính</th>
              <th className="py-2.5 px-3 font-semibold">Công suất giường</th>
              <th className="py-2.5 px-3 font-semibold">Đơn giá/tháng</th>
              <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
              <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRooms.map((p) => {
              const roomBeds = giuongs.filter((g) => g.maPhong === p.maPhong);
              const occupied = roomBeds.filter(
                (g) => g.trangThai === 'Đang ở' || g.trangThai === 'Đã xếp chỗ'
              ).length;
              const empty = roomBeds.filter((g) => g.trangThai === 'Trống').length;
              return (
                <tr key={p.maPhong} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-[#1B366B]">
                    {p.maPhong}
                  </td>
                  <td className="py-2.5 px-3">
                    {p.khu} · Tầng {p.tang}
                  </td>
                  <td className="py-2.5 px-3">{p.loaiPhong}</td>
                  <td className="py-2.5 px-3 font-semibold">{p.gioiTinhPhong}</td>
                  <td className="py-2.5 px-3 font-tabular">
                    <span className="font-semibold text-slate-800">
                      {occupied}/{p.soGiuong} đang dùng
                    </span>{' '}
                    <span className="text-emerald-700">({empty} trống)</span>
                  </td>
                  <td className="py-2.5 px-3 font-tabular font-semibold">
                    {formatVND(p.donGia)}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={p.trangThai} />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => setDetailRoomCode(p.maPhong)}
                        className="px-2 py-1 border border-blue-200 bg-[#EBF3FF] text-[#1B366B] rounded hover:bg-blue-100 font-semibold inline-flex items-center gap-1"
                      >
                        <BedDouble className="w-3 h-3" />
                        <span>Giường & Tài sản</span>
                      </button>
                      <button
                        onClick={() => openEditModal(p)}
                        className="px-2 py-1 border border-slate-300 rounded hover:bg-slate-100 text-slate-700 font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Sửa</span>
                      </button>
                      <button
                        onClick={() => {
                          const res = toggleRoomMaintenance(p.maPhong);
                          setBanner({
                            type: res.success ? 'success' : 'error',
                            message: res.message || '',
                          });
                        }}
                        className={`px-2 py-1 border rounded font-semibold inline-flex items-center gap-1 ${
                          p.trangThai === 'Đang bảo trì'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        }`}
                      >
                        <Wrench className="w-3 h-3" />
                        <span>
                          {p.trangThai === 'Đang bảo trì' ? 'Mở lại' : 'Bảo trì'}
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Add/Edit Room */}
      {isRoomModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveRoom}
            className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-lg w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-[#1B366B]">
                {editingRoom ? `Cập nhật phòng ${editingRoom.maPhong}` : 'Thêm phòng mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsRoomModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Mã phòng" required />
                <input
                  type="text"
                  value={maPhong}
                  disabled={Boolean(editingRoom)}
                  onChange={(e) => setMaPhong(e.target.value)}
                  placeholder="VD: A-301"
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm font-mono disabled:bg-slate-100"
                  required
                />
              </div>
              <div>
                <FieldLabel label="Tòa nhà" required />
                <select
                  value={toaNha}
                  onChange={(e) => setToaNha(e.target.value as 'A' | 'B' | 'C')}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm bg-white"
                >
                  <option value="A">Tòa A</option>
                  <option value="B">Tòa B</option>
                  <option value="C">Tòa C</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Tầng" required />
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={tang}
                  onChange={(e) => setTang(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                  required
                />
              </div>
              <div>
                <FieldLabel label="Giới tính phòng" required />
                <select
                  value={gioiTinhPhong}
                  onChange={(e) => setGioiTinhPhong(e.target.value as 'Nam' | 'Nữ')}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm bg-white"
                >
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Loại phòng" required />
                <select
                  value={loaiPhong}
                  onChange={(e) => {
                    const val = e.target.value as Phong['loaiPhong'];
                    setLoaiPhong(val);
                    if (val.includes('4')) setSoGiuong(4);
                    if (val.includes('6')) setSoGiuong(6);
                    if (val.includes('8')) setSoGiuong(8);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm bg-white"
                >
                  <option value="Phòng 4 giường">Phòng 4 giường</option>
                  <option value="Phòng 6 giường">Phòng 6 giường</option>
                  <option value="Phòng 8 giường">Phòng 8 giường</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Số giường" required />
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={soGiuong}
                  onChange={(e) => setSoGiuong(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                  required
                />
              </div>
              <div className="col-span-2">
                <FieldLabel label="Đơn giá / tháng (VNĐ)" required />
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={donGia}
                  onChange={(e) => setDonGia(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm font-mono"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsRoomModalOpen(false)}
                className="px-4 py-1.5 border border-slate-300 rounded text-xs font-semibold text-slate-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#1B366B] hover:bg-[#142952] text-white rounded text-xs font-semibold"
              >
                {editingRoom ? 'Lưu cập nhật' : 'Tạo phòng'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Bed Grid & Room Assets */}
      {detailRoom && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#1B366B]">
                  Chi tiết Phòng {detailRoom.maPhong} ({detailRoom.khu})
                </h3>
                <p className="text-xs text-slate-500">
                  Chỉ số điện cũ: {detailRoom.chiSoDienCu} kWh · Chỉ số nước cũ: {detailRoom.chiSoNuocCu} m³
                </p>
              </div>
              <button
                onClick={() => setDetailRoomCode(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#1B366B] uppercase mb-2">
                Sơ đồ giường ({detailBeds.length} giường) — Nhấn vào giường trống/bảo trì để đổi trạng thái
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {detailBeds.map((g) => (
                  <button
                    key={g.maGiuong}
                    type="button"
                    onClick={() => {
                      const res = toggleBedMaintenance(g.maGiuong);
                      setBanner({
                        type: res.success ? 'success' : 'warning',
                        message: res.message || '',
                      });
                    }}
                    className={`p-2.5 rounded border text-left transition-colors ${
                      g.trangThai === 'Trống'
                        ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100'
                        : g.trangThai === 'Đang ở'
                        ? 'border-blue-300 bg-[#EBF3FF]'
                        : g.trangThai === 'Đã xếp chỗ'
                        ? 'border-amber-300 bg-amber-50'
                        : 'border-rose-300 bg-rose-50 hover:bg-rose-100'
                    }`}
                  >
                    <div className="text-xs font-bold font-mono text-slate-800">
                      Giường {g.soThuTu}
                    </div>
                    <div className="text-[11px] font-semibold mt-0.5 text-slate-700">
                      {g.trangThai}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#1B366B] uppercase mb-2 flex items-center gap-1.5">
                <PackageCheck className="w-4 h-4" />
                <span>Danh mục tài sản trong phòng</span>
              </h4>
              <div className="space-y-2">
                {detailRoom.taiSan.map((ts) => (
                  <div
                    key={ts.id}
                    className="flex items-center justify-between text-xs p-2 border border-slate-200 rounded bg-slate-50"
                  >
                    <span className="font-medium text-slate-800">{ts.tenTaiSan}</span>
                    <select
                      value={ts.tinhTrang}
                      onChange={(e) => {
                        const updated: TaiSanPhong[] = detailRoom.taiSan.map((item) =>
                          item.id === ts.id
                            ? {
                                ...item,
                                tinhTrang: e.target.value as TaiSanPhong['tinhTrang'],
                              }
                            : item
                        );
                        updateRoomAssets(detailRoom.maPhong, updated);
                      }}
                      className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                    >
                      <option value="Tốt">Tốt</option>
                      <option value="Hư hỏng nhẹ">Hư hỏng nhẹ</option>
                      <option value="Hư hỏng nặng">Hư hỏng nặng</option>
                    </select>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 mt-3">
                <input
                  type="text"
                  value={newAssetName}
                  onChange={(e) => setNewAssetName(e.target.value)}
                  placeholder="Tên tài sản bổ sung (VD: Bàn học đôi)..."
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newAssetName.trim()) return;
                    const updated: TaiSanPhong[] = [
                      ...detailRoom.taiSan,
                      {
                        id: `TS-${Date.now()}`,
                        tenTaiSan: newAssetName.trim(),
                        tinhTrang: 'Tốt',
                      },
                    ];
                    updateRoomAssets(detailRoom.maPhong, updated);
                    setNewAssetName('');
                  }}
                  className="px-3 py-1.5 bg-[#1B366B] text-white text-xs font-semibold rounded"
                >
                  Thêm tài sản
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

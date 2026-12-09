export type VaiTro = 'Sinh viên' | 'Quản lý KTX';

export type TrangThaiTaiKhoan =
  | 'Chưa kích hoạt'
  | 'Hoạt động'
  | 'Khóa'
  | 'Ngừng sử dụng';

export interface TaiKhoan {
  idTaiKhoan: string;
  tenDangNhap: string; // Email trường @hnue.edu.vn (SV) hoặc username cán bộ
  maSV?: string;
  matKhau: string;
  vaiTro: VaiTro;
  trangThai: TrangThaiTaiKhoan;
  phaiDoiMatKhau: boolean;
  ngayKichHoat: string | null;
  soLanDangNhapSai: number;
  lyDoKhoa?: string | null;
  hoTenHienThi: string;
  email: string;
}

export type TrangThaiHoSo = 'Chưa đầy đủ' | 'Đầy đủ';

export interface NguoiLienHeKhanCap {
  hoTen: string;
  soDienThoai: string;
  moiQuanHe: string;
}

export interface HoSoUuTienSinhVien {
  maNhom: string;
  tenNhom: string;
  mucUuTien: number;
  ngayXacNhan?: string | null;
  ngayHetHan?: string | null;
  maMinhChung?: string | null;
}

export interface SinhVien {
  maSV: string;
  idTaiKhoan: string;
  hoTen: string;
  ngaySinh: string; // dd/MM/yyyy
  gioiTinh: 'Nam' | 'Nữ' | '';
  lop: string;
  khoa: string;
  nganhHoc: string;
  email: string;
  soDienThoai: string;
  diaChiThuongTru: string;
  nguoiLienHeKhanCap: NguoiLienHeKhanCap;
  trangThaiHoSo: TrangThaiHoSo;
  doiTuongUuTien?: HoSoUuTienSinhVien | null;
}

export interface DoiTuongUuTien {
  maNhom: string;
  tenNhom: string;
  mucUuTien: number; // 1..6 (nhỏ hơn = ưu tiên cao hơn)
  minhChungGoiY: string;
  thoiHanHieuLuc: string;
  trangThai: 'Áp dụng' | 'Ngừng';
}

export type TrangThaiMinhChung =
  | 'Chờ xét duyệt'
  | 'Đã xác nhận'
  | 'Từ chối'
  | 'Cần bổ sung';

export interface TepDinhKem {
  tenFile: string;
  loaiFile: string;
  kichThuocKB: number;
  dataUrl?: string;
}

export interface MinhChungUuTien {
  maMinhChung: string;
  maSV: string;
  maNhomDeNghi: string;
  maNhomXacNhan: string | null;
  tepDinhKem: TepDinhKem;
  trangThai: TrangThaiMinhChung;
  lyDo?: string | null;
  ngayGui: string;
  ngayXetDuyet?: string | null;
  ngayHetHan?: string | null;
}

export type LoaiDotDangKy = 'Đăng ký mới' | 'Gia hạn' | 'Bổ sung';
export type TrangThaiDotDangKy = 'Chưa mở' | 'Đang mở' | 'Đã đóng';

export interface DotDangKy {
  maDot: string;
  tenDot: string;
  loaiDot: LoaiDotDangKy;
  hocKy: string;
  namHoc: string;
  thoiGianMo: string; // YYYY-MM-DD
  thoiGianDong: string; // YYYY-MM-DD
  chiTieu: number | null; // null = Không giới hạn (Gia hạn)
  hanNopMinhChung: string; // YYYY-MM-DD
  trangThai: TrangThaiDotDangKy;
}

export type TrangThaiPhong = 'Còn trống' | 'Đã xếp chỗ' | 'Đang bảo trì';
export type TrangThaiGiuong = 'Trống' | 'Đã xếp chỗ' | 'Đang ở' | 'Bảo trì';

export interface TaiSanPhong {
  id: string;
  tenTaiSan: string;
  tinhTrang: 'Tốt' | 'Hư hỏng nhẹ' | 'Hư hỏng nặng';
  ghiChu?: string;
}

export interface Phong {
  maPhong: string;
  toaNha: 'A' | 'B' | 'C';
  khu: string;
  tang: number;
  loaiPhong: 'Phòng 4 giường' | 'Phòng 6 giường' | 'Phòng 8 giường';
  gioiTinhPhong: 'Nam' | 'Nữ';
  soGiuong: number;
  donGia: number;
  trangThai: TrangThaiPhong;
  chiSoDienCu: number;
  chiSoNuocCu: number;
  taiSan: TaiSanPhong[];
}

export interface Giuong {
  maGiuong: string;
  maPhong: string;
  soThuTu: number;
  trangThai: TrangThaiGiuong;
}

export type TrangThaiDonDangKy =
  | 'Chờ duyệt'
  | 'Đã duyệt'
  | 'Danh sách chờ'
  | 'Từ chối'
  | 'Đã xếp phòng'
  | 'Đã có hợp đồng'
  | 'Đã hủy';

export type TrangThaiXacNhanPhong =
  | 'Chờ thanh toán giữ phòng'
  | 'Đã xác nhận giữ phòng'
  | 'Đã hủy do quá hạn';

export interface DonDangKy {
  maDon: string;
  maSV: string;
  maDot: string;
  maGiuong: string | null;
  nguyenVong: string;
  thoiDiemNop: string; // ISO datetime string
  mucUuTien: number; // 1..7 (7 = Không ưu tiên / hết hạn)
  trangThai: TrangThaiDonDangKy;
  thuTuDanhSachCho: number | null;
  lyDoTuChoi?: string | null;
  ngayThongBaoXepPhong?: string | null; // YYYY-MM-DD
  hanThanhToanXepPhong?: string | null; // YYYY-MM-DD (03 ngày làm việc)
  trangThaiXacNhanPhong?: TrangThaiXacNhanPhong | null;
  ngayXacNhanGiuPhong?: string | null;
  maHoaDonGiuPhong?: string | null;
  lyDoGiaHanDuocChapThuan?: string | null;
  hanGiaHanMoi?: string | null;
}

export type TrangThaiHopDong =
  | 'Hiệu lực'
  | 'Hết hạn'
  | 'Đã thanh lý'
  | 'Đã hủy';

export interface HopDong {
  maHopDong: string;
  maSV: string;
  maGiuong: string;
  maPhong: string;
  hocKy: string;
  namHoc: string;
  ngayBatDau: string; // YYYY-MM-DD
  ngayKetThuc: string; // YYYY-MM-DD
  tienCoc: number;
  donGia: number;
  trangThai: TrangThaiHopDong;
  ngayKy?: string | null;
  lyDoHuy?: string | null;
}

export type TrangThaiDonGiaHan =
  | 'Đã gửi'
  | 'Chờ xem xét'
  | 'Đã duyệt'
  | 'Từ chối';

export interface DonGiaHan {
  maDon: string;
  maHopDong: string;
  maSV: string;
  maDot: string;
  hocKyMoi: string;
  namHocMoi: string;
  thoiGianNop: string;
  trangThai: TrangThaiDonGiaHan;
  lyDoXemXet?: string | null; // 'Nợ phí' | 'Vi phạm' | 'Nợ phí & Vi phạm' | null
  dieuKien?: string | null;
  nguoiDuyet?: string | null;
  ngayXuLy?: string | null;
  ghiChuTuChoi?: string | null;
}

export type LoaiTraPhong =
  | 'Hết hạn không gia hạn'
  | 'Trả phòng sớm'
  | 'Buộc rời KTX';

export interface KetQuaKiemTraTaiSan {
  tenTaiSan: string;
  tinhTrang: 'Tốt' | 'Hư hỏng nhẹ' | 'Hư hỏng nặng';
  phiPhatSinh: number;
}

export interface DonTraPhong {
  maDonTra: string;
  maHopDong: string;
  maSV: string;
  loaiTra: LoaiTraPhong;
  ngayDuKienTra: string;
  lyDo: string;
  trangThai: 'Chờ kiểm tra' | 'Đã hoàn tất';
  ketQuaKiemTraTaiSan?: KetQuaKiemTraTaiSan[];
  xuLyTienCoc?: 'Khấu trừ công nợ' | 'Hoàn tiền cọc';
  soTienHoanHoacThuThem?: number;
  ngayHoanTat?: string | null;
}

export interface KhoanPhi {
  maKhoanPhi: string;
  tenKhoanPhi: string;
  loaiPhi: 'Cố định' | 'Điện nước' | 'Phát sinh';
  donGia: number;
  donViTinh: string;
  ngayHieuLuc: string;
  trangThai: 'Áp dụng' | 'Ngừng';
}

export interface ChiTietHoaDon {
  maKhoanPhi: string;
  tenKhoanPhi: string;
  soLuong: number;
  donGia: number;
  thanhTien: number;
  ghiChu?: string;
}

export type TrangThaiHoaDon = 'Chưa thanh toán' | 'Chờ đối soát' | 'Đã thanh toán' | 'Đã hủy';

export interface HoaDon {
  maHoaDon: string;
  maSV: string;
  maHopDong?: string | null;
  maDonDangKy?: string | null;
  maPhong?: string | null;
  loaiHoaDon: 'Giữ phòng' | 'Định kỳ' | 'Phát sinh';
  hocKy: string;
  thangNam?: string;
  chiTiet: ChiTietHoaDon[];
  tongTien: number;
  hanNop: string; // YYYY-MM-DD
  ngayTao: string; // YYYY-MM-DD
  trangThai: TrangThaiHoaDon;
  ngayThanhToan?: string | null;
  phuongThuc?: string | null;
  soBienNhan?: string | null;
  lyDoHuy?: string | null;
  maGiaoDich?: string | null;
  anhChuyenKhoan?: TepDinhKem | null;
  ngayGuiDoiSoat?: string | null;
  lyDoTuChoiDoiSoat?: string | null;
}

export type TrangThaiPhieuSuaChua =
  | 'Chờ xử lý'
  | 'Đã tiếp nhận'
  | 'Đang xử lý'
  | 'Chờ vật tư'
  | 'Đã xử lý'
  | 'Từ chối';

export interface PhieuSuaChua {
  maPhieu: string;
  maSV: string;
  maPhong: string;
  maHoaDon?: string | null;
  loaiSuCo: string;
  moTa: string;
  anhMinhChung?: TepDinhKem | null;
  ngayGui: string;
  trangThai: TrangThaiPhieuSuaChua;
  nhanVienKyThuat?: string | null;
  ngayHenDuKien?: string | null;
  lyDoChoVatTu?: string | null;
  ketQuaXuLy?: string | null;
  lyDoTuChoi?: string | null;
  lichSuTrangThai: {
    thoiGian: string;
    trangThai: string;
    ghiChu: string;
  }[];
}

export type HinhThucXuLyViPham =
  | 'Nhắc nhở'
  | 'Cảnh cáo'
  | 'Phạt tiền'
  | 'Buộc rời KTX';

export type TrangThaiBienBan = 'Đã lập' | 'Đã phản hồi' | 'Đã quyết định';

export interface BienBanViPham {
  maBienBan: string;
  maSV: string;
  maPhong?: string | null;
  maHoaDon?: string | null;
  maHopDong?: string | null;
  loaiViPham: string;
  thoiGian: string;
  moTa: string;
  hinhThucXuLy: HinhThucXuLyViPham;
  soTienPhat?: number;
  phanHoiSV?: string | null;
  ngayPhanHoi?: string | null;
  ketQuaXemXetLai?: string | null;
  trangThai: TrangThaiBienBan;
}

export type KenhThongBao = 'In-app' | 'Email' | 'Zalo OA';
export type LoaiThongBao = 'Thường' | 'Khẩn cấp' | 'Nhắc nhở tự động';

export interface ThongBao {
  maThongBao: string;
  tieuDe: string;
  noiDung: string;
  loai: LoaiThongBao;
  kenhGui: KenhThongBao[];
  ngayGui: string;
  doiTuongNhanLabel: string;
  danhSachMaSV: string[]; // rỗng = toàn bộ SV
  daDocByMaSV: string[];
}

export interface CauHinhNhacTuDong {
  id: string;
  loaiNhac:
    | 'Sắp mở đợt gia hạn'
    | 'Hợp đồng sắp hết hạn'
    | 'Hóa đơn chưa thanh toán đến hạn';
  kichHoat: boolean;
  soNgayTruoc: number;
  kenhGui: KenhThongBao[];
  lanChayCuoi?: string;
}

export interface AuditLog {
  id: string;
  thoiGian: string;
  nguoiThucHien: string;
  vaiTro: string;
  hanhDong: string;
  doiTuong: string;
  chiTiet: string;
}

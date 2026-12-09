import {
  DonDangKy,
  Giuong,
  HoaDon,
  HopDong,
  Phong,
  ThongBao,
} from '../types';
import { formatDateVN, formatVND, todayISO } from './format';

/**
 * Xác định sinh viên đang ở trạng thái "Đã xếp phòng – Chờ nộp tiền"
 * (đã được duyệt & xếp giường nhưng chưa hoàn tất thanh toán để thành SV đang ở).
 */
export function isStudentAllocatedAwaitingPayment(
  maSV: string,
  hopDongs: HopDong[],
  donDangKys: DonDangKy[]
): boolean {
  if (!maSV) return false;
  const hasActiveContract = hopDongs.some(
    (h) => h.maSV === maSV && h.trangThai === 'Hiệu lực'
  );
  if (hasActiveContract) return false;

  return donDangKys.some(
    (d) =>
      d.maSV === maSV &&
      d.trangThai === 'Đã xếp phòng' &&
      d.trangThaiXacNhanPhong !== 'Đã hủy do quá hạn' &&
      d.trangThaiXacNhanPhong !== 'Đã xác nhận giữ phòng'
  );
}

/**
 * Chỉ cho phép các thông báo thuộc quy trình thanh toán tiền phòng / giữ phòng
 * khi sinh viên đang ở trạng thái "Đã xếp phòng – Chờ nộp tiền".
 */
export function isPaymentFlowNotification(tb: ThongBao): boolean {
  const text = `${tb.tieuDe} ${tb.noiDung}`.toLowerCase();

  // Loại bỏ rõ các thông báo không liên quan đến quy trình thanh toán hiện tại
  if (
    text.includes('mở đợt đăng ký') ||
    text.includes('gia hạn hợp đồng') ||
    text.includes('đợt gia hạn') ||
    text.includes('sửa chữa') ||
    text.includes('biên bản vi phạm') ||
    text.includes('minh chứng ưu tiên') ||
    text.includes('trả phòng')
  ) {
    return false;
  }

  return (
    text.includes('thanh toán') ||
    text.includes('nộp tiền') ||
    text.includes('tiền phòng') ||
    text.includes('giữ phòng') ||
    text.includes('xếp phòng') ||
    text.includes('hóa đơn') ||
    text.includes('biên nhận') ||
    text.includes('chuyển khoản') ||
    text.includes('đối soát') ||
    text.includes('nhắc phí') ||
    text.includes('hạn nộp') ||
    text.includes('quá hạn')
  );
}

function diffCalendarDays(fromISO: string, toISO: string): number {
  const [y1, m1, d1] = fromISO.split('-').map(Number);
  const [y2, m2, d2] = toISO.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 999;
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / (24 * 60 * 60 * 1000));
}

export interface StudentNotificationParams {
  maSV: string;
  thongBaos: ThongBao[];
  hopDongs: HopDong[];
  donDangKys: DonDangKy[];
  hoaDons: HoaDon[];
  phongs: Phong[];
  giuongs: Giuong[];
  email?: string;
}

/**
 * Lọc hộp thư theo giai đoạn lưu trú của sinh viên và tự động đồng bộ
 * nội dung thông báo theo trạng thái thực tế mới nhất của hồ sơ/hóa đơn.
 */
export function getStudentVisibleNotifications(
  params: StudentNotificationParams
): { awaitingPayment: boolean; notifications: ThongBao[] } {
  const { maSV, thongBaos, hopDongs, donDangKys, hoaDons, phongs, giuongs, email } =
    params;

  const awaitingPayment = isStudentAllocatedAwaitingPayment(
    maSV,
    hopDongs,
    donDangKys
  );

  const rawMine = thongBaos.filter(
    (t) => t.danhSachMaSV.length === 0 || t.danhSachMaSV.includes(maSV)
  );

  const filtered = awaitingPayment
    ? rawMine.filter(isPaymentFlowNotification)
    : rawMine;

  // Tìm hồ sơ xếp phòng & hóa đơn giữ phòng thực tế để đồng bộ nội dung động
  const allocDon = donDangKys.find(
    (d) =>
      d.maSV === maSV &&
      (d.trangThai === 'Đã xếp phòng' ||
        d.trangThai === 'Đã có hợp đồng' ||
        d.trangThaiXacNhanPhong === 'Đã hủy do quá hạn')
  );
  const allocBill = allocDon
    ? hoaDons.find(
        (h) =>
          (h.maHoaDon === allocDon.maHoaDonGiuPhong ||
            h.maDonDangKy === allocDon.maDon) &&
          h.trangThai !== 'Đã hủy'
      ) ||
      hoaDons.find(
        (h) =>
          h.maHoaDon === allocDon.maHoaDonGiuPhong ||
          h.maDonDangKy === allocDon.maDon
      )
    : undefined;

  const bed = allocDon?.maGiuong
    ? giuongs.find((g) => g.maGiuong === allocDon.maGiuong)
    : undefined;
  const room = bed
    ? phongs.find((p) => p.maPhong === bed.maPhong)
    : allocBill?.maPhong
    ? phongs.find((p) => p.maPhong === allocBill.maPhong)
    : undefined;

  const roomLabel = room ? `${room.maPhong} (${room.khu})` : allocBill?.maPhong || '—';
  const bedLabel = bed ? `Giường số ${bed.soThuTu}` : allocDon?.maGiuong || '—';
  const amountLabel = formatVND(allocBill?.tongTien || room?.donGia || 0);
  const effectiveDeadline =
    allocDon?.hanGiaHanMoi || allocDon?.hanThanhToanXepPhong || allocBill?.hanNop || '';
  const today = todayISO();

  const synced = filtered.map((tb): ThongBao => {
    const titleLower = tb.tieuDe.toLowerCase();
    const isAllocNotice =
      allocDon &&
      (titleLower.includes('kết quả xếp phòng') ||
        titleLower.includes('suất xếp phòng'));

    if (isAllocNotice && allocDon) {
      if (
        allocDon.trangThaiXacNhanPhong === 'Đã hủy do quá hạn' ||
        allocBill?.trangThai === 'Đã hủy'
      ) {
        return {
          ...tb,
          loai: 'Khẩn cấp',
          noiDung: `Hồ sơ xếp phòng tại Phòng ${roomLabel}, ${bedLabel} (Số tiền ${amountLabel}) đã bị hủy do quá hạn thanh toán${
            effectiveDeadline ? ` (${formatDateVN(effectiveDeadline)})` : ''
          }. Vị trí phòng đã được giải phóng.`,
        };
      }

      if (
        allocBill?.trangThai === 'Đã thanh toán' ||
        allocDon.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng'
      ) {
        return {
          ...tb,
          loai: 'Thường',
          noiDung: `Bạn đã hoàn tất thanh toán ${amountLabel} cho Phòng ${roomLabel}, ${bedLabel}${
            allocBill?.soBienNhan ? ` (Biên nhận ${allocBill.soBienNhan})` : ''
          }. Trạng thái hiện tại: Đã xác nhận giữ phòng & chuyển thành Sinh viên đang ở KTX.`,
        };
      }

      if (allocBill?.trangThai === 'Chờ đối soát') {
        return {
          ...tb,
          loai: 'Thường',
          noiDung: `Phòng ${roomLabel}, ${bedLabel} · Tiền phòng: ${amountLabel}. Trạng thái hiện tại: Đã gửi chứng từ chuyển khoản (Mã GD: ${
            allocBill.maGiaoDich || '—'
          }) và đang chờ Kế toán KTX đối soát sao kê ngân hàng. Vị trí giường của bạn được bảo lưu trong thời gian chờ đối soát.`,
        };
      }

      if (allocBill?.trangThai === 'Chưa thanh toán' && allocBill.lyDoTuChoiDoiSoat) {
        return {
          ...tb,
          loai: 'Khẩn cấp',
          noiDung: `Phòng ${roomLabel}, ${bedLabel} · Tiền phòng: ${amountLabel} · Hạn chót thanh toán: ${
            effectiveDeadline ? formatDateVN(effectiveDeadline) : '—'
          }. Trạng thái hiện tại: Cần thanh toán lại (Từ chối đối soát: ${
            allocBill.lyDoTuChoiDoiSoat
          }). Vui lòng kiểm tra và hoàn tất tại mục Hợp đồng & Thanh toán.`,
        };
      }

      if (allocBill?.trangThai === 'Chưa thanh toán') {
        const daysLeft = effectiveDeadline
          ? diffCalendarDays(today, effectiveDeadline)
          : 999;
        const urgencyText =
          effectiveDeadline && today > effectiveDeadline
            ? 'Đã quá hạn thanh toán — vui lòng liên hệ Ban Quản lý KTX hoặc hoàn tất ngay.'
            : daysLeft <= 1
            ? 'Sắp hết hạn thanh toán — vui lòng nộp tiền ngay để không bị hủy kết quả xếp phòng.'
            : 'Vui lòng hoàn tất thanh toán trong vòng 03 ngày làm việc kể từ ngày làm việc tiếp theo (không tính Thứ Bảy, Chủ nhật và ngày nghỉ lễ).';

        return {
          ...tb,
          loai: 'Khẩn cấp',
          noiDung: `Kết quả xếp phòng${email ? ` (đã gửi tới ${email})` : ''}: Phòng ${roomLabel}, ${bedLabel}. Tiền phòng giữ chỗ: ${amountLabel}. Hạn chót thanh toán: ${
            effectiveDeadline ? formatDateVN(effectiveDeadline) : '—'
          }${
            allocDon.hanGiaHanMoi ? ' (đã gia hạn)' : ''
          }. Trạng thái hiện tại: Chưa thanh toán. ${urgencyText}`,
        };
      }
    }

    // Đồng bộ nhắc nhở gần hạn / nhắc phí theo trạng thái hóa đơn hiện tại
    const isPaymentReminder =
      titleLower.includes('nhắc') &&
      (titleLower.includes('phí') ||
        titleLower.includes('hạn nộp') ||
        titleLower.includes('tiền phòng') ||
        titleLower.includes('hóa đơn'));

    if (isPaymentReminder && allocBill && awaitingPayment) {
      if (allocBill.trangThai === 'Chờ đối soát') {
        return {
          ...tb,
          noiDung: `Hóa đơn ${allocBill.maHoaDon} (${formatVND(
            allocBill.tongTien
          )}) hiện đã nhận chứng từ chuyển khoản (Mã GD: ${
            allocBill.maGiaoDich || '—'
          }) và đang ở trạng thái Chờ đối soát.`,
        };
      }
      if (allocBill.trangThai === 'Chưa thanh toán' && effectiveDeadline) {
        const daysLeft = diffCalendarDays(today, effectiveDeadline);
        const remainNote =
          daysLeft < 0
            ? 'Đã quá hạn thanh toán theo lịch.'
            : daysLeft === 0
            ? 'Hôm nay là hạn chót thanh toán.'
            : `Còn ${daysLeft} ngày đến hạn chót (${formatDateVN(effectiveDeadline)}).`;
        return {
          ...tb,
          noiDung: `${remainNote} Vui lòng hoàn tất thanh toán ${formatVND(
            allocBill.tongTien
          )} cho hóa đơn ${allocBill.maHoaDon} tại mục Hợp đồng & Thanh toán để xác nhận giữ phòng.`,
        };
      }
    }

    return tb;
  });

  return { awaitingPayment, notifications: synced };
}

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  SinhVien,
  DoiTuongUuTien,
  MinhChungUuTien,
  DotDangKy,
  Phong,
  Giuong,
  DonDangKy,
  HopDong,
  DonGiaHan,
  DonTraPhong,
  KhoanPhi,
  HoaDon,
  PhieuSuaChua,
  BienBanViPham,
  ThongBao,
  CauHinhNhacTuDong,
  AuditLog,
  TaiKhoan,
  TepDinhKem,
  TrangThaiPhieuSuaChua,
  HinhThucXuLyViPham,
  KenhThongBao,
  LoaiThongBao,
  KetQuaKiemTraTaiSan,
  TaiSanPhong,
} from '../types';
import {
  INITIAL_SINH_VIEN,
  INITIAL_DOI_TUONG_UU_TIEN,
  INITIAL_MINH_CHUNG,
  INITIAL_DOT_DANG_KY,
  INITIAL_PHONG,
  INITIAL_GIUONG,
  INITIAL_DON_DANG_KY,
  INITIAL_HOP_DONG,
  INITIAL_DON_GIA_HAN,
  INITIAL_DON_TRA_PHONG,
  INITIAL_KHOAN_PHI,
  INITIAL_HOA_DON,
  INITIAL_PHIEU_SUA_CHUA,
  INITIAL_BIEN_BAN,
  INITIAL_THONG_BAO,
  INITIAL_CAU_HINH_NHAC,
  INITIAL_AUDIT_LOGS,
} from '../data/mockData';
import { safeStorage } from '../utils/storage';
import {
  nowString,
  todayISO,
  formatVND,
  formatDateVN,
  isValidHnueEmail,
  getStudentCode,
} from '../utils/format';
import {
  calculateRoomPaymentDeadline,
  HolidayEntry,
} from '../utils/workingDays';
import { useAuth } from './AuthContext';

export interface BulkStudentInput {
  maSV: string;
  hoTen: string;
  ngaySinh: string;
  email: string;
  gioiTinh?: 'Nam' | 'Nữ' | '';
  khoa?: string;
  nganhHoc?: string;
  lop?: string;
}

export interface ActionResult<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}

interface DormContextType {
  sinhViens: SinhVien[];
  doiTuongUuTiens: DoiTuongUuTien[];
  minhChungs: MinhChungUuTien[];
  dotDangKys: DotDangKy[];
  phongs: Phong[];
  giuongs: Giuong[];
  donDangKys: DonDangKy[];
  hopDongs: HopDong[];
  donGiaHans: DonGiaHan[];
  donTraPhongs: DonTraPhong[];
  khoanPhis: KhoanPhi[];
  hoaDons: HoaDon[];
  phieuSuaChuas: PhieuSuaChua[];
  bienBans: BienBanViPham[];
  thongBaos: ThongBao[];
  cauHinhNhacs: CauHinhNhacTuDong[];
  auditLogs: AuditLog[];

  // Helpers
  getStudentByMaSV: (maSV: string) => SinhVien | undefined;
  getStudentHighestPriority: (maSV: string) => number;
  getActiveContractByMaSV: (maSV: string) => HopDong | undefined;
  checkRenewalEligibility: (maSV: string) => {
    eligible: boolean;
    hasDebt: boolean;
    unpaidBills: HoaDon[];
    hasViolations: boolean;
    violations: BienBanViPham[];
  };
  calculateAvailableBedsCount: () => number;

  // UC02
  createSingleStudentAccount: (input: BulkStudentInput) => ActionResult<TaiKhoan>;
  createBulkStudentAccounts: (inputs: BulkStudentInput[]) => ActionResult<{ count: number }>;

  // UC03
  toggleAccountLock: (idTaiKhoan: string, lyDo?: string) => ActionResult;
  adminResetPassword: (idTaiKhoan: string) => ActionResult<{ tempPass: string }>;

  // UC04
  updateStudentProfile: (maSV: string, data: Partial<SinhVien>) => ActionResult;
  submitPriorityProof: (
    maSV: string,
    maNhomDeNghi: string,
    tepDinhKem: TepDinhKem
  ) => ActionResult;

  // UC05
  reviewPriorityProof: (
    maMinhChung: string,
    decision: 'Đã xác nhận' | 'Cần bổ sung' | 'Từ chối',
    maNhomXacNhan: string | null,
    lyDo: string,
    flagViolation?: boolean
  ) => ActionResult;

  // UC06
  addRoom: (room: Omit<Phong, 'trangThai'>) => ActionResult;
  updateRoom: (maPhong: string, patch: Partial<Phong>) => ActionResult;
  toggleRoomMaintenance: (maPhong: string) => ActionResult;
  toggleBedMaintenance: (maGiuong: string) => ActionResult;
  updateRoomAssets: (maPhong: string, taiSan: TaiSanPhong[]) => ActionResult;

  // UC07
  createDotDangKy: (
    dot: Omit<DotDangKy, 'maDot' | 'trangThai'> & { trangThai?: 'Chưa mở' | 'Đang mở' }
  ) => ActionResult;
  toggleDotTrangThai: (maDot: string, nextStatus: 'Đang mở' | 'Đã đóng') => ActionResult;
  savePriorityGroup: (group: DoiTuongUuTien, isNew: boolean) => ActionResult;
  deletePriorityGroup: (maNhom: string) => ActionResult;

  // UC08
  submitRegistrationApp: (maSV: string, maDot: string, nguyenVong: string) => ActionResult;
  cancelRegistrationApp: (maDon: string) => ActionResult;

  // UC09
  getRankedApplications: (maDot: string) => DonDangKy[];
  batchApproveToQuota: (maDot: string) => ActionResult<{ approved: number; waitlisted: number }>;
  approveSingleApp: (maDon: string) => ActionResult;
  rejectSingleApp: (maDon: string, lyDo: string) => ActionResult;
  promoteWaitingListApp: (maDon: string) => ActionResult;

  // UC10 & Quy định xác nhận giữ phòng (03 ngày làm việc)
  customHolidays: HolidayEntry[];
  addCustomHoliday: (date: string, name: string) => ActionResult;
  removeCustomHoliday: (date: string) => ActionResult;
  assignBedToStudent: (maDon: string, maGiuong: string) => ActionResult;
  approvePaymentExtensionExcuse: (
    maDon: string,
    lyDo: string,
    newDeadlineISO: string
  ) => ActionResult;
  processOverdueRoomAllocations: (
    referenceDateISO?: string
  ) => ActionResult<{ cancelledCount: number; transferredCount: number; summaries: string[] }>;

  // UC12
  submitRenewalRequest: (maHopDong: string, maDot: string) => ActionResult<DonGiaHan>;
  reviewRenewalRequest: (
    maDon: string,
    decision: 'Đã duyệt' | 'Từ chối',
    dieuKien?: string,
    ghiChuTuChoi?: string
  ) => ActionResult;

  // UC13
  submitEarlyCheckout: (maHopDong: string, ngayDuKienTra: string, lyDo: string) => ActionResult;
  completeCheckout: (
    maDonTra: string,
    ketQuaTaiSan: KetQuaKiemTraTaiSan[],
    xuLyTienCoc: 'Khấu trừ công nợ' | 'Hoàn tiền cọc'
  ) => ActionResult;

  // UC14
  saveKhoanPhi: (kp: KhoanPhi, isNew: boolean) => ActionResult;
  toggleKhoanPhi: (maKhoanPhi: string) => ActionResult;
  generateMonthlyRoomBills: (params: {
    maPhong: string;
    thangNam: string;
    hocKy: string;
    chiSoDienMoi: number;
    chiSoNuocMoi: number;
    hanNop: string;
  }) => ActionResult<{ count: number }>;
  createSupplementaryBill: (params: {
    maSV: string;
    tenKhoanPhi: string;
    soTien: number;
    hanNop: string;
    ghiChu?: string;
    maPhong?: string;
  }) => ActionResult<HoaDon>;

  // UC15
  payInvoices: (
    maHoaDons: string[],
    phuongThuc: string,
    maGiaoDich?: string
  ) => ActionResult<{
    receiptCode: string;
    totalPaid: number;
    paidAt: string;
    transactionId: string;
  }>;
  submitTransferProof: (params: {
    maHoaDons: string[];
    phuongThuc: string;
    maGiaoDich: string;
    anhChuyenKhoan: TepDinhKem;
  }) => ActionResult;
  submitDirectCounterPayment: (params: {
    maHoaDons: string[];
    ghiChu?: string;
  }) => ActionResult<{ counterRef: string }>;
  verifyTransferPayment: (
    maHoaDon: string,
    decision: 'Đã thanh toán' | 'Từ chối',
    lyDoTuChoi?: string
  ) => ActionResult;
  revertInvoicePayment: (maHoaDon: string, reason?: string) => ActionResult;

  // UC16 & UC17
  submitRepairTicket: (params: {
    maSV: string;
    maPhong: string;
    loaiSuCo: string;
    moTa: string;
    anhMinhChung?: TepDinhKem | null;
  }) => ActionResult;
  reportRepairNotSatisfied: (maPhieu: string, lyDo: string) => ActionResult;
  updateRepairTicketStatus: (
    maPhieu: string,
    payload: {
      trangThai: TrangThaiPhieuSuaChua;
      nhanVienKyThuat?: string;
      ngayHenDuKien?: string;
      lyDoChoVatTu?: string;
      ketQuaXuLy?: string;
      lyDoTuChoi?: string;
      denBuSoTien?: number;
      denBuNoiDung?: string;
    }
  ) => ActionResult;

  // UC18
  recordViolation: (params: {
    maSV: string;
    loaiViPham: string;
    thoiGian: string;
    moTa: string;
    hinhThucXuLy: HinhThucXuLyViPham;
    soTienPhat?: number;
  }) => ActionResult<BienBanViPham>;
  submitViolationAppeal: (maBienBan: string, phanHoiSV: string) => ActionResult;
  reviewViolationAppeal: (
    maBienBan: string,
    ketQuaXemXetLai: string,
    hinhThucMoi?: HinhThucXuLyViPham
  ) => ActionResult;

  // UC19
  sendNotification: (params: {
    tieuDe: string;
    noiDung: string;
    loai: LoaiThongBao;
    kenhGui: KenhThongBao[];
    doiTuongNhanLabel: string;
    danhSachMaSV: string[];
  }) => ActionResult;
  markNotificationRead: (maThongBao: string, maSV: string) => void;
  updateAutoReminderConfig: (id: string, patch: Partial<CauHinhNhacTuDong>) => void;
  runAutoRemindersNow: () => ActionResult<{ sentCount: number }>;

  resetAllDemoData: () => void;
}

const DormContext = createContext<DormContextType | undefined>(undefined);

const KEYS = {
  SV: 'ktx_v5_sinh_vien',
  UT: 'ktx_v5_doi_tuong_ut',
  MC: 'ktx_v5_minh_chung',
  DOT: 'ktx_v5_dot_dang_ky',
  PHONG: 'ktx_v5_phong',
  GIUONG: 'ktx_v5_giuong',
  DON_DK: 'ktx_v5_don_dang_ky',
  HD: 'ktx_v5_hop_dong',
  DON_GH: 'ktx_v5_don_gia_han',
  DON_TP: 'ktx_v5_don_tra_phong',
  KP: 'ktx_v5_khoan_phi',
  HDN: 'ktx_v5_hoa_don',
  SC: 'ktx_v5_sua_chua',
  BB: 'ktx_v5_bien_ban',
  TB: 'ktx_v5_thong_bao',
  CFG: 'ktx_v5_cau_hinh_nhac',
  LOG: 'ktx_v5_audit_logs',
  HOL: 'ktx_v5_custom_holidays',
};

function usePersistedState<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => safeStorage.getItem<T>(key, initial));
  useEffect(() => {
    safeStorage.setItem(key, state);
  }, [key, state]);
  return [state, setState];
}

const RESET_NAM_UNPAID_KEY = 'ktx_v5_reset_sv2026117_unpaid_v2';

function ensureResetBuiDucNamUnpaid(): void {
  const alreadyDone = safeStorage.getItem<boolean>(RESET_NAM_UNPAID_KEY, false);
  if (alreadyDone) return;

  const targetSV = 'SV2026117';
  const initialBill = INITIAL_HOA_DON.find((h) => h.maSV === targetSV);
  const initialDon = INITIAL_DON_DANG_KY.find((d) => d.maSV === targetSV);
  const initialNotif = INITIAL_THONG_BAO.find((t) =>
    t.danhSachMaSV.includes(targetSV)
  );

  const storedBills = safeStorage.getItem<HoaDon[] | null>(KEYS.HDN, null);
  if (Array.isArray(storedBills) && initialBill) {
    const hasTargetBill = storedBills.some((h) => h.maSV === targetSV);
    const nextBills: HoaDon[] = hasTargetBill
      ? storedBills.map((h) =>
          h.maHoaDon === initialBill.maHoaDon || h.maSV === targetSV
            ? {
                ...initialBill,
                maHoaDon: h.maHoaDon === initialBill.maHoaDon ? initialBill.maHoaDon : h.maHoaDon,
                trangThai: 'Chưa thanh toán',
                ngayThanhToan: null,
                phuongThuc: undefined,
                soBienNhan: undefined,
                maGiaoDich: null,
                anhChuyenKhoan: null,
                ngayGuiDoiSoat: null,
                lyDoTuChoiDoiSoat: null,
              }
            : h
        )
      : [initialBill, ...storedBills];
    safeStorage.setItem(KEYS.HDN, nextBills);
  }

  const storedDons = safeStorage.getItem<DonDangKy[] | null>(KEYS.DON_DK, null);
  if (Array.isArray(storedDons) && initialDon) {
    const hasTargetDon = storedDons.some((d) => d.maSV === targetSV);
    const nextDons: DonDangKy[] = hasTargetDon
      ? storedDons.map((d) =>
          d.maDon === initialDon.maDon || d.maSV === targetSV
            ? { ...initialDon }
            : d
        )
      : [initialDon, ...storedDons];
    safeStorage.setItem(KEYS.DON_DK, nextDons);
  }

  const storedBeds = safeStorage.getItem<Giuong[] | null>(KEYS.GIUONG, null);
  if (Array.isArray(storedBeds)) {
    const targetBedId = initialDon?.maGiuong || 'A-102-G1';
    const nextBeds: Giuong[] = storedBeds.map((g) =>
      g.maGiuong === targetBedId ? { ...g, trangThai: 'Đã xếp chỗ' } : g
    );
    safeStorage.setItem(KEYS.GIUONG, nextBeds);

    const storedRooms = safeStorage.getItem<Phong[] | null>(KEYS.PHONG, null);
    if (Array.isArray(storedRooms)) {
      const targetRoomId = targetBedId.split('-').slice(0, 2).join('-');
      const nextRooms: Phong[] = storedRooms.map((p) => {
        if (p.maPhong !== targetRoomId || p.trangThai === 'Đang bảo trì') return p;
        const roomBeds = nextBeds.filter((g) => g.maPhong === p.maPhong);
        const hasEmpty = roomBeds.some((g) => g.trangThai === 'Trống');
        return { ...p, trangThai: hasEmpty ? 'Còn trống' : 'Đã xếp chỗ' };
      });
      safeStorage.setItem(KEYS.PHONG, nextRooms);
    }
  }

  const storedContracts = safeStorage.getItem<HopDong[] | null>(KEYS.HD, null);
  if (Array.isArray(storedContracts)) {
    const nextContracts = storedContracts.filter((c) => c.maSV !== targetSV);
    safeStorage.setItem(KEYS.HD, nextContracts);
  }

  const storedNotifs = safeStorage.getItem<ThongBao[] | null>(KEYS.TB, null);
  if (Array.isArray(storedNotifs)) {
    const filteredNotifs = storedNotifs.filter((tb) => {
      if (!tb.danhSachMaSV.includes(targetSV)) return true;
      return tb.maThongBao === 'TB-2026-004';
    });
    const hasAllocNotif = filteredNotifs.some((tb) => tb.maThongBao === 'TB-2026-004');
    const nextNotifs = hasAllocNotif
      ? filteredNotifs.map((tb) =>
          tb.maThongBao === 'TB-2026-004' && initialNotif
            ? { ...initialNotif, daDocByMaSV: [] }
            : tb
        )
      : initialNotif
      ? [...filteredNotifs, initialNotif]
      : filteredNotifs;
    safeStorage.setItem(KEYS.TB, nextNotifs);
  }

  safeStorage.setItem(RESET_NAM_UNPAID_KEY, true);
}

ensureResetBuiDucNamUnpaid();

export const DormProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { taiKhoans, currentUser, addTaiKhoans, updateTaiKhoan, resetAllDemoAuth } = useAuth();

  const [sinhViens, setSinhViens] = usePersistedState<SinhVien[]>(KEYS.SV, INITIAL_SINH_VIEN);
  const [doiTuongUuTiens, setDoiTuongUuTiens] = usePersistedState<DoiTuongUuTien[]>(KEYS.UT, INITIAL_DOI_TUONG_UU_TIEN);
  const [minhChungs, setMinhChungs] = usePersistedState<MinhChungUuTien[]>(KEYS.MC, INITIAL_MINH_CHUNG);
  const [dotDangKys, setDotDangKys] = usePersistedState<DotDangKy[]>(KEYS.DOT, INITIAL_DOT_DANG_KY);
  const [phongs, setPhongs] = usePersistedState<Phong[]>(KEYS.PHONG, INITIAL_PHONG);
  const [giuongs, setGiuongs] = usePersistedState<Giuong[]>(KEYS.GIUONG, INITIAL_GIUONG);
  const [donDangKys, setDonDangKys] = usePersistedState<DonDangKy[]>(KEYS.DON_DK, INITIAL_DON_DANG_KY);
  const [hopDongs, setHopDongs] = usePersistedState<HopDong[]>(KEYS.HD, INITIAL_HOP_DONG);
  const [donGiaHans, setDonGiaHans] = usePersistedState<DonGiaHan[]>(KEYS.DON_GH, INITIAL_DON_GIA_HAN);
  const [donTraPhongs, setDonTraPhongs] = usePersistedState<DonTraPhong[]>(KEYS.DON_TP, INITIAL_DON_TRA_PHONG);
  const [khoanPhis, setKhoanPhis] = usePersistedState<KhoanPhi[]>(KEYS.KP, INITIAL_KHOAN_PHI);
  const [hoaDons, setHoaDons] = usePersistedState<HoaDon[]>(KEYS.HDN, INITIAL_HOA_DON);
  const [phieuSuaChuas, setPhieuSuaChuas] = usePersistedState<PhieuSuaChua[]>(KEYS.SC, INITIAL_PHIEU_SUA_CHUA);
  const [bienBans, setBienBans] = usePersistedState<BienBanViPham[]>(KEYS.BB, INITIAL_BIEN_BAN);
  const [thongBaos, setThongBaos] = usePersistedState<ThongBao[]>(KEYS.TB, INITIAL_THONG_BAO);
  const [cauHinhNhacs, setCauHinhNhacs] = usePersistedState<CauHinhNhacTuDong[]>(KEYS.CFG, INITIAL_CAU_HINH_NHAC);
  const [auditLogs, setAuditLogs] = usePersistedState<AuditLog[]>(KEYS.LOG, INITIAL_AUDIT_LOGS);
  const [customHolidays, setCustomHolidays] = usePersistedState<HolidayEntry[]>(KEYS.HOL, []);
  const processedTxRef = React.useRef<Set<string>>(new Set());

  // Đồng bộ tự động các minh chứng đã được Ban quản lý xác nhận vào hồ sơ sinh viên
  useEffect(() => {
    const missingSync = sinhViens.some((sv) => {
      if (sv.doiTuongUuTien) return false;
      return minhChungs.some((mc) => mc.maSV === sv.maSV && mc.trangThai === 'Đã xác nhận');
    });
    if (!missingSync) return;
    setSinhViens((prev) =>
      prev.map((sv) => {
        if (sv.doiTuongUuTien) return sv;
        const approved = minhChungs.find(
          (mc) => mc.maSV === sv.maSV && mc.trangThai === 'Đã xác nhận'
        );
        if (!approved) return sv;
        const groupCode = approved.maNhomXacNhan || approved.maNhomDeNghi;
        const grp = doiTuongUuTiens.find((g) => g.maNhom === groupCode);
        if (!grp) return sv;
        return {
          ...sv,
          doiTuongUuTien: {
            maNhom: grp.maNhom,
            tenNhom: grp.tenNhom,
            mucUuTien: grp.mucUuTien,
            ngayXacNhan: approved.ngayXetDuyet || approved.ngayGui,
            ngayHetHan: approved.ngayHetHan || null,
            maMinhChung: approved.maMinhChung,
          },
        };
      })
    );
  }, [sinhViens, minhChungs, doiTuongUuTiens, setSinhViens]);

  const appendLog = (hanhDong: string, doiTuong: string, chiTiet: string) => {
    const newLog: AuditLog = {
      id: `LOG-${Date.now().toString().slice(-6)}`,
      thoiGian: nowString(),
      nguoiThucHien: currentUser
        ? `${currentUser.hoTenHienThi} (${currentUser.tenDangNhap})`
        : 'Hệ thống',
      vaiTro: currentUser?.vaiTro || 'Hệ thống',
      hanhDong,
      doiTuong,
      chiTiet,
    };
    setAuditLogs((prev) => [newLog, ...prev].slice(0, 150));
  };

  const pushNotification = (params: {
    tieuDe: string;
    noiDung: string;
    loai: LoaiThongBao;
    kenhGui: KenhThongBao[];
    doiTuongNhanLabel: string;
    danhSachMaSV: string[];
  }) => {
    const tb: ThongBao = {
      maThongBao: `TB-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
      tieuDe: params.tieuDe,
      noiDung: params.noiDung,
      loai: params.loai,
      kenhGui: params.kenhGui,
      ngayGui: nowString(),
      doiTuongNhanLabel: params.doiTuongNhanLabel,
      danhSachMaSV: params.danhSachMaSV,
      daDocByMaSV: [],
    };
    setThongBaos((prev) => [tb, ...prev]);
  };

  const syncRoomOccupancyStatus = (maPhong: string, nextGiuongs: Giuong[]) => {
    setPhongs((prev) =>
      prev.map((p) => {
        if (p.maPhong !== maPhong || p.trangThai === 'Đang bảo trì') return p;
        const roomBeds = nextGiuongs.filter((g) => g.maPhong === maPhong);
        const hasEmpty = roomBeds.some((g) => g.trangThai === 'Trống');
        return {
          ...p,
          trangThai: hasEmpty ? 'Còn trống' : 'Đã xếp chỗ',
        };
      })
    );
  };

  const getStudentByMaSV = (maSV: string) => sinhViens.find((sv) => sv.maSV === maSV);

  const getStudentHighestPriority = (maSV: string): number => {
    const today = todayISO();
    const sv = sinhViens.find((s) => s.maSV === maSV);
    let best = 7;

    if (
      sv?.doiTuongUuTien &&
      (!sv.doiTuongUuTien.ngayHetHan || sv.doiTuongUuTien.ngayHetHan >= today)
    ) {
      best = Math.min(best, sv.doiTuongUuTien.mucUuTien);
    }

    const approved = minhChungs.filter(
      (mc) =>
        mc.maSV === maSV &&
        mc.trangThai === 'Đã xác nhận' &&
        (!mc.ngayHetHan || mc.ngayHetHan >= today)
    );
    approved.forEach((mc) => {
      const code = mc.maNhomXacNhan || mc.maNhomDeNghi;
      const grp = doiTuongUuTiens.find((g) => g.maNhom === code);
      if (grp && grp.mucUuTien < best) best = grp.mucUuTien;
    });
    return best;
  };

  const getActiveContractByMaSV = (maSV: string) =>
    hopDongs.find((h) => h.maSV === maSV && h.trangThai === 'Hiệu lực');

  const checkRenewalEligibility = (maSV: string) => {
    const unpaidBills = hoaDons.filter(
      (hd) => hd.maSV === maSV && hd.trangThai === 'Chưa thanh toán'
    );
    const violations = bienBans.filter((bb) => bb.maSV === maSV);
    return {
      eligible: unpaidBills.length === 0 && violations.length === 0,
      hasDebt: unpaidBills.length > 0,
      unpaidBills,
      hasViolations: violations.length > 0,
      violations,
    };
  };

  const calculateAvailableBedsCount = () => {
    const maintenanceRooms = new Set(
      phongs.filter((p) => p.trangThai === 'Đang bảo trì').map((p) => p.maPhong)
    );
    return giuongs.filter(
      (g) => g.trangThai === 'Trống' && !maintenanceRooms.has(g.maPhong)
    ).length;
  };

  // UC02: Cấp tài khoản SV năm nhất
  const createSingleStudentAccount = (input: BulkStudentInput): ActionResult<TaiKhoan> => {
    const maSV = input.maSV.trim().toUpperCase();
    const schoolEmail = input.email.trim().toLowerCase();
    if (!maSV || !input.hoTen.trim() || !input.ngaySinh.trim() || !schoolEmail) {
      return { success: false, message: 'Vui lòng nhập đầy đủ các trường bắt buộc.' };
    }
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(input.ngaySinh.trim())) {
      return { success: false, message: 'Ngày sinh phải đúng định dạng dd/MM/yyyy.' };
    }
    if (!isValidHnueEmail(schoolEmail)) {
      return {
        success: false,
        message: 'Email sinh viên phải là tài khoản Gmail của trường có đuôi @hnue.edu.vn.',
      };
    }
    if (
      taiKhoans.some((tk) => getStudentCode(tk).toUpperCase() === maSV) ||
      sinhViens.some((sv) => sv.maSV.toUpperCase() === maSV)
    ) {
      return { success: false, message: `Mã sinh viên ${maSV} đã tồn tại trong hệ thống.` };
    }
    if (
      taiKhoans.some(
        (tk) =>
          tk.tenDangNhap.toLowerCase() === schoolEmail ||
          tk.email.toLowerCase() === schoolEmail
      ) ||
      sinhViens.some((sv) => sv.email.toLowerCase() === schoolEmail)
    ) {
      return {
        success: false,
        message: `Email trường ${schoolEmail} đã được cấp cho tài khoản khác.`,
      };
    }

    const defaultPassword = maSV;
    const idTaiKhoan = `TK-${maSV}`;
    const newTK: TaiKhoan = {
      idTaiKhoan,
      tenDangNhap: schoolEmail,
      maSV,
      matKhau: defaultPassword,
      vaiTro: 'Sinh viên',
      trangThai: 'Chưa kích hoạt',
      phaiDoiMatKhau: true,
      ngayKichHoat: null,
      soLanDangNhapSai: 0,
      hoTenHienThi: input.hoTen.trim(),
      email: schoolEmail,
    };
    const newSV: SinhVien = {
      maSV,
      idTaiKhoan,
      hoTen: input.hoTen.trim(),
      ngaySinh: input.ngaySinh.trim(),
      gioiTinh: input.gioiTinh || '',
      lop: input.lop?.trim() || '',
      khoa: input.khoa?.trim() || '',
      nganhHoc: input.nganhHoc?.trim() || '',
      email: schoolEmail,
      soDienThoai: '',
      diaChiThuongTru: '',
      nguoiLienHeKhanCap: { hoTen: '', soDienThoai: '', moiQuanHe: '' },
      trangThaiHoSo: 'Chưa đầy đủ',
    };
    addTaiKhoans([newTK]);
    setSinhViens((prev) => [newSV, ...prev]);
    appendLog(
      'Cấp tài khoản SV năm nhất',
      `${maSV} (${schoolEmail})`,
      `Tạo tài khoản đơn cho ${newSV.hoTen} với tên đăng nhập ${schoolEmail}.`
    );
    pushNotification({
      tieuDe: 'Tài khoản KTX sinh viên đã được khởi tạo',
      noiDung: `Tài khoản sinh viên ${maSV} đã được tạo ở trạng thái Chưa kích hoạt. Tên đăng nhập: ${schoolEmail}, mật khẩu mặc định: ${defaultPassword}.`,
      loai: 'Thường',
      kenhGui: ['Email', 'In-app'],
      doiTuongNhanLabel: `${maSV} - ${newSV.hoTen}`,
      danhSachMaSV: [maSV],
    });
    return {
      success: true,
      data: newTK,
      message: `Đã tạo tài khoản cho sinh viên ${maSV} (${schoolEmail}).`,
    };
  };

  const createBulkStudentAccounts = (
    inputs: BulkStudentInput[]
  ): ActionResult<{ count: number }> => {
    const existingCodes = new Set<string>([
      ...taiKhoans.map((t) => getStudentCode(t).toUpperCase()).filter(Boolean),
      ...sinhViens.map((s) => s.maSV.toUpperCase()),
    ]);
    const existingEmails = new Set<string>([
      ...taiKhoans.map((t) => t.tenDangNhap.toLowerCase()),
      ...taiKhoans.map((t) => t.email.toLowerCase()),
      ...sinhViens.map((s) => s.email.toLowerCase()),
    ]);
    const newAccounts: TaiKhoan[] = [];
    const newStudents: SinhVien[] = [];
    const createdCodes: string[] = [];

    inputs.forEach((inp) => {
      const maSV = inp.maSV.trim().toUpperCase();
      const schoolEmail = inp.email.trim().toLowerCase();
      if (
        !maSV ||
        !isValidHnueEmail(schoolEmail) ||
        existingCodes.has(maSV) ||
        existingEmails.has(schoolEmail)
      ) {
        return;
      }
      existingCodes.add(maSV);
      existingEmails.add(schoolEmail);
      const idTaiKhoan = `TK-${maSV}`;
      const defaultPassword = maSV;
      newAccounts.push({
        idTaiKhoan,
        tenDangNhap: schoolEmail,
        maSV,
        matKhau: defaultPassword,
        vaiTro: 'Sinh viên',
        trangThai: 'Chưa kích hoạt',
        phaiDoiMatKhau: true,
        ngayKichHoat: null,
        soLanDangNhapSai: 0,
        hoTenHienThi: inp.hoTen.trim(),
        email: schoolEmail,
      });
      newStudents.push({
        maSV,
        idTaiKhoan,
        hoTen: inp.hoTen.trim(),
        ngaySinh: inp.ngaySinh.trim(),
        gioiTinh: inp.gioiTinh || '',
        lop: inp.lop?.trim() || '',
        khoa: inp.khoa?.trim() || '',
        nganhHoc: inp.nganhHoc?.trim() || '',
        email: schoolEmail,
        soDienThoai: '',
        diaChiThuongTru: '',
        nguoiLienHeKhanCap: { hoTen: '', soDienThoai: '', moiQuanHe: '' },
        trangThaiHoSo: 'Chưa đầy đủ',
      });
      createdCodes.push(maSV);
    });

    if (newAccounts.length === 0) {
      return { success: false, message: 'Không có dòng hợp lệ nào chưa tồn tại để tạo.' };
    }
    addTaiKhoans(newAccounts);
    setSinhViens((prev) => [...newStudents, ...prev]);
    appendLog(
      'Nhập danh sách tài khoản SV năm nhất',
      `${newAccounts.length} sinh viên`,
      `Tạo hàng loạt: ${createdCodes.join(', ')}.`
    );
    return {
      success: true,
      data: { count: newAccounts.length },
      message: `Đã khởi tạo thành công ${newAccounts.length} tài khoản (tên đăng nhập: email @hnue.edu.vn, mật khẩu mặc định: Mã sinh viên, trạng thái Chưa kích hoạt).`,
    };
  };

  // UC03
  const toggleAccountLock = (idTaiKhoan: string, lyDo?: string): ActionResult => {
    const tk = taiKhoans.find((t) => t.idTaiKhoan === idTaiKhoan);
    if (!tk) return { success: false, message: 'Không tìm thấy tài khoản.' };
    if (tk.trangThai === 'Hoạt động' || tk.trangThai === 'Chưa kích hoạt') {
      if (!lyDo || !lyDo.trim()) {
        return { success: false, message: 'Vui lòng nhập lý do khóa tài khoản.' };
      }
      updateTaiKhoan(idTaiKhoan, (prev) => ({
        ...prev,
        trangThai: 'Khóa',
        lyDoKhoa: lyDo.trim(),
      }));
      appendLog('Khóa tài khoản', tk.tenDangNhap, `Lý do: ${lyDo.trim()}`);
      return { success: true, message: `Đã khóa tài khoản ${tk.tenDangNhap}.` };
    } else {
      updateTaiKhoan(idTaiKhoan, (prev) => ({
        ...prev,
        trangThai: prev.ngayKichHoat ? 'Hoạt động' : 'Chưa kích hoạt',
        soLanDangNhapSai: 0,
        lyDoKhoa: null,
      }));
      appendLog('Mở khóa tài khoản', tk.tenDangNhap, 'Khôi phục quyền truy cập.');
      return { success: true, message: `Đã mở khóa tài khoản ${tk.tenDangNhap}.` };
    }
  };

  const adminResetPassword = (idTaiKhoan: string): ActionResult<{ tempPass: string }> => {
    const tk = taiKhoans.find((t) => t.idTaiKhoan === idTaiKhoan);
    if (!tk) return { success: false, message: 'Không tìm thấy tài khoản.' };
    if (!tk.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tk.email)) {
      return {
        success: false,
        message: 'Tài khoản chưa có địa chỉ email hợp lệ để gửi mật khẩu mới.',
      };
    }
    const tempPass = `Ktx#${Math.floor(1000 + Math.random() * 9000)}`;
    updateTaiKhoan(idTaiKhoan, (prev) => ({
      ...prev,
      matKhau: tempPass,
      phaiDoiMatKhau: true,
      soLanDangNhapSai: 0,
    }));
    appendLog('Cấp lại mật khẩu', tk.tenDangNhap, `Gửi mật khẩu tạm tới ${tk.email}.`);
    pushNotification({
      tieuDe: 'Thông báo cấp lại mật khẩu tài khoản KTX',
      noiDung: `Quản lý KTX đã cấp lại mật khẩu tạm thời cho tài khoản ${tk.tenDangNhap}. Vui lòng đăng nhập và đổi mật khẩu mới ngay.`,
      loai: 'Khẩn cấp',
      kenhGui: ['Email', 'In-app'],
      doiTuongNhanLabel: `${tk.tenDangNhap} - ${tk.hoTenHienThi}`,
      danhSachMaSV: [getStudentCode(tk) || tk.tenDangNhap],
    });
    return {
      success: true,
      data: { tempPass },
      message: `Đã cấp lại mật khẩu tạm (${tempPass}) và gửi thông báo tới ${tk.email}.`,
    };
  };

  // UC04
  const updateStudentProfile = (maSV: string, data: Partial<SinhVien>): ActionResult => {
    const existing = sinhViens.find((s) => s.maSV === maSV);
    if (!existing) return { success: false, message: 'Không tìm thấy hồ sơ sinh viên.' };
    const merged: SinhVien = { ...existing, ...data };
    if (!merged.gioiTinh) {
      return { success: false, message: 'Vui lòng chọn Giới tính.' };
    }
    if (!/^0\d{9}$/.test(merged.soDienThoai.trim())) {
      return { success: false, message: 'Số điện thoại phải gồm đúng 10 chữ số (bắt đầu bằng 0).' };
    }
    if (!merged.diaChiThuongTru.trim()) {
      return { success: false, message: 'Vui lòng nhập Địa chỉ thường trú.' };
    }
    if (
      !merged.nguoiLienHeKhanCap.hoTen.trim() ||
      !/^0\d{9}$/.test(merged.nguoiLienHeKhanCap.soDienThoai.trim())
    ) {
      return {
        success: false,
        message: 'Vui lòng nhập đầy đủ Họ tên và SĐT (10 số) của người liên hệ khẩn cấp.',
      };
    }
    merged.trangThaiHoSo = 'Đầy đủ';
    setSinhViens((prev) => prev.map((s) => (s.maSV === maSV ? merged : s)));
    appendLog('Cập nhật hồ sơ cá nhân', maSV, 'Hoàn thiện hồ sơ đạt trạng thái Đầy đủ.');
    return { success: true, message: 'Đã lưu hồ sơ sinh viên (Trạng thái: Đầy đủ).' };
  };

  const submitPriorityProof = (
    maSV: string,
    maNhomDeNghi: string,
    tepDinhKem: TepDinhKem
  ): ActionResult => {
    const sv = getStudentByMaSV(maSV);
    const isResident = hopDongs.some((h) => h.maSV === maSV && h.trangThai === 'Hiệu lực');
    if (isResident) {
      return {
        success: false,
        message: 'Sinh viên đang lưu trú tại KTX không cần gửi thêm minh chứng đối tượng ưu tiên.',
      };
    }
    if (sv?.doiTuongUuTien) {
      return {
        success: false,
        message: `Hồ sơ của bạn đã được tích hợp đối tượng ưu tiên ${sv.doiTuongUuTien.maNhom} (Mức ${sv.doiTuongUuTien.mucUuTien}), không cần nộp lại minh chứng.`,
      };
    }
    if (!maNhomDeNghi) {
      return { success: false, message: 'Vui lòng chọn nhóm đối tượng ưu tiên.' };
    }
    if (!tepDinhKem.tenFile) {
      return { success: false, message: 'Vui lòng tải lên tệp minh chứng (JPG, PNG hoặc PDF).' };
    }
    const openPeriod = dotDangKys.find(
      (d) => d.trangThai === 'Đang mở' && d.loaiDot !== 'Gia hạn'
    );
    const today = todayISO();
    if (openPeriod && openPeriod.hanNopMinhChung && today > openPeriod.hanNopMinhChung) {
      return {
        success: false,
        message: `Đã quá hạn nộp minh chứng ưu tiên (${openPeriod.hanNopMinhChung}) của đợt hiện tại.`,
      };
    }

    const newMC: MinhChungUuTien = {
      maMinhChung: `MC-${Date.now().toString().slice(-5)}`,
      maSV,
      maNhomDeNghi,
      maNhomXacNhan: null,
      tepDinhKem,
      trangThai: 'Chờ xét duyệt',
      lyDo: null,
      ngayGui: nowString(),
      ngayXetDuyet: null,
      ngayHetHan: null,
    };
    setMinhChungs((prev) => [newMC, ...prev]);
    appendLog('Nộp minh chứng ưu tiên', `${maSV} (${maNhomDeNghi})`, tepDinhKem.tenFile);
    return {
      success: true,
      message: 'Đã gửi hồ sơ minh chứng ưu tiên. Trạng thái hiện tại: Chờ xét duyệt.',
    };
  };

  // UC05
  const reviewPriorityProof = (
    maMinhChung: string,
    decision: 'Đã xác nhận' | 'Cần bổ sung' | 'Từ chối',
    maNhomXacNhan: string | null,
    lyDo: string,
    flagViolation?: boolean
  ): ActionResult => {
    const mc = minhChungs.find((m) => m.maMinhChung === maMinhChung);
    if (!mc) return { success: false, message: 'Không tìm thấy minh chứng.' };
    if ((decision === 'Cần bổ sung' || decision === 'Từ chối') && !lyDo.trim()) {
      return { success: false, message: 'Vui lòng nhập lý do khi yêu cầu bổ sung hoặc từ chối.' };
    }

    const finalGroup = decision === 'Đã xác nhận' ? maNhomXacNhan || mc.maNhomDeNghi : null;
    const expiryDate = decision === 'Đã xác nhận' ? '2027-08-31' : null;

    const verifiedAt = nowString();
    const updatedMCList = minhChungs.map((m) =>
      m.maMinhChung === maMinhChung
        ? {
            ...m,
            trangThai: decision,
            maNhomXacNhan: finalGroup,
            lyDo: lyDo.trim() || null,
            ngayXetDuyet: verifiedAt,
            ngayHetHan: expiryDate,
          }
        : m
    );
    setMinhChungs(updatedMCList);

    // Tích hợp đối tượng ưu tiên trực tiếp vào hồ sơ sinh viên & đồng bộ đơn đăng ký chờ duyệt
    if (decision === 'Đã xác nhận' && finalGroup) {
      const grp = doiTuongUuTiens.find((g) => g.maNhom === finalGroup);
      if (grp) {
        setSinhViens((prev) =>
          prev.map((s) =>
            s.maSV === mc.maSV
              ? {
                  ...s,
                  doiTuongUuTien: {
                    maNhom: grp.maNhom,
                    tenNhom: grp.tenNhom,
                    mucUuTien: grp.mucUuTien,
                    ngayXacNhan: verifiedAt,
                    ngayHetHan: expiryDate,
                    maMinhChung,
                  },
                }
              : s
          )
        );
        setDonDangKys((prev) =>
          prev.map((d) =>
            d.maSV === mc.maSV && (d.trangThai === 'Chờ duyệt' || d.trangThai === 'Danh sách chờ')
              ? { ...d, mucUuTien: Math.min(d.mucUuTien, grp.mucUuTien) }
              : d
          )
        );
      }
    }

    if (decision === 'Từ chối' && flagViolation) {
      const bb: BienBanViPham = {
        maBienBan: `BB-${Date.now().toString().slice(-5)}`,
        maSV: mc.maSV,
        loaiViPham: 'Nộp minh chứng ưu tiên không trung thực / giả mạo giấy tờ',
        thoiGian: nowString(),
        moTa: `Phát hiện sai phạm ở minh chứng ${maMinhChung}. Ghi chú: ${lyDo.trim()}`,
        hinhThucXuLy: 'Cảnh cáo',
        trangThai: 'Đã lập',
      };
      setBienBans((prev) => [bb, ...prev]);
    }

    const sv = getStudentByMaSV(mc.maSV);
    pushNotification({
      tieuDe: `Kết quả xét duyệt minh chứng ưu tiên (${maMinhChung})`,
      noiDung:
        decision === 'Đã xác nhận'
          ? `Minh chứng của bạn đã được xác nhận thuộc nhóm ${finalGroup}.${lyDo ? ` Ghi chú: ${lyDo}` : ''}`
          : `Minh chứng ${maMinhChung} có trạng thái: ${decision}. Lý do: ${lyDo}`,
      loai: decision === 'Đã xác nhận' ? 'Thường' : 'Khẩn cấp',
      kenhGui: ['In-app', 'Email'],
      doiTuongNhanLabel: `${mc.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [mc.maSV],
    });

    appendLog(
      'Xét duyệt minh chứng ưu tiên',
      `${maMinhChung} (${mc.maSV})`,
      `Kết quả: ${decision}${finalGroup ? ` - Nhóm ${finalGroup}` : ''}`
    );
    return { success: true, message: `Đã cập nhật kết quả xét duyệt minh chứng ${maMinhChung}.` };
  };

  // UC06
  const addRoom = (room: Omit<Phong, 'trangThai'>): ActionResult => {
    const code = room.maPhong.trim().toUpperCase();
    if (!code) return { success: false, message: 'Vui lòng nhập Mã phòng.' };
    if (phongs.some((p) => p.maPhong.toUpperCase() === code)) {
      return { success: false, message: `Mã phòng ${code} đã tồn tại.` };
    }
    if (room.soGiuong < 1 || room.soGiuong > 12) {
      return { success: false, message: 'Số giường phải từ 1 đến 12.' };
    }
    const newRoom: Phong = { ...room, maPhong: code, trangThai: 'Còn trống' };
    const newBeds: Giuong[] = Array.from({ length: room.soGiuong }, (_, i) => ({
      maGiuong: `${code}-G${i + 1}`,
      maPhong: code,
      soThuTu: i + 1,
      trangThai: 'Trống',
    }));
    setPhongs((prev) => [...prev, newRoom]);
    setGiuongs((prev) => [...prev, ...newBeds]);
    appendLog('Thêm phòng mới', code, `${room.loaiPhong} (${room.gioiTinhPhong})`);
    return { success: true, message: `Đã thêm phòng ${code} và tạo ${room.soGiuong} giường trống.` };
  };

  const updateRoom = (maPhong: string, patch: Partial<Phong>): ActionResult => {
    const room = phongs.find((p) => p.maPhong === maPhong);
    if (!room) return { success: false, message: 'Không tìm thấy phòng.' };
    const roomBeds = giuongs.filter((g) => g.maPhong === maPhong);
    const activeBeds = roomBeds.filter(
      (g) => g.trangThai === 'Đang ở' || g.trangThai === 'Đã xếp chỗ'
    );

    if (typeof patch.soGiuong === 'number' && patch.soGiuong < activeBeds.length) {
      return {
        success: false,
        message: `Không thể giảm số giường xuống ${patch.soGiuong} vì hiện đang có ${activeBeds.length} giường có sinh viên ở hoặc đã xếp chỗ.`,
      };
    }

    let nextBeds = [...giuongs];
    if (typeof patch.soGiuong === 'number' && patch.soGiuong !== room.soGiuong) {
      if (patch.soGiuong > room.soGiuong) {
        const currentMax = roomBeds.reduce((m, g) => Math.max(m, g.soThuTu), 0);
        for (let i = 1; i <= patch.soGiuong - room.soGiuong; i++) {
          nextBeds.push({
            maGiuong: `${maPhong}-G${currentMax + i}`,
            maPhong,
            soThuTu: currentMax + i,
            trangThai: room.trangThai === 'Đang bảo trì' ? 'Bảo trì' : 'Trống',
          });
        }
      } else {
        let toRemove = room.soGiuong - patch.soGiuong;
        const removableIds = new Set<string>();
        [...roomBeds]
          .sort((a, b) => b.soThuTu - a.soThuTu)
          .forEach((b) => {
            if (
              toRemove > 0 &&
              b.trangThai !== 'Đang ở' &&
              b.trangThai !== 'Đã xếp chỗ'
            ) {
              removableIds.add(b.maGiuong);
              toRemove--;
            }
          });
        nextBeds = nextBeds.filter((g) => !removableIds.has(g.maGiuong));
      }
      setGiuongs(nextBeds);
    }

    setPhongs((prev) =>
      prev.map((p) => (p.maPhong === maPhong ? { ...p, ...patch } : p))
    );
    syncRoomOccupancyStatus(maPhong, nextBeds);
    appendLog('Cập nhật thông tin phòng', maPhong, 'Cập nhật cấu hình phòng.');
    return { success: true, message: `Đã cập nhật thông tin phòng ${maPhong}.` };
  };

  const toggleRoomMaintenance = (maPhong: string): ActionResult => {
    const room = phongs.find((p) => p.maPhong === maPhong);
    if (!room) return { success: false, message: 'Không tìm thấy phòng.' };
    const roomBeds = giuongs.filter((g) => g.maPhong === maPhong);

    if (room.trangThai !== 'Đang bảo trì') {
      const occupiedCount = roomBeds.filter(
        (g) => g.trangThai === 'Đang ở' || g.trangThai === 'Đã xếp chỗ'
      ).length;
      if (occupiedCount > 0) {
        return {
          success: false,
          message: `Không thể chuyển phòng ${maPhong} sang trạng thái Đang bảo trì vì đang có ${occupiedCount} sinh viên lưu trú hoặc đã xếp chỗ! Vui lòng chuyển phòng cho sinh viên trước.`,
        };
      }
      const nextBeds = giuongs.map((g) =>
        g.maPhong === maPhong ? { ...g, trangThai: 'Bảo trì' as const } : g
      );
      setGiuongs(nextBeds);
      setPhongs((prev) =>
        prev.map((p) =>
          p.maPhong === maPhong ? { ...p, trangThai: 'Đang bảo trì' } : p
        )
      );
      appendLog('Chuyển phòng bảo trì', maPhong, 'Khóa toàn bộ giường sang Bảo trì.');
      return { success: true, message: `Phòng ${maPhong} đã chuyển sang Đang bảo trì.` };
    } else {
      const nextBeds = giuongs.map((g) =>
        g.maPhong === maPhong ? { ...g, trangThai: 'Trống' as const } : g
      );
      setGiuongs(nextBeds);
      setPhongs((prev) =>
        prev.map((p) => (p.maPhong === maPhong ? { ...p, trangThai: 'Còn trống' } : p))
      );
      appendLog('Mở lại phòng sau bảo trì', maPhong, 'Chuyển trạng thái phòng về Còn trống.');
      return { success: true, message: `Đã mở lại phòng ${maPhong} sau bảo trì.` };
    }
  };

  const toggleBedMaintenance = (maGiuong: string): ActionResult => {
    const bed = giuongs.find((g) => g.maGiuong === maGiuong);
    if (!bed) return { success: false, message: 'Không tìm thấy giường.' };
    if (bed.trangThai === 'Đang ở' || bed.trangThai === 'Đã xếp chỗ') {
      return { success: false, message: 'Không thể bảo trì giường đang có sinh viên.' };
    }
    const nextStatus = bed.trangThai === 'Bảo trì' ? 'Trống' : 'Bảo trì';
    const nextBeds = giuongs.map((g) =>
      g.maGiuong === maGiuong ? { ...g, trangThai: nextStatus as Giuong['trangThai'] } : g
    );
    setGiuongs(nextBeds);
    syncRoomOccupancyStatus(bed.maPhong, nextBeds);
    return {
      success: true,
      message: `Giường ${maGiuong} đã chuyển sang trạng thái ${nextStatus}.`,
    };
  };

  const updateRoomAssets = (maPhong: string, taiSan: TaiSanPhong[]): ActionResult => {
    setPhongs((prev) =>
      prev.map((p) => (p.maPhong === maPhong ? { ...p, taiSan } : p))
    );
    appendLog('Cập nhật tài sản phòng', maPhong, `Cập nhật ${taiSan.length} hạng mục tài sản.`);
    return { success: true, message: `Đã cập nhật danh sách tài sản phòng ${maPhong}.` };
  };

  // UC07
  const createDotDangKy = (
    dot: Omit<DotDangKy, 'maDot' | 'trangThai'> & { trangThai?: 'Chưa mở' | 'Đang mở' }
  ): ActionResult => {
    if (!dot.tenDot.trim() || !dot.thoiGianMo || !dot.thoiGianDong) {
      return { success: false, message: 'Vui lòng nhập đầy đủ thông tin đợt đăng ký.' };
    }
    if (dot.thoiGianMo > dot.thoiGianDong) {
      return { success: false, message: 'Ngày mở đợt phải trước hoặc bằng ngày đóng đợt.' };
    }
    const desiredStatus = dot.trangThai || 'Đang mở';
    if (
      desiredStatus === 'Đang mở' &&
      dotDangKys.some((d) => d.loaiDot === dot.loaiDot && d.trangThai === 'Đang mở')
    ) {
      return {
        success: false,
        message: `Hiện đã có một đợt loại "${dot.loaiDot}" đang mở. Không thể mở trùng thời gian cùng loại đợt.`,
      };
    }

    const emptyBeds = calculateAvailableBedsCount();
    const chiTieu =
      dot.loaiDot === 'Gia hạn'
        ? null
        : dot.loaiDot === 'Bổ sung'
        ? dot.chiTieu ?? emptyBeds
        : dot.chiTieu ?? emptyBeds;

    const newDot: DotDangKy = {
      ...dot,
      maDot: `DOT-${Date.now().toString().slice(-5)}`,
      chiTieu,
      trangThai: desiredStatus,
    };
    setDotDangKys((prev) => [newDot, ...prev]);
    appendLog('Thiết lập đợt đăng ký', newDot.maDot, `${newDot.tenDot} (${newDot.loaiDot})`);
    return { success: true, message: `Đã tạo đợt đăng ký ${newDot.tenDot}.` };
  };

  const toggleDotTrangThai = (maDot: string, nextStatus: 'Đang mở' | 'Đã đóng'): ActionResult => {
    const dot = dotDangKys.find((d) => d.maDot === maDot);
    if (!dot) return { success: false, message: 'Không tìm thấy đợt đăng ký.' };
    if (
      nextStatus === 'Đang mở' &&
      dotDangKys.some(
        (d) => d.maDot !== maDot && d.loaiDot === dot.loaiDot && d.trangThai === 'Đang mở'
      )
    ) {
      return {
        success: false,
        message: `Đã có đợt "${dot.loaiDot}" khác đang mở, hãy đóng đợt cũ trước.`,
      };
    }
    setDotDangKys((prev) =>
      prev.map((d) => (d.maDot === maDot ? { ...d, trangThai: nextStatus } : d))
    );
    appendLog('Đổi trạng thái đợt đăng ký', maDot, `Chuyển sang ${nextStatus}`);
    return { success: true, message: `Đợt ${maDot} đã chuyển sang ${nextStatus}.` };
  };

  const savePriorityGroup = (group: DoiTuongUuTien, isNew: boolean): ActionResult => {
    if (!group.maNhom.trim() || !group.tenNhom.trim()) {
      return { success: false, message: 'Vui lòng nhập Mã nhóm và Tên nhóm ưu tiên.' };
    }
    if (isNew) {
      if (doiTuongUuTiens.some((g) => g.maNhom === group.maNhom.trim())) {
        return { success: false, message: 'Mã nhóm ưu tiên đã tồn tại.' };
      }
      setDoiTuongUuTiens((prev) => [...prev, group]);
    } else {
      setDoiTuongUuTiens((prev) =>
        prev.map((g) => (g.maNhom === group.maNhom ? group : g))
      );
    }
    return { success: true, message: `Đã lưu nhóm đối tượng ưu tiên ${group.maNhom}.` };
  };

  const deletePriorityGroup = (maNhom: string): ActionResult => {
    if (
      minhChungs.some(
        (m) => m.maNhomDeNghi === maNhom || m.maNhomXacNhan === maNhom
      )
    ) {
      return {
        success: false,
        message: 'Không thể xóa nhóm ưu tiên đã có sinh viên nộp minh chứng.',
      };
    }
    setDoiTuongUuTiens((prev) => prev.filter((g) => g.maNhom !== maNhom));
    return { success: true, message: `Đã xóa nhóm ${maNhom}.` };
  };

  // UC08
  const submitRegistrationApp = (
    maSV: string,
    maDot: string,
    nguyenVong: string
  ): ActionResult => {
    const sv = getStudentByMaSV(maSV);
    if (!sv) return { success: false, message: 'Không tìm thấy sinh viên.' };
    if (sv.trangThaiHoSo !== 'Đầy đủ') {
      return {
        success: false,
        message: 'Hồ sơ cá nhân chưa đầy đủ. Vui lòng cập nhật hồ sơ trước khi đăng ký KTX.',
      };
    }
    const dot = dotDangKys.find((d) => d.maDot === maDot);
    if (!dot || dot.trangThai !== 'Đang mở' || dot.loaiDot === 'Gia hạn') {
      return { success: false, message: 'Đợt đăng ký này hiện không mở tiếp nhận đơn mới.' };
    }
    if (hopDongs.some((h) => h.maSV === maSV && h.trangThai === 'Hiệu lực')) {
      return {
        success: false,
        message: 'Bạn đang là sinh viên ở KTX (lưu trú Hiệu lực). Vui lòng sử dụng chức năng Gia hạn lưu trú nếu cần ở tiếp kỳ sau.',
      };
    }
    if (
      donDangKys.some(
        (d) =>
          d.maSV === maSV &&
          d.maDot === maDot &&
          d.trangThai !== 'Từ chối' &&
          d.trangThai !== 'Đã hủy'
      )
    ) {
      return { success: false, message: 'Bạn đã nộp đơn trong đợt đăng ký này rồi.' };
    }

    const mucUuTien = getStudentHighestPriority(maSV);
    const newDon: DonDangKy = {
      maDon: `DK-${Date.now().toString().slice(-6)}`,
      maSV,
      maDot,
      maGiuong: null,
      nguyenVong: nguyenVong.trim() || 'Không có ghi chú đặc biệt.',
      thoiDiemNop: new Date().toISOString().slice(0, 19),
      mucUuTien,
      trangThai: 'Chờ duyệt',
      thuTuDanhSachCho: null,
    };
    setDonDangKys((prev) => [newDon, ...prev]);
    appendLog('Nộp đơn đăng ký KTX', `${newDon.maDon} (${maSV})`, `Đợt ${maDot} - Mức ưu tiên ${mucUuTien}`);
    return {
      success: true,
      message: `Đã gửi đơn đăng ký ${newDon.maDon} thành công (Mức ưu tiên ghi nhận: ${mucUuTien === 7 ? 'Không ưu tiên' : `Mức ${mucUuTien}`}).`,
    };
  };

  const cancelRegistrationApp = (maDon: string): ActionResult => {
    const don = donDangKys.find((d) => d.maDon === maDon);
    if (!don) return { success: false, message: 'Không tìm thấy đơn.' };
    if (don.trangThai !== 'Chờ duyệt' && don.trangThai !== 'Danh sách chờ') {
      return { success: false, message: 'Chỉ có thể hủy đơn ở trạng thái Chờ duyệt hoặc Danh sách chờ.' };
    }
    setDonDangKys((prev) =>
      prev.map((d) => (d.maDon === maDon ? { ...d, trangThai: 'Đã hủy', thuTuDanhSachCho: null } : d))
    );
    return { success: true, message: `Đã hủy đơn ${maDon}.` };
  };

  // UC09
  const getRankedApplications = (maDot: string): DonDangKy[] => {
    return donDangKys
      .filter((d) => d.maDot === maDot)
      .sort((a, b) => {
        if (a.mucUuTien !== b.mucUuTien) return a.mucUuTien - b.mucUuTien;
        return a.thoiDiemNop.localeCompare(b.thoiDiemNop);
      });
  };

  const batchApproveToQuota = (
    maDot: string
  ): ActionResult<{ approved: number; waitlisted: number }> => {
    const dot = dotDangKys.find((d) => d.maDot === maDot);
    if (!dot) return { success: false, message: 'Không tìm thấy đợt đăng ký.' };
    const quota = dot.chiTieu ?? 9999;

    const alreadyConsumed = donDangKys.filter(
      (d) =>
        d.maDot === maDot &&
        (d.trangThai === 'Đã duyệt' ||
          d.trangThai === 'Đã xếp phòng' ||
          d.trangThai === 'Đã có hợp đồng')
    ).length;

    let remainingQuota = Math.max(0, quota - alreadyConsumed);
    const pendingRanked = getRankedApplications(maDot).filter(
      (d) => d.trangThai === 'Chờ duyệt'
    );
    if (pendingRanked.length === 0) {
      return { success: false, message: 'Không còn đơn Chờ duyệt nào trong đợt này.' };
    }

    let approved = 0;
    let waitlisted = 0;
    let currentWaitOrder =
      donDangKys
        .filter((d) => d.maDot === maDot && d.trangThai === 'Danh sách chờ')
        .reduce((m, d) => Math.max(m, d.thuTuDanhSachCho || 0), 0) + 1;

    const updates = new Map<string, Partial<DonDangKy>>();
    const approvedIds: string[] = [];
    const waitIds: string[] = [];

    pendingRanked.forEach((don) => {
      if (remainingQuota > 0) {
        updates.set(don.maDon, { trangThai: 'Đã duyệt', thuTuDanhSachCho: null });
        remainingQuota--;
        approved++;
        approvedIds.push(don.maSV);
      } else {
        updates.set(don.maDon, {
          trangThai: 'Danh sách chờ',
          thuTuDanhSachCho: currentWaitOrder++,
        });
        waitlisted++;
        waitIds.push(don.maSV);
      }
    });

    setDonDangKys((prev) =>
      prev.map((d) => (updates.has(d.maDon) ? { ...d, ...updates.get(d.maDon) } : d))
    );

    if (approvedIds.length > 0) {
      pushNotification({
        tieuDe: `Kết quả xét duyệt đăng ký KTX (${dot.tenDot})`,
        noiDung: 'Đơn đăng ký ở KTX của bạn đã ĐƯỢC DUYỆT theo thứ tự ưu tiên. Vui lòng chờ thông báo xếp phòng và hợp đồng.',
        loai: 'Thường',
        kenhGui: ['In-app', 'Email', 'Zalo OA'],
        doiTuongNhanLabel: `${approvedIds.length} sinh viên được duyệt`,
        danhSachMaSV: approvedIds,
      });
    }
    if (waitIds.length > 0) {
      pushNotification({
        tieuDe: `Thông báo Danh sách chờ KTX (${dot.tenDot})`,
        noiDung: 'Chỉ tiêu đợt đăng ký hiện đã đủ. Đơn của bạn được đưa vào Danh sách chờ theo thứ tự ưu tiên và sẽ được xét bổ sung khi có giường trống.',
        loai: 'Thường',
        kenhGui: ['In-app', 'Email'],
        doiTuongNhanLabel: `${waitIds.length} sinh viên danh sách chờ`,
        danhSachMaSV: waitIds,
      });
    }

    appendLog(
      'Xét duyệt hàng loạt đến hết chỉ tiêu',
      maDot,
      `Đã duyệt: ${approved}, Đưa vào danh sách chờ: ${waitlisted}.`
    );
    return {
      success: true,
      data: { approved, waitlisted },
      message: `Đã duyệt ${approved} đơn theo thứ tự ưu tiên và chuyển ${waitlisted} đơn sang Danh sách chờ.`,
    };
  };

  const approveSingleApp = (maDon: string): ActionResult => {
    const don = donDangKys.find((d) => d.maDon === maDon);
    if (!don) return { success: false, message: 'Không tìm thấy đơn.' };
    setDonDangKys((prev) =>
      prev.map((d) =>
        d.maDon === maDon ? { ...d, trangThai: 'Đã duyệt', thuTuDanhSachCho: null } : d
      )
    );
    const sv = getStudentByMaSV(don.maSV);
    pushNotification({
      tieuDe: `Đơn đăng ký KTX ${maDon} đã được duyệt`,
      noiDung: 'Đơn đăng ký ở KTX của bạn đã được Ban Quản lý phê duyệt. Hệ thống sẽ tiến hành xếp phòng cho bạn.',
      loai: 'Thường',
      kenhGui: ['In-app', 'Email'],
      doiTuongNhanLabel: `${don.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [don.maSV],
    });
    appendLog('Duyệt đơn đăng ký', `${maDon} (${don.maSV})`, 'Phê duyệt thủ công.');
    return { success: true, message: `Đã duyệt đơn ${maDon}.` };
  };

  const rejectSingleApp = (maDon: string, lyDo: string): ActionResult => {
    if (!lyDo.trim()) return { success: false, message: 'Vui lòng nhập lý do từ chối.' };
    const don = donDangKys.find((d) => d.maDon === maDon);
    if (!don) return { success: false, message: 'Không tìm thấy đơn.' };
    setDonDangKys((prev) =>
      prev.map((d) =>
        d.maDon === maDon
          ? { ...d, trangThai: 'Từ chối', thuTuDanhSachCho: null, lyDoTuChoi: lyDo.trim() }
          : d
      )
    );
    const sv = getStudentByMaSV(don.maSV);
    pushNotification({
      tieuDe: `Đơn đăng ký KTX ${maDon} bị từ chối`,
      noiDung: `Đơn đăng ký của bạn không được duyệt. Lý do: ${lyDo.trim()}`,
      loai: 'Khẩn cấp',
      kenhGui: ['In-app', 'Email'],
      doiTuongNhanLabel: `${don.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [don.maSV],
    });
    appendLog('Từ chối đơn đăng ký', `${maDon} (${don.maSV})`, `Lý do: ${lyDo.trim()}`);
    return { success: true, message: `Đã từ chối đơn ${maDon}.` };
  };

  const promoteWaitingListApp = (maDon: string): ActionResult => {
    if (calculateAvailableBedsCount() <= 0) {
      return { success: false, message: 'Hiện không còn giường trống khả dụng để gọi từ danh sách chờ.' };
    }
    return approveSingleApp(maDon);
  };

  const addCustomHoliday = (date: string, name: string): ActionResult => {
    if (!date || !name.trim()) {
      return { success: false, message: 'Vui lòng chọn ngày và nhập tên ngày nghỉ lễ.' };
    }
    if (customHolidays.some((h) => h.date === date)) {
      return { success: false, message: `Ngày ${formatDateVN(date)} đã có trong danh sách ngày nghỉ bổ sung.` };
    }
    setCustomHolidays((prev) => [...prev, { date, name: name.trim() }].sort((a, b) => a.date.localeCompare(b.date)));
    appendLog('Cấu hình ngày nghỉ lễ', date, name.trim());
    return { success: true, message: `Đã bổ sung ngày nghỉ lễ ${formatDateVN(date)} (${name.trim()}).` };
  };

  const removeCustomHoliday = (date: string): ActionResult => {
    setCustomHolidays((prev) => prev.filter((h) => h.date !== date));
    return { success: true, message: `Đã xóa ngày nghỉ lễ ${formatDateVN(date)}.` };
  };

  // UC10 + Quy định thời hạn xác nhận & thanh toán tiền phòng (03 ngày làm việc)
  const assignBedToStudent = (maDon: string, maGiuong: string): ActionResult => {
    const don = donDangKys.find((d) => d.maDon === maDon);
    if (!don) return { success: false, message: 'Không tìm thấy đơn đăng ký.' };
    if (don.trangThai === 'Đã có hợp đồng') {
      return { success: false, message: 'Sinh viên đã có hợp đồng, không thể xếp phòng tại đây.' };
    }
    const targetBed = giuongs.find((g) => g.maGiuong === maGiuong);
    if (!targetBed) return { success: false, message: 'Không tìm thấy giường.' };
    if (targetBed.trangThai !== 'Trống') {
      return { success: false, message: `Giường ${maGiuong} hiện đang ở trạng thái "${targetBed.trangThai}", không thể xếp chỗ.` };
    }
    const targetRoom = phongs.find((p) => p.maPhong === targetBed.maPhong);
    if (!targetRoom || targetRoom.trangThai === 'Đang bảo trì') {
      return { success: false, message: 'Phòng đang bảo trì, không thể xếp sinh viên vào.' };
    }
    const sv = getStudentByMaSV(don.maSV);
    if (sv?.gioiTinh && targetRoom.gioiTinhPhong !== sv.gioiTinh) {
      return {
        success: false,
        message: `Không thể xếp sinh viên (${sv.gioiTinh}) vào phòng dành cho ${targetRoom.gioiTinhPhong} (${targetRoom.maPhong}).`,
      };
    }

    const oldBedId = don.maGiuong;
    const isAlreadyConfirmed = don.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng';
    const nextBeds = giuongs.map((g) => {
      if (oldBedId && g.maGiuong === oldBedId) {
        return { ...g, trangThai: 'Trống' as const };
      }
      if (g.maGiuong === maGiuong) {
        return {
          ...g,
          trangThai: (isAlreadyConfirmed ? 'Đang ở' : 'Đã xếp chỗ') as Giuong['trangThai'],
        };
      }
      return g;
    });
    setGiuongs(nextBeds);
    if (oldBedId) {
      const oldRoom = giuongs.find((g) => g.maGiuong === oldBedId)?.maPhong;
      if (oldRoom) syncRoomOccupancyStatus(oldRoom, nextBeds);
    }
    syncRoomOccupancyStatus(targetRoom.maPhong, nextBeds);

    const notifDate = todayISO();
    const deadlineInfo = calculateRoomPaymentDeadline(notifDate, 3, customHolidays);
    const dot = dotDangKys.find((x) => x.maDot === don.maDot);

    let billId = don.maHoaDonGiuPhong || null;
    if (!isAlreadyConfirmed) {
      const newBillId = `HDN-GP-${Date.now().toString().slice(-6)}`;
      billId = newBillId;
      const reservationBill: HoaDon = {
        maHoaDon: newBillId,
        maSV: don.maSV,
        maDonDangKy: don.maDon,
        maPhong: targetRoom.maPhong,
        loaiHoaDon: 'Giữ phòng',
        hocKy: dot ? `${dot.hocKy} (${dot.namHoc})` : '2026-2027',
        thangNam: 'Giữ phòng',
        chiTiet: [
          {
            maKhoanPhi: targetRoom.soGiuong <= 4 ? 'KP-PHONG4' : 'KP-PHONG6',
            tenKhoanPhi: `Tiền phòng đầu kỳ giữ chỗ ${targetRoom.maPhong} - Giường ${targetBed.soThuTu}`,
            soLuong: 1,
            donGia: targetRoom.donGia,
            thanhTien: targetRoom.donGia,
          },
        ],
        tongTien: targetRoom.donGia,
        hanNop: deadlineInfo.deadlineDate,
        ngayTao: notifDate,
        trangThai: 'Chưa thanh toán',
      };

      setHoaDons((prev) => [
        reservationBill,
        ...prev.map((h) =>
          h.maDonDangKy === don.maDon && h.trangThai !== 'Đã thanh toán'
            ? {
                ...h,
                trangThai: 'Đã hủy' as const,
                lyDoHuy: 'Hủy do điều chuyển sang giường/phòng mới',
              }
            : h
        ),
      ]);
    }

    setDonDangKys((prev) =>
      prev.map((d) =>
        d.maDon === maDon
          ? {
              ...d,
              maGiuong,
              trangThai: 'Đã xếp phòng',
              thuTuDanhSachCho: null,
              ngayThongBaoXepPhong: notifDate,
              hanThanhToanXepPhong: isAlreadyConfirmed
                ? d.hanThanhToanXepPhong
                : deadlineInfo.deadlineDate,
              trangThaiXacNhanPhong: isAlreadyConfirmed
                ? 'Đã xác nhận giữ phòng'
                : 'Chờ thanh toán giữ phòng',
              maHoaDonGiuPhong: billId,
              lyDoGiaHanDuocChapThuan: isAlreadyConfirmed ? d.lyDoGiaHanDuocChapThuan : null,
              hanGiaHanMoi: isAlreadyConfirmed ? d.hanGiaHanMoi : null,
            }
          : d
      )
    );

    const skipSummary =
      deadlineInfo.skippedDays.length > 0
        ? ` (đã trừ ${deadlineInfo.skippedDays.length} ngày nghỉ/cuối tuần)`
        : '';

    pushNotification({
      tieuDe: `Thông báo kết quả xếp phòng KTX (${targetRoom.maPhong} - Giường ${targetBed.soThuTu})`,
      noiDung: isAlreadyConfirmed
        ? `Bạn đã được điều chuyển sang Phòng ${targetRoom.maPhong} (${targetRoom.khu}), Giường số ${targetBed.soThuTu}. Trạng thái lưu trú của bạn vẫn được bảo lưu.`
        : `Kết quả xếp phòng đã được gửi tới email ${sv?.email || don.maSV}: Bạn được xếp vào Phòng ${targetRoom.maPhong} (${targetRoom.khu}), Giường số ${targetBed.soThuTu}. Tiền phòng giữ chỗ: ${formatVND(targetRoom.donGia)}. Vui lòng thanh toán trong vòng 03 ngày làm việc kể từ ngày làm việc tiếp theo (${formatDateVN(deadlineInfo.startWorkingDate)} → hạn chót ${formatDateVN(deadlineInfo.deadlineDate)})${skipSummary} để chính thức trở thành sinh viên đang ở KTX. Quá hạn không có lý do được chấp thuận sẽ tự động hủy xếp phòng và chuyển cho sinh viên danh sách chờ.`,
      loai: 'Khẩn cấp',
      kenhGui: ['In-app', 'Email'],
      doiTuongNhanLabel: `${don.maSV} - ${sv?.hoTen || ''} (${sv?.email || ''})`,
      danhSachMaSV: [don.maSV],
    });

    appendLog(
      oldBedId ? 'Xếp lại phòng' : 'Xếp phòng & Thông báo hạn thanh toán',
      `${don.maSV} -> ${maGiuong}`,
      `Đơn ${maDon}, Phòng ${targetRoom.maPhong}. Hạn TT giữ phòng: ${formatDateVN(deadlineInfo.deadlineDate)}`
    );
    return {
      success: true,
      message: `Đã xếp sinh viên ${sv?.hoTen || don.maSV} vào ${targetRoom.maPhong} - Giường ${targetBed.soThuTu}, gửi email tới ${sv?.email || don.maSV} và đặt hạn thanh toán giữ phòng đến ${formatDateVN(deadlineInfo.deadlineDate)}.`,
    };
  };

  const approvePaymentExtensionExcuse = (
    maDon: string,
    lyDo: string,
    newDeadlineISO: string
  ): ActionResult => {
    const don = donDangKys.find((d) => d.maDon === maDon);
    if (!don) return { success: false, message: 'Không tìm thấy đơn đăng ký.' };
    if (!lyDo.trim()) return { success: false, message: 'Vui lòng nhập lý do được chấp thuận.' };
    if (!newDeadlineISO) return { success: false, message: 'Vui lòng chọn hạn thanh toán gia hạn mới.' };
    if (don.trangThai !== 'Đã xếp phòng' || don.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng') {
      return { success: false, message: 'Chỉ áp dụng chấp thuận lý do gia hạn cho đơn đang chờ thanh toán giữ phòng.' };
    }

    setDonDangKys((prev) =>
      prev.map((d) =>
        d.maDon === maDon
          ? {
              ...d,
              lyDoGiaHanDuocChapThuan: lyDo.trim(),
              hanGiaHanMoi: newDeadlineISO,
            }
          : d
      )
    );

    setHoaDons((prev) =>
      prev.map((h) =>
        (h.maHoaDon === don.maHoaDonGiuPhong || h.maDonDangKy === maDon) &&
        h.trangThai !== 'Đã thanh toán' &&
        h.trangThai !== 'Đã hủy'
          ? {
              ...h,
              hanNop: newDeadlineISO,
              trangThai: 'Chưa thanh toán',
            }
          : h
      )
    );

    const sv = getStudentByMaSV(don.maSV);
    pushNotification({
      tieuDe: `Chấp thuận lý do gia hạn thanh toán giữ phòng (${don.maGiuong || don.maDon})`,
      noiDung: `Ban Quản lý KTX đã chấp thuận lý do gia hạn thanh toán tiền phòng cho bạn ("${lyDo.trim()}"). Vị trí giường ${don.maGiuong} tiếp tục được giữ đến hết ngày ${formatDateVN(newDeadlineISO)}. Thông báo đã gửi tới email ${sv?.email || don.maSV}.`,
      loai: 'Thường',
      kenhGui: ['In-app', 'Email'],
      doiTuongNhanLabel: `${don.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [don.maSV],
    });

    appendLog(
      'Chấp thuận gia hạn giữ phòng',
      `${maDon} (${don.maSV})`,
      `Hạn mới: ${formatDateVN(newDeadlineISO)}. Lý do: ${lyDo.trim()}`
    );

    return {
      success: true,
      message: `Đã chấp thuận lý do gia hạn cho ${sv?.hoTen || don.maSV} đến ngày ${formatDateVN(newDeadlineISO)}.`,
    };
  };

  const processOverdueRoomAllocations = (
    referenceDateISO?: string
  ): ActionResult<{ cancelledCount: number; transferredCount: number; summaries: string[] }> => {
    const checkDate = referenceDateISO || todayISO();

    const overdueDons = donDangKys.filter((d) => {
      if (d.trangThai !== 'Đã xếp phòng' || !d.maGiuong) return false;
      if (d.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng') return false;
      const linkedInvoice = hoaDons.find(
        (h) =>
          (h.maHoaDon === d.maHoaDonGiuPhong || h.maDonDangKy === d.maDon) &&
          h.trangThai !== 'Đã hủy'
      );
      if (
        linkedInvoice?.trangThai === 'Đã thanh toán' ||
        linkedInvoice?.trangThai === 'Chờ đối soát'
      ) {
        return false;
      }
      const effectiveDeadline = d.hanGiaHanMoi || d.hanThanhToanXepPhong;
      if (!effectiveDeadline) return false;
      return checkDate > effectiveDeadline;
    });

    if (overdueDons.length === 0) {
      return {
        success: true,
        data: { cancelledCount: 0, transferredCount: 0, summaries: [] },
        message: `Tại ngày ${formatDateVN(checkDate)}, không có hồ sơ xếp phòng nào quá hạn thanh toán chưa có lý do được chấp thuận.`,
      };
    }

    let nextDonDangKys = [...donDangKys];
    let nextGiuongs = [...giuongs];
    let nextHoaDons = [...hoaDons];
    const touchedRooms = new Set<string>();
    const newNotifications: Omit<ThongBao, 'maThongBao' | 'ngayGui' | 'daDocByMaSV'>[] = [];
    const summaries: string[] = [];
    let cancelledCount = 0;
    let transferredCount = 0;

    overdueDons.forEach((overdueDon) => {
      const freedBedId = overdueDon.maGiuong!;
      const freedBed = nextGiuongs.find((g) => g.maGiuong === freedBedId);
      const freedRoom = freedBed
        ? phongs.find((p) => p.maPhong === freedBed.maPhong)
        : undefined;
      if (freedRoom) touchedRooms.add(freedRoom.maPhong);

      const overdueSV = getStudentByMaSV(overdueDon.maSV);
      const effectiveDeadline =
        overdueDon.hanGiaHanMoi || overdueDon.hanThanhToanXepPhong || checkDate;

      // 1. Hủy kết quả xếp phòng & giải phóng vị trí
      nextDonDangKys = nextDonDangKys.map((d) =>
        d.maDon === overdueDon.maDon
          ? {
              ...d,
              trangThai: 'Đã hủy',
              trangThaiXacNhanPhong: 'Đã hủy do quá hạn',
              maGiuong: null,
              lyDoTuChoi: `Hệ thống tự động hủy kết quả xếp phòng do quá hạn thanh toán giữ phòng (${formatDateVN(effectiveDeadline)}) mà không có lý do được chấp thuận.`,
            }
          : d
      );

      // Hủy hóa đơn giữ phòng chưa thanh toán liên quan
      nextHoaDons = nextHoaDons.map((h) =>
        (h.maHoaDon === overdueDon.maHoaDonGiuPhong || h.maDonDangKy === overdueDon.maDon) &&
        h.trangThai !== 'Đã thanh toán' &&
        h.trangThai !== 'Chờ đối soát'
          ? {
              ...h,
              trangThai: 'Đã hủy',
              lyDoHuy: 'Hủy tự động do sinh viên quá hạn thanh toán giữ phòng',
            }
          : h
      );

      // Giải phóng giường tạm thời về Trống
      nextGiuongs = nextGiuongs.map((g) =>
        g.maGiuong === freedBedId ? { ...g, trangThai: 'Trống' as const } : g
      );
      cancelledCount++;

      newNotifications.push({
        tieuDe: `Thông báo hủy kết quả xếp phòng do quá hạn (${freedRoom?.maPhong || freedBedId})`,
        noiDung: `Kết quả xếp phòng tại ${freedRoom?.maPhong || ''} (Giường ${freedBed?.soThuTu || freedBedId}) đã bị hệ thống tự động hủy do quá thời hạn thanh toán (${formatDateVN(effectiveDeadline)}) mà không có lý do được chấp thuận. Vị trí phòng đã được giải phóng để chuyển cho sinh viên trong danh sách chờ. (Đã gửi tới email ${overdueSV?.email || overdueDon.maSV})`,
        loai: 'Khẩn cấp',
        kenhGui: ['In-app', 'Email'],
        doiTuongNhanLabel: `${overdueDon.maSV} - ${overdueSV?.hoTen || ''}`,
        danhSachMaSV: [overdueDon.maSV],
      });

      // 2. Tìm sinh viên tiếp theo phù hợp trong Danh sách chờ xét duyệt
      const waitlistedCandidates = nextDonDangKys
        .filter((w) => w.trangThai === 'Danh sách chờ' && w.maDot === overdueDon.maDot)
        .sort((a, b) => {
          if (a.mucUuTien !== b.mucUuTien) return a.mucUuTien - b.mucUuTien;
          const orderA = a.thuTuDanhSachCho ?? 9999;
          const orderB = b.thuTuDanhSachCho ?? 9999;
          if (orderA !== orderB) return orderA - orderB;
          return a.thoiDiemNop.localeCompare(b.thoiDiemNop);
        });

      const nextWaiter = waitlistedCandidates.find((w) => {
        if (!freedRoom || freedRoom.trangThai === 'Đang bảo trì') return false;
        const wSV = getStudentByMaSV(w.maSV);
        return !wSV?.gioiTinh || wSV.gioiTinh === freedRoom.gioiTinhPhong;
      });

      if (nextWaiter && freedRoom && freedBed) {
        const waiterSV = getStudentByMaSV(nextWaiter.maSV);
        const dl = calculateRoomPaymentDeadline(checkDate, 3, customHolidays);
        const dot = dotDangKys.find((x) => x.maDot === nextWaiter.maDot);
        const newBillId = `HDN-GP-${Date.now().toString().slice(-5)}-${transferredCount + 1}`;

        const transferBill: HoaDon = {
          maHoaDon: newBillId,
          maSV: nextWaiter.maSV,
          maDonDangKy: nextWaiter.maDon,
          maPhong: freedRoom.maPhong,
          loaiHoaDon: 'Giữ phòng',
          hocKy: dot ? `${dot.hocKy} (${dot.namHoc})` : '2026-2027',
          thangNam: 'Giữ phòng',
          chiTiet: [
            {
              maKhoanPhi: freedRoom.soGiuong <= 4 ? 'KP-PHONG4' : 'KP-PHONG6',
              tenKhoanPhi: `Tiền phòng đầu kỳ giữ chỗ ${freedRoom.maPhong} - Giường ${freedBed.soThuTu} (chuyển từ DS chờ)`,
              soLuong: 1,
              donGia: freedRoom.donGia,
              thanhTien: freedRoom.donGia,
            },
          ],
          tongTien: freedRoom.donGia,
          hanNop: dl.deadlineDate,
          ngayTao: checkDate,
          trangThai: 'Chưa thanh toán',
        };

        nextHoaDons = [transferBill, ...nextHoaDons];
        nextGiuongs = nextGiuongs.map((g) =>
          g.maGiuong === freedBedId ? { ...g, trangThai: 'Đã xếp chỗ' as const } : g
        );

        nextDonDangKys = nextDonDangKys.map((d) =>
          d.maDon === nextWaiter.maDon
            ? {
                ...d,
                trangThai: 'Đã xếp phòng',
                maGiuong: freedBedId,
                thuTuDanhSachCho: null,
                ngayThongBaoXepPhong: checkDate,
                hanThanhToanXepPhong: dl.deadlineDate,
                trangThaiXacNhanPhong: 'Chờ thanh toán giữ phòng',
                maHoaDonGiuPhong: newBillId,
                lyDoGiaHanDuocChapThuan: null,
                hanGiaHanMoi: null,
              }
            : d
        );

        // Đánh lại số thứ tự danh sách chờ còn lại
        let seq = 1;
        const remainingIds = nextDonDangKys
          .filter((w) => w.trangThai === 'Danh sách chờ' && w.maDot === nextWaiter.maDot)
          .sort((a, b) => (a.thuTuDanhSachCho ?? 9999) - (b.thuTuDanhSachCho ?? 9999))
          .map((w) => w.maDon);
        const orderMap = new Map<string, number>();
        remainingIds.forEach((id) => orderMap.set(id, seq++));
        nextDonDangKys = nextDonDangKys.map((d) =>
          orderMap.has(d.maDon) ? { ...d, thuTuDanhSachCho: orderMap.get(d.maDon)! } : d
        );

        transferredCount++;
        summaries.push(
          `Hủy ${overdueDon.maSV} (${freedBedId}) → Chuyển cho ${waiterSV?.hoTen || nextWaiter.maSV} (DS chờ), hạn TT: ${formatDateVN(dl.deadlineDate)}`
        );

        newNotifications.push({
          tieuDe: `Thông báo nhận suất xếp phòng từ Danh sách chờ (${freedRoom.maPhong} - Giường ${freedBed.soThuTu})`,
          noiDung: `Chúc mừng! Do suất phòng trước bị hủy quá hạn, bạn đã được chuyển từ Danh sách chờ vào Phòng ${freedRoom.maPhong} (${freedRoom.khu}), Giường số ${freedBed.soThuTu}. Tiền phòng giữ chỗ: ${formatVND(freedRoom.donGia)}. Vui lòng thanh toán trong vòng 03 ngày làm việc kể từ ngày làm việc tiếp theo (${formatDateVN(dl.startWorkingDate)} → hạn chót ${formatDateVN(dl.deadlineDate)}). Thông báo đã gửi tới email ${waiterSV?.email || nextWaiter.maSV}.`,
          loai: 'Khẩn cấp',
          kenhGui: ['In-app', 'Email'],
          doiTuongNhanLabel: `${nextWaiter.maSV} - ${waiterSV?.hoTen || ''} (${waiterSV?.email || ''})`,
          danhSachMaSV: [nextWaiter.maSV],
        });
      } else {
        summaries.push(
          `Hủy ${overdueDon.maSV} → Giải phóng ${freedBedId} về Trống (chưa có SV phù hợp giới tính trong DS chờ)`
        );
      }
    });

    setDonDangKys(nextDonDangKys);
    setGiuongs(nextGiuongs);
    setHoaDons(nextHoaDons);
    touchedRooms.forEach((maPhong) => syncRoomOccupancyStatus(maPhong, nextGiuongs));
    newNotifications.forEach((n) => pushNotification(n));

    appendLog(
      'Xử lý quá hạn thanh toán giữ phòng',
      `Hủy ${cancelledCount} · Chuyển ${transferredCount}`,
      summaries.join(' | ')
    );

    return {
      success: true,
      data: { cancelledCount, transferredCount, summaries },
      message: `Đã tự động hủy ${cancelledCount} suất xếp phòng quá hạn, giải phóng giường và chuyển ${transferredCount} suất cho sinh viên tiếp theo trong danh sách chờ.`,
    };
  };

  // Tự động kiểm tra quá hạn thanh toán giữ phòng theo ngày hiện tại khi khởi động
  const didRunInitialOverdueCheck = React.useRef(false);
  useEffect(() => {
    if (didRunInitialOverdueCheck.current) return;
    didRunInitialOverdueCheck.current = true;
    const today = todayISO();
    const hasOverdue = donDangKys.some((d) => {
      if (d.trangThai !== 'Đã xếp phòng' || !d.maGiuong) return false;
      if (d.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng') return false;
      const linked = hoaDons.find(
        (h) =>
          (h.maHoaDon === d.maHoaDonGiuPhong || h.maDonDangKy === d.maDon) &&
          h.trangThai !== 'Đã hủy'
      );
      if (
        linked?.trangThai === 'Đã thanh toán' ||
        linked?.trangThai === 'Chờ đối soát'
      ) {
        return false;
      }
      const eff = d.hanGiaHanMoi || d.hanThanhToanXepPhong;
      return Boolean(eff && today > eff);
    });
    if (hasOverdue) {
      processOverdueRoomAllocations(today);
    } else {
      // Tự động gửi nhắc nhở nếu còn <= 1 ngày tới hạn nộp tiền giữ phòng mà chưa nhắc
      donDangKys.forEach((d) => {
        if (
          d.trangThai !== 'Đã xếp phòng' ||
          !d.maGiuong ||
          d.trangThaiXacNhanPhong !== 'Chờ thanh toán giữ phòng'
        ) {
          return;
        }
        const linked = hoaDons.find(
          (h) =>
            (h.maHoaDon === d.maHoaDonGiuPhong || h.maDonDangKy === d.maDon) &&
            h.trangThai === 'Chưa thanh toán'
        );
        const eff = d.hanGiaHanMoi || d.hanThanhToanXepPhong;
        if (!linked || !eff || today > eff) return;
        const [y1, m1, d1] = today.split('-').map(Number);
        const [y2, m2, d2] = eff.split('-').map(Number);
        const daysLeft = Math.round(
          (Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / (24 * 60 * 60 * 1000)
        );
        if (daysLeft <= 1) {
          const alreadyReminded = thongBaos.some(
            (tb) =>
              tb.danhSachMaSV.includes(d.maSV) &&
              tb.tieuDe.includes(linked.maHoaDon) &&
              tb.tieuDe.includes('gần đến hạn')
          );
          if (!alreadyReminded) {
            const sv = getStudentByMaSV(d.maSV);
            pushNotification({
              tieuDe: `[Nhắc nhở gần đến hạn nộp tiền phòng] Hóa đơn ${linked.maHoaDon}`,
              noiDung: `Hạn chót thanh toán tiền giữ phòng (${formatVND(
                linked.tongTien
              )}) là ngày ${formatDateVN(
                eff
              )}. Vui lòng hoàn tất thanh toán trước hạn để không bị hủy kết quả xếp phòng.`,
              loai: 'Nhắc nhở tự động',
              kenhGui: ['In-app', 'Email'],
              doiTuongNhanLabel: `${d.maSV} - ${sv?.hoTen || ''}`,
              danhSachMaSV: [d.maSV],
            });
          }
        }
      });
    }
  }, []);

  // UC12 (Lưu trú & Gia hạn trực tiếp — đã bỏ bước Chờ ký hợp đồng)
  const submitRenewalRequest = (
    maHopDong: string,
    maDot: string
  ): ActionResult<DonGiaHan> => {
    const hd = hopDongs.find((h) => h.maHopDong === maHopDong);
    const dot = dotDangKys.find((d) => d.maDot === maDot);
    if (!hd || hd.trangThai !== 'Hiệu lực') {
      return { success: false, message: 'Không tìm thấy hợp đồng Hiệu lực để gia hạn.' };
    }
    if (!dot || dot.loaiDot !== 'Gia hạn' || dot.trangThai !== 'Đang mở') {
      return { success: false, message: 'Hiện không có đợt gia hạn nào đang mở.' };
    }
    if (
      donGiaHans.some(
        (g) =>
          g.maHopDong === maHopDong &&
          g.maDot === maDot &&
          g.trangThai !== 'Từ chối'
      )
    ) {
      return { success: false, message: 'Bạn đã gửi đơn gia hạn trong đợt này rồi.' };
    }

    const elig = checkRenewalEligibility(hd.maSV);
    const reasonParts: string[] = [];
    if (elig.hasDebt) reasonParts.push('Nợ phí');
    if (elig.hasViolations) reasonParts.push('Vi phạm');
    const lyDoXemXet = reasonParts.length > 0 ? reasonParts.join(' & ') : null;

    const newDon: DonGiaHan = {
      maDon: `GH-${Date.now().toString().slice(-6)}`,
      maHopDong,
      maSV: hd.maSV,
      maDot,
      hocKyMoi: dot.hocKy,
      namHocMoi: dot.namHoc,
      thoiGianNop: nowString(),
      trangThai: elig.eligible ? 'Đã duyệt' : 'Chờ xem xét',
      lyDoXemXet,
      nguoiDuyet: elig.eligible ? 'Hệ thống (Tự động duyệt)' : null,
      ngayXuLy: elig.eligible ? nowString() : null,
    };
    setDonGiaHans((prev) => [newDon, ...prev]);

    if (elig.eligible) {
      setHopDongs((prev) =>
        prev.map((h) =>
          h.maHopDong === maHopDong
            ? {
                ...h,
                hocKy: dot.hocKy,
                namHoc: dot.namHoc,
                ngayKetThuc: '2027-01-31',
              }
            : h
        )
      );
      const sv = getStudentByMaSV(hd.maSV);
      pushNotification({
        tieuDe: `Gia hạn hợp đồng ${maHopDong} thành công`,
        noiDung: `Hợp đồng của bạn đã được tự động gia hạn sang ${dot.hocKy} (${dot.namHoc}) tại phòng ${hd.maPhong} đến 31/01/2027.`,
        loai: 'Thường',
        kenhGui: ['In-app', 'Email', 'Zalo OA'],
        doiTuongNhanLabel: `${hd.maSV} - ${sv?.hoTen || ''}`,
        danhSachMaSV: [hd.maSV],
      });
      appendLog('Gia hạn hợp đồng tự động', `${maHopDong} (${hd.maSV})`, `${dot.hocKy} ${dot.namHoc}`);
      return {
        success: true,
        data: newDon,
        message: 'Hợp đồng của bạn đủ điều kiện và đã được TỰ ĐỘNG GIA HẠN thành công!',
      };
    }

    appendLog(
      'Gửi đơn gia hạn chờ xem xét',
      `${newDon.maDon} (${hd.maSV})`,
      `Vướng điều kiện: ${lyDoXemXet}`
    );
    return {
      success: true,
      data: newDon,
      message: `Đơn gia hạn đã được gửi ở trạng thái "Chờ xem xét" do phát hiện: ${lyDoXemXet}. Ban Quản lý sẽ kiểm tra và phản hồi.`,
    };
  };

  const reviewRenewalRequest = (
    maDon: string,
    decision: 'Đã duyệt' | 'Từ chối',
    dieuKien?: string,
    ghiChuTuChoi?: string
  ): ActionResult => {
    const don = donGiaHans.find((g) => g.maDon === maDon);
    if (!don) return { success: false, message: 'Không tìm thấy đơn gia hạn.' };
    const sv = getStudentByMaSV(don.maSV);

    setDonGiaHans((prev) =>
      prev.map((g) =>
        g.maDon === maDon
          ? {
              ...g,
              trangThai: decision,
              dieuKien: dieuKien?.trim() || null,
              ghiChuTuChoi: ghiChuTuChoi?.trim() || null,
              nguoiDuyet: currentUser?.hoTenHienThi || 'Quản lý KTX',
              ngayXuLy: nowString(),
            }
          : g
      )
    );

    if (decision === 'Đã duyệt') {
      setHopDongs((prev) =>
        prev.map((h) =>
          h.maHopDong === don.maHopDong
            ? {
                ...h,
                hocKy: don.hocKyMoi,
                namHoc: don.namHocMoi,
                ngayKetThuc: '2027-01-31',
              }
            : h
        )
      );
      pushNotification({
        tieuDe: `Đơn gia hạn ${maDon} đã được chấp thuận`,
        noiDung: `Ban Quản lý KTX đã duyệt gia hạn hợp đồng ${don.maHopDong}.${dieuKien ? ` Điều kiện kèm theo: ${dieuKien}` : ''}`,
        loai: 'Thường',
        kenhGui: ['In-app', 'Email', 'Zalo OA'],
        doiTuongNhanLabel: `${don.maSV} - ${sv?.hoTen || ''}`,
        danhSachMaSV: [don.maSV],
      });
    } else {
      setHopDongs((prev) =>
        prev.map((h) =>
          h.maHopDong === don.maHopDong ? { ...h, trangThai: 'Hết hạn' } : h
        )
      );
      const checkoutReq: DonTraPhong = {
        maDonTra: `TP-${Date.now().toString().slice(-6)}`,
        maHopDong: don.maHopDong,
        maSV: don.maSV,
        loaiTra: 'Hết hạn không gia hạn',
        ngayDuKienTra: todayISO(),
        lyDo: `Từ chối gia hạn hợp đồng (${ghiChuTuChoi || don.lyDoXemXet || 'Không đạt điều kiện'}).`,
        trangThai: 'Chờ kiểm tra',
      };
      setDonTraPhongs((prev) => [checkoutReq, ...prev]);
      pushNotification({
        tieuDe: `Đơn gia hạn ${maDon} bị từ chối`,
        noiDung: `Hợp đồng ${don.maHopDong} không được gia hạn. Lý do: ${ghiChuTuChoi || don.lyDoXemXet}. Vui lòng làm thủ tục trả phòng đúng quy định.`,
        loai: 'Khẩn cấp',
        kenhGui: ['In-app', 'Email', 'Zalo OA'],
        doiTuongNhanLabel: `${don.maSV} - ${sv?.hoTen || ''}`,
        danhSachMaSV: [don.maSV],
      });
    }

    appendLog('Xét duyệt gia hạn', `${maDon} (${don.maSV})`, `Kết quả: ${decision}`);
    return { success: true, message: `Đã xử lý đơn gia hạn ${maDon} (${decision}).` };
  };

  // UC13
  const submitEarlyCheckout = (
    maHopDong: string,
    ngayDuKienTra: string,
    lyDo: string
  ): ActionResult => {
    const hd = hopDongs.find((h) => h.maHopDong === maHopDong);
    if (!hd || hd.trangThai !== 'Hiệu lực') {
      return { success: false, message: 'Chỉ hợp đồng Hiệu lực mới có thể đăng ký trả phòng sớm.' };
    }
    if (!ngayDuKienTra || !lyDo.trim()) {
      return { success: false, message: 'Vui lòng chọn ngày dự kiến trả và nhập lý do.' };
    }
    if (donTraPhongs.some((t) => t.maHopDong === maHopDong && t.trangThai === 'Chờ kiểm tra')) {
      return { success: false, message: 'Bạn đã gửi yêu cầu trả phòng và đang chờ kiểm tra tài sản.' };
    }
    const req: DonTraPhong = {
      maDonTra: `TP-${Date.now().toString().slice(-6)}`,
      maHopDong,
      maSV: hd.maSV,
      loaiTra: 'Trả phòng sớm',
      ngayDuKienTra,
      lyDo: lyDo.trim(),
      trangThai: 'Chờ kiểm tra',
    };
    setDonTraPhongs((prev) => [req, ...prev]);
    appendLog('Đăng ký trả phòng sớm', `${req.maDonTra} (${hd.maSV})`, `Ngày dự kiến: ${ngayDuKienTra}`);
    return {
      success: true,
      message: 'Đã gửi đơn trả phòng sớm. Ban Quản lý sẽ kiểm tra tài sản phòng và hoàn tất thanh lý.',
    };
  };

  const completeCheckout = (
    maDonTra: string,
    ketQuaTaiSan: KetQuaKiemTraTaiSan[],
    xuLyTienCoc: 'Khấu trừ công nợ' | 'Hoàn tiền cọc'
  ): ActionResult => {
    const req = donTraPhongs.find((t) => t.maDonTra === maDonTra);
    if (!req) return { success: false, message: 'Không tìm thấy hồ sơ trả phòng.' };
    const hd = hopDongs.find((h) => h.maHopDong === req.maHopDong);
    if (!hd) return { success: false, message: 'Không tìm thấy hợp đồng liên quan.' };

    const damageFee = ketQuaTaiSan.reduce((sum, item) => sum + (item.phiPhatSinh || 0), 0);
    const unpaidDebt = hoaDons
      .filter(
        (h) => h.maSV === req.maSV && h.trangThai === 'Chưa thanh toán'
      )
      .reduce((sum, h) => sum + h.tongTien, 0);

    const totalOwed = unpaidDebt + damageFee;
    if (totalOwed > 0 && xuLyTienCoc === 'Hoàn tiền cọc') {
      return {
        success: false,
        message: `Sinh viên đang còn công nợ/phí hư hỏng ${formatVND(totalOwed)}. Không thể chọn "Hoàn tiền cọc" toàn bộ — vui lòng chọn "Khấu trừ công nợ" hoặc thu đủ hóa đơn trước.`,
      };
    }

    if (damageFee > 0) {
      const damageBill: HoaDon = {
        maHoaDon: `HDN-TP-${Date.now().toString().slice(-5)}`,
        maSV: req.maSV,
        maHopDong: hd.maHopDong,
        maPhong: hd.maPhong,
        loaiHoaDon: 'Phát sinh',
        hocKy: `${hd.hocKy} (${hd.namHoc})`,
        chiTiet: ketQuaTaiSan
          .filter((k) => k.phiPhatSinh > 0)
          .map((k) => ({
            maKhoanPhi: 'KP-DENBU',
            tenKhoanPhi: `Hư hỏng tài sản khi trả phòng: ${k.tenTaiSan} (${k.tinhTrang})`,
            soLuong: 1,
            donGia: k.phiPhatSinh,
            thanhTien: k.phiPhatSinh,
          })),
        tongTien: damageFee,
        hanNop: todayISO(),
        ngayTao: todayISO(),
        trangThai: hd.tienCoc >= totalOwed ? 'Đã thanh toán' : 'Chưa thanh toán',
        ngayThanhToan: hd.tienCoc >= totalOwed ? nowString() : null,
        phuongThuc: hd.tienCoc >= totalOwed ? 'Khấu trừ tiền cọc khi thanh lý' : null,
      };
      setHoaDons((prev) => [damageBill, ...prev]);
    }

    // Nếu khấu trừ công nợ từ tiền cọc, đánh dấu các hóa đơn cũ đã thanh toán nếu đủ cọc
    if (xuLyTienCoc === 'Khấu trừ công nợ' && unpaidDebt > 0 && hd.tienCoc >= totalOwed) {
      setHoaDons((prev) =>
        prev.map((h) =>
          h.maSV === req.maSV && h.trangThai === 'Chưa thanh toán'
            ? {
                ...h,
                trangThai: 'Đã thanh toán',
                ngayThanhToan: nowString(),
                phuongThuc: 'Khấu trừ tiền cọc khi thanh lý',
                soBienNhan: `TL-${Date.now().toString().slice(-5)}`,
              }
            : h
        )
      );
    }

    const netSettlement = hd.tienCoc - totalOwed;

    setDonTraPhongs((prev) =>
      prev.map((t) =>
        t.maDonTra === maDonTra
          ? {
              ...t,
              trangThai: 'Đã hoàn tất',
              ketQuaKiemTraTaiSan: ketQuaTaiSan,
              xuLyTienCoc,
              soTienHoanHoacThuThem: netSettlement,
              ngayHoanTat: nowString(),
            }
          : t
      )
    );

    setHopDongs((prev) =>
      prev.map((h) =>
        h.maHopDong === hd.maHopDong ? { ...h, trangThai: 'Đã thanh lý' } : h
      )
    );

    const nextBeds = giuongs.map((g) =>
      g.maGiuong === hd.maGiuong ? { ...g, trangThai: 'Trống' as const } : g
    );
    setGiuongs(nextBeds);
    syncRoomOccupancyStatus(hd.maPhong, nextBeds);

    const sv = getStudentByMaSV(req.maSV);
    pushNotification({
      tieuDe: `Hoàn tất thanh lý hợp đồng & trả phòng ${hd.maPhong}`,
      noiDung: `Thủ tục trả phòng ${hd.maPhong} đã hoàn tất. ${netSettlement >= 0 ? `Số tiền cọc hoàn lại: ${formatVND(netSettlement)}.` : `Số tiền cần nộp bổ sung sau khấu trừ cọc: ${formatVND(Math.abs(netSettlement))}.`}`,
      loai: 'Thường',
      kenhGui: ['In-app', 'Email'],
      doiTuongNhanLabel: `${req.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [req.maSV],
    });

    appendLog(
      'Hoàn tất trả phòng & thanh lý HĐ',
      `${hd.maHopDong} (${req.maSV})`,
      `Giải phóng giường ${hd.maGiuong}. Xử lý cọc: ${xuLyTienCoc}.`
    );
    return {
      success: true,
      message: `Đã hoàn tất trả phòng, thanh lý hợp đồng ${hd.maHopDong} và giải phóng giường ${hd.maGiuong}.`,
    };
  };

  // UC14
  const saveKhoanPhi = (kp: KhoanPhi, isNew: boolean): ActionResult => {
    if (!kp.maKhoanPhi.trim() || !kp.tenKhoanPhi.trim() || kp.donGia < 0) {
      return { success: false, message: 'Vui lòng nhập đầy đủ thông tin khoản phí hợp lệ.' };
    }
    if (isNew) {
      if (khoanPhis.some((k) => k.maKhoanPhi === kp.maKhoanPhi.trim())) {
        return { success: false, message: 'Mã khoản phí đã tồn tại.' };
      }
      setKhoanPhis((prev) => [...prev, kp]);
    } else {
      setKhoanPhis((prev) =>
        prev.map((k) => (k.maKhoanPhi === kp.maKhoanPhi ? kp : k))
      );
    }
    return { success: true, message: `Đã lưu khoản phí ${kp.tenKhoanPhi}.` };
  };

  const toggleKhoanPhi = (maKhoanPhi: string): ActionResult => {
    setKhoanPhis((prev) =>
      prev.map((k) =>
        k.maKhoanPhi === maKhoanPhi
          ? { ...k, trangThai: k.trangThai === 'Áp dụng' ? 'Ngừng' : 'Áp dụng' }
          : k
      )
    );
    return { success: true, message: 'Đã cập nhật trạng thái áp dụng khoản phí.' };
  };

  const generateMonthlyRoomBills = (params: {
    maPhong: string;
    thangNam: string;
    hocKy: string;
    chiSoDienMoi: number;
    chiSoNuocMoi: number;
    hanNop: string;
  }): ActionResult<{ count: number }> => {
    const room = phongs.find((p) => p.maPhong === params.maPhong);
    if (!room) return { success: false, message: 'Không tìm thấy phòng.' };
    if (params.chiSoDienMoi < room.chiSoDienCu || params.chiSoNuocMoi < room.chiSoNuocCu) {
      return {
        success: false,
        message: 'Chỉ số điện/nước mới không được nhỏ hơn chỉ số cũ.',
      };
    }

    const activeContracts = hopDongs.filter(
      (h) => h.maPhong === params.maPhong && h.trangThai === 'Hiệu lực'
    );
    if (activeContracts.length === 0) {
      return {
        success: false,
        message: `Phòng ${params.maPhong} hiện không có sinh viên nào có hợp đồng Hiệu lực để lập hóa đơn.`,
      };
    }

    const kwhUsed = params.chiSoDienMoi - room.chiSoDienCu;
    const m3Used = params.chiSoNuocMoi - room.chiSoNuocCu;
    const dienRate = khoanPhis.find((k) => k.maKhoanPhi === 'KP-DIEN')?.donGia ?? 3000;
    const nuocRate = khoanPhis.find((k) => k.maKhoanPhi === 'KP-NUOC')?.donGia ?? 12000;

    const totalElecCost = kwhUsed * dienRate;
    const totalWaterCost = m3Used * nuocRate;
    const count = activeContracts.length;
    const elecPerSV = Math.round(totalElecCost / count);
    const waterPerSV = Math.round(totalWaterCost / count);

    const createdBills: HoaDon[] = activeContracts.map((hd, idx) => {
      const chiTiet = [
        {
          maKhoanPhi: 'KP-DIEN',
          tenKhoanPhi: `Tiền điện phòng ${room.maPhong} (${kwhUsed} kWh ÷ ${count} SV)`,
          soLuong: Number((kwhUsed / count).toFixed(1)),
          donGia: dienRate,
          thanhTien: elecPerSV,
        },
        {
          maKhoanPhi: 'KP-NUOC',
          tenKhoanPhi: `Tiền nước phòng ${room.maPhong} (${m3Used} m³ ÷ ${count} SV)`,
          soLuong: Number((m3Used / count).toFixed(1)),
          donGia: nuocRate,
          thanhTien: waterPerSV,
        },
      ];
      return {
        maHoaDon: `HDN-${Date.now().toString().slice(-5)}-${idx + 1}`,
        maSV: hd.maSV,
        maHopDong: hd.maHopDong,
        maPhong: room.maPhong,
        loaiHoaDon: 'Định kỳ',
        hocKy: params.hocKy,
        thangNam: params.thangNam,
        chiTiet,
        tongTien: elecPerSV + waterPerSV,
        hanNop: params.hanNop,
        ngayTao: todayISO(),
        trangThai: 'Chưa thanh toán',
      };
    });

    setHoaDons((prev) => [...createdBills, ...prev]);
    setPhongs((prev) =>
      prev.map((p) =>
        p.maPhong === room.maPhong
          ? { ...p, chiSoDienCu: params.chiSoDienMoi, chiSoNuocCu: params.chiSoNuocMoi }
          : p
      )
    );

    pushNotification({
      tieuDe: `Thông báo hóa đơn phòng ${room.maPhong} tháng ${params.thangNam}`,
      noiDung: `Ban Quản lý đã phát hành hóa đơn định kỳ tháng ${params.thangNam} (tiền điện nước phòng được chia đều cho ${count} sinh viên đang ở). Hạn nộp: ${params.hanNop}.`,
      loai: 'Thường',
      kenhGui: ['In-app', 'Email', 'Zalo OA'],
      doiTuongNhanLabel: `Sinh viên phòng ${room.maPhong}`,
      danhSachMaSV: activeContracts.map((c) => c.maSV),
    });

    appendLog(
      'Lập hóa đơn định kỳ theo phòng',
      room.maPhong,
      `Tháng ${params.thangNam}, lập ${count} hóa đơn (điện ${kwhUsed} kWh, nước ${m3Used} m³ chia ${count} SV).`
    );
    return {
      success: true,
      data: { count },
      message: `Đã lập ${count} hóa đơn cho phòng ${room.maPhong} (điện nước chia đều ${count} SV).`,
    };
  };

  const createSupplementaryBill = (params: {
    maSV: string;
    tenKhoanPhi: string;
    soTien: number;
    hanNop: string;
    ghiChu?: string;
    maPhong?: string;
  }): ActionResult<HoaDon> => {
    if (!params.maSV || !params.tenKhoanPhi.trim() || params.soTien <= 0) {
      return { success: false, message: 'Vui lòng nhập đầy đủ sinh viên, nội dung và số tiền hợp lệ.' };
    }
    const hd = getActiveContractByMaSV(params.maSV);
    const bill: HoaDon = {
      maHoaDon: `HDN-PS-${Date.now().toString().slice(-5)}`,
      maSV: params.maSV,
      maHopDong: hd?.maHopDong || null,
      maPhong: params.maPhong || hd?.maPhong || null,
      loaiHoaDon: 'Phát sinh',
      hocKy: hd ? `${hd.hocKy} (${hd.namHoc})` : '2026-2027',
      chiTiet: [
        {
          maKhoanPhi: 'KP-DENBU',
          tenKhoanPhi: params.tenKhoanPhi.trim(),
          soLuong: 1,
          donGia: params.soTien,
          thanhTien: params.soTien,
          ghiChu: params.ghiChu,
        },
      ],
      tongTien: params.soTien,
      hanNop: params.hanNop || todayISO(),
      ngayTao: todayISO(),
      trangThai: 'Chưa thanh toán',
    };
    setHoaDons((prev) => [bill, ...prev]);
    const sv = getStudentByMaSV(params.maSV);
    pushNotification({
      tieuDe: `Thông báo khoản thu phát sinh (${bill.maHoaDon})`,
      noiDung: `Bạn có hóa đơn phát sinh mới: ${params.tenKhoanPhi.trim()} — Số tiền: ${formatVND(params.soTien)}.`,
      loai: 'Khẩn cấp',
      kenhGui: ['In-app', 'Email'],
      doiTuongNhanLabel: `${params.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [params.maSV],
    });
    appendLog('Ghi nhận phí phát sinh', `${bill.maHoaDon} (${params.maSV})`, `${params.tenKhoanPhi}: ${formatVND(params.soTien)}`);
    return { success: true, data: bill, message: `Đã lập hóa đơn phát sinh ${bill.maHoaDon}.` };
  };

  // Helper kích hoạt SV đang ở khi hóa đơn giữ phòng được xác nhận đã thu đủ tiền
  const activateConfirmedRoomReservations = (
    targets: HoaDon[],
    paidAt: string,
    phuongThuc: string,
    receiptCode: string
  ): DonDangKy[] => {
    const paidIds = new Set(targets.map((t) => t.maHoaDon));
    const confirmedDons = donDangKys.filter(
      (d) =>
        d.trangThai === 'Đã xếp phòng' &&
        d.maGiuong &&
        d.trangThaiXacNhanPhong !== 'Đã hủy do quá hạn' &&
        ((d.maHoaDonGiuPhong && paidIds.has(d.maHoaDonGiuPhong)) ||
          targets.some((t) => t.maDonDangKy === d.maDon))
    );

    if (confirmedDons.length === 0) return [];

    const confirmedDonIds = new Set(confirmedDons.map((d) => d.maDon));
    const confirmedBedIds = new Set(confirmedDons.map((d) => d.maGiuong!));
    const activationDate = todayISO();

    setDonDangKys((prev) =>
      prev.map((d) =>
        confirmedDonIds.has(d.maDon)
          ? {
              ...d,
              trangThai: 'Đã có hợp đồng',
              trangThaiXacNhanPhong: 'Đã xác nhận giữ phòng',
              ngayXacNhanGiuPhong: paidAt,
            }
          : d
      )
    );

    const nextBeds = giuongs.map((g) =>
      confirmedBedIds.has(g.maGiuong) && g.trangThai === 'Đã xếp chỗ'
        ? { ...g, trangThai: 'Đang ở' as const }
        : g
    );
    setGiuongs(nextBeds);
    const affectedRooms = new Set(
      nextBeds.filter((g) => confirmedBedIds.has(g.maGiuong)).map((g) => g.maPhong)
    );
    affectedRooms.forEach((rm) => syncRoomOccupancyStatus(rm, nextBeds));

    const newStayRecords: HopDong[] = [];
    confirmedDons.forEach((cd, idx) => {
      const alreadyActive = hopDongs.some(
        (h) => h.maSV === cd.maSV && h.trangThai === 'Hiệu lực'
      );
      if (alreadyActive) return;
      const bed = nextBeds.find((g) => g.maGiuong === cd.maGiuong);
      const room = bed ? phongs.find((p) => p.maPhong === bed.maPhong) : undefined;
      const dot = dotDangKys.find((x) => x.maDot === cd.maDot);
      newStayRecords.push({
        maHopDong: `LT${new Date().getFullYear()}-${Date.now().toString().slice(-4)}${idx}`,
        maSV: cd.maSV,
        maGiuong: cd.maGiuong!,
        maPhong: room?.maPhong || cd.maGiuong!.split('-').slice(0, 2).join('-'),
        hocKy: dot?.hocKy || 'Học kỳ I',
        namHoc: dot?.namHoc || '2026-2027',
        ngayBatDau: activationDate,
        ngayKetThuc: '2027-01-31',
        tienCoc: 0,
        donGia: room?.donGia || 450000,
        trangThai: 'Hiệu lực',
        ngayKy: activationDate,
      });
    });

    if (newStayRecords.length > 0) {
      setHopDongs((prev) => [...newStayRecords, ...prev]);
    }

    confirmedDons.forEach((cd) => {
      const sv = getStudentByMaSV(cd.maSV);
      pushNotification({
        tieuDe: `Xác nhận giữ phòng & Kích hoạt sinh viên đang ở (${cd.maGiuong})`,
        noiDung: `Hệ thống đã ghi nhận bạn hoàn thành thanh toán tiền phòng (Biên nhận ${receiptCode}). Bạn đã chính thức trở thành SINH VIÊN ĐANG Ở tại giường ${cd.maGiuong}. Thông báo đã gửi tới email ${sv?.email || cd.maSV}.`,
        loai: 'Thường',
        kenhGui: ['In-app', 'Email'],
        doiTuongNhanLabel: `${cd.maSV} - ${sv?.hoTen || ''}`,
        danhSachMaSV: [cd.maSV],
      });
      appendLog(
        'Thanh toán giữ phòng & Thành SV đang ở',
        `${cd.maDon} (${cd.maSV})`,
        `Chuyển giường ${cd.maGiuong} sang Đang ở qua ${phuongThuc} (${receiptCode}).`
      );
    });

    return confirmedDons;
  };

  // UC15 + Thanh toán qua cổng thanh toán mô phỏng / Ví điện tử / Thẻ ATM
  const payInvoices = (
    maHoaDons: string[],
    phuongThuc: string,
    maGiaoDich?: string
  ): ActionResult<{
    receiptCode: string;
    totalPaid: number;
    paidAt: string;
    transactionId: string;
  }> => {
    if (maHoaDons.length === 0) {
      return { success: false, message: 'Vui lòng chọn ít nhất một hóa đơn để thanh toán.' };
    }

    const normalizedTx = maGiaoDich?.trim();
    if (
      normalizedTx &&
      (processedTxRef.current.has(normalizedTx) ||
        hoaDons.some(
          (h) => h.maGiaoDich === normalizedTx && h.trangThai === 'Đã thanh toán'
        ))
    ) {
      return {
        success: false,
        message: `Giao dịch ${normalizedTx} đã được ghi nhận trước đó. Hệ thống từ chối ghi nhận thanh toán trùng.`,
      };
    }

    const targets = hoaDons.filter(
      (h) => maHoaDons.includes(h.maHoaDon) && h.trangThai === 'Chưa thanh toán'
    );
    if (targets.length === 0) {
      return {
        success: false,
        message: 'Các hóa đơn đã chọn đã được thanh toán trước đó hoặc không còn ở trạng thái Chưa thanh toán.',
      };
    }

    const totalPaid = targets.reduce((sum, h) => sum + h.tongTien, 0);
    const receiptCode = `BN-${Date.now().toString().slice(-6)}`;
    const transactionId = normalizedTx || receiptCode;
    const paidAt = nowString();

    if (normalizedTx) {
      processedTxRef.current.add(normalizedTx);
    }

    setHoaDons((prev) =>
      prev.map((h) =>
        targets.some((t) => t.maHoaDon === h.maHoaDon) && h.trangThai === 'Chưa thanh toán'
          ? {
              ...h,
              trangThai: 'Đã thanh toán',
              ngayThanhToan: paidAt,
              phuongThuc,
              soBienNhan: receiptCode,
              maGiaoDich: transactionId,
              lyDoTuChoiDoiSoat: null,
            }
          : h
      )
    );

    const confirmedDons = activateConfirmedRoomReservations(
      targets,
      paidAt,
      phuongThuc,
      receiptCode
    );

    const maSV = targets[0]?.maSV;
    if (maSV) {
      const sv = getStudentByMaSV(maSV);
      pushNotification({
        tieuDe: `Biên nhận thanh toán thành công (${receiptCode})`,
        noiDung: `Bạn đã thanh toán thành công ${targets.length} hóa đơn qua ${phuongThuc} với tổng số tiền ${formatVND(totalPaid)}. Mã giao dịch: ${transactionId} · Mã biên nhận: ${receiptCode}.`,
        loai: 'Thường',
        kenhGui: ['In-app', 'Email'],
        doiTuongNhanLabel: `${maSV} - ${sv?.hoTen || ''}`,
        danhSachMaSV: [maSV],
      });
      appendLog(
        'Thanh toán hóa đơn KTX',
        `${maSV} (${receiptCode})`,
        `${targets.length} hóa đơn - ${formatVND(totalPaid)} (${phuongThuc} · Mã GD: ${transactionId})`
      );
    }

    return {
      success: true,
      data: { receiptCode, totalPaid, paidAt, transactionId },
      message:
        confirmedDons.length > 0
          ? `Thanh toán thành công ${formatVND(totalPaid)} (${receiptCode})! Bạn đã chính thức trở thành SINH VIÊN ĐANG Ở tại giường ${confirmedDons.map((d) => d.maGiuong).join(', ')}.`
          : `Thanh toán thành công ${formatVND(totalPaid)}! Biên nhận ${receiptCode} đã được lưu.`,
    };
  };

  // Gửi minh chứng chuyển khoản ngân hàng để Kế toán KTX đối soát
  const submitTransferProof = (params: {
    maHoaDons: string[];
    phuongThuc: string;
    maGiaoDich: string;
    anhChuyenKhoan: TepDinhKem;
  }): ActionResult => {
    if (params.maHoaDons.length === 0) {
      return { success: false, message: 'Vui lòng chọn ít nhất một hóa đơn cần gửi đối soát.' };
    }
    const cleanRef = params.maGiaoDich.trim().toUpperCase();
    if (cleanRef.length < 4) {
      return {
        success: false,
        message: 'Vui lòng nhập Mã giao dịch ngân hàng hợp lệ (tối thiểu 4 ký tự) từ biên lai chuyển khoản.',
      };
    }
    if (!params.anhChuyenKhoan || !params.anhChuyenKhoan.tenFile) {
      return {
        success: false,
        message: 'Vui lòng đính kèm ảnh chụp màn hình hoặc biên lai chuyển khoản để Ban Quản lý đối soát.',
      };
    }

    const targets = hoaDons.filter(
      (h) => params.maHoaDons.includes(h.maHoaDon) && h.trangThai === 'Chưa thanh toán'
    );
    if (targets.length === 0) {
      return {
        success: false,
        message: 'Các hóa đơn đã chọn không còn ở trạng thái Chưa thanh toán.',
      };
    }

    const submittedAt = nowString();
    const totalAmount = targets.reduce((sum, h) => sum + h.tongTien, 0);

    setHoaDons((prev) =>
      prev.map((h) =>
        targets.some((t) => t.maHoaDon === h.maHoaDon)
          ? {
              ...h,
              trangThai: 'Chờ đối soát',
              phuongThuc: params.phuongThuc,
              maGiaoDich: cleanRef,
              anhChuyenKhoan: params.anhChuyenKhoan,
              ngayGuiDoiSoat: submittedAt,
              lyDoTuChoiDoiSoat: null,
            }
          : h
      )
    );

    const maSV = targets[0]?.maSV;
    if (maSV) {
      const sv = getStudentByMaSV(maSV);
      pushNotification({
        tieuDe: `Đã tiếp nhận chứng từ chuyển khoản (${cleanRef}) — Chờ đối soát`,
        noiDung: `Hệ thống đã ghi nhận ảnh biên lai và mã giao dịch ${cleanRef} cho ${targets.length} hóa đơn (tổng ${formatVND(totalAmount)}). Hóa đơn đang ở trạng thái "Chờ đối soát" để Bộ phận Kế toán KTX kiểm tra sao kê ngân hàng và xác nhận.`,
        loai: 'Thường',
        kenhGui: ['In-app', 'Email'],
        doiTuongNhanLabel: `${maSV} - ${sv?.hoTen || ''}`,
        danhSachMaSV: [maSV],
      });
      appendLog(
        'Gửi chứng từ chuyển khoản KTX',
        `${maSV} (${cleanRef})`,
        `${targets.length} hóa đơn - ${formatVND(totalAmount)}`
      );
    }

    return {
      success: true,
      message: `Đã gửi chứng từ chuyển khoản (Mã GD: ${cleanRef}) cho ${targets.length} hóa đơn. Trạng thái đã chuyển sang "Chờ đối soát" để Kế toán KTX kiểm tra và xác nhận.`,
    };
  };

  // Đăng ký nộp tiền trực tiếp tại quầy Kế toán KTX (chờ Kế toán xác nhận thu tiền & xuất biên nhận)
  const submitDirectCounterPayment = (params: {
    maHoaDons: string[];
    ghiChu?: string;
  }): ActionResult<{ counterRef: string }> => {
    if (params.maHoaDons.length === 0) {
      return { success: false, message: 'Vui lòng chọn ít nhất một hóa đơn cần nộp trực tiếp tại KTX.' };
    }
    const targets = hoaDons.filter(
      (h) => params.maHoaDons.includes(h.maHoaDon) && h.trangThai === 'Chưa thanh toán'
    );
    if (targets.length === 0) {
      return {
        success: false,
        message: 'Các hóa đơn đã chọn không còn ở trạng thái Chưa thanh toán.',
      };
    }

    const counterRef = `QUAY-${Date.now().toString().slice(-6)}`;
    const submittedAt = nowString();
    const totalAmount = targets.reduce((sum, h) => sum + h.tongTien, 0);
    const methodLabel = params.ghiChu?.trim()
      ? `Thanh toán trực tiếp tại KTX (${params.ghiChu.trim()})`
      : 'Thanh toán trực tiếp tại KTX';

    setHoaDons((prev) =>
      prev.map((h) =>
        targets.some((t) => t.maHoaDon === h.maHoaDon)
          ? {
              ...h,
              trangThai: 'Chờ đối soát',
              phuongThuc: methodLabel,
              maGiaoDich: counterRef,
              anhChuyenKhoan: null,
              ngayGuiDoiSoat: submittedAt,
              lyDoTuChoiDoiSoat: null,
            }
          : h
      )
    );

    const maSV = targets[0]?.maSV;
    if (maSV) {
      const sv = getStudentByMaSV(maSV);
      pushNotification({
        tieuDe: `Đăng ký nộp tiền trực tiếp tại KTX (${counterRef}) — Chờ xác nhận`,
        noiDung: `Hệ thống đã ghi nhận yêu cầu nộp tiền trực tiếp tại quầy Kế toán KTX cho ${targets.length} hóa đơn (tổng ${formatVND(totalAmount)}), mã phiếu quầy: ${counterRef}. Vui lòng đến Phòng Tài chính – Kế toán KTX để nộp tiền và nhận biên nhận điện tử.`,
        loai: 'Thường',
        kenhGui: ['In-app', 'Email'],
        doiTuongNhanLabel: `${maSV} - ${sv?.hoTen || ''}`,
        danhSachMaSV: [maSV],
      });
      appendLog(
        'Đăng ký nộp trực tiếp tại KTX',
        `${maSV} (${counterRef})`,
        `${targets.length} hóa đơn - ${formatVND(totalAmount)}`
      );
    }

    return {
      success: true,
      data: { counterRef },
      message: `Đã ghi nhận mã phiếu nộp trực tiếp tại KTX: ${counterRef}. Vui lòng nộp ${formatVND(totalAmount)} tại Phòng Kế toán KTX để Kế toán xác nhận thu tiền và xuất biên nhận.`,
    };
  };

  // Quản lý KTX đối soát chứng từ chuyển khoản hoặc xác nhận thu trực tiếp tại quầy
  const verifyTransferPayment = (
    maHoaDon: string,
    decision: 'Đã thanh toán' | 'Từ chối',
    lyDoTuChoi?: string
  ): ActionResult => {
    const bill = hoaDons.find((h) => h.maHoaDon === maHoaDon);
    if (!bill) {
      return { success: false, message: 'Không tìm thấy hóa đơn cần đối soát.' };
    }
    if (bill.trangThai !== 'Chờ đối soát') {
      return {
        success: false,
        message: 'Hóa đơn này không ở trạng thái Chờ đối soát.',
      };
    }

    const sv = getStudentByMaSV(bill.maSV);
    const isDirectCounter = Boolean(
      bill.phuongThuc?.includes('Thanh toán trực tiếp tại KTX')
    );

    if (decision === 'Từ chối') {
      const reason = (lyDoTuChoi || '').trim();
      if (!reason) {
        return {
          success: false,
          message: 'Vui lòng nhập rõ lý do từ chối để sinh viên kiểm tra và nộp lại.',
        };
      }
      setHoaDons((prev) =>
        prev.map((h) =>
          h.maHoaDon === maHoaDon
            ? {
                ...h,
                trangThai: 'Chưa thanh toán',
                ngayGuiDoiSoat: null,
                lyDoTuChoiDoiSoat: reason,
              }
            : h
        )
      );
      pushNotification({
        tieuDe: isDirectCounter
          ? `Hủy phiếu hẹn nộp tiền tại quầy (${maHoaDon})`
          : `Từ chối đối soát chuyển khoản hóa đơn ${maHoaDon}`,
        noiDung: isDirectCounter
          ? `Phiếu nộp trực tiếp ${bill.maGiaoDich || ''} cho hóa đơn ${maHoaDon} chưa được hoàn tất tại quầy KTX. Lý do: ${reason}. Vui lòng thực hiện thanh toán lại.`
          : `Kế toán KTX chưa ghi nhận giao dịch hợp lệ cho hóa đơn ${maHoaDon} (Mã GD khai báo: ${bill.maGiaoDich || '—'}). Lý do: ${reason}. Vui lòng kiểm tra lại và thực hiện thanh toán lại.`,
        loai: 'Khẩn cấp',
        kenhGui: ['In-app', 'Email'],
        doiTuongNhanLabel: `${bill.maSV} - ${sv?.hoTen || ''}`,
        danhSachMaSV: [bill.maSV],
      });
      appendLog(
        isDirectCounter ? 'Hủy phiếu hẹn nộp tại KTX' : 'Từ chối đối soát chuyển khoản',
        `${maHoaDon} (${bill.maSV})`,
        reason
      );
      return {
        success: true,
        message: `Đã từ chối xác nhận hóa đơn ${maHoaDon} và trả về trạng thái "Chưa thanh toán".`,
      };
    }

    // Xác nhận đã nhận tiền
    const receiptCode = `BN-${Date.now().toString().slice(-6)}`;
    const paidAt = nowString();

    setHoaDons((prev) =>
      prev.map((h) =>
        h.maHoaDon === maHoaDon
          ? {
              ...h,
              trangThai: 'Đã thanh toán',
              ngayThanhToan: paidAt,
              soBienNhan: receiptCode,
              lyDoTuChoiDoiSoat: null,
            }
          : h
      )
    );

    const confirmedDons = activateConfirmedRoomReservations(
      [bill],
      paidAt,
      bill.phuongThuc || 'Quét mã QR (VietQR)',
      receiptCode
    );

    pushNotification({
      tieuDe: `Xác nhận đã nhận tiền hóa đơn ${maHoaDon} (${receiptCode})`,
      noiDung: isDirectCounter
        ? `Kế toán KTX đã xác nhận thu trực tiếp ${formatVND(bill.tongTien)} cho hóa đơn ${maHoaDon} (Phiếu ${bill.maGiaoDich || '—'}). Biên nhận điện tử: ${receiptCode}.`
        : `Kế toán KTX đã đối soát thành công giao dịch ${bill.maGiaoDich || ''} (${formatVND(bill.tongTien)}) cho hóa đơn ${maHoaDon}. Biên nhận điện tử: ${receiptCode}.`,
      loai: 'Thường',
      kenhGui: ['In-app', 'Email'],
      doiTuongNhanLabel: `${bill.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [bill.maSV],
    });
    appendLog(
      isDirectCounter ? 'Xác nhận thu trực tiếp tại KTX' : 'Xác nhận đối soát chuyển khoản',
      `${maHoaDon} (${bill.maSV})`,
      `Mã GD/Phiếu: ${bill.maGiaoDich || '—'} · Biên nhận: ${receiptCode} · ${formatVND(bill.tongTien)}`
    );

    return {
      success: true,
      message:
        confirmedDons.length > 0
          ? `Đã xác nhận thu ${formatVND(bill.tongTien)} (${receiptCode}) và chuyển ${sv?.hoTen || bill.maSV} thành SINH VIÊN ĐANG Ở!`
          : `Đã xác nhận đã nhận tiền hóa đơn ${maHoaDon} (${receiptCode}).`,
    };
  };

  // Hoàn tác xác nhận nộp tiền về trạng thái Chưa thanh toán
  const revertInvoicePayment = (maHoaDon: string, reason?: string): ActionResult => {
    const bill = hoaDons.find((h) => h.maHoaDon === maHoaDon);
    if (!bill) {
      return { success: false, message: 'Không tìm thấy hóa đơn cần hoàn tác.' };
    }
    if (bill.trangThai !== 'Đã thanh toán' && bill.trangThai !== 'Chờ đối soát') {
      return {
        success: false,
        message: 'Chỉ có thể hoàn tác hóa đơn đang ở trạng thái Đã thanh toán hoặc Chờ đối soát.',
      };
    }

    if (bill.maGiaoDich) {
      processedTxRef.current.delete(bill.maGiaoDich);
    }

    setHoaDons((prev) =>
      prev.map((h) =>
        h.maHoaDon === maHoaDon
          ? {
              ...h,
              trangThai: 'Chưa thanh toán',
              ngayThanhToan: null,
              phuongThuc: undefined,
              soBienNhan: undefined,
              maGiaoDich: null,
              anhChuyenKhoan: null,
              ngayGuiDoiSoat: null,
              lyDoTuChoiDoiSoat: null,
            }
          : h
      )
    );

    const linkedDons = donDangKys.filter(
      (d) =>
        (d.trangThai === 'Đã có hợp đồng' ||
          d.trangThaiXacNhanPhong === 'Đã xác nhận giữ phòng') &&
        (d.maHoaDonGiuPhong === maHoaDon || d.maDon === bill.maDonDangKy)
    );

    if (linkedDons.length > 0) {
      const donIds = new Set(linkedDons.map((d) => d.maDon));
      const bedIds = new Set(
        linkedDons.map((d) => d.maGiuong).filter((g): g is string => Boolean(g))
      );
      const pairs = new Set(linkedDons.map((d) => `${d.maSV}|${d.maGiuong || ''}`));

      setDonDangKys((prev) =>
        prev.map((d) =>
          donIds.has(d.maDon)
            ? {
                ...d,
                trangThai: 'Đã xếp phòng',
                trangThaiXacNhanPhong: 'Chờ thanh toán giữ phòng',
                ngayXacNhanGiuPhong: null,
              }
            : d
        )
      );

      const nextBeds = giuongs.map((g) =>
        bedIds.has(g.maGiuong) && g.trangThai === 'Đang ở'
          ? { ...g, trangThai: 'Đã xếp chỗ' as const }
          : g
      );
      setGiuongs(nextBeds);
      const affectedRooms = new Set(
        nextBeds.filter((g) => bedIds.has(g.maGiuong)).map((g) => g.maPhong)
      );
      affectedRooms.forEach((rm) => syncRoomOccupancyStatus(rm, nextBeds));

      setHopDongs((prev) =>
        prev.filter((c) => !(c.maHopDong.startsWith('LT') && pairs.has(`${c.maSV}|${c.maGiuong}`)))
      );
    }

    const sv = getStudentByMaSV(bill.maSV);
    const note = reason?.trim() || 'Hoàn tác trạng thái xác nhận nộp tiền về Chưa thanh toán';
    pushNotification({
      tieuDe: `Hoàn tác xác nhận thanh toán hóa đơn ${maHoaDon}`,
      noiDung: `Hóa đơn ${maHoaDon} (${formatVND(bill.tongTien)}) đã được đưa về trạng thái "Chưa thanh toán" (${note}).`,
      loai: 'Thường',
      kenhGui: ['In-app'],
      doiTuongNhanLabel: `${bill.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [bill.maSV],
    });
    appendLog('Hoàn tác xác nhận nộp tiền', `${maHoaDon} (${bill.maSV})`, note);

    return {
      success: true,
      message:
        linkedDons.length > 0
          ? `Đã hoàn tác hóa đơn ${maHoaDon} về "Chưa thanh toán" và đưa hồ sơ giữ phòng quay lại trạng thái chờ thanh toán.`
          : `Đã hoàn tác hóa đơn ${maHoaDon} về trạng thái "Chưa thanh toán".`,
    };
  };

  // UC16 & UC17
  const submitRepairTicket = (params: {
    maSV: string;
    maPhong: string;
    loaiSuCo: string;
    moTa: string;
    anhMinhChung?: TepDinhKem | null;
  }): ActionResult => {
    const activeHD = getActiveContractByMaSV(params.maSV);
    if (!activeHD) {
      return {
        success: false,
        message: 'Chỉ sinh viên đang có hợp đồng KTX Hiệu lực mới được gửi yêu cầu sửa chữa.',
      };
    }
    if (!params.loaiSuCo || !params.moTa.trim()) {
      return { success: false, message: 'Vui lòng chọn loại sự cố và nhập mô tả chi tiết.' };
    }
    const ticket: PhieuSuaChua = {
      maPhieu: `SC-${Date.now().toString().slice(-6)}`,
      maSV: params.maSV,
      maPhong: params.maPhong || activeHD.maPhong,
      loaiSuCo: params.loaiSuCo,
      moTa: params.moTa.trim(),
      anhMinhChung: params.anhMinhChung || null,
      ngayGui: nowString(),
      trangThai: 'Chờ xử lý',
      lichSuTrangThai: [
        { thoiGian: nowString(), trangThai: 'Chờ xử lý', ghiChu: 'Sinh viên gửi yêu cầu sửa chữa.' },
      ],
    };
    setPhieuSuaChuas((prev) => [ticket, ...prev]);
    appendLog('Gửi yêu cầu sửa chữa', `${ticket.maPhieu} (${ticket.maPhong})`, params.loaiSuCo);
    return {
      success: true,
      message: `Đã gửi phiếu sửa chữa ${ticket.maPhieu} cho phòng ${ticket.maPhong}.`,
    };
  };

  const reportRepairNotSatisfied = (maPhieu: string, lyDo: string): ActionResult => {
    if (!lyDo.trim()) {
      return { success: false, message: 'Vui lòng mô tả tình trạng chưa đạt để kỹ thuật kiểm tra lại.' };
    }
    setPhieuSuaChuas((prev) =>
      prev.map((p) =>
        p.maPhieu === maPhieu
          ? {
              ...p,
              trangThai: 'Đang xử lý',
              lichSuTrangThai: [
                ...p.lichSuTrangThai,
                {
                  thoiGian: nowString(),
                  trangThai: 'Đang xử lý',
                  ghiChu: `Sinh viên báo sửa chưa đạt: ${lyDo.trim()}`,
                },
              ],
            }
          : p
      )
    );
    appendLog('Mở lại phiếu sửa chữa', maPhieu, `SV báo sửa chưa đạt: ${lyDo.trim()}`);
    return { success: true, message: `Đã mở lại phiếu ${maPhieu} để bộ phận kỹ thuật xử lý lại.` };
  };

  const updateRepairTicketStatus = (
    maPhieu: string,
    payload: {
      trangThai: TrangThaiPhieuSuaChua;
      nhanVienKyThuat?: string;
      ngayHenDuKien?: string;
      lyDoChoVatTu?: string;
      ketQuaXuLy?: string;
      lyDoTuChoi?: string;
      denBuSoTien?: number;
      denBuNoiDung?: string;
    }
  ): ActionResult => {
    const ticket = phieuSuaChuas.find((p) => p.maPhieu === maPhieu);
    if (!ticket) return { success: false, message: 'Không tìm thấy phiếu sửa chữa.' };

    if (payload.trangThai === 'Đang xử lý' && (!payload.nhanVienKyThuat?.trim() || !payload.ngayHenDuKien)) {
      return { success: false, message: 'Vui lòng nhập người phụ trách kỹ thuật và ngày hẹn dự kiến.' };
    }
    if (payload.trangThai === 'Chờ vật tư' && !payload.lyDoChoVatTu?.trim()) {
      return { success: false, message: 'Vui lòng nhập lý do chờ vật tư.' };
    }
    if (payload.trangThai === 'Từ chối' && !payload.lyDoTuChoi?.trim()) {
      return { success: false, message: 'Vui lòng nhập lý do từ chối yêu cầu.' };
    }

    let createdBillId: string | null = ticket.maHoaDon || null;
    if (
      payload.trangThai === 'Đã xử lý' &&
      payload.denBuSoTien &&
      payload.denBuSoTien > 0
    ) {
      const billRes = createSupplementaryBill({
        maSV: ticket.maSV,
        tenKhoanPhi: payload.denBuNoiDung?.trim() || `Đền bù sửa chữa tài sản (${ticket.maPhieu})`,
        soTien: payload.denBuSoTien,
        hanNop: todayISO(),
        maPhong: ticket.maPhong,
      });
      if (billRes.success && billRes.data) {
        createdBillId = billRes.data.maHoaDon;
      }
    }

    const noteMap: Record<TrangThaiPhieuSuaChua, string> = {
      'Chờ xử lý': 'Chờ xử lý',
      'Đã tiếp nhận': 'Ban Quản lý đã tiếp nhận phiếu sửa chữa.',
      'Đang xử lý': `Phân công ${payload.nhanVienKyThuat || ''}, hẹn ngày ${payload.ngayHenDuKien || ''}.`,
      'Chờ vật tư': `Tạm hoãn chờ vật tư: ${payload.lyDoChoVatTu || ''}. Hẹn lại: ${payload.ngayHenDuKien || ''}`,
      'Đã xử lý': `Hoàn tất xử lý: ${payload.ketQuaXuLy || 'Đã khắc phục sự cố.'}`,
      'Từ chối': `Từ chối yêu cầu: ${payload.lyDoTuChoi || ''}`,
    };

    setPhieuSuaChuas((prev) =>
      prev.map((p) =>
        p.maPhieu === maPhieu
          ? {
              ...p,
              trangThai: payload.trangThai,
              nhanVienKyThuat: payload.nhanVienKyThuat ?? p.nhanVienKyThuat,
              ngayHenDuKien: payload.ngayHenDuKien ?? p.ngayHenDuKien,
              lyDoChoVatTu: payload.lyDoChoVatTu ?? p.lyDoChoVatTu,
              ketQuaXuLy: payload.ketQuaXuLy ?? p.ketQuaXuLy,
              lyDoTuChoi: payload.lyDoTuChoi ?? p.lyDoTuChoi,
              maHoaDon: createdBillId,
              lichSuTrangThai: [
                ...p.lichSuTrangThai,
                {
                  thoiGian: nowString(),
                  trangThai: payload.trangThai,
                  ghiChu: noteMap[payload.trangThai],
                },
              ],
            }
          : p
      )
    );

    const sv = getStudentByMaSV(ticket.maSV);
    pushNotification({
      tieuDe: `Cập nhật phiếu sửa chữa ${maPhieu} (${ticket.maPhong})`,
      noiDung: `Trạng thái mới: ${payload.trangThai}. ${noteMap[payload.trangThai]}`,
      loai: payload.trangThai === 'Từ chối' ? 'Khẩn cấp' : 'Thường',
      kenhGui: ['In-app', 'Email'],
      doiTuongNhanLabel: `${ticket.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [ticket.maSV],
    });

    appendLog('Cập nhật phiếu sửa chữa', maPhieu, `Trạng thái: ${payload.trangThai}`);
    return { success: true, message: `Đã cập nhật phiếu ${maPhieu} sang trạng thái ${payload.trangThai}.` };
  };

  // UC18
  const recordViolation = (params: {
    maSV: string;
    loaiViPham: string;
    thoiGian: string;
    moTa: string;
    hinhThucXuLy: HinhThucXuLyViPham;
    soTienPhat?: number;
  }): ActionResult<BienBanViPham> => {
    if (!params.maSV || !params.loaiViPham.trim() || !params.moTa.trim()) {
      return { success: false, message: 'Vui lòng nhập đầy đủ sinh viên, lỗi vi phạm và mô tả.' };
    }
    if (params.hinhThucXuLy === 'Phạt tiền' && (!params.soTienPhat || params.soTienPhat <= 0)) {
      return { success: false, message: 'Vui lòng nhập số tiền phạt hợp lệ (> 0).' };
    }

    const activeHD = getActiveContractByMaSV(params.maSV);
    let maHoaDon: string | null = null;

    if (params.hinhThucXuLy === 'Phạt tiền' && params.soTienPhat) {
      const billRes = createSupplementaryBill({
        maSV: params.maSV,
        tenKhoanPhi: `Phạt vi phạm nội quy: ${params.loaiViPham}`,
        soTien: params.soTienPhat,
        hanNop: todayISO(),
        maPhong: activeHD?.maPhong,
      });
      if (billRes.success && billRes.data) {
        maHoaDon = billRes.data.maHoaDon;
      }
    }

    if (params.hinhThucXuLy === 'Buộc rời KTX' && activeHD) {
      setHopDongs((prev) =>
        prev.map((h) =>
          h.maHopDong === activeHD.maHopDong ? { ...h, trangThai: 'Hết hạn' } : h
        )
      );
      const forcedCheckout: DonTraPhong = {
        maDonTra: `TP-VP-${Date.now().toString().slice(-5)}`,
        maHopDong: activeHD.maHopDong,
        maSV: params.maSV,
        loaiTra: 'Buộc rời KTX',
        ngayDuKienTra: todayISO(),
        lyDo: `Buộc rời KTX theo biên bản vi phạm: ${params.loaiViPham}`,
        trangThai: 'Chờ kiểm tra',
      };
      setDonTraPhongs((prev) => [forcedCheckout, ...prev]);
    }

    const bb: BienBanViPham = {
      maBienBan: `BB-${Date.now().toString().slice(-6)}`,
      maSV: params.maSV,
      maPhong: activeHD?.maPhong || null,
      maHoaDon,
      maHopDong: activeHD?.maHopDong || null,
      loaiViPham: params.loaiViPham.trim(),
      thoiGian: params.thoiGian || nowString(),
      moTa: params.moTa.trim(),
      hinhThucXuLy: params.hinhThucXuLy,
      soTienPhat: params.hinhThucXuLy === 'Phạt tiền' ? params.soTienPhat : undefined,
      trangThai: 'Đã lập',
    };
    setBienBans((prev) => [bb, ...prev]);

    const sv = getStudentByMaSV(params.maSV);
    pushNotification({
      tieuDe: `Biên bản vi phạm nội quy KTX (${bb.maBienBan})`,
      noiDung: `Bạn bị lập biên bản vi phạm "${bb.loaiViPham}". Hình thức xử lý: ${bb.hinhThucXuLy}${bb.soTienPhat ? ` (${formatVND(bb.soTienPhat)})` : ''}. Bạn có thể gửi phản hồi trên Cổng Sinh viên nếu cần xem xét lại.`,
      loai: 'Khẩn cấp',
      kenhGui: ['In-app', 'Email', 'Zalo OA'],
      doiTuongNhanLabel: `${params.maSV} - ${sv?.hoTen || ''}`,
      danhSachMaSV: [params.maSV],
    });

    appendLog('Lập biên bản vi phạm', `${bb.maBienBan} (${params.maSV})`, `${params.hinhThucXuLy}: ${params.loaiViPham}`);
    return {
      success: true,
      data: bb,
      message: `Đã lập biên bản ${bb.maBienBan} (${params.hinhThucXuLy}) và gửi thông báo tới sinh viên.`,
    };
  };

  const submitViolationAppeal = (maBienBan: string, phanHoiSV: string): ActionResult => {
    if (!phanHoiSV.trim()) {
      return { success: false, message: 'Vui lòng nhập nội dung phản hồi / giải trình.' };
    }
    setBienBans((prev) =>
      prev.map((b) =>
        b.maBienBan === maBienBan
          ? {
              ...b,
              phanHoiSV: phanHoiSV.trim(),
              ngayPhanHoi: nowString(),
              trangThai: 'Đã phản hồi',
            }
          : b
      )
    );
    appendLog('Sinh viên phản hồi vi phạm', maBienBan, phanHoiSV.trim());
    return { success: true, message: 'Đã gửi phản hồi xem xét lại tới Ban Quản lý KTX.' };
  };

  const reviewViolationAppeal = (
    maBienBan: string,
    ketQuaXemXetLai: string,
    hinhThucMoi?: HinhThucXuLyViPham
  ): ActionResult => {
    if (!ketQuaXemXetLai.trim()) {
      return { success: false, message: 'Vui lòng nhập kết luận xử lý phản hồi.' };
    }
    setBienBans((prev) =>
      prev.map((b) =>
        b.maBienBan === maBienBan
          ? {
              ...b,
              ketQuaXemXetLai: ketQuaXemXetLai.trim(),
              hinhThucXuLy: hinhThucMoi || b.hinhThucXuLy,
              trangThai: 'Đã quyết định',
            }
          : b
      )
    );
    appendLog('Xử lý phản hồi vi phạm', maBienBan, ketQuaXemXetLai.trim());
    return { success: true, message: `Đã cập nhật quyết định cuối cùng cho biên bản ${maBienBan}.` };
  };

  // UC19
  const sendNotification = (params: {
    tieuDe: string;
    noiDung: string;
    loai: LoaiThongBao;
    kenhGui: KenhThongBao[];
    doiTuongNhanLabel: string;
    danhSachMaSV: string[];
  }): ActionResult => {
    if (!params.tieuDe.trim() || !params.noiDung.trim()) {
      return { success: false, message: 'Vui lòng nhập Tiêu đề và Nội dung thông báo.' };
    }
    if (params.kenhGui.length === 0) {
      return { success: false, message: 'Vui lòng chọn ít nhất một kênh gửi thông báo.' };
    }
    pushNotification(params);
    appendLog('Gửi thông báo', params.doiTuongNhanLabel, `${params.tieuDe} [${params.kenhGui.join(', ')}]`);
    return {
      success: true,
      message: `Đã gửi thông báo "${params.tieuDe}" qua ${params.kenhGui.join(', ')}.`,
    };
  };

  const markNotificationRead = (maThongBao: string, maSV: string) => {
    setThongBaos((prev) =>
      prev.map((t) =>
        t.maThongBao === maThongBao && !t.daDocByMaSV.includes(maSV)
          ? { ...t, daDocByMaSV: [...t.daDocByMaSV, maSV] }
          : t
      )
    );
  };

  const updateAutoReminderConfig = (id: string, patch: Partial<CauHinhNhacTuDong>) => {
    setCauHinhNhacs((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const runAutoRemindersNow = (): ActionResult<{ sentCount: number }> => {
    let sentCount = 0;
    const unpaidKeepRoomBills = hoaDons.filter(
      (h) => h.loaiHoaDon === 'Giữ phòng' && h.trangThai === 'Chưa thanh toán'
    );
    const unpaidOtherSVs = Array.from(
      new Set(
        hoaDons
          .filter(
            (h) => h.loaiHoaDon !== 'Giữ phòng' && h.trangThai === 'Chưa thanh toán'
          )
          .map((h) => h.maSV)
      )
    );
    const cfgDebt = cauHinhNhacs.find((c) => c.id === 'CFG-3');
    if (cfgDebt?.kichHoat && unpaidKeepRoomBills.length > 0) {
      unpaidKeepRoomBills.forEach((h) => {
        const sv = getStudentByMaSV(h.maSV);
        pushNotification({
          tieuDe: `[Nhắc nhở gần đến hạn nộp tiền phòng] Hóa đơn ${h.maHoaDon}`,
          noiDung: `Bạn có hóa đơn giữ phòng ${h.maHoaDon} (${formatVND(
            h.tongTien
          )}) với hạn chót thanh toán ngày ${formatDateVN(
            h.hanNop
          )}. Vui lòng hoàn tất tại mục Hợp đồng & Thanh toán để xác nhận giữ phòng.`,
          loai: 'Nhắc nhở tự động',
          kenhGui: cfgDebt.kenhGui,
          doiTuongNhanLabel: `${h.maSV} - ${sv?.hoTen || ''}`,
          danhSachMaSV: [h.maSV],
        });
        sentCount += 1;
      });
    }
    if (cfgDebt?.kichHoat && unpaidOtherSVs.length > 0) {
      pushNotification({
        tieuDe: '[Nhắc nhở tự động] Vui lòng hoàn tất các khoản phí KTX đến hạn',
        noiDung: `Hệ thống ghi nhận bạn hiện có hóa đơn KTX chưa thanh toán. Vui lòng thanh toán trực tuyến qua Cổng Sinh viên trước ngày hết hạn để tránh gián đoạn quyền gia hạn hợp đồng.`,
        loai: 'Nhắc nhở tự động',
        kenhGui: cfgDebt.kenhGui,
        doiTuongNhanLabel: `${unpaidOtherSVs.length} sinh viên có hóa đơn chưa thanh toán`,
        danhSachMaSV: unpaidOtherSVs,
      });
      sentCount += unpaidOtherSVs.length;
    }

    const activeSVs = hopDongs.filter((h) => h.trangThai === 'Hiệu lực').map((h) => h.maSV);
    const cfgRenew = cauHinhNhacs.find((c) => c.id === 'CFG-2');
    if (cfgRenew?.kichHoat && activeSVs.length > 0) {
      pushNotification({
        tieuDe: '[Nhắc nhở tự động] Kiểm tra thời hạn hợp đồng & đăng ký gia hạn KTX',
        noiDung: `Đợt gia hạn hợp đồng Học kỳ mới đang mở. Sinh viên có nguyện vọng tiếp tục lưu trú vui lòng kiểm tra điều kiện công nợ và nộp đơn gia hạn trước hạn chót.`,
        loai: 'Nhắc nhở tự động',
        kenhGui: cfgRenew.kenhGui,
        doiTuongNhanLabel: `${activeSVs.length} sinh viên đang có hợp đồng Hiệu lực`,
        danhSachMaSV: activeSVs,
      });
      sentCount += activeSVs.length;
    }

    setCauHinhNhacs((prev) =>
      prev.map((c) => (c.kichHoat ? { ...c, lanChayCuoi: nowString() } : c))
    );
    appendLog('Chạy lịch nhắc tự động', `${sentCount} lượt thông báo`, 'Quét hóa đơn & hợp đồng theo cấu hình.');
    return {
      success: true,
      data: { sentCount },
      message: `Đã quét và gửi ${sentCount} lượt nhắc nhở tự động qua các kênh đã cấu hình.`,
    };
  };

  const resetAllDemoData = () => {
    setSinhViens(INITIAL_SINH_VIEN);
    setDoiTuongUuTiens(INITIAL_DOI_TUONG_UU_TIEN);
    setMinhChungs(INITIAL_MINH_CHUNG);
    setDotDangKys(INITIAL_DOT_DANG_KY);
    setPhongs(INITIAL_PHONG);
    setGiuongs(INITIAL_GIUONG);
    setDonDangKys(INITIAL_DON_DANG_KY);
    setHopDongs(INITIAL_HOP_DONG);
    setDonGiaHans(INITIAL_DON_GIA_HAN);
    setDonTraPhongs(INITIAL_DON_TRA_PHONG);
    setKhoanPhis(INITIAL_KHOAN_PHI);
    setHoaDons(INITIAL_HOA_DON);
    setPhieuSuaChuas(INITIAL_PHIEU_SUA_CHUA);
    setBienBans(INITIAL_BIEN_BAN);
    setThongBaos(INITIAL_THONG_BAO);
    setCauHinhNhacs(INITIAL_CAU_HINH_NHAC);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setCustomHolidays([]);
    resetAllDemoAuth();
  };

  return (
    <DormContext.Provider
      value={{
        sinhViens,
        doiTuongUuTiens,
        minhChungs,
        dotDangKys,
        phongs,
        giuongs,
        donDangKys,
        hopDongs,
        donGiaHans,
        donTraPhongs,
        khoanPhis,
        hoaDons,
        phieuSuaChuas,
        bienBans,
        thongBaos,
        cauHinhNhacs,
        auditLogs,
        customHolidays,
        getStudentByMaSV,
        getStudentHighestPriority,
        getActiveContractByMaSV,
        checkRenewalEligibility,
        calculateAvailableBedsCount,
        createSingleStudentAccount,
        createBulkStudentAccounts,
        toggleAccountLock,
        adminResetPassword,
        updateStudentProfile,
        submitPriorityProof,
        reviewPriorityProof,
        addRoom,
        updateRoom,
        toggleRoomMaintenance,
        toggleBedMaintenance,
        updateRoomAssets,
        createDotDangKy,
        toggleDotTrangThai,
        savePriorityGroup,
        deletePriorityGroup,
        submitRegistrationApp,
        cancelRegistrationApp,
        getRankedApplications,
        batchApproveToQuota,
        approveSingleApp,
        rejectSingleApp,
        promoteWaitingListApp,
        addCustomHoliday,
        removeCustomHoliday,
        assignBedToStudent,
        approvePaymentExtensionExcuse,
        processOverdueRoomAllocations,
        submitRenewalRequest,
        reviewRenewalRequest,
        submitEarlyCheckout,
        completeCheckout,
        saveKhoanPhi,
        toggleKhoanPhi,
        generateMonthlyRoomBills,
        createSupplementaryBill,
        payInvoices,
        submitTransferProof,
        submitDirectCounterPayment,
        verifyTransferPayment,
        revertInvoicePayment,
        submitRepairTicket,
        reportRepairNotSatisfied,
        updateRepairTicketStatus,
        recordViolation,
        submitViolationAppeal,
        reviewViolationAppeal,
        sendNotification,
        markNotificationRead,
        updateAutoReminderConfig,
        runAutoRemindersNow,
        resetAllDemoData,
      }}
    >
      {children}
    </DormContext.Provider>
  );
};

export const useDorm = (): DormContextType => {
  const ctx = useContext(DormContext);
  if (!ctx) throw new Error('useDorm must be used within DormProvider');
  return ctx;
};

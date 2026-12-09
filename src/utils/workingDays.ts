export interface SkippedDayInfo {
  date: string;
  reason: string;
}

export interface WorkingDeadlineResult {
  notifDate: string;
  startWorkingDate: string;
  deadlineDate: string;
  workingDates: string[];
  skippedDays: SkippedDayInfo[];
}

export interface HolidayEntry {
  date: string; // YYYY-MM-DD
  name: string;
}

// Danh mục ngày nghỉ lễ, Tết theo Bộ luật Lao động Việt Nam (2025 - 2028)
export const OFFICIAL_VIETNAM_HOLIDAYS: Record<string, string> = {
  // 2025
  '2025-01-01': 'Tết Dương lịch',
  '2025-01-27': 'Nghỉ Tết Nguyên Đán',
  '2025-01-28': 'Nghỉ Tết Nguyên Đán',
  '2025-01-29': 'Mùng 1 Tết Nguyên Đán',
  '2025-01-30': 'Mùng 2 Tết Nguyên Đán',
  '2025-01-31': 'Mùng 3 Tết Nguyên Đán',
  '2025-04-07': 'Giỗ Tổ Hùng Vương (10/3 Âm lịch)',
  '2025-04-30': 'Ngày Giải phóng miền Nam',
  '2025-05-01': 'Ngày Quốc tế Lao động',
  '2025-05-02': 'Nghỉ lễ 30/4 - 1/5 (hoán đổi)',
  '2025-09-01': 'Nghỉ lễ Quốc khánh',
  '2025-09-02': 'Ngày Quốc khánh 02/09',

  // 2026
  '2026-01-01': 'Tết Dương lịch',
  '2026-02-16': 'Nghỉ Tết Nguyên Đán (29 Tết)',
  '2026-02-17': 'Mùng 1 Tết Nguyên Đán',
  '2026-02-18': 'Mùng 2 Tết Nguyên Đán',
  '2026-02-19': 'Mùng 3 Tết Nguyên Đán',
  '2026-02-20': 'Nghỉ Tết Nguyên Đán (Mùng 4)',
  '2026-04-26': 'Giỗ Tổ Hùng Vương (10/3 Âm lịch)',
  '2026-04-27': 'Nghỉ bù Giỗ Tổ Hùng Vương',
  '2026-04-30': 'Ngày Giải phóng miền Nam',
  '2026-05-01': 'Ngày Quốc tế Lao động',
  '2026-09-01': 'Nghỉ lễ Quốc khánh (liền kề)',
  '2026-09-02': 'Ngày Quốc khánh 02/09',

  // 2027
  '2027-01-01': 'Tết Dương lịch',
  '2027-02-05': 'Nghỉ Tết Nguyên Đán',
  '2027-02-06': 'Mùng 1 Tết Nguyên Đán',
  '2027-02-07': 'Mùng 2 Tết Nguyên Đán',
  '2027-02-08': 'Mùng 3 Tết Nguyên Đán',
  '2027-02-09': 'Nghỉ bù Tết Nguyên Đán',
  '2027-02-10': 'Nghỉ bù Tết Nguyên Đán',
  '2027-04-16': 'Giỗ Tổ Hùng Vương (10/3 Âm lịch)',
  '2027-04-30': 'Ngày Giải phóng miền Nam',
  '2027-05-01': 'Ngày Quốc tế Lao động',
  '2027-05-03': 'Nghỉ bù Ngày Quốc tế Lao động',
  '2027-09-02': 'Ngày Quốc khánh 02/09',
  '2027-09-03': 'Nghỉ lễ Quốc khánh (liền kề)',

  // 2028
  '2028-01-01': 'Tết Dương lịch',
  '2028-01-03': 'Nghỉ bù Tết Dương lịch',
  '2028-01-25': 'Nghỉ Tết Nguyên Đán',
  '2028-01-26': 'Mùng 1 Tết Nguyên Đán',
  '2028-01-27': 'Mùng 2 Tết Nguyên Đán',
  '2028-01-28': 'Mùng 3 Tết Nguyên Đán',
  '2028-01-29': 'Nghỉ Tết Nguyên Đán',
  '2028-04-04': 'Giỗ Tổ Hùng Vương (10/3 Âm lịch)',
  '2028-04-30': 'Ngày Giải phóng miền Nam',
  '2028-05-01': 'Ngày Quốc tế Lao động',
  '2028-05-02': 'Nghỉ bù Ngày Giải phóng miền Nam',
  '2028-09-02': 'Ngày Quốc khánh 02/09',
  '2028-09-04': 'Nghỉ bù Ngày Quốc khánh',
};

const FIXED_ANNUAL_SOLAR_HOLIDAYS: Record<string, string> = {
  '01-01': 'Tết Dương lịch',
  '04-30': 'Ngày Giải phóng miền Nam',
  '05-01': 'Ngày Quốc tế Lao động',
  '09-02': 'Ngày Quốc khánh 02/09',
};

function parseISOParts(dateISO: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateISO.split('-').map(Number);
  return {
    year: Number.isFinite(y) ? y : 2026,
    month: Number.isFinite(m) ? m : 1,
    day: Number.isFinite(d) ? d : 1,
  };
}

export function addCalendarDaysISO(dateISO: string, days: number): string {
  const { year, month, day } = parseISOParts(dateISO);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return dt.toISOString().slice(0, 10);
}

export function getDayOfWeekUTC(dateISO: string): number {
  const { year, month, day } = parseISOParts(dateISO);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0 = CN, 6 = T7
}

export function getWeekendReason(dateISO: string): string | null {
  const dow = getDayOfWeekUTC(dateISO);
  if (dow === 6) return 'Thứ Bảy';
  if (dow === 0) return 'Chủ nhật';
  return null;
}

export function getHolidayName(
  dateISO: string,
  customHolidays: HolidayEntry[] = []
): string | null {
  const custom = customHolidays.find((h) => h.date === dateISO);
  if (custom) return custom.name;
  if (OFFICIAL_VIETNAM_HOLIDAYS[dateISO]) {
    return OFFICIAL_VIETNAM_HOLIDAYS[dateISO];
  }
  const mmdd = dateISO.slice(5);
  return FIXED_ANNUAL_SOLAR_HOLIDAYS[mmdd] || null;
}

export function getNonWorkingReason(
  dateISO: string,
  customHolidays: HolidayEntry[] = []
): string | null {
  const weekend = getWeekendReason(dateISO);
  const holiday = getHolidayName(dateISO, customHolidays);
  if (weekend && holiday) return `${weekend} (${holiday})`;
  if (holiday) return `Nghỉ lễ: ${holiday}`;
  if (weekend) return weekend;
  return null;
}

export function isWorkingDay(
  dateISO: string,
  customHolidays: HolidayEntry[] = []
): boolean {
  return getNonWorkingReason(dateISO, customHolidays) === null;
}

/**
 * Quy định thời hạn thanh toán tiền phòng:
 * - Trong vòng 03 ngày làm việc kể từ ngày làm việc tiếp theo sau ngày nhận được thông báo.
 * - Thứ Bảy, Chủ nhật và các ngày nghỉ lễ theo quy định không được tính vào thời hạn thanh toán.
 */
export function calculateRoomPaymentDeadline(
  notifDateISO: string,
  workingDaysCount = 3,
  customHolidays: HolidayEntry[] = []
): WorkingDeadlineResult {
  const skippedDays: SkippedDayInfo[] = [];
  const workingDates: string[] = [];

  let cursor = addCalendarDaysISO(notifDateISO, 1);
  let safety = 0;

  while (workingDates.length < workingDaysCount && safety < 90) {
    const nonWorkReason = getNonWorkingReason(cursor, customHolidays);
    if (nonWorkReason) {
      skippedDays.push({ date: cursor, reason: nonWorkReason });
    } else {
      workingDates.push(cursor);
    }
    cursor = addCalendarDaysISO(cursor, 1);
    safety++;
  }

  return {
    notifDate: notifDateISO,
    startWorkingDate: workingDates[0] || notifDateISO,
    deadlineDate: workingDates[workingDates.length - 1] || notifDateISO,
    workingDates,
    skippedDays,
  };
}

/**
 * Tính thêm N ngày làm việc kể từ ngày hiện tại (dùng khi gia hạn thời hạn nộp).
 */
export function addWorkingDays(
  fromDateISO: string,
  workingDaysCount: number,
  customHolidays: HolidayEntry[] = []
): string {
  return calculateRoomPaymentDeadline(fromDateISO, workingDaysCount, customHolidays).deadlineDate;
}

export function isDatePastDeadline(deadlineISO: string, referenceDateISO: string): boolean {
  return Boolean(deadlineISO && referenceDateISO > deadlineISO);
}

export function countRemainingWorkingDays(
  deadlineISO: string,
  fromDateISO: string,
  customHolidays: HolidayEntry[] = []
): number {
  if (!deadlineISO) return 0;
  if (fromDateISO === deadlineISO) {
    return isWorkingDay(deadlineISO, customHolidays) ? 0 : 0;
  }
  if (fromDateISO < deadlineISO) {
    let count = 0;
    let cursor = addCalendarDaysISO(fromDateISO, 1);
    let safety = 0;
    while (cursor <= deadlineISO && safety < 90) {
      if (isWorkingDay(cursor, customHolidays)) count++;
      cursor = addCalendarDaysISO(cursor, 1);
      safety++;
    }
    return count;
  } else {
    let overdue = 0;
    let cursor = addCalendarDaysISO(deadlineISO, 1);
    let safety = 0;
    while (cursor <= fromDateISO && safety < 90) {
      if (isWorkingDay(cursor, customHolidays)) overdue++;
      cursor = addCalendarDaysISO(cursor, 1);
      safety++;
    }
    return -overdue;
  }
}

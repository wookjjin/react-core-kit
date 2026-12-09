'use client';

export interface DateRange {
  start: string | null;
  end: string | null;
}

export interface ParsedDateKey {
  year: number;
  month: number;
  day: number;
}

export interface CalendarCell {
  dateKey: string;
  year: number;
  month: number;
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

export function formatDateKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

export function parseDateKey(key: string | null | undefined): ParsedDateKey | null {
  if (!key) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function getTodayDateKey(): string {
  const now = new Date();
  return formatDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function compareDateKeys(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function addDays(key: string, delta: number): string {
  const parsed = parseDateKey(key);
  if (!parsed) return key;
  const next = new Date(parsed.year, parsed.month - 1, parsed.day + delta);
  return formatDateKey(next.getFullYear(), next.getMonth() + 1, next.getDate());
}

export function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const next = new Date(year, month - 1 + delta, 1);
  return {
    year: next.getFullYear(),
    month: next.getMonth() + 1,
  };
}

export function getMonthGrid(
  year: number,
  month: number,
  weekStartsOn: 0 | 1 = 0,
): CalendarCell[] {
  const todayKey = getTodayDateKey();
  const firstOfMonth = new Date(year, month - 1, 1);
  const firstWeekday = firstOfMonth.getDay();
  const leadingDays = (firstWeekday - weekStartsOn + 7) % 7;
  const startDate = new Date(year, month - 1, 1 - leadingDays);

  const cells: CalendarCell[] = [];
  for (let index = 0; index < 42; index++) {
    const cellDate = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + index,
    );
    const cellYear = cellDate.getFullYear();
    const cellMonth = cellDate.getMonth() + 1;
    const cellDay = cellDate.getDate();
    const dateKey = formatDateKey(cellYear, cellMonth, cellDay);
    cells.push({
      dateKey,
      year: cellYear,
      month: cellMonth,
      day: cellDay,
      isCurrentMonth: cellYear === year && cellMonth === month,
      isToday: dateKey === todayKey,
    });
  }
  return cells;
}

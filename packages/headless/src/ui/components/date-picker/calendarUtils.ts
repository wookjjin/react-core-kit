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

const FALLBACK_WEEKDAYS_SUN = ['일', '월', '화', '수', '목', '금', '토'] as const;

export type WeekdayLabelsTuple = readonly [string, string, string, string, string, string, string];

/** Returns localized weekday labels starting from Sunday (0) or Monday (1). */
export function getLocaleWeekdays(locale: string, weekStartsOn: 0 | 1 = 0): WeekdayLabelsTuple {
  let base: string[];
  try {
    const formatter = new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      timeZone: 'UTC',
    });
    base = Array.from({ length: 7 }, (_, index) =>
      // 2026-01-04 is a known Sunday in UTC.
      formatter.format(new Date(Date.UTC(2026, 0, 4 + index))),
    );
  } catch {
    base = [...FALLBACK_WEEKDAYS_SUN];
  }

  const ordered = weekStartsOn === 1 ? [...base.slice(1), base[0]!] : base;
  return ordered as unknown as WeekdayLabelsTuple;
}

/** Formats calendar month heading with optional Intl locale (defaults to `YYYY년 M월`). */
export function formatCalendarTitle(year: number, month: number, locale?: string): string {
  if (!locale) {
    return `${year}년 ${month}월`;
  }
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, 1)));
  } catch {
    return `${year}년 ${month}월`;
  }
}

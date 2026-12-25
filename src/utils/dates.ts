export interface WeekDayInfo {
  key: string; // YYYY-MM-DD
  label: string; // Monday, Tuesday...
  short: string; // Mon, Tue...
  dateHint: string; // Dec 25
  dayNum: number; // 25
  isToday: boolean;
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_SHORTS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function getMondayOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function getWeekDays(weekStartMonday: Date): WeekDayInfo[] {
  const todayKey = getTodayKey();
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStartMonday, i);
    const key = toDateKey(d);
    const dateHint = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    return {
      key,
      label: DAY_NAMES[i],
      short: DAY_SHORTS[i],
      dateHint,
      dayNum: d.getDate(),
      isToday: key === todayKey,
    };
  });
}

export function getMonthGridWeeks(year: number, month: number): Date[][] {
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);
  const startMonday = getMondayOfWeek(firstOfMonth);
  const endMonday = getMondayOfWeek(lastOfMonth);

  const weeks: Date[][] = [];
  let cursor = startMonday;
  while (cursor <= endMonday) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
    cursor = addDays(cursor, 7);
  }
  return weeks;
}

export function formatMonthYear(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatWeekRange(monday: Date): string {
  const sunday = addDays(monday, 6);
  const startStr = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endStr =
    monday.getMonth() === sunday.getMonth()
      ? String(sunday.getDate())
      : sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${startStr} – ${endStr}`;
}

export function formatDateShort(dayKey: string): string {
  if (dayKey === 'backlog') return 'Backlog';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) return dayKey;
  const d = parseDateKey(dayKey);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

const LEGACY_DAY_OFFSET: Record<string, number> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};

/**
 * Migrates legacy weekday keys ('mon'..'sun') into concrete YYYY-MM-DD keys
 * anchored to the given Monday. Keeps 'backlog' and YYYY-MM-DD keys untouched.
 */
export function migrateTaskDayKey(day: string, anchorMonday: Date): string {
  if (day === 'backlog') return 'backlog';
  if (/^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
  if (day in LEGACY_DAY_OFFSET) {
    return toDateKey(addDays(anchorMonday, LEGACY_DAY_OFFSET[day]));
  }
  return toDateKey(anchorMonday);
}

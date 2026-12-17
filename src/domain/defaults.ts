import { LootWallet, UserSettings } from './types';

export const MINUTES_PER_DAY = 1440;

export const DEFAULT_USER_SETTINGS: UserSettings = {
  defaultSleepHours: 7,
  defaultWorkHours: 6,
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
  soundEnabled: true,
  hapticsEnabled: true,
  coworkEnabled: false,
  coworkVisibility: 'friends',
};

export function createEmptyLootWallet(): LootWallet {
  return {
    balancesByLootType: {
      coins: 0,
      crystals: 0,
      energy: 0,
      stars: 0,
      vitality: 0,
      mana: 0,
      rest: 0,
    },
    totalLifetimeLoot: 0,
  };
}

export function toDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return toDateKey(date);
}

export interface WeekDaySlot {
  dateKey: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
}

const SHORT_DAYS_MON_FIRST = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const SHORT_DAYS_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const SHORT_MONTHS_FR = [
  'jan',
  'fév',
  'mar',
  'avr',
  'mai',
  'juin',
  'juil',
  'août',
  'sep',
  'oct',
  'nov',
  'déc',
];

export function getWeekSlots(
  anchorDateKey: string,
  todayKey: string = toDateKey()
): WeekDaySlot[] {
  const anchor = parseDateKey(anchorDateKey);
  const mondayOffset = (anchor.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const monday = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    anchor.getDate() - mondayOffset
  );

  return SHORT_DAYS_MON_FIRST.map((dayShort, idx) => {
    const d = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + idx
    );
    const key = toDateKey(d);
    return {
      dateKey: key,
      dayShort,
      dayNumber: d.getDate(),
      isToday: key === todayKey,
    };
  });
}

export function formatShortDateFr(date: Date = new Date()): string {
  const dayName = SHORT_DAYS_FR[date.getDay()];
  const dayNum = String(date.getDate()).padStart(2, '0');
  const monthName = SHORT_MONTHS_FR[date.getMonth()];
  return `${dayName} ${dayNum} ${monthName}`;
}

export function formatMinutesCompact(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) {
    return `${mins}m`;
  }
  if (mins === 0) {
    return `${hours}h`;
  }
  return `${hours}h${String(mins).padStart(2, '0')}`;
}

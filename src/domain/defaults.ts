import { LootWallet, UserSettings } from './types';

export const MINUTES_PER_DAY = 1440;

export const DEFAULT_USER_SETTINGS: UserSettings = {
  defaultSleepHours: 7,
  defaultWorkHours: 6,
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
  soundEnabled: true,
  hapticsEnabled: true,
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

export function formatShortDateFr(date: Date = new Date()): string {
  const dayName = SHORT_DAYS_FR[date.getDay()];
  const dayNum = String(date.getDate()).padStart(2, '0');
  const monthName = SHORT_MONTHS_FR[date.getMonth()];
  return `${dayName} ${dayNum} ${monthName}`;
}

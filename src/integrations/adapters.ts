import { COLORS } from '@/theme/colors';
import { stravaAdapter } from './stravaAdapter';
import { ActivityImportAdapter, ImportedActivity } from './types';

export const healthAdapter: ActivityImportAdapter = {
  provider: 'health_connect',
  label: 'Santé (Health Connect)',
  icon: '🌙',
  accentHex: COLORS.categories.sleep,
  description:
    'Calibre automatiquement ton sablier Sommeil sur tes heures réelles (+🌙).',
  isLiveConfigured: () => false,
  fetchActivities: async (dateKey: string): Promise<ImportedActivity[]> => {
    return [
      {
        externalId: `health-sleep-${dateKey}`,
        provider: 'health_connect',
        source: 'health',
        title: 'Sommeil',
        categoryId: 'sleep',
        durationMinutes: 450, // 7h30 real sleep calibration
        dateKey,
        completed: true,
        lootType: 'rest',
        lootReward: 15,
        calibratesSleepFoundation: true,
      },
    ];
  },
};

export const calendarAdapter: ActivityImportAdapter = {
  provider: 'google_calendar',
  label: 'Calendrier (Lecture seule)',
  icon: '📅',
  accentHex: COLORS.categories.work,
  description:
    'Pré-remplit tes créneaux incontournables dans le sablier du jour (+🪙).',
  requiredEnvKey: 'EXPO_PUBLIC_GOOGLE_CALENDAR_CLIENT_ID',
  isLiveConfigured: () =>
    Boolean(process.env.EXPO_PUBLIC_GOOGLE_CALENDAR_CLIENT_ID?.trim()),
  fetchActivities: async (dateKey: string): Promise<ImportedActivity[]> => {
    return [
      {
        externalId: `gcal-deepwork-${dateKey}`,
        provider: 'google_calendar',
        source: 'calendar',
        title: 'Réunion Produit (Agenda)',
        categoryId: 'work',
        durationMinutes: 60,
        dateKey,
        completed: false,
        lootType: 'coins',
        lootReward: 10,
      },
    ];
  },
};

export const ALL_ADAPTERS: readonly ActivityImportAdapter[] = [
  stravaAdapter,
  healthAdapter,
  calendarAdapter,
] as const;

export const ADAPTER_BY_PROVIDER = ALL_ADAPTERS.reduce(
  (acc, adapter) => {
    acc[adapter.provider] = adapter;
    return acc;
  },
  {} as Record<ActivityImportAdapter['provider'], ActivityImportAdapter>
);

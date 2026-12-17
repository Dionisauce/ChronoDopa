import { CategoryId, ExternalProvider, LootType, TaskSource } from '@/domain/types';

export interface ImportedActivity {
  externalId: string;
  provider: ExternalProvider;
  source: Exclude<TaskSource, 'manual'>;
  title: string;
  categoryId: CategoryId;
  durationMinutes: number;
  dateKey: string;
  completed: boolean;
  lootType: LootType;
  lootReward: number;
  /** When true, calibrates the day's sleep foundation instead of adding a new block */
  calibratesSleepFoundation?: boolean;
}

export interface ActivityImportAdapter {
  provider: ExternalProvider;
  label: string;
  icon: string;
  accentHex: string;
  description: string;
  requiredEnvKey?: string;
  isLiveConfigured: () => boolean;
  buildAuthUrl?: (redirectUri: string) => string | null;
  fetchActivities: (dateKey: string) => Promise<ImportedActivity[]>;
}

export interface SyncImportResult {
  importedCount: number;
  totalLootAwarded: number;
  primaryLootIcon: string;
  bannerMessage: string | null;
}

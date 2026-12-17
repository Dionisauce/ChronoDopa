import * as Crypto from 'expo-crypto';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { ExternalProvider, UserSettings } from '@/domain/types';
import { getDatabase } from '@/data/database';
import { getOrCreateDayPlan } from '@/data/repositories/dayPlanRepository';
import { setExternalConnectionStatus } from '@/data/repositories/externalConnectionRepository';
import { creditLoot } from '@/data/repositories/walletRepository';
import { ADAPTER_BY_PROVIDER } from './adapters';
import { ImportedActivity, SyncImportResult } from './types';

export function deduplicateImportedActivities(
  incoming: readonly ImportedActivity[],
  existingExternalIds: ReadonlySet<string>
): ImportedActivity[] {
  const seen = new Set(existingExternalIds);
  const unique: ImportedActivity[] = [];
  for (const act of incoming) {
    if (!seen.has(act.externalId)) {
      seen.add(act.externalId);
      unique.push(act);
    }
  }
  return unique;
}

export async function syncExternalProvider(
  provider: ExternalProvider,
  dateKey: string,
  settings: UserSettings
): Promise<SyncImportResult> {
  const adapter = ADAPTER_BY_PROVIDER[provider];
  if (!adapter) {
    return {
      importedCount: 0,
      totalLootAwarded: 0,
      primaryLootIcon: '⚡',
      bannerMessage: null,
    };
  }

  const db = await getDatabase();
  // Ensure the day plan exists before importing or calibrating sleep
  await getOrCreateDayPlan(dateKey, settings);

  const fetched = await adapter.fetchActivities(dateKey);
  const existingRows = await db.getAllAsync<{ external_id: string | null }>(
    `SELECT external_id FROM task_blocks WHERE external_id IS NOT NULL`
  );
  const existingSet = new Set(
    existingRows.map((r) => r.external_id).filter((v): v is string => Boolean(v))
  );

  const fresh = deduplicateImportedActivities(fetched, existingSet);
  let totalLootAwarded = 0;
  let primaryLootIcon = '⚡';

  for (const act of fresh) {
    const cat = CATEGORY_BY_ID[act.categoryId];
    primaryLootIcon = cat.lootIcon;

    if (act.calibratesSleepFoundation) {
      await db.runAsync(
        `UPDATE task_blocks
         SET planned_minutes = ?, source = ?, external_id = ?, status = 'completed'
         WHERE date_key = ? AND is_foundation = 'sleep'`,
        [act.durationMinutes, act.source, act.externalId, act.dateKey]
      );
    } else {
      const maxRow = await db.getFirstAsync<{ max_order: number | null }>(
        `SELECT MAX(sort_order) AS max_order FROM task_blocks WHERE date_key = ?`,
        [act.dateKey]
      );
      const nextOrder = (maxRow?.max_order ?? 1) + 1;
      await db.runAsync(
        `INSERT INTO task_blocks (
          id, date_key, title, category_id, planned_minutes,
          logged_focus_minutes, status, is_foundation, source, external_id, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
        [
          Crypto.randomUUID(),
          act.dateKey,
          act.title,
          act.categoryId,
          act.durationMinutes,
          act.completed ? act.durationMinutes : 0,
          act.completed ? 'completed' : 'pending',
          act.source,
          act.externalId,
          nextOrder,
        ]
      );
    }

    if (act.lootReward > 0) {
      await creditLoot(act.lootType, act.lootReward);
      totalLootAwarded += act.lootReward;
    }
  }

  await setExternalConnectionStatus(provider, 'connected', Date.now());

  if (fresh.length === 0) {
    return {
      importedCount: 0,
      totalLootAwarded: 0,
      primaryLootIcon,
      bannerMessage: null,
    };
  }

  const label =
    provider === 'strava'
      ? 'Séance Strava importée'
      : provider === 'health_connect'
        ? 'Sommeil Santé calibré'
        : 'Événement Agenda importé';

  return {
    importedCount: fresh.length,
    totalLootAwarded,
    primaryLootIcon,
    bannerMessage: `${label} · +${totalLootAwarded} ${primaryLootIcon}`,
  };
}

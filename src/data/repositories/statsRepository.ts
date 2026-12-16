import { parseDateKey, toDateKey } from '@/domain/defaults';
import { CategoryId, TaskStatus } from '@/domain/types';
import { StatsTaskRecord } from '@/engines/statsAggregator';
import { getDatabase } from '../database';

interface RawTaskStatRow {
  date_key: string;
  category_id: CategoryId;
  planned_minutes: number;
  status: TaskStatus;
}

export async function getTaskStatsInRange(
  startDateKey: string,
  endDateKey: string
): Promise<StatsTaskRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<RawTaskStatRow>(
    `SELECT date_key, category_id, planned_minutes, status
     FROM task_blocks
     WHERE date_key >= ? AND date_key <= ?
     ORDER BY date_key ASC`,
    [startDateKey, endDateKey]
  );

  return rows.map((r) => ({
    dateKey: r.date_key,
    categoryId: r.category_id,
    plannedMinutes: r.planned_minutes,
    status: r.status,
  }));
}

export async function hasDemoStatsData(): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM task_blocks WHERE external_id LIKE 'demo-%'`
  );
  return (row?.cnt ?? 0) > 0;
}

/**
 * Deterministic lightweight 365-day demo generator (for dev & annual heatmap testing).
 * Marks all generated blocks with external_id = 'demo-*' so they can be cleanly removed
 * without ever touching the user's real planned days.
 */
export async function seedDemoYearData(todayKey: string): Promise<void> {
  const db = await getDatabase();
  await clearDemoYearData();

  const today = parseDateKey(todayKey);
  const year = today.getFullYear();
  const start = new Date(year, 0, 1);

  await db.withTransactionAsync(async () => {
    const cursor = new Date(start);
    let dayIndex = 0;

    while (cursor < today) {
      const dateKey = toDateKey(cursor);
      const dow = cursor.getDay(); // 0=Sun, 6=Sat
      const hash = (dayIndex * 37 + dow * 13 + cursor.getMonth() * 7) % 100;

      // Skip ~12% of days to create organic consistency gaps
      if (hash >= 12) {
        await db.runAsync(
          `INSERT OR IGNORE INTO day_plans (date_key, created_at) VALUES (?, ?)`,
          [dateKey, cursor.getTime()]
        );

        const existingCount = await db.getFirstAsync<{ cnt: number }>(
          `SELECT COUNT(*) AS cnt FROM task_blocks WHERE date_key = ?`,
          [dateKey]
        );

        // Never overwrite days the user already planned
        if ((existingCount?.cnt ?? 0) === 0) {
          const isWeekend = dow === 0 || dow === 6;
          const sleepMins = isWeekend ? 480 : 420;
          const workMins = isWeekend ? 120 : 360 + (hash % 3) * 30;
          const workDone: TaskStatus = hash > 35 ? 'completed' : 'pending';

          await db.runAsync(
            `INSERT INTO task_blocks (
              id, date_key, title, category_id, planned_minutes,
              logged_focus_minutes, status, is_foundation, source, external_id, sort_order
            ) VALUES (?, ?, 'Sommeil', 'sleep', ?, 0, 'completed', 'sleep', 'manual', ?, 0)`,
            [`demo-${dateKey}-sleep`, dateKey, sleepMins, `demo-${dateKey}-sleep`]
          );

          await db.runAsync(
            `INSERT INTO task_blocks (
              id, date_key, title, category_id, planned_minutes,
              logged_focus_minutes, status, is_foundation, source, external_id, sort_order
            ) VALUES (?, ?, 'Travail', 'work', ?, ?, ?, 'work', 'manual', ?, 1)`,
            [
              `demo-${dateKey}-work`,
              dateKey,
              workMins,
              workDone === 'completed' ? workMins : 60,
              workDone,
              `demo-${dateKey}-work`,
            ]
          );

          if (hash % 2 === 0) {
            const sportMins = hash % 4 === 0 ? 75 : 45;
            await db.runAsync(
              `INSERT INTO task_blocks (
                id, date_key, title, category_id, planned_minutes,
                logged_focus_minutes, status, is_foundation, source, external_id, sort_order
              ) VALUES (?, ?, 'Sport', 'sport', ?, ?, ?, NULL, 'manual', ?, 2)`,
              [
                `demo-${dateKey}-sport`,
                dateKey,
                sportMins,
                sportMins,
                hash > 25 ? 'completed' : 'pending',
                `demo-${dateKey}-sport`,
              ]
            );
          }

          if (hash % 3 !== 0) {
            const learnMins = 60;
            await db.runAsync(
              `INSERT INTO task_blocks (
                id, date_key, title, category_id, planned_minutes,
                logged_focus_minutes, status, is_foundation, source, external_id, sort_order
              ) VALUES (?, ?, 'Apprendre', 'learning', ?, ?, ?, NULL, 'manual', ?, 3)`,
              [
                `demo-${dateKey}-learn`,
                dateKey,
                learnMins,
                45,
                hash > 45 ? 'completed' : 'pending',
                `demo-${dateKey}-learn`,
              ]
            );
          }

          if (hash % 5 === 0) {
            await db.runAsync(
              `INSERT INTO task_blocks (
                id, date_key, title, category_id, planned_minutes,
                logged_focus_minutes, status, is_foundation, source, external_id, sort_order
              ) VALUES (?, ?, 'Corvées', 'chores', 30, 30, 'completed', NULL, 'manual', ?, 4)`,
              [`demo-${dateKey}-chores`, dateKey, `demo-${dateKey}-chores`]
            );
          }

          if (isWeekend || hash % 4 === 1) {
            await db.runAsync(
              `INSERT INTO task_blocks (
                id, date_key, title, category_id, planned_minutes,
                logged_focus_minutes, status, is_foundation, source, external_id, sort_order
              ) VALUES (?, ?, 'Détente', 'fun', 90, 0, 'completed', NULL, 'manual', ?, 5)`,
              [`demo-${dateKey}-fun`, dateKey, `demo-${dateKey}-fun`]
            );
          }
        }
      }

      cursor.setDate(cursor.getDate() + 1);
      dayIndex += 1;
    }
  });
}

export async function clearDemoYearData(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM task_blocks WHERE external_id LIKE 'demo-%'`);
  await db.runAsync(
    `DELETE FROM day_plans WHERE date_key NOT IN (SELECT DISTINCT date_key FROM task_blocks)`
  );
}

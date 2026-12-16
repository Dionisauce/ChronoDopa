import * as Crypto from 'expo-crypto';
import {
  CategoryId,
  DayPlan,
  TaskBlock,
  TaskFoundation,
  TaskSource,
  TaskStatus,
  UserSettings,
} from '@/domain/types';
import { getDatabase } from '../database';

interface TaskBlockRow {
  id: string;
  date_key: string;
  title: string;
  category_id: CategoryId;
  planned_minutes: number;
  logged_focus_minutes: number;
  status: TaskStatus;
  is_foundation: TaskFoundation;
  source: TaskSource;
  external_id: string | null;
  sort_order: number;
}

interface DayPlanSummaryRow {
  date_key: string;
  total_minutes: number;
  completed_count: number;
  task_count: number;
}

export interface DayRibbonSummary {
  dateKey: string;
  allocatedMinutes: number;
  completedCount: number;
  taskCount: number;
}

function mapRowToTaskBlock(row: TaskBlockRow): TaskBlock {
  return {
    id: row.id,
    dateKey: row.date_key,
    title: row.title,
    categoryId: row.category_id,
    plannedMinutes: row.planned_minutes,
    loggedFocusMinutes: row.logged_focus_minutes,
    status: row.status,
    isFoundation: row.is_foundation,
    source: row.source,
    externalId: row.external_id,
  };
}

/**
 * Lazily initializes a DayPlan with foundation blocks (Sleep + Work) the first time
 * a dateKey is visited, then returns the ordered list of TaskBlocks.
 */
export async function getOrCreateDayPlan(
  dateKey: string,
  settings: UserSettings
): Promise<DayPlan> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ date_key: string }>(
    `SELECT date_key FROM day_plans WHERE date_key = ?`,
    [dateKey]
  );

  if (!existing) {
    const now = Date.now();
    await db.runAsync(
      `INSERT OR IGNORE INTO day_plans (date_key, created_at) VALUES (?, ?)`,
      [dateKey, now]
    );

    const sleepId = Crypto.randomUUID();
    const workId = Crypto.randomUUID();

    await db.runAsync(
      `INSERT INTO task_blocks (
        id, date_key, title, category_id, planned_minutes,
        logged_focus_minutes, status, is_foundation, source, external_id, sort_order
      ) VALUES (?, ?, ?, 'sleep', ?, 0, 'pending', 'sleep', 'manual', NULL, 0)`,
      [sleepId, dateKey, 'Sommeil', Math.max(30, settings.defaultSleepHours * 60)]
    );

    await db.runAsync(
      `INSERT INTO task_blocks (
        id, date_key, title, category_id, planned_minutes,
        logged_focus_minutes, status, is_foundation, source, external_id, sort_order
      ) VALUES (?, ?, ?, 'work', ?, 0, 'pending', 'work', 'manual', NULL, 1)`,
      [workId, dateKey, 'Travail', Math.max(30, settings.defaultWorkHours * 60)]
    );
  }

  const rows = await db.getAllAsync<TaskBlockRow>(
    `SELECT * FROM task_blocks WHERE date_key = ? ORDER BY sort_order ASC, rowid ASC`,
    [dateKey]
  );

  return {
    dateKey,
    tasks: rows.map(mapRowToTaskBlock),
  };
}

export async function getWeekSummaries(
  dateKeys: readonly string[],
  settings: UserSettings
): Promise<Record<string, DayRibbonSummary>> {
  const db = await getDatabase();
  if (dateKeys.length === 0) return {};

  const placeholders = dateKeys.map(() => '?').join(', ');
  const rows = await db.getAllAsync<DayPlanSummaryRow>(
    `SELECT
       date_key,
       COALESCE(SUM(planned_minutes), 0) AS total_minutes,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
       COUNT(*) AS task_count
     FROM task_blocks
     WHERE date_key IN (${placeholders})
     GROUP BY date_key`,
    [...dateKeys]
  );

  const byKey: Record<string, DayRibbonSummary> = {};
  const defaultFoundationMinutes =
    (settings.defaultSleepHours + settings.defaultWorkHours) * 60;

  for (const key of dateKeys) {
    byKey[key] = {
      dateKey: key,
      allocatedMinutes: defaultFoundationMinutes,
      completedCount: 0,
      taskCount: 2,
    };
  }

  for (const row of rows) {
    byKey[row.date_key] = {
      dateKey: row.date_key,
      allocatedMinutes: row.total_minutes,
      completedCount: row.completed_count,
      taskCount: row.task_count,
    };
  }

  return byKey;
}

export interface CreateTaskInput {
  dateKey: string;
  title: string;
  categoryId: CategoryId;
  plannedMinutes: number;
}

export async function createTaskBlock(
  input: CreateTaskInput
): Promise<TaskBlock> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR IGNORE INTO day_plans (date_key, created_at) VALUES (?, ?)`,
    [input.dateKey, Date.now()]
  );

  const maxRow = await db.getFirstAsync<{ max_order: number | null }>(
    `SELECT MAX(sort_order) AS max_order FROM task_blocks WHERE date_key = ?`,
    [input.dateKey]
  );
  const nextOrder = (maxRow?.max_order ?? -1) + 1;
  const id = Crypto.randomUUID();
  const safeMinutes = Math.max(15, Math.round(input.plannedMinutes / 15) * 15);
  const cleanTitle = input.title.trim() || 'Mission';

  await db.runAsync(
    `INSERT INTO task_blocks (
      id, date_key, title, category_id, planned_minutes,
      logged_focus_minutes, status, is_foundation, source, external_id, sort_order
    ) VALUES (?, ?, ?, ?, ?, 0, 'pending', NULL, 'manual', NULL, ?)`,
    [id, input.dateKey, cleanTitle, input.categoryId, safeMinutes, nextOrder]
  );

  return {
    id,
    dateKey: input.dateKey,
    title: cleanTitle,
    categoryId: input.categoryId,
    plannedMinutes: safeMinutes,
    loggedFocusMinutes: 0,
    status: 'pending',
    isFoundation: null,
    source: 'manual',
    externalId: null,
  };
}

export interface UpdateTaskPatch {
  title?: string;
  categoryId?: CategoryId;
  plannedMinutes?: number;
  status?: TaskStatus;
}

export async function updateTaskBlock(
  taskId: string,
  patch: UpdateTaskPatch
): Promise<TaskBlock | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<TaskBlockRow>(
    `SELECT * FROM task_blocks WHERE id = ?`,
    [taskId]
  );
  if (!row) return null;

  const nextTitle =
    patch.title !== undefined ? patch.title.trim() || row.title : row.title;
  const nextCategory = patch.categoryId ?? row.category_id;
  const nextPlanned =
    patch.plannedMinutes !== undefined
      ? Math.max(15, Math.min(960, Math.round(patch.plannedMinutes / 15) * 15))
      : row.planned_minutes;
  const nextStatus = patch.status ?? row.status;

  await db.runAsync(
    `UPDATE task_blocks
     SET title = ?, category_id = ?, planned_minutes = ?, status = ?
     WHERE id = ?`,
    [nextTitle, nextCategory, nextPlanned, nextStatus, taskId]
  );

  return {
    ...mapRowToTaskBlock(row),
    title: nextTitle,
    categoryId: nextCategory,
    plannedMinutes: nextPlanned,
    status: nextStatus,
  };
}

export async function deleteTaskBlock(taskId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM task_blocks WHERE id = ?`, [taskId]);
}

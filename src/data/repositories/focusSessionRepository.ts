import * as Crypto from 'expo-crypto';
import { FocusMode, LootType } from '@/domain/types';
import { FocusEngineState } from '@/engines/focusEngine';
import { getDatabase } from '../database';

export interface RecordFocusSessionInput {
  taskId: string;
  mode: FocusMode;
  startedAt: number;
  endedAt: number;
  effectiveFocusSeconds: number;
  completedPomodoros: number;
  lootEarned: number;
  lootType: LootType;
}

export async function recordFocusSession(
  input: RecordFocusSessionInput
): Promise<void> {
  const db = await getDatabase();
  const id = Crypto.randomUUID();

  await db.runAsync(
    `INSERT INTO focus_sessions (
      id, task_id, mode, started_at, ended_at,
      effective_focus_seconds, completed_pomodoros, loot_earned, loot_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.taskId,
      input.mode,
      input.startedAt,
      input.endedAt,
      Math.round(input.effectiveFocusSeconds),
      input.completedPomodoros,
      input.lootEarned,
      input.lootType,
    ]
  );

  const loggedMins = Math.round(input.effectiveFocusSeconds / 60);
  if (loggedMins > 0) {
    await db.runAsync(
      `UPDATE task_blocks
       SET logged_focus_minutes = logged_focus_minutes + ?
       WHERE id = ?`,
      [loggedMins, input.taskId]
    );
  }
}

export async function saveFocusRuntimeSnapshot(
  state: FocusEngineState
): Promise<void> {
  const db = await getDatabase();
  const json = JSON.stringify(state);
  await db.runAsync(
    `INSERT INTO focus_runtime_state (id, snapshot_json)
     VALUES (1, ?)
     ON CONFLICT(id) DO UPDATE SET snapshot_json = excluded.snapshot_json`,
    [json]
  );
}

export async function loadFocusRuntimeSnapshot(): Promise<FocusEngineState | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ snapshot_json: string | null }>(
    `SELECT snapshot_json FROM focus_runtime_state WHERE id = 1`
  );
  if (!row?.snapshot_json) return null;
  try {
    return JSON.parse(row.snapshot_json) as FocusEngineState;
  } catch {
    return null;
  }
}

export async function clearFocusRuntimeSnapshot(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM focus_runtime_state WHERE id = 1`);
}

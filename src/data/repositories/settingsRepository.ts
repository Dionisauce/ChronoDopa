import { DEFAULT_USER_SETTINGS } from '@/domain/defaults';
import { UserSettings } from '@/domain/types';
import { getDatabase } from '../database';

interface SettingsRow {
  default_sleep_hours: number;
  default_work_hours: number;
  pomodoro_work_minutes: number;
  pomodoro_break_minutes: number;
  sound_enabled: number;
  haptics_enabled: number;
}

export async function getUserSettings(): Promise<UserSettings> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingsRow>(
    `SELECT * FROM user_settings WHERE id = 1`
  );

  if (!row) {
    return DEFAULT_USER_SETTINGS;
  }

  return {
    defaultSleepHours: row.default_sleep_hours,
    defaultWorkHours: row.default_work_hours,
    pomodoroWorkMinutes: row.pomodoro_work_minutes,
    pomodoroBreakMinutes: row.pomodoro_break_minutes,
    soundEnabled: row.sound_enabled === 1,
    hapticsEnabled: row.haptics_enabled === 1,
  };
}

export async function updateUserSettings(
  patch: Partial<UserSettings>
): Promise<UserSettings> {
  const current = await getUserSettings();
  const next: UserSettings = { ...current, ...patch };
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE user_settings
     SET default_sleep_hours = ?,
         default_work_hours = ?,
         pomodoro_work_minutes = ?,
         pomodoro_break_minutes = ?,
         sound_enabled = ?,
         haptics_enabled = ?
     WHERE id = 1`,
    [
      next.defaultSleepHours,
      next.defaultWorkHours,
      next.pomodoroWorkMinutes,
      next.pomodoroBreakMinutes,
      next.soundEnabled ? 1 : 0,
      next.hapticsEnabled ? 1 : 0,
    ]
  );

  return next;
}

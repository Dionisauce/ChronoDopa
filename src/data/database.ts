import * as SQLite from 'expo-sqlite';
import { ALL_LOOT_TYPES, DEFAULT_CATEGORIES } from '@/domain/categories';
import { DEFAULT_USER_SETTINGS } from '@/domain/defaults';

const DB_NAME = 'chronodopa.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initializeDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS user_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      default_sleep_hours INTEGER NOT NULL,
      default_work_hours INTEGER NOT NULL,
      pomodoro_work_minutes INTEGER NOT NULL,
      pomodoro_break_minutes INTEGER NOT NULL,
      sound_enabled INTEGER NOT NULL,
      haptics_enabled INTEGER NOT NULL,
      cowork_enabled INTEGER NOT NULL DEFAULT 0,
      cowork_visibility TEXT NOT NULL DEFAULT 'friends'
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      icon TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      loot_type TEXT NOT NULL,
      loot_icon TEXT NOT NULL,
      is_foundation INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS day_plans (
      date_key TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS task_blocks (
      id TEXT PRIMARY KEY,
      date_key TEXT NOT NULL,
      title TEXT NOT NULL,
      category_id TEXT NOT NULL,
      planned_minutes INTEGER NOT NULL,
      logged_focus_minutes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      is_foundation TEXT,
      source TEXT NOT NULL DEFAULT 'manual',
      external_id TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (date_key) REFERENCES day_plans(date_key) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS focus_sessions (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      mode TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      ended_at INTEGER,
      effective_focus_seconds INTEGER NOT NULL DEFAULT 0,
      completed_pomodoros INTEGER NOT NULL DEFAULT 0,
      loot_earned INTEGER NOT NULL DEFAULT 0,
      loot_type TEXT NOT NULL,
      FOREIGN KEY (task_id) REFERENCES task_blocks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS loot_wallet (
      loot_type TEXT PRIMARY KEY,
      balance INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS focus_runtime_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      snapshot_json TEXT
    );

    CREATE TABLE IF NOT EXISTS avatar_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      sprite_pack_id TEXT NOT NULL,
      equipped_json TEXT NOT NULL,
      unlocked_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS external_connections (
      provider TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'disconnected',
      last_synced_at INTEGER,
      category_mapping_json TEXT NOT NULL DEFAULT '{}'
    );
  `);

  // Safe additive migrations for existing V1-V3 local databases
  try {
    await db.execAsync(
      `ALTER TABLE user_settings ADD COLUMN cowork_enabled INTEGER NOT NULL DEFAULT 0;`
    );
  } catch {
    // Column already exists
  }
  try {
    await db.execAsync(
      `ALTER TABLE user_settings ADD COLUMN cowork_visibility TEXT NOT NULL DEFAULT 'friends';`
    );
  } catch {
    // Column already exists
  }

  await db.runAsync(
    `INSERT OR IGNORE INTO user_settings (
      id,
      default_sleep_hours,
      default_work_hours,
      pomodoro_work_minutes,
      pomodoro_break_minutes,
      sound_enabled,
      haptics_enabled,
      cowork_enabled,
      cowork_visibility
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      DEFAULT_USER_SETTINGS.defaultSleepHours,
      DEFAULT_USER_SETTINGS.defaultWorkHours,
      DEFAULT_USER_SETTINGS.pomodoroWorkMinutes,
      DEFAULT_USER_SETTINGS.pomodoroBreakMinutes,
      DEFAULT_USER_SETTINGS.soundEnabled ? 1 : 0,
      DEFAULT_USER_SETTINGS.hapticsEnabled ? 1 : 0,
      DEFAULT_USER_SETTINGS.coworkEnabled ? 1 : 0,
      DEFAULT_USER_SETTINGS.coworkVisibility,
    ]
  );

  for (const cat of DEFAULT_CATEGORIES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO categories (
        id, label, icon, color_hex, loot_type, loot_icon, is_foundation
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        cat.id,
        cat.label,
        cat.icon,
        cat.colorHex,
        cat.lootType,
        cat.lootIcon,
        cat.isFoundation ? 1 : 0,
      ]
    );
  }

  for (const lootType of ALL_LOOT_TYPES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO loot_wallet (loot_type, balance) VALUES (?, 0)`,
      [lootType]
    );
  }
}

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await initializeDatabase(db);
      return db;
    })();
  }
  return dbPromise;
}

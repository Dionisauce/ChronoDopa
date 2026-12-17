export type CategoryId =
  | 'work'
  | 'learning'
  | 'sport'
  | 'chores'
  | 'personal'
  | 'fun'
  | 'sleep';

export type LootType =
  | 'coins'
  | 'crystals'
  | 'energy'
  | 'stars'
  | 'vitality'
  | 'mana'
  | 'rest';

export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export type TaskFoundation = 'sleep' | 'work' | null;

export type TaskSource = 'manual' | 'strava' | 'health' | 'calendar';

export type FocusMode = 'pomodoro' | 'flow';

export interface UserSettings {
  defaultSleepHours: number;
  defaultWorkHours: number;
  pomodoroWorkMinutes: number;
  pomodoroBreakMinutes: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  coworkEnabled: boolean;
  coworkVisibility: 'friends' | 'private';
}

export interface Category {
  id: CategoryId;
  label: string;
  icon: string;
  colorHex: string;
  lootType: LootType;
  lootIcon: string;
  lootLabel: string;
  isFoundation: boolean;
}

export interface TaskBlock {
  id: string;
  dateKey: string; // YYYY-MM-DD
  title: string;
  categoryId: CategoryId;
  plannedMinutes: number; // multiples of 15 min
  loggedFocusMinutes: number;
  status: TaskStatus;
  isFoundation: TaskFoundation;
  source: TaskSource;
  externalId: string | null;
}

export interface DayPlan {
  dateKey: string; // YYYY-MM-DD
  tasks: TaskBlock[];
}

export interface FocusSession {
  id: string;
  taskId: string;
  mode: FocusMode;
  startedAt: number; // epoch ms
  endedAt: number | null;
  effectiveFocusSeconds: number;
  completedPomodoros: number;
  lootEarned: number;
  lootType: LootType;
}

export interface LootWallet {
  balancesByLootType: Record<LootType, number>;
  totalLifetimeLoot: number;
}

// --- Reserved V2 / V3 / V4 Contracts ---

export interface AvatarProfile {
  spritePackId: string;
  equippedItems: string[];
  unlockedItems: string[];
  currentActivityAnimation: CategoryId | 'break' | 'idle';
}

export type ExternalProvider =
  | 'strava'
  | 'apple_health'
  | 'health_connect'
  | 'google_calendar';

export interface ExternalConnection {
  provider: ExternalProvider;
  status: 'disconnected' | 'connected' | 'error';
  lastSyncedAt: number | null;
  categoryMapping: Partial<Record<string, CategoryId>>;
}

export interface FriendPresence {
  userId: string;
  displayName: string;
  avatarSnapshot: AvatarProfile;
  currentCategoryId: CategoryId | null;
  sessionStartedAt: number | null;
  isInBreak: boolean;
  visibilityMode: 'friends' | 'private';
}

export interface CoworkRoom {
  id: string;
  name: string;
  participants: FriendPresence[];
}

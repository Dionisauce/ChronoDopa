import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as Haptics from 'expo-haptics';
import {
  createEmptyLootWallet,
  DEFAULT_USER_SETTINGS,
  getWeekSlots,
  toDateKey,
} from '@/domain/defaults';
import {
  AvatarProfile,
  CategoryId,
  DayPlan,
  ExternalConnection,
  ExternalProvider,
  LootType,
  LootWallet,
  TaskBlock,
  UserSettings,
} from '@/domain/types';
import { DEFAULT_AVATAR_PROFILE } from '@/domain/avatarCatalog';
import {
  getAvatarProfile,
  purchaseAndEquipCosmetic,
} from '@/data/repositories/avatarRepository';
import {
  getExternalConnections,
  setExternalConnectionStatus,
} from '@/data/repositories/externalConnectionRepository';
import { syncExternalProvider } from '@/integrations/syncEngine';
import { SyncImportResult } from '@/integrations/types';
import {
  getUserSettings,
  updateUserSettings,
} from '@/data/repositories/settingsRepository';
import { creditLoot, getLootWallet } from '@/data/repositories/walletRepository';
import {
  createTaskBlock,
  DayRibbonSummary,
  deleteTaskBlock,
  getOrCreateDayPlan,
  getWeekSummaries,
  updateTaskBlock,
  UpdateTaskPatch,
} from '@/data/repositories/dayPlanRepository';

interface AppContextValue {
  isReady: boolean;
  todayKey: string;
  selectedDateKey: string;
  setSelectedDateKey: (dateKey: string) => void;
  settings: UserSettings;
  wallet: LootWallet;
  avatarProfile: AvatarProfile;
  externalConnections: ExternalConnection[];
  importBanner: string | null;
  dismissImportBanner: () => void;
  dayPlan: DayPlan;
  weekSummaries: Record<string, DayRibbonSummary>;
  activeTaskId: string | null;
  setActiveTaskId: (taskId: string | null) => void;
  dataRevision: number;
  bumpDataRevision: () => void;
  toggleSound: () => Promise<void>;
  patchSettings: (patch: Partial<UserSettings>) => Promise<void>;
  addTask: (input: {
    title: string;
    categoryId: CategoryId;
    plannedMinutes: number;
  }) => Promise<TaskBlock>;
  editTask: (taskId: string, patch: UpdateTaskPatch) => Promise<void>;
  adjustFoundationTask: (task: TaskBlock, deltaMinutes: number) => Promise<void>;
  toggleTaskCompleted: (task: TaskBlock) => Promise<void>;
  removeTask: (taskId: string) => Promise<void>;
  earnLoot: (lootType: LootType, amount: number) => Promise<void>;
  markTaskCompleted: (taskId: string) => Promise<void>;
  buyOrEquipCosmetic: (itemId: string) => Promise<boolean>;
  connectAndSyncProvider: (
    provider: ExternalProvider
  ) => Promise<SyncImportResult>;
  disconnectProvider: (provider: ExternalProvider) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function pickDefaultActiveTaskId(tasks: readonly TaskBlock[]): string | null {
  const firstPendingFocus = tasks.find(
    (t) => t.categoryId !== 'sleep' && t.status !== 'completed'
  );
  if (firstPendingFocus) return firstPendingFocus.id;
  const firstNonSleep = tasks.find((t) => t.categoryId !== 'sleep');
  return firstNonSleep?.id ?? tasks[0]?.id ?? null;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const todayKey = useMemo(() => toDateKey(), []);
  const [isReady, setIsReady] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [wallet, setWallet] = useState<LootWallet>(createEmptyLootWallet);
  const [avatarProfile, setAvatarProfile] = useState<AvatarProfile>(
    DEFAULT_AVATAR_PROFILE
  );
  const [externalConnections, setExternalConnections] = useState<
    ExternalConnection[]
  >([]);
  const [importBanner, setImportBanner] = useState<string | null>(null);
  const [dayPlan, setDayPlan] = useState<DayPlan>({
    dateKey: todayKey,
    tasks: [],
  });
  const [weekSummaries, setWeekSummaries] = useState<
    Record<string, DayRibbonSummary>
  >({});
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [dataRevision, setDataRevision] = useState(0);
  const bumpDataRevision = useCallback(() => {
    setDataRevision((n) => n + 1);
  }, []);

  const triggerHaptic = useCallback(
    (kind: 'selection' | 'light' = 'selection') => {
      if (!settings.hapticsEnabled) return;
      if (kind === 'light') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } else {
        Haptics.selectionAsync().catch(() => {});
      }
    },
    [settings.hapticsEnabled]
  );

  const loadDayAndWeek = useCallback(
    async (dateKey: string, currentSettings: UserSettings) => {
      const weekKeys = getWeekSlots(dateKey, todayKey).map((s) => s.dateKey);
      const plan = await getOrCreateDayPlan(dateKey, currentSettings);
      const summaries = await getWeekSummaries(weekKeys, currentSettings);
      return { plan, summaries };
    },
    [todayKey]
  );

  // Initial bootstrap
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [loadedSettings, loadedWallet, loadedAvatar, loadedConnections] =
          await Promise.all([
            getUserSettings(),
            getLootWallet(),
            getAvatarProfile(),
            getExternalConnections(),
          ]);
        const { plan, summaries } = await loadDayAndWeek(
          selectedDateKey,
          loadedSettings
        );
        if (active) {
          setSettings(loadedSettings);
          setWallet(loadedWallet);
          setAvatarProfile(loadedAvatar);
          setExternalConnections(loadedConnections);
          setDayPlan(plan);
          setWeekSummaries(summaries);
          setActiveTaskId(pickDefaultActiveTaskId(plan.tasks));
        }
      } finally {
        if (active) {
          setIsReady(true);
        }
      }
    })();

    return () => {
      active = false;
    };
    // Run initial hydration once; subsequent date changes handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reload DayPlan & Week summaries when selectedDateKey changes
  useEffect(() => {
    if (!isReady) return;
    let active = true;
    (async () => {
      const { plan, summaries } = await loadDayAndWeek(
        selectedDateKey,
        settings
      );
      if (active) {
        setDayPlan(plan);
        setWeekSummaries(summaries);
        setActiveTaskId((prev) =>
          prev && plan.tasks.some((t) => t.id === prev)
            ? prev
            : pickDefaultActiveTaskId(plan.tasks)
        );
      }
    })();

    return () => {
      active = false;
    };
  }, [isReady, selectedDateKey, settings, loadDayAndWeek]);

  const refreshCurrentDay = useCallback(async () => {
    const { plan, summaries } = await loadDayAndWeek(selectedDateKey, settings);
    setDayPlan(plan);
    setWeekSummaries(summaries);
    setActiveTaskId((prev) =>
      prev && plan.tasks.some((t) => t.id === prev)
        ? prev
        : pickDefaultActiveTaskId(plan.tasks)
    );
    setDataRevision((n) => n + 1);
  }, [loadDayAndWeek, selectedDateKey, settings]);

  const patchSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      triggerHaptic('selection');
      setSettings((prev) => ({ ...prev, ...patch }));
      try {
        const persisted = await updateUserSettings(patch);
        setSettings(persisted);
      } catch {
        // Keep optimistic state if write fails transiently
      }
    },
    [triggerHaptic]
  );

  const toggleSound = useCallback(async () => {
    await patchSettings({ soundEnabled: !settings.soundEnabled });
  }, [patchSettings, settings.soundEnabled]);

  const addTask = useCallback(
    async (input: {
      title: string;
      categoryId: CategoryId;
      plannedMinutes: number;
    }) => {
      triggerHaptic('light');
      const created = await createTaskBlock({
        dateKey: selectedDateKey,
        ...input,
      });
      await refreshCurrentDay();
      return created;
    },
    [refreshCurrentDay, selectedDateKey, triggerHaptic]
  );

  const editTask = useCallback(
    async (taskId: string, patch: UpdateTaskPatch) => {
      triggerHaptic('selection');
      await updateTaskBlock(taskId, patch);
      await refreshCurrentDay();
    },
    [refreshCurrentDay, triggerHaptic]
  );

  const adjustFoundationTask = useCallback(
    async (task: TaskBlock, deltaMinutes: number) => {
      const nextMinutes = Math.max(
        30,
        Math.min(720, task.plannedMinutes + deltaMinutes)
      );
      if (nextMinutes === task.plannedMinutes) return;
      triggerHaptic('selection');
      await updateTaskBlock(task.id, { plannedMinutes: nextMinutes });
      await refreshCurrentDay();
    },
    [refreshCurrentDay, triggerHaptic]
  );

  const toggleTaskCompleted = useCallback(
    async (task: TaskBlock) => {
      const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
      triggerHaptic('light');
      await updateTaskBlock(task.id, { status: nextStatus });
      await refreshCurrentDay();
    },
    [refreshCurrentDay, triggerHaptic]
  );

  const removeTask = useCallback(
    async (taskId: string) => {
      triggerHaptic('selection');
      await deleteTaskBlock(taskId);
      await refreshCurrentDay();
    },
    [refreshCurrentDay, triggerHaptic]
  );

  const earnLoot = useCallback(async (lootType: LootType, amount: number) => {
    if (amount <= 0) return;
    setWallet((prev) => ({
      balancesByLootType: {
        ...prev.balancesByLootType,
        [lootType]: (prev.balancesByLootType[lootType] ?? 0) + amount,
      },
      totalLifetimeLoot: prev.totalLifetimeLoot + amount,
    }));
    try {
      const updated = await creditLoot(lootType, amount);
      setWallet(updated);
    } catch {
      // Keep optimistic wallet count if write transiently fails
    }
  }, []);

  const markTaskCompleted = useCallback(
    async (taskId: string) => {
      await updateTaskBlock(taskId, { status: 'completed' });
      await refreshCurrentDay();
    },
    [refreshCurrentDay]
  );

  const buyOrEquipCosmetic = useCallback(
    async (itemId: string): Promise<boolean> => {
      const res = await purchaseAndEquipCosmetic(itemId);
      setAvatarProfile(res.profile);
      setWallet(res.wallet);
      if (res.ok) {
        triggerHaptic('light');
      }
      return res.ok;
    },
    [triggerHaptic]
  );

  const connectAndSyncProvider = useCallback(
    async (provider: ExternalProvider): Promise<SyncImportResult> => {
      const result = await syncExternalProvider(
        provider,
        selectedDateKey,
        settings
      );
      const [updatedConnections, updatedWallet] = await Promise.all([
        getExternalConnections(),
        getLootWallet(),
      ]);
      setExternalConnections(updatedConnections);
      setWallet(updatedWallet);
      await refreshCurrentDay();

      if (result.bannerMessage) {
        triggerHaptic('light');
        setImportBanner(result.bannerMessage);
      }
      return result;
    },
    [refreshCurrentDay, selectedDateKey, settings, triggerHaptic]
  );

  const disconnectProvider = useCallback(
    async (provider: ExternalProvider) => {
      const updated = await setExternalConnectionStatus(
        provider,
        'disconnected'
      );
      setExternalConnections(updated);
      triggerHaptic('selection');
    },
    [triggerHaptic]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      isReady,
      todayKey,
      selectedDateKey,
      setSelectedDateKey,
      settings,
      wallet,
      avatarProfile,
      externalConnections,
      importBanner,
      dismissImportBanner: () => setImportBanner(null),
      dayPlan,
      weekSummaries,
      activeTaskId,
      setActiveTaskId,
      dataRevision,
      bumpDataRevision,
      toggleSound,
      patchSettings,
      addTask,
      editTask,
      adjustFoundationTask,
      toggleTaskCompleted,
      removeTask,
      earnLoot,
      markTaskCompleted,
      buyOrEquipCosmetic,
      connectAndSyncProvider,
      disconnectProvider,
    }),
    [
      isReady,
      todayKey,
      selectedDateKey,
      settings,
      wallet,
      avatarProfile,
      externalConnections,
      importBanner,
      dayPlan,
      weekSummaries,
      activeTaskId,
      dataRevision,
      bumpDataRevision,
      toggleSound,
      patchSettings,
      addTask,
      editTask,
      adjustFoundationTask,
      toggleTaskCompleted,
      removeTask,
      earnLoot,
      markTaskCompleted,
      buyOrEquipCosmetic,
      connectAndSyncProvider,
      disconnectProvider,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}

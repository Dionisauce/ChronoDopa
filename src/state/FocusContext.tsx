import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as Haptics from 'expo-haptics';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { FocusMode, TaskBlock } from '@/domain/types';
import {
  applyManualHourglassTap,
  createInitialFocusState,
  FocusEngineState,
  MISSION_COMPLETE_BONUS_LOOT,
  pauseFocus,
  reconcileFocusTick,
  skipCurrentStage,
  startOrResumeFocus,
} from '@/engines/focusEngine';
import {
  clearFocusRuntimeSnapshot,
  loadFocusRuntimeSnapshot,
  recordFocusSession,
  saveFocusRuntimeSnapshot,
} from '@/data/repositories/focusSessionRepository';
import {
  cancelFocusStageNotification,
  scheduleFocusStageNotification,
} from '@/services/notificationService';
import { playChime } from '@/services/soundService';
import { LootDropEvent } from '@/components/focus/FloatingLootOverlay';
import { useApp } from './AppContext';

interface FocusContextValue {
  focusState: FocusEngineState;
  activeTask: TaskBlock | null;
  lootDrops: readonly LootDropEvent[];
  backgroundRecap: string | null;
  dismissBackgroundRecap: () => void;
  setMode: (mode: FocusMode) => void;
  toggleStartPause: () => void;
  skipStage: () => void;
  tapHourglass: () => void;
  completeActiveMission: () => Promise<void>;
}

const FocusContext = createContext<FocusContextValue | null>(null);

export function FocusProvider({ children }: { children: React.ReactNode }) {
  const {
    isReady,
    settings,
    dayPlan,
    activeTaskId,
    setActiveTaskId,
    earnLoot,
    markTaskCompleted,
  } = useApp();

  const activeTask = useMemo<TaskBlock | null>(() => {
    if (activeTaskId) {
      const found = dayPlan.tasks.find((t) => t.id === activeTaskId);
      if (found) return found;
    }
    return (
      dayPlan.tasks.find((t) => t.categoryId !== 'sleep') ??
      dayPlan.tasks[0] ??
      null
    );
  }, [activeTaskId, dayPlan.tasks]);

  const activeCategory =
    CATEGORY_BY_ID[activeTask?.categoryId ?? 'work'] ?? CATEGORY_BY_ID.work;

  const [focusState, setFocusState] = useState<FocusEngineState>(() =>
    createInitialFocusState(activeTask, 'pomodoro', settings)
  );
  const [lootDrops, setLootDrops] = useState<LootDropEvent[]>([]);
  const [backgroundRecap, setBackgroundRecap] = useState<string | null>(null);

  const stateRef = useRef(focusState);
  useEffect(() => {
    stateRef.current = focusState;
  }, [focusState]);
  const hydratedSnapshotRef = useRef(false);
  const appStateRef = useRef<AppStateStatus>(
    (AppState.currentState as AppStateStatus) ?? 'active'
  );
  const backgroundedAtRef = useRef<number | null>(null);
  const dropCounterRef = useRef(0);

  const spawnDrop = useCallback(
    (label: string, accentColor: string, isBonus = false) => {
      dropCounterRef.current += 1;
      const id = `drop-${Date.now()}-${dropCounterRef.current}`;
      const offsetX = isBonus ? 0 : ((dropCounterRef.current % 3) - 1) * 28;
      setLootDrops((prev) => [
        ...prev.slice(-4),
        { id, label, accentColor, isBonus, offsetX },
      ]);
      setTimeout(() => {
        setLootDrops((prev) => prev.filter((item) => item.id !== id));
      }, isBonus ? 1500 : 1150);
    },
    []
  );

  const showRecap = useCallback((message: string) => {
    setBackgroundRecap(message);
    setTimeout(() => {
      setBackgroundRecap((prev) => (prev === message ? null : prev));
    }, 4500);
  }, []);

  const persistSnapshot = useCallback((next: FocusEngineState) => {
    if (next.status === 'IDLE' && next.effectiveFocusSeconds === 0) {
      clearFocusRuntimeSnapshot().catch(() => {});
    } else {
      saveFocusRuntimeSnapshot(next).catch(() => {});
    }
  }, []);

  // Reconcile wall-clock progress and emit rewards/sounds/haptics
  const applyReconciliation = useCallback(
    (nowMs: number, fromBackground: boolean) => {
      const current = stateRef.current;
      const outcome = reconcileFocusTick(current, nowMs, settings);
      const next = outcome.nextState;
      const totalLoot = outcome.passiveLootDelta + outcome.bonusLootDelta;

      if (
        next !== current ||
        totalLoot > 0 ||
        outcome.stageCompleted !== null
      ) {
        stateRef.current = next;
        setFocusState(next);
        persistSnapshot(next);
      }

      if (totalLoot > 0) {
        const cat =
          CATEGORY_BY_ID[activeTask?.categoryId ?? 'work'] ??
          CATEGORY_BY_ID.work;
        earnLoot(cat.lootType, totalLoot).catch(() => {});

        if (fromBackground) {
          showRecap(
            `+${totalLoot} ${cat.lootIcon} récoltés pendant ton focus !`
          );
          spawnDrop(`+${totalLoot} ${cat.lootIcon}`, cat.colorHex, true);
        } else if (outcome.bonusLootDelta > 0) {
          spawnDrop(
            `+${outcome.bonusLootDelta} ${cat.lootIcon} Coffre !`,
            cat.colorHex,
            true
          );
        } else if (outcome.passiveLootDelta > 0) {
          spawnDrop(`+${outcome.passiveLootDelta} ${cat.lootIcon}`, cat.colorHex);
          if (settings.soundEnabled) {
            playChime('drop').catch(() => {});
          }
          if (settings.hapticsEnabled) {
            Haptics.selectionAsync().catch(() => {});
          }
        }
      }

      if (outcome.stageCompleted === 'work') {
        cancelFocusStageNotification().catch(() => {});
        if (settings.soundEnabled) {
          playChime('complete').catch(() => {});
        }
        if (settings.hapticsEnabled) {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
        }
        if (activeTask && next.effectiveFocusSeconds > 0) {
          recordFocusSession({
            taskId: activeTask.id,
            mode: next.mode,
            startedAt: next.sessionStartedAt ?? nowMs,
            endedAt: nowMs,
            effectiveFocusSeconds: next.effectiveFocusSeconds,
            completedPomodoros: next.completedPomodoros,
            lootEarned: next.sessionLootEarned,
            lootType: activeCategory.lootType,
          }).catch(() => {});
        }
      } else if (outcome.stageCompleted === 'break') {
        cancelFocusStageNotification().catch(() => {});
        if (settings.soundEnabled) {
          playChime('break').catch(() => {});
        }
        if (settings.hapticsEnabled) {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
        }
      }
    },
    [
      activeCategory.lootType,
      activeTask,
      earnLoot,
      persistSnapshot,
      settings,
      showRecap,
      spawnDrop,
    ]
  );

  // Restore saved runtime snapshot on cold boot (if app was killed while running/paused)
  useEffect(() => {
    if (!isReady || hydratedSnapshotRef.current) return;
    hydratedSnapshotRef.current = true;

    (async () => {
      const saved = await loadFocusRuntimeSnapshot();
      if (saved && saved.status !== 'IDLE') {
        if (saved.taskId) {
          setActiveTaskId(saved.taskId);
        }
        const nowMs = Date.now();
        const outcome = reconcileFocusTick(saved, nowMs, settings);
        stateRef.current = outcome.nextState;
        setFocusState(outcome.nextState);
        persistSnapshot(outcome.nextState);

        const totalLoot = outcome.passiveLootDelta + outcome.bonusLootDelta;
        if (totalLoot > 0) {
          const cat =
            CATEGORY_BY_ID[activeTask?.categoryId ?? 'work'] ??
            CATEGORY_BY_ID.work;
          earnLoot(cat.lootType, totalLoot).catch(() => {});
          showRecap(
            `+${totalLoot} ${cat.lootIcon} récoltés pendant ton absence !`
          );
        }
      } else if (activeTask) {
        const fresh = createInitialFocusState(activeTask, 'pomodoro', settings);
        stateRef.current = fresh;
        setFocusState(fresh);
      }
    })();
  }, [
    activeTask,
    earnLoot,
    isReady,
    persistSnapshot,
    setActiveTaskId,
    settings,
    showRecap,
  ]);

  // Sync IDLE timer when user selects a different task
  useEffect(() => {
    if (!activeTask) return;
    const current = stateRef.current;
    const isRunning =
      current.status === 'RUNNING_WORK' || current.status === 'RUNNING_BREAK';
    if (isRunning) return;
    if (current.taskId === activeTask.id && current.status !== 'IDLE') return;

    const next = createInitialFocusState(activeTask, current.mode, settings);
    stateRef.current = next;
    setFocusState(next);
  }, [activeTask, settings]);

  // 1-second UI tick driven strictly by wall-clock targetEndTimestamp
  const isRunning =
    focusState.status === 'RUNNING_WORK' ||
    focusState.status === 'RUNNING_BREAK';

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      applyReconciliation(Date.now(), false);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning, applyReconciliation]);

  // Background / foreground AppState listener
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextAppState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextAppState;

      if (prev === 'active' && nextAppState !== 'active') {
        backgroundedAtRef.current = Date.now();
        persistSnapshot(stateRef.current);
      } else if (prev !== 'active' && nextAppState === 'active') {
        const awayMs = backgroundedAtRef.current
          ? Date.now() - backgroundedAtRef.current
          : 0;
        backgroundedAtRef.current = null;
        applyReconciliation(Date.now(), awayMs >= 4000);
      }
    });

    return () => sub.remove();
  }, [applyReconciliation, persistSnapshot]);

  const setMode = useCallback(
    (mode: FocusMode) => {
      const current = stateRef.current;
      if (current.mode === mode) return;
      cancelFocusStageNotification().catch(() => {});
      if (settings.hapticsEnabled) {
        Haptics.selectionAsync().catch(() => {});
      }
      const next = createInitialFocusState(activeTask, mode, settings);
      stateRef.current = next;
      setFocusState(next);
      persistSnapshot(next);
    },
    [activeTask, persistSnapshot, settings]
  );

  const toggleStartPause = useCallback(() => {
    const nowMs = Date.now();
    const current = stateRef.current;
    const runningNow =
      current.status === 'RUNNING_WORK' || current.status === 'RUNNING_BREAK';

    if (runningNow) {
      const paused = pauseFocus(current, nowMs, settings);
      stateRef.current = paused.nextState;
      setFocusState(paused.nextState);
      persistSnapshot(paused.nextState);
      cancelFocusStageNotification().catch(() => {});
      if (paused.passiveLootDelta > 0) {
        earnLoot(activeCategory.lootType, paused.passiveLootDelta).catch(
          () => {}
        );
      }
      if (settings.hapticsEnabled) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      return;
    }

    const started = startOrResumeFocus(current, nowMs, settings);
    stateRef.current = started;
    setFocusState(started);
    persistSnapshot(started);

    if (started.status === 'RUNNING_BREAK' && settings.soundEnabled) {
      playChime('break').catch(() => {});
    }
    if (settings.hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }

    if (started.targetEndTimestamp) {
      const isBreak = started.status === 'RUNNING_BREAK';
      scheduleFocusStageNotification({
        targetEndTimestamp: started.targetEndTimestamp,
        title: isBreak ? 'Pause terminée 🌿' : 'Bloc Focus terminé !',
        body: isBreak
          ? 'Prêt pour le prochain cycle de focus ?'
          : `+15 ${activeCategory.lootIcon} coffre bonus prêt à être récupéré.`,
      }).catch(() => {});
    }
  }, [
    activeCategory.lootIcon,
    activeCategory.lootType,
    earnLoot,
    persistSnapshot,
    settings,
  ]);

  const skipStage = useCallback(() => {
    cancelFocusStageNotification().catch(() => {});
    const next = skipCurrentStage(stateRef.current, activeTask, settings);
    stateRef.current = next;
    setFocusState(next);
    persistSnapshot(next);
    if (settings.hapticsEnabled) {
      Haptics.selectionAsync().catch(() => {});
    }
  }, [activeTask, persistSnapshot, settings]);

  const tapHourglass = useCallback(() => {
    const nowMs = Date.now();
    const res = applyManualHourglassTap(stateRef.current, nowMs);
    if (!res.awarded) return;

    stateRef.current = res.nextState;
    setFocusState(res.nextState);
    earnLoot(activeCategory.lootType, 1).catch(() => {});
    spawnDrop(`+1 ${activeCategory.lootIcon}`, activeCategory.colorHex);
    if (settings.soundEnabled) {
      playChime('drop').catch(() => {});
    }
    if (settings.hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, [activeCategory, earnLoot, settings, spawnDrop]);

  const completeActiveMission = useCallback(async () => {
    const nowMs = Date.now();
    const reconciled = reconcileFocusTick(stateRef.current, nowMs, settings);
    const current = reconciled.nextState;
    cancelFocusStageNotification().catch(() => {});

    const bonus = MISSION_COMPLETE_BONUS_LOOT + reconciled.passiveLootDelta;
    await earnLoot(activeCategory.lootType, bonus);
    spawnDrop(
      `+${MISSION_COMPLETE_BONUS_LOOT} ${activeCategory.lootIcon} Mission !`,
      activeCategory.colorHex,
      true
    );

    if (settings.soundEnabled) {
      playChime('complete').catch(() => {});
    }
    if (settings.hapticsEnabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    }

    if (activeTask) {
      await recordFocusSession({
        taskId: activeTask.id,
        mode: current.mode,
        startedAt: current.sessionStartedAt ?? nowMs,
        endedAt: nowMs,
        effectiveFocusSeconds: Math.max(60, current.effectiveFocusSeconds),
        completedPomodoros: current.completedPomodoros,
        lootEarned: current.sessionLootEarned + bonus,
        lootType: activeCategory.lootType,
      }).catch(() => {});
      await markTaskCompleted(activeTask.id);
    }

    const reset = createInitialFocusState(activeTask, current.mode, settings);
    stateRef.current = reset;
    setFocusState(reset);
    clearFocusRuntimeSnapshot().catch(() => {});
  }, [
    activeCategory,
    activeTask,
    earnLoot,
    markTaskCompleted,
    settings,
    spawnDrop,
  ]);

  const value = useMemo<FocusContextValue>(
    () => ({
      focusState,
      activeTask,
      lootDrops,
      backgroundRecap,
      dismissBackgroundRecap: () => setBackgroundRecap(null),
      setMode,
      toggleStartPause,
      skipStage,
      tapHourglass,
      completeActiveMission,
    }),
    [
      focusState,
      activeTask,
      lootDrops,
      backgroundRecap,
      setMode,
      toggleStartPause,
      skipStage,
      tapHourglass,
      completeActiveMission,
    ]
  );

  return (
    <FocusContext.Provider value={value}>{children}</FocusContext.Provider>
  );
}

export function useFocus(): FocusContextValue {
  const ctx = useContext(FocusContext);
  if (!ctx) {
    throw new Error('useFocus must be used within FocusProvider');
  }
  return ctx;
}

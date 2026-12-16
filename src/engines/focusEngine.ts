import { FocusMode, TaskBlock, UserSettings } from '@/domain/types';

export type FocusStatus =
  | 'IDLE'
  | 'RUNNING_WORK'
  | 'PAUSED_WORK'
  | 'STAGE_COMPLETE'
  | 'RUNNING_BREAK'
  | 'PAUSED_BREAK';

export const PASSIVE_LOOT_INTERVAL_SECONDS = 6;
export const POMODORO_BONUS_LOOT = 15;
export const MISSION_COMPLETE_BONUS_LOOT = 25;
export const MAX_MANUAL_TAPS_PER_MINUTE = 6;

export interface FocusEngineState {
  status: FocusStatus;
  taskId: string | null;
  mode: FocusMode;
  stageDurationSeconds: number;
  remainingSeconds: number;
  targetEndTimestamp: number | null;
  lastTickTimestamp: number | null;
  sessionStartedAt: number | null;
  effectiveFocusSeconds: number;
  lootRemainderSeconds: number;
  sessionLootEarned: number;
  completedPomodoros: number;
  totalCycles: number;
  currentCycle: number;
  manualTapTimestamps: number[];
}

export interface FocusTickOutcome {
  nextState: FocusEngineState;
  passiveLootDelta: number;
  bonusLootDelta: number;
  stageCompleted: 'work' | 'break' | null;
  elapsedWorkSeconds: number;
}

export function computeSuggestedCycles(plannedMinutes: number): number {
  return Math.max(1, Math.min(6, Math.round(plannedMinutes / 30)));
}

export function getWorkStageSeconds(
  mode: FocusMode,
  task: Pick<TaskBlock, 'plannedMinutes'> | null | undefined,
  settings: Pick<UserSettings, 'pomodoroWorkMinutes'>
): number {
  if (mode === 'flow') {
    const mins = Math.max(5, task?.plannedMinutes ?? settings.pomodoroWorkMinutes);
    return mins * 60;
  }
  return Math.max(1, settings.pomodoroWorkMinutes) * 60;
}

export function getBreakStageSeconds(
  settings: Pick<UserSettings, 'pomodoroBreakMinutes'>
): number {
  return Math.max(1, settings.pomodoroBreakMinutes) * 60;
}

export function createInitialFocusState(
  task: Pick<TaskBlock, 'id' | 'plannedMinutes'> | null | undefined,
  mode: FocusMode,
  settings: Pick<UserSettings, 'pomodoroWorkMinutes' | 'pomodoroBreakMinutes'>
): FocusEngineState {
  const workSeconds = getWorkStageSeconds(mode, task, settings);
  return {
    status: 'IDLE',
    taskId: task?.id ?? null,
    mode,
    stageDurationSeconds: workSeconds,
    remainingSeconds: workSeconds,
    targetEndTimestamp: null,
    lastTickTimestamp: null,
    sessionStartedAt: null,
    effectiveFocusSeconds: 0,
    lootRemainderSeconds: 0,
    sessionLootEarned: 0,
    completedPomodoros: 0,
    totalCycles: computeSuggestedCycles(task?.plannedMinutes ?? 120),
    currentCycle: 1,
    manualTapTimestamps: [],
  };
}

export function startOrResumeFocus(
  state: FocusEngineState,
  nowMs: number,
  settings: Pick<UserSettings, 'pomodoroWorkMinutes' | 'pomodoroBreakMinutes'>
): FocusEngineState {
  if (state.status === 'RUNNING_WORK' || state.status === 'RUNNING_BREAK') {
    return state;
  }

  // Starting Break right after Work stage completed
  if (state.status === 'STAGE_COMPLETE') {
    const breakSeconds = getBreakStageSeconds(settings);
    return {
      ...state,
      status: 'RUNNING_BREAK',
      stageDurationSeconds: breakSeconds,
      remainingSeconds: breakSeconds,
      targetEndTimestamp: nowMs + breakSeconds * 1000,
      lastTickTimestamp: nowMs,
    };
  }

  const nextStatus: FocusStatus =
    state.status === 'PAUSED_BREAK' ? 'RUNNING_BREAK' : 'RUNNING_WORK';
  const remaining = Math.max(1, state.remainingSeconds);

  return {
    ...state,
    status: nextStatus,
    targetEndTimestamp: nowMs + remaining * 1000,
    lastTickTimestamp: nowMs,
    sessionStartedAt: state.sessionStartedAt ?? nowMs,
  };
}

export function reconcileFocusTick(
  state: FocusEngineState,
  nowMs: number,
  settings: Pick<UserSettings, 'pomodoroWorkMinutes' | 'pomodoroBreakMinutes'>
): FocusTickOutcome {
  if (
    (state.status !== 'RUNNING_WORK' && state.status !== 'RUNNING_BREAK') ||
    state.targetEndTimestamp === null
  ) {
    return {
      nextState: state,
      passiveLootDelta: 0,
      bonusLootDelta: 0,
      stageCompleted: null,
      elapsedWorkSeconds: 0,
    };
  }

  const prevTimestamp = state.lastTickTimestamp ?? nowMs;
  // Cap effective wall-clock span at stage end so backgrounding past completion
  // never over-credits loot after the timer already finished.
  const effectiveNow = Math.min(nowMs, state.targetEndTimestamp);
  const deltaSeconds = Math.max(0, (effectiveNow - prevTimestamp) / 1000);
  const remainingSeconds = Math.max(
    0,
    Math.ceil((state.targetEndTimestamp - nowMs) / 1000)
  );

  if (state.status === 'RUNNING_WORK') {
    const totalCarry = state.lootRemainderSeconds + deltaSeconds;
    const passiveLootDelta = Math.floor(
      totalCarry / PASSIVE_LOOT_INTERVAL_SECONDS
    );
    const nextRemainder = totalCarry % PASSIVE_LOOT_INTERVAL_SECONDS;
    const elapsedWorkSeconds = deltaSeconds;

    if (remainingSeconds <= 0) {
      const bonusLootDelta = POMODORO_BONUS_LOOT;
      const nextCompletedPomodoros =
        state.mode === 'pomodoro'
          ? state.completedPomodoros + 1
          : state.completedPomodoros;

      // In Pomodoro mode: wait in STAGE_COMPLETE (ready for 5m Break)
      // In Flow mode: return calmly to IDLE with full stage completed
      const nextStatus: FocusStatus =
        state.mode === 'pomodoro' ? 'STAGE_COMPLETE' : 'IDLE';
      const resetRemaining =
        state.mode === 'pomodoro'
          ? getBreakStageSeconds(settings)
          : state.stageDurationSeconds;

      return {
        nextState: {
          ...state,
          status: nextStatus,
          remainingSeconds: resetRemaining,
          stageDurationSeconds:
            state.mode === 'pomodoro'
              ? resetRemaining
              : state.stageDurationSeconds,
          targetEndTimestamp: null,
          lastTickTimestamp: null,
          effectiveFocusSeconds:
            state.effectiveFocusSeconds + elapsedWorkSeconds,
          lootRemainderSeconds: 0,
          sessionLootEarned:
            state.sessionLootEarned + passiveLootDelta + bonusLootDelta,
          completedPomodoros: nextCompletedPomodoros,
        },
        passiveLootDelta,
        bonusLootDelta,
        stageCompleted: 'work',
        elapsedWorkSeconds,
      };
    }

    return {
      nextState: {
        ...state,
        remainingSeconds,
        lastTickTimestamp: effectiveNow,
        effectiveFocusSeconds: state.effectiveFocusSeconds + elapsedWorkSeconds,
        lootRemainderSeconds: nextRemainder,
        sessionLootEarned: state.sessionLootEarned + passiveLootDelta,
      },
      passiveLootDelta,
      bonusLootDelta: 0,
      stageCompleted: null,
      elapsedWorkSeconds,
    };
  }

  // RUNNING_BREAK
  if (remainingSeconds <= 0) {
    const workSeconds = Math.max(1, settings.pomodoroWorkMinutes) * 60;
    return {
      nextState: {
        ...state,
        status: 'IDLE',
        stageDurationSeconds: workSeconds,
        remainingSeconds: workSeconds,
        targetEndTimestamp: null,
        lastTickTimestamp: null,
        currentCycle: Math.min(state.totalCycles, state.currentCycle + 1),
      },
      passiveLootDelta: 0,
      bonusLootDelta: 0,
      stageCompleted: 'break',
      elapsedWorkSeconds: 0,
    };
  }

  return {
    nextState: {
      ...state,
      remainingSeconds,
      lastTickTimestamp: effectiveNow,
    },
    passiveLootDelta: 0,
    bonusLootDelta: 0,
    stageCompleted: null,
    elapsedWorkSeconds: 0,
  };
}

export function pauseFocus(
  state: FocusEngineState,
  nowMs: number,
  settings: Pick<UserSettings, 'pomodoroWorkMinutes' | 'pomodoroBreakMinutes'>
): FocusTickOutcome {
  const reconciled = reconcileFocusTick(state, nowMs, settings);
  const current = reconciled.nextState;
  if (current.status === 'RUNNING_WORK') {
    return {
      ...reconciled,
      nextState: {
        ...current,
        status: 'PAUSED_WORK',
        targetEndTimestamp: null,
        lastTickTimestamp: null,
      },
    };
  }
  if (current.status === 'RUNNING_BREAK') {
    return {
      ...reconciled,
      nextState: {
        ...current,
        status: 'PAUSED_BREAK',
        targetEndTimestamp: null,
        lastTickTimestamp: null,
      },
    };
  }
  return reconciled;
}

export function skipCurrentStage(
  state: FocusEngineState,
  task: Pick<TaskBlock, 'plannedMinutes'> | null | undefined,
  settings: Pick<UserSettings, 'pomodoroWorkMinutes' | 'pomodoroBreakMinutes'>
): FocusEngineState {
  if (state.mode === 'flow') {
    const workSeconds = getWorkStageSeconds('flow', task, settings);
    return {
      ...state,
      status: 'IDLE',
      stageDurationSeconds: workSeconds,
      remainingSeconds: workSeconds,
      targetEndTimestamp: null,
      lastTickTimestamp: null,
      lootRemainderSeconds: 0,
    };
  }

  const isWorkPhase =
    state.status === 'IDLE' ||
    state.status === 'RUNNING_WORK' ||
    state.status === 'PAUSED_WORK';

  if (isWorkPhase) {
    const breakSeconds = getBreakStageSeconds(settings);
    return {
      ...state,
      status: 'STAGE_COMPLETE',
      stageDurationSeconds: breakSeconds,
      remainingSeconds: breakSeconds,
      targetEndTimestamp: null,
      lastTickTimestamp: null,
      lootRemainderSeconds: 0,
    };
  }

  // Skipping break -> next work cycle ready
  const workSeconds = getWorkStageSeconds('pomodoro', task, settings);
  return {
    ...state,
    status: 'IDLE',
    stageDurationSeconds: workSeconds,
    remainingSeconds: workSeconds,
    targetEndTimestamp: null,
    lastTickTimestamp: null,
    currentCycle: Math.min(state.totalCycles, state.currentCycle + 1),
  };
}

export function applyManualHourglassTap(
  state: FocusEngineState,
  nowMs: number
): { nextState: FocusEngineState; awarded: boolean } {
  if (state.status !== 'RUNNING_WORK') {
    return { nextState: state, awarded: false };
  }

  const windowStart = nowMs - 60_000;
  const recentTaps = state.manualTapTimestamps.filter((ts) => ts >= windowStart);
  if (recentTaps.length >= MAX_MANUAL_TAPS_PER_MINUTE) {
    return {
      nextState: { ...state, manualTapTimestamps: recentTaps },
      awarded: false,
    };
  }

  return {
    nextState: {
      ...state,
      sessionLootEarned: state.sessionLootEarned + 1,
      manualTapTimestamps: [...recentTaps, nowMs],
    },
    awarded: true,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

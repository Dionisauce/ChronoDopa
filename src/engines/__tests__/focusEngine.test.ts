import { DEFAULT_USER_SETTINGS } from '@/domain/defaults';
import {
  applyManualHourglassTap,
  computeSuggestedCycles,
  createInitialFocusState,
  formatCountdown,
  MAX_MANUAL_TAPS_PER_MINUTE,
  PASSIVE_LOOT_INTERVAL_SECONDS,
  pauseFocus,
  POMODORO_BONUS_LOOT,
  reconcileFocusTick,
  skipCurrentStage,
  startOrResumeFocus,
} from '@/engines/focusEngine';

const SAMPLE_TASK = { id: 'task-1', plannedMinutes: 90 };

describe('FocusEngine State Machine & Farming', () => {
  it('computes clamped Pomodoro cycle count (1..6)', () => {
    expect(computeSuggestedCycles(15)).toBe(1);
    expect(computeSuggestedCycles(60)).toBe(2);
    expect(computeSuggestedCycles(90)).toBe(3);
    expect(computeSuggestedCycles(360)).toBe(6);
  });

  it('runs a full Pomodoro 25-5 lifecycle with passive drops and +15 bonus chest', () => {
    const t0 = 1_700_000_000_000;
    const initial = createInitialFocusState(
      SAMPLE_TASK,
      'pomodoro',
      DEFAULT_USER_SETTINGS
    );
    expect(initial.status).toBe('IDLE');
    expect(initial.remainingSeconds).toBe(25 * 60);

    // Start work
    const running = startOrResumeFocus(initial, t0, DEFAULT_USER_SETTINGS);
    expect(running.status).toBe('RUNNING_WORK');
    expect(running.targetEndTimestamp).toBe(t0 + 25 * 60 * 1000);

    // Simulate phone locked / backgrounded for 2 minutes (120 seconds)
    const after2m = reconcileFocusTick(
      running,
      t0 + 120_000,
      DEFAULT_USER_SETTINGS
    );
    expect(after2m.passiveLootDelta).toBe(120 / PASSIVE_LOOT_INTERVAL_SECONDS);
    expect(after2m.bonusLootDelta).toBe(0);
    expect(after2m.stageCompleted).toBeNull();
    expect(after2m.nextState.remainingSeconds).toBe(23 * 60);

    // Pause and resume 60s later -> no time/loot elapses while paused
    const paused = pauseFocus(
      after2m.nextState,
      t0 + 120_000,
      DEFAULT_USER_SETTINGS
    );
    expect(paused.nextState.status).toBe('PAUSED_WORK');
    const resumed = startOrResumeFocus(
      paused.nextState,
      t0 + 180_000,
      DEFAULT_USER_SETTINGS
    );
    expect(resumed.remainingSeconds).toBe(23 * 60);

    // Jump past end of 25m work block while backgrounded
    const finishedWork = reconcileFocusTick(
      resumed,
      t0 + 180_000 + 25 * 60 * 1000,
      DEFAULT_USER_SETTINGS
    );
    expect(finishedWork.stageCompleted).toBe('work');
    expect(finishedWork.bonusLootDelta).toBe(POMODORO_BONUS_LOOT);
    expect(finishedWork.nextState.status).toBe('STAGE_COMPLETE');
    expect(finishedWork.nextState.completedPomodoros).toBe(1);
    expect(finishedWork.nextState.remainingSeconds).toBe(5 * 60);

    // Start 5m break and complete it -> advances to cycle 2 IDLE
    const runningBreak = startOrResumeFocus(
      finishedWork.nextState,
      t0 + 2_000_000,
      DEFAULT_USER_SETTINGS
    );
    expect(runningBreak.status).toBe('RUNNING_BREAK');
    const finishedBreak = reconcileFocusTick(
      runningBreak,
      t0 + 2_000_000 + 5 * 60 * 1000,
      DEFAULT_USER_SETTINGS
    );
    expect(finishedBreak.stageCompleted).toBe('break');
    expect(finishedBreak.nextState.status).toBe('IDLE');
    expect(finishedBreak.nextState.currentCycle).toBe(2);
    expect(finishedBreak.nextState.remainingSeconds).toBe(25 * 60);
  });

  it('supports Flow continuous mode using full planned task duration', () => {
    const flow = createInitialFocusState(
      SAMPLE_TASK,
      'flow',
      DEFAULT_USER_SETTINGS
    );
    expect(flow.remainingSeconds).toBe(90 * 60);
    expect(formatCountdown(flow.remainingSeconds)).toBe('1:30:00');
  });

  it('enforces anti-spam rolling 60s cap on manual hourglass taps', () => {
    const t0 = 1_700_000_000_000;
    let state = startOrResumeFocus(
      createInitialFocusState(SAMPLE_TASK, 'pomodoro', DEFAULT_USER_SETTINGS),
      t0,
      DEFAULT_USER_SETTINGS
    );

    for (let i = 0; i < MAX_MANUAL_TAPS_PER_MINUTE; i++) {
      const res = applyManualHourglassTap(state, t0 + i * 500);
      expect(res.awarded).toBe(true);
      state = res.nextState;
    }

    // 7th tap within 60s is calmly ignored
    const spamRes = applyManualHourglassTap(state, t0 + 10_000);
    expect(spamRes.awarded).toBe(false);

    // After 61 seconds, rolling window clears and tap rewards again
    const laterRes = applyManualHourglassTap(spamRes.nextState, t0 + 61_000);
    expect(laterRes.awarded).toBe(true);
  });

  it('skips cleanly between Focus and Break stages in Pomodoro mode', () => {
    const initial = createInitialFocusState(
      SAMPLE_TASK,
      'pomodoro',
      DEFAULT_USER_SETTINGS
    );
    const toBreak = skipCurrentStage(
      initial,
      SAMPLE_TASK,
      DEFAULT_USER_SETTINGS
    );
    expect(toBreak.status).toBe('STAGE_COMPLETE');
    expect(toBreak.remainingSeconds).toBe(5 * 60);

    const toNextWork = skipCurrentStage(
      toBreak,
      SAMPLE_TASK,
      DEFAULT_USER_SETTINGS
    );
    expect(toNextWork.status).toBe('IDLE');
    expect(toNextWork.currentCycle).toBe(2);
  });
});

import {
  CATEGORY_BY_ID,
  DEFAULT_CATEGORIES,
  HOURGLASS_STACK_ORDER,
} from '@/domain/categories';
import {
  DEFAULT_USER_SETTINGS,
  MINUTES_PER_DAY,
  toDateKey,
} from '@/domain/defaults';
import { FEATURE_FLAGS } from '@/domain/featureFlags';
import { computeDayBudget } from '@/engines/dayBudgetEngine';

describe('ChronoDopa Domain & DayBudgetEngine', () => {
  it('defines all 7 semantic categories with spec colors and loot icons', () => {
    expect(DEFAULT_CATEGORIES).toHaveLength(7);
    expect(CATEGORY_BY_ID.work.colorHex).toBe('#38BDF8');
    expect(CATEGORY_BY_ID.work.lootIcon).toBe('🪙');
    expect(CATEGORY_BY_ID.learning.colorHex).toBe('#A78BFA');
    expect(CATEGORY_BY_ID.sport.colorHex).toBe('#34D399');
    expect(CATEGORY_BY_ID.chores.colorHex).toBe('#FBBF24');
    expect(CATEGORY_BY_ID.personal.colorHex).toBe('#F472B6');
    expect(CATEGORY_BY_ID.fun.colorHex).toBe('#C084FC');
    expect(CATEGORY_BY_ID.sleep.colorHex).toBe('#6366F1');
  });

  it('keeps V2/V3/V4 feature flags disabled in V1', () => {
    expect(FEATURE_FLAGS.enableCoworkTab).toBe(false);
    expect(FEATURE_FLAGS.enablePixelAvatar).toBe(false);
    expect(FEATURE_FLAGS.enableExternalSync).toBe(false);
  });

  it('computes default foundation day budget (7h sleep + 6h work)', () => {
    const budget = computeDayBudget([
      { categoryId: 'work', plannedMinutes: DEFAULT_USER_SETTINGS.defaultWorkHours * 60 },
      { categoryId: 'sleep', plannedMinutes: DEFAULT_USER_SETTINGS.defaultSleepHours * 60 },
    ]);

    expect(budget.allocatedMinutes).toBe(780);
    expect(budget.freeMinutes).toBe(MINUTES_PER_DAY - 780);
    expect(budget.overflowMinutes).toBe(0);
    // Sleep must always stack beneath work regardless of input order
    expect(budget.layers.map((l) => l.categoryId)).toEqual(['sleep', 'work']);
  });

  it('reports overflow calmly when planned time exceeds 24h without clamping allocatedMinutes', () => {
    const budget = computeDayBudget([
      { categoryId: 'fun', plannedMinutes: 120 },
      { categoryId: 'sleep', plannedMinutes: 480 },
      { categoryId: 'work', plannedMinutes: 900 },
    ]);

    expect(budget.allocatedMinutes).toBe(1500);
    expect(budget.freeMinutes).toBe(0);
    expect(budget.overflowMinutes).toBe(60);
    expect(budget.fillRatio).toBe(1);
    expect(budget.layers.map((l) => l.categoryId)).toEqual([
      'sleep',
      'work',
      'fun',
    ]);
  });

  it('keeps stable hourglass stacking order for all 7 categories', () => {
    expect(HOURGLASS_STACK_ORDER).toEqual([
      'sleep',
      'work',
      'sport',
      'chores',
      'learning',
      'personal',
      'fun',
    ]);
  });

  it('formats YYYY-MM-DD date keys reliably', () => {
    const date = new Date(2026, 11, 5); // Dec 5, 2026
    expect(toDateKey(date)).toBe('2026-12-05');
  });
});

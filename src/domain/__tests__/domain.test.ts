import {
  CATEGORY_BY_ID,
  DEFAULT_CATEGORIES,
  HOURGLASS_STACK_ORDER,
} from '@/domain/categories';
import {
  addDaysToDateKey,
  DEFAULT_USER_SETTINGS,
  formatMinutesCompact,
  getWeekSlots,
  MINUTES_PER_DAY,
  toDateKey,
} from '@/domain/defaults';
import { FEATURE_FLAGS } from '@/domain/featureFlags';
import { computeDayBudget } from '@/engines/dayBudgetEngine';

describe('ChronoDopa Domain, Week Utilities & DayBudgetEngine', () => {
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
      {
        categoryId: 'work',
        plannedMinutes: DEFAULT_USER_SETTINGS.defaultWorkHours * 60,
      },
      {
        categoryId: 'sleep',
        plannedMinutes: DEFAULT_USER_SETTINGS.defaultSleepHours * 60,
      },
    ]);

    expect(budget.allocatedMinutes).toBe(780);
    expect(budget.freeMinutes).toBe(MINUTES_PER_DAY - 780);
    expect(budget.overflowMinutes).toBe(0);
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

  it('formats YYYY-MM-DD date keys and shifts days reliably', () => {
    const date = new Date(2026, 11, 5); // Dec 5, 2026
    expect(toDateKey(date)).toBe('2026-12-05');
    expect(addDaysToDateKey('2026-12-16', 7)).toBe('2026-12-23');
    expect(addDaysToDateKey('2026-12-16', -7)).toBe('2026-12-09');
  });

  it('builds Monday-to-Sunday week slots with today marker', () => {
    // 2026-12-16 is a Wednesday -> week is Mon 2026-12-14 .. Sun 2026-12-20
    const slots = getWeekSlots('2026-12-16', '2026-12-16');
    expect(slots).toHaveLength(7);
    expect(slots[0].dayShort).toBe('Lun');
    expect(slots[0].dateKey).toBe('2026-12-14');
    expect(slots[2].dateKey).toBe('2026-12-16');
    expect(slots[2].isToday).toBe(true);
    expect(slots[6].dayShort).toBe('Dim');
    expect(slots[6].dateKey).toBe('2026-12-20');
  });

  it('formats durations cleanly in French compact style', () => {
    expect(formatMinutesCompact(30)).toBe('30m');
    expect(formatMinutesCompact(60)).toBe('1h');
    expect(formatMinutesCompact(90)).toBe('1h30');
    expect(formatMinutesCompact(780)).toBe('13h');
  });
});

import { HOURGLASS_STACK_ORDER } from '@/domain/categories';
import {
  getWeekSlots,
  MINUTES_PER_DAY,
  parseDateKey,
  toDateKey,
} from '@/domain/defaults';
import { CategoryId, TaskBlock } from '@/domain/types';

export type StatsTaskRecord = Pick<
  TaskBlock,
  'dateKey' | 'categoryId' | 'plannedMinutes' | 'status'
>;

export interface DayCategoryStat {
  categoryId: CategoryId;
  minutes: number;
  ratio: number; // fraction of 1440m
  completedMinutes: number;
}

export interface DayStats {
  dateKey: string;
  allocatedMinutes: number;
  freeMinutes: number;
  fillRatio: number; // clamped 0..1
  totalTasks: number;
  completedTasks: number;
  completionRate: number; // 0..1
  categories: DayCategoryStat[];
}

export interface WeekDayBar extends DayStats {
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
}

export interface WeekStats {
  days: WeekDayBar[];
  averageAllocatedMinutes: number;
  completionRate: number; // 0..1 across week tasks
  totalCompletedTasks: number;
  totalTasks: number;
}

export interface HeatmapCell {
  dateKey: string;
  minutes: number;
  completedTasks: number;
  totalTasks: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export interface MonthlyTotal {
  monthIndex: number; // 0..11
  label: string;
  totalMinutes: number;
  activeDays: number;
}

export interface YearStats {
  year: number;
  filter: 'all' | CategoryId;
  weeks: HeatmapCell[][]; // 52-53 columns x 7 rows (Mon..Sun)
  months: MonthlyTotal[]; // 12 bars
  activeDays: number;
  totalMinutes: number;
}

const MONTH_LABELS_FR = [
  'J',
  'F',
  'M',
  'A',
  'M',
  'J',
  'J',
  'A',
  'S',
  'O',
  'N',
  'D',
];

export function groupTasksByDate(
  tasks: readonly StatsTaskRecord[]
): Map<string, StatsTaskRecord[]> {
  const map = new Map<string, StatsTaskRecord[]>();
  for (const task of tasks) {
    const existing = map.get(task.dateKey);
    if (existing) {
      existing.push(task);
    } else {
      map.set(task.dateKey, [task]);
    }
  }
  return map;
}

export function aggregateDayStats(
  dateKey: string,
  tasks: readonly StatsTaskRecord[]
): DayStats {
  const byCategory: Partial<
    Record<CategoryId, { minutes: number; completedMinutes: number }>
  > = {};
  let allocatedMinutes = 0;
  let completedTasks = 0;

  for (const task of tasks) {
    const mins = Math.max(0, task.plannedMinutes);
    allocatedMinutes += mins;
    const isDone = task.status === 'completed';
    if (isDone) completedTasks += 1;

    const bucket = byCategory[task.categoryId] ?? {
      minutes: 0,
      completedMinutes: 0,
    };
    bucket.minutes += mins;
    if (isDone) bucket.completedMinutes += mins;
    byCategory[task.categoryId] = bucket;
  }

  const categories: DayCategoryStat[] = [];
  for (const categoryId of HOURGLASS_STACK_ORDER) {
    const bucket = byCategory[categoryId];
    if (bucket && bucket.minutes > 0) {
      categories.push({
        categoryId,
        minutes: bucket.minutes,
        ratio: bucket.minutes / MINUTES_PER_DAY,
        completedMinutes: bucket.completedMinutes,
      });
    }
  }

  const totalTasks = tasks.length;
  return {
    dateKey,
    allocatedMinutes,
    freeMinutes: Math.max(0, MINUTES_PER_DAY - allocatedMinutes),
    fillRatio: Math.min(1, allocatedMinutes / MINUTES_PER_DAY),
    totalTasks,
    completedTasks,
    completionRate: totalTasks > 0 ? completedTasks / totalTasks : 0,
    categories,
  };
}

export function aggregateWeekStats(
  anchorDateKey: string,
  todayKey: string,
  allTasks: readonly StatsTaskRecord[]
): WeekStats {
  const byDate = groupTasksByDate(allTasks);
  const slots = getWeekSlots(anchorDateKey, todayKey);

  let sumAllocated = 0;
  let totalTasks = 0;
  let totalCompletedTasks = 0;

  const days: WeekDayBar[] = slots.map((slot) => {
    const dayTasks = byDate.get(slot.dateKey) ?? [];
    const stats = aggregateDayStats(slot.dateKey, dayTasks);
    sumAllocated += stats.allocatedMinutes;
    totalTasks += stats.totalTasks;
    totalCompletedTasks += stats.completedTasks;
    return {
      ...stats,
      dayShort: slot.dayShort,
      dayNumber: slot.dayNumber,
      isToday: slot.isToday,
    };
  });

  return {
    days,
    averageAllocatedMinutes: Math.round(sumAllocated / 7),
    completionRate: totalTasks > 0 ? totalCompletedTasks / totalTasks : 0,
    totalCompletedTasks,
    totalTasks,
  };
}

export function computeHeatmapIntensity(
  minutes: number,
  completionRatio: number,
  filter: 'all' | CategoryId
): 0 | 1 | 2 | 3 | 4 {
  if (minutes <= 0) return 0;

  // For 'all', typical baseline is 13h (780m); score blends volume + completion
  if (filter === 'all') {
    const score = minutes / 1200 + completionRatio * 0.45;
    if (score >= 1.15) return 4;
    if (score >= 0.85) return 3;
    if (score >= 0.55) return 2;
    return 1;
  }

  // Category-specific volume thresholds
  const scaleMinutes = filter === 'sleep' || filter === 'work' ? 360 : 90;
  const ratio = minutes / scaleMinutes + completionRatio * 0.25;
  if (ratio >= 1.15) return 4;
  if (ratio >= 0.8) return 3;
  if (ratio >= 0.45) return 2;
  return 1;
}

export function aggregateYearStats(
  year: number,
  filter: 'all' | CategoryId,
  allTasks: readonly StatsTaskRecord[]
): YearStats {
  const byDate = groupTasksByDate(allTasks);

  const months: MonthlyTotal[] = MONTH_LABELS_FR.map((label, monthIndex) => ({
    monthIndex,
    label,
    totalMinutes: 0,
    activeDays: 0,
  }));

  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);

  // Align grid start to Monday on or before Jan 1 so rows are consistently Mon..Sun
  const jan1Offset = (jan1.getDay() + 6) % 7;
  const cursor = new Date(year, 0, 1 - jan1Offset);

  const weeks: HeatmapCell[][] = [];
  let activeDays = 0;
  let totalMinutes = 0;

  while (cursor <= dec31 || cursor.getDay() !== 1) {
    const column: HeatmapCell[] = [];
    for (let row = 0; row < 7; row++) {
      const dateKey = toDateKey(cursor);
      const inYear = cursor.getFullYear() === year;

      if (!inYear) {
        column.push({
          dateKey,
          minutes: 0,
          completedTasks: 0,
          totalTasks: 0,
          intensity: 0,
        });
      } else {
        const dayTasks = (byDate.get(dateKey) ?? []).filter((t) =>
          filter === 'all' ? true : t.categoryId === filter
        );
        let mins = 0;
        let done = 0;
        for (const t of dayTasks) {
          mins += Math.max(0, t.plannedMinutes);
          if (t.status === 'completed') done += 1;
        }
        const completionRatio = dayTasks.length > 0 ? done / dayTasks.length : 0;
        const intensity = computeHeatmapIntensity(mins, completionRatio, filter);

        if (mins > 0) {
          activeDays += 1;
          totalMinutes += mins;
          const m = cursor.getMonth();
          months[m].totalMinutes += mins;
          months[m].activeDays += 1;
        }

        column.push({
          dateKey,
          minutes: mins,
          completedTasks: done,
          totalTasks: dayTasks.length,
          intensity,
        });
      }

      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(column);
    if (cursor > dec31) break;
  }

  return {
    year,
    filter,
    weeks,
    months,
    activeDays,
    totalMinutes,
  };
}

export function getYearFromDateKey(dateKey: string): number {
  return parseDateKey(dateKey).getFullYear();
}

import { HOURGLASS_STACK_ORDER } from '@/domain/categories';
import { MINUTES_PER_DAY } from '@/domain/defaults';
import { CategoryId, TaskBlock } from '@/domain/types';

export interface CategoryLayer {
  categoryId: CategoryId;
  minutes: number;
  ratio: number;
}

export interface DayBudgetSummary {
  allocatedMinutes: number;
  freeMinutes: number;
  overflowMinutes: number;
  fillRatio: number;
  layers: CategoryLayer[];
}

export function computeDayBudget(
  tasks: readonly Pick<TaskBlock, 'categoryId' | 'plannedMinutes'>[]
): DayBudgetSummary {
  const totalsByCategory: Partial<Record<CategoryId, number>> = {};
  let allocatedMinutes = 0;

  for (const task of tasks) {
    const mins = Math.max(0, task.plannedMinutes);
    allocatedMinutes += mins;
    totalsByCategory[task.categoryId] =
      (totalsByCategory[task.categoryId] ?? 0) + mins;
  }

  const freeMinutes = Math.max(0, MINUTES_PER_DAY - allocatedMinutes);
  const overflowMinutes = Math.max(0, allocatedMinutes - MINUTES_PER_DAY);
  const fillRatio = Math.min(1, allocatedMinutes / MINUTES_PER_DAY);

  const layers: CategoryLayer[] = [];
  for (const categoryId of HOURGLASS_STACK_ORDER) {
    const minutes = totalsByCategory[categoryId] ?? 0;
    if (minutes > 0) {
      layers.push({
        categoryId,
        minutes,
        ratio: minutes / MINUTES_PER_DAY,
      });
    }
  }

  return {
    allocatedMinutes,
    freeMinutes,
    overflowMinutes,
    fillRatio,
    layers,
  };
}

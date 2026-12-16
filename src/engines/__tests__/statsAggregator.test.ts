import {
  aggregateDayStats,
  aggregateWeekStats,
  aggregateYearStats,
  computeHeatmapIntensity,
  StatsTaskRecord,
} from '@/engines/statsAggregator';

const SAMPLE_TASKS: StatsTaskRecord[] = [
  { dateKey: '2026-12-14', categoryId: 'sleep', plannedMinutes: 420, status: 'completed' },
  { dateKey: '2026-12-14', categoryId: 'work', plannedMinutes: 360, status: 'completed' },
  { dateKey: '2026-12-14', categoryId: 'sport', plannedMinutes: 60, status: 'completed' },
  { dateKey: '2026-12-15', categoryId: 'sleep', plannedMinutes: 420, status: 'completed' },
  { dateKey: '2026-12-15', categoryId: 'work', plannedMinutes: 360, status: 'pending' },
  { dateKey: '2026-12-16', categoryId: 'learning', plannedMinutes: 90, status: 'completed' },
];

describe('StatsAggregator', () => {
  it('aggregates a single day with ordered categories and completion ratio', () => {
    const day = aggregateDayStats(
      '2026-12-14',
      SAMPLE_TASKS.filter((t) => t.dateKey === '2026-12-14')
    );
    expect(day.allocatedMinutes).toBe(840);
    expect(day.freeMinutes).toBe(600);
    expect(day.completedTasks).toBe(3);
    expect(day.completionRate).toBe(1);
    expect(day.categories.map((c) => c.categoryId)).toEqual([
      'sleep',
      'work',
      'sport',
    ]);
  });

  it('aggregates a full Mon-Sun week with average daily fill and completion rate', () => {
    const week = aggregateWeekStats('2026-12-16', '2026-12-16', SAMPLE_TASKS);
    expect(week.days).toHaveLength(7);
    expect(week.days[0].dateKey).toBe('2026-12-14');
    expect(week.days[0].allocatedMinutes).toBe(840);
    expect(week.totalTasks).toBe(6);
    expect(week.totalCompletedTasks).toBe(5);
    expect(week.completionRate).toBeCloseTo(5 / 6, 4);
    expect(week.averageAllocatedMinutes).toBe(Math.round((840 + 780 + 90) / 7));
  });

  it('builds a 52-53 week annual grid and 12 monthly bars with category filtering', () => {
    const yearAll = aggregateYearStats(2026, 'all', SAMPLE_TASKS);
    expect(yearAll.weeks.length).toBeGreaterThanOrEqual(52);
    expect(yearAll.weeks.length).toBeLessThanOrEqual(54);
    expect(yearAll.months).toHaveLength(12);
    expect(yearAll.activeDays).toBe(3);
    expect(yearAll.months[11].totalMinutes).toBe(840 + 780 + 90);

    const yearSport = aggregateYearStats(2026, 'sport', SAMPLE_TASKS);
    expect(yearSport.activeDays).toBe(1);
    expect(yearSport.totalMinutes).toBe(60);
  });

  it('maps volume and completion cleanly into 0..4 heatmap intensity tiers', () => {
    expect(computeHeatmapIntensity(0, 0, 'all')).toBe(0);
    expect(computeHeatmapIntensity(300, 0, 'all')).toBe(1);
    expect(computeHeatmapIntensity(960, 1, 'all')).toBe(4);
    expect(computeHeatmapIntensity(90, 1, 'sport')).toBe(4);
  });
});

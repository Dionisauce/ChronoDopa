import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SlidersHorizontal, Sparkles } from 'lucide-react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { ScreenShell } from '@/components/ScreenShell';
import { SettingsSheet } from '@/components/SettingsSheet';
import { DayCategoryBreakdown } from '@/components/stats/DayCategoryBreakdown';
import { MonthlyBarsChart } from '@/components/stats/MonthlyBarsChart';
import { WeekStackedBars } from '@/components/stats/WeekStackedBars';
import { YearHeatmap365 } from '@/components/stats/YearHeatmap365';
import {
  clearDemoYearData,
  getTaskStatsInRange,
  hasDemoStatsData,
  seedDemoYearData,
} from '@/data/repositories/statsRepository';
import { formatMinutesCompact } from '@/domain/defaults';
import { CategoryId } from '@/domain/types';
import {
  aggregateDayStats,
  aggregateWeekStats,
  aggregateYearStats,
  getYearFromDateKey,
  StatsTaskRecord,
} from '@/engines/statsAggregator';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

type StatsRange = 'week' | 'year';

export default function StatsScreen() {
  const router = useRouter();
  const {
    todayKey,
    selectedDateKey,
    setSelectedDateKey,
    dataRevision,
    bumpDataRevision,
  } = useApp();

  const [range, setRange] = useState<StatsRange>('week');
  const [yearFilter, setYearFilter] = useState<'all' | CategoryId>('all');
  const [inspectedDateKey, setInspectedDateKey] = useState(selectedDateKey);
  const [yearTasks, setYearTasks] = useState<StatsTaskRecord[]>([]);
  const [hasDemo, setHasDemo] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const activeYear = useMemo(
    () => getYearFromDateKey(selectedDateKey),
    [selectedDateKey]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [tasks, demoPresent] = await Promise.all([
          getTaskStatsInRange(`${activeYear}-01-01`, `${activeYear}-12-31`),
          hasDemoStatsData(),
        ]);
        if (active) {
          setYearTasks(tasks);
          setHasDemo(demoPresent);
        }
      } catch {
        // Non-fatal
      }
    })();
    return () => {
      active = false;
    };
  }, [activeYear, dataRevision]);

  const weekStats = useMemo(
    () => aggregateWeekStats(selectedDateKey, todayKey, yearTasks),
    [selectedDateKey, todayKey, yearTasks]
  );

  const yearStats = useMemo(
    () => aggregateYearStats(activeYear, yearFilter, yearTasks),
    [activeYear, yearFilter, yearTasks]
  );

  const inspectedDayStats = useMemo(() => {
    const dayTasks = yearTasks.filter((t) => t.dateKey === inspectedDateKey);
    return aggregateDayStats(inspectedDateKey, dayTasks);
  }, [inspectedDateKey, yearTasks]);

  const handleJumpToDay = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    router.navigate('/day');
  };

  const handleToggleDemoData = async () => {
    if (hasDemo) {
      await clearDemoYearData();
    } else {
      await seedDemoYearData(todayKey);
    }
    bumpDataRevision();
  };

  const weekCompletionPct = Math.round(weekStats.completionRate * 100);

  return (
    <ScreenShell>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top Row: Segmented Range Switcher + Settings trigger */}
        <View style={styles.topControlsRow}>
          <View style={styles.segmented}>
            <Pressable
              onPress={() => setRange('week')}
              accessibilityRole="button"
              accessibilityState={{ selected: range === 'week' }}
              accessibilityLabel="Vue Semaine"
              style={[
                styles.segmentButton,
                range === 'week' && styles.segmentButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  range === 'week' && styles.segmentLabelActive,
                ]}
              >
                Semaine
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setRange('year')}
              accessibilityRole="button"
              accessibilityState={{ selected: range === 'year' }}
              accessibilityLabel="Vue Année 365j"
              style={[
                styles.segmentButton,
                range === 'year' && styles.segmentButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  range === 'year' && styles.segmentLabelActive,
                ]}
              >
                Année 365j
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => setSettingsOpen(true)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Ouvrir les paramètres"
            style={({ pressed }) => [
              styles.settingsBtn,
              pressed && styles.pressed,
            ]}
          >
            <SlidersHorizontal size={17} color={COLORS.textSecondary} />
          </Pressable>
        </View>

        {range === 'week' ? (
          <>
            {/* Week KPIs */}
            <View style={styles.kpiRow}>
              <ObsidianCard style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Moyenne / jour</Text>
                <Text style={styles.kpiValue}>
                  {formatMinutesCompact(weekStats.averageAllocatedMinutes)}
                </Text>
              </ObsidianCard>

              <ObsidianCard style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Complétion semaine</Text>
                <Text style={[styles.kpiValue, { color: COLORS.categories.sport }]}>
                  {weekCompletionPct}%
                </Text>
              </ObsidianCard>
            </View>

            {/* Interactive 7-day 24h stacked bar chart */}
            <WeekStackedBars
              days={weekStats.days}
              inspectedDateKey={inspectedDateKey}
              onSelectDay={setInspectedDateKey}
            />

            {/* Selected Day Breakdown + Jump to Journée */}
            <DayCategoryBreakdown
              day={inspectedDayStats}
              onJumpToDay={handleJumpToDay}
            />
          </>
        ) : (
          <>
            {/* Quick Dev Demo Banner when year has few days */}
            {!hasDemo && yearStats.activeDays < 10 && (
              <Pressable
                onPress={handleToggleDemoData}
                accessibilityRole="button"
                accessibilityLabel="Charger 365 jours de démonstration"
                style={({ pressed }) => [
                  styles.demoInlinePill,
                  pressed && styles.pressed,
                ]}
              >
                <Sparkles size={14} color={COLORS.categories.learning} />
                <Text style={styles.demoInlineText}>
                  Tester avec 365j de démo
                </Text>
              </Pressable>
            )}

            {/* 365-day calendar heatmap filterable by category */}
            <YearHeatmap365
              stats={yearStats}
              selectedDateKey={inspectedDateKey}
              onChangeFilter={setYearFilter}
              onSelectCell={setInspectedDateKey}
            />

            {/* 12-month macro bar chart */}
            <MonthlyBarsChart
              months={yearStats.months}
              filter={yearFilter}
            />

            {/* Selected Day Inspector + Jump to Journée */}
            <DayCategoryBreakdown
              day={inspectedDayStats}
              onJumpToDay={handleJumpToDay}
            />
          </>
        )}
      </ScrollView>

      <SettingsSheet
        visible={settingsOpen}
        hasDemoData={hasDemo}
        onToggleDemoData={handleToggleDemoData}
        onClose={() => setSettingsOpen(false)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  topControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  segmented: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    padding: 4,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  segmentButtonActive: {
    backgroundColor: 'rgba(167, 139, 250, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.3)',
  },
  segmentLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  segmentLabelActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.textPrimary,
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  kpiCard: {
    flex: 1,
    gap: 5,
  },
  kpiLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  kpiValue: {
    fontFamily: FONTS.monoBold,
    fontSize: 22,
    color: COLORS.textPrimary,
    ...MONO_NUMERIC,
  },
  demoInlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(167, 139, 250, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.32)',
  },
  demoInlineText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});

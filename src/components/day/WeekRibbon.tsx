import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react-native';
import { DayRibbonSummary } from '@/data/repositories/dayPlanRepository';
import { MINUTES_PER_DAY, WeekDaySlot } from '@/domain/defaults';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface WeekRibbonProps {
  slots: readonly WeekDaySlot[];
  selectedDateKey: string;
  todayKey: string;
  summaries: Record<string, DayRibbonSummary>;
  onSelectDate: (dateKey: string) => void;
  onShiftWeek: (deltaWeeks: number) => void;
  onJumpToday: () => void;
}

export function WeekRibbon({
  slots,
  selectedDateKey,
  todayKey,
  summaries,
  onSelectDate,
  onShiftWeek,
  onJumpToday,
}: WeekRibbonProps) {
  const isViewingToday = selectedDateKey === todayKey;

  return (
    <View style={styles.container}>
      <View style={styles.navRow}>
        <Pressable
          onPress={() => onShiftWeek(-1)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Semaine précédente"
          style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
        >
          <ChevronLeft size={16} color={COLORS.textSecondary} />
        </Pressable>

        {!isViewingToday ? (
          <Pressable
            onPress={onJumpToday}
            accessibilityRole="button"
            accessibilityLabel="Revenir à aujourd'hui"
            style={({ pressed }) => [styles.todayPill, pressed && styles.pressed]}
          >
            <RotateCcw size={12} color={COLORS.categories.work} />
            <Text style={styles.todayPillText}>Aujourd&apos;hui</Text>
          </Pressable>
        ) : (
          <Text style={styles.weekLabel}>Cette semaine</Text>
        )}

        <Pressable
          onPress={() => onShiftWeek(1)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Semaine suivante"
          style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
        >
          <ChevronRight size={16} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.ribbon}>
        {slots.map((slot) => {
          const isSelected = slot.dateKey === selectedDateKey;
          const summary = summaries[slot.dateKey];
          const fillPct = summary
            ? Math.min(100, Math.round((summary.allocatedMinutes / MINUTES_PER_DAY) * 100))
            : 54;
          const hasCompleted = (summary?.completedCount ?? 0) > 0;

          return (
            <Pressable
              key={slot.dateKey}
              onPress={() => onSelectDate(slot.dateKey)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${slot.dayShort} ${slot.dayNumber}${slot.isToday ? " aujourd'hui" : ''}`}
              style={({ pressed }) => [
                styles.dayCell,
                isSelected && styles.dayCellSelected,
                slot.isToday && !isSelected && styles.dayCellTodayOutline,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.dayShort,
                  isSelected && styles.dayShortSelected,
                ]}
              >
                {slot.dayShort}
              </Text>
              <Text
                style={[
                  styles.dayNumber,
                  isSelected && styles.dayNumberSelected,
                ]}
              >
                {slot.dayNumber}
              </Text>
              <View style={styles.microTrack}>
                <View
                  style={[
                    styles.microFill,
                    {
                      width: `${fillPct}%`,
                      backgroundColor: hasCompleted
                        ? COLORS.categories.sport
                        : isSelected
                          ? COLORS.categories.work
                          : 'rgba(148, 163, 184, 0.45)',
                    },
                  ]}
                />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  todayPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.categories.work,
  },
  ribbon: {
    flexDirection: 'row',
    gap: 5,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  dayCellSelected: {
    borderColor: 'rgba(56, 189, 248, 0.45)',
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
  },
  dayCellTodayOutline: {
    borderColor: 'rgba(241, 245, 249, 0.18)',
  },
  dayShort: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  dayShortSelected: {
    color: COLORS.categories.work,
  },
  dayNumber: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    color: COLORS.textSecondary,
    ...MONO_NUMERIC,
  },
  dayNumberSelected: {
    color: COLORS.textPrimary,
  },
  microTrack: {
    width: '72%',
    height: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  microFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  pressed: {
    opacity: 0.72,
  },
});

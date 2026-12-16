import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { formatMinutesCompact } from '@/domain/defaults';
import { WeekDayBar } from '@/engines/statsAggregator';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface WeekStackedBarsProps {
  days: readonly WeekDayBar[];
  inspectedDateKey: string;
  onSelectDay: (dateKey: string) => void;
}

const BAR_HEIGHT = 136;

export function WeekStackedBars({
  days,
  inspectedDateKey,
  onSelectDay,
}: WeekStackedBarsProps) {
  return (
    <ObsidianCard style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Équilibre 7 jours (base 24h)</Text>
        <Text style={styles.hint}>Toucher un jour</Text>
      </View>

      <View style={styles.chartArea}>
        {/* Subtle 12h & 24h reference grid lines */}
        <View style={[styles.gridLine, { top: 0 }]} />
        <View style={[styles.gridLine, { top: BAR_HEIGHT / 2 }]} />

        <View style={styles.columnsRow}>
          {days.map((day) => {
            const isSelected = day.dateKey === inspectedDateKey;
            const totalRatio = day.categories.reduce((s, c) => s + c.ratio, 0);
            const scale = totalRatio > 1 ? 1 / totalRatio : 1;

            return (
              <Pressable
                key={day.dateKey}
                onPress={() => onSelectDay(day.dateKey)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`Stats ${day.dayShort} ${day.dayNumber}, ${formatMinutesCompact(day.allocatedMinutes)}`}
                style={styles.columnPress}
              >
                <View
                  style={[
                    styles.barTrack,
                    isSelected && styles.barTrackSelected,
                  ]}
                >
                  {/* Stack from bottom upward using column-reverse */}
                  <View style={styles.stackFill}>
                    {day.categories.map((cat) => (
                      <View
                        key={cat.categoryId}
                        style={[
                          styles.segment,
                          {
                            height: Math.max(
                              3,
                              Math.round(cat.ratio * scale * BAR_HEIGHT)
                            ),
                            backgroundColor:
                              CATEGORY_BY_ID[cat.categoryId].colorHex,
                          },
                        ]}
                      />
                    ))}
                  </View>
                </View>

                <Text
                  style={[
                    styles.dayLabel,
                    isSelected && styles.dayLabelSelected,
                  ]}
                >
                  {day.dayShort}
                </Text>
                <Text
                  style={[
                    styles.dayNum,
                    day.isToday && styles.dayNumToday,
                  ]}
                >
                  {day.dayNumber}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ObsidianCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  hint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  chartArea: {
    position: 'relative',
    paddingTop: 4,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  columnsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  columnPress: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  barTrack: {
    width: '100%',
    maxWidth: 32,
    height: BAR_HEIGHT,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barTrackSelected: {
    borderColor: 'rgba(56, 189, 248, 0.55)',
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
  },
  stackFill: {
    flexDirection: 'column-reverse',
    width: '100%',
    gap: 1,
  },
  segment: {
    width: '100%',
  },
  dayLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  dayLabelSelected: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.categories.work,
  },
  dayNum: {
    fontFamily: FONTS.monoRegular,
    fontSize: 11,
    color: COLORS.textSecondary,
    ...MONO_NUMERIC,
  },
  dayNumToday: {
    fontFamily: FONTS.monoBold,
    color: COLORS.textPrimary,
  },
});

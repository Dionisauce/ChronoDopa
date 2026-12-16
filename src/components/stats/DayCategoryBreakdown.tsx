import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { CATEGORY_BY_ID } from '@/domain/categories';
import {
  formatMinutesCompact,
  formatShortDateFr,
  parseDateKey,
} from '@/domain/defaults';
import { DayStats } from '@/engines/statsAggregator';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface DayCategoryBreakdownProps {
  day: DayStats;
  onJumpToDay: (dateKey: string) => void;
}

export function DayCategoryBreakdown({
  day,
  onJumpToDay,
}: DayCategoryBreakdownProps) {
  const dateTitle = formatShortDateFr(parseDateKey(day.dateKey));
  const completionPct = Math.round(day.completionRate * 100);

  return (
    <ObsidianCard style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{dateTitle}</Text>
          <Text style={styles.subtitle}>
            {formatMinutesCompact(day.allocatedMinutes)} / 24h ·{' '}
            {day.completedTasks}/{day.totalTasks} validées ({completionPct}%)
          </Text>
        </View>

        <Pressable
          onPress={() => onJumpToDay(day.dateKey)}
          accessibilityRole="button"
          accessibilityLabel={`Ouvrir la journée ${dateTitle}`}
          style={({ pressed }) => [styles.jumpBtn, pressed && styles.pressed]}
        >
          <Text style={styles.jumpBtnText}>Ouvrir</Text>
          <ArrowRight size={13} color={COLORS.categories.work} />
        </Pressable>
      </View>

      {day.categories.length === 0 ? (
        <Text style={styles.emptyText}>
          Aucune mission enregistrée sur cette journée.
        </Text>
      ) : (
        <View style={styles.list}>
          {day.categories.map((item) => {
            const cat = CATEGORY_BY_ID[item.categoryId];
            const widthPct = Math.max(
              4,
              Math.min(100, Math.round(item.ratio * 100))
            );
            return (
              <View key={item.categoryId} style={styles.row}>
                <View style={styles.rowTop}>
                  <View style={styles.rowLabelGroup}>
                    <Text style={styles.emoji}>{cat.lootIcon}</Text>
                    <Text style={styles.catLabel}>{cat.label}</Text>
                  </View>
                  <Text style={[styles.catDuration, { color: cat.colorHex }]}>
                    {formatMinutesCompact(item.minutes)}
                  </Text>
                </View>

                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${widthPct}%`,
                        backgroundColor: cat.colorHex,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}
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
    gap: SPACING.sm,
  },
  title: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontFamily: FONTS.monoRegular,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    ...MONO_NUMERIC,
  },
  jumpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  jumpBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.categories.work,
  },
  emptyText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  list: {
    gap: 10,
  },
  row: {
    gap: 5,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  emoji: {
    fontSize: 13,
  },
  catLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textPrimary,
  },
  catDuration: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    ...MONO_NUMERIC,
  },
  track: {
    height: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  pressed: {
    opacity: 0.72,
  },
});

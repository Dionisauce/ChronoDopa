import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { CategoryId } from '@/domain/types';
import { MonthlyTotal } from '@/engines/statsAggregator';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface MonthlyBarsChartProps {
  months: readonly MonthlyTotal[];
  filter: 'all' | CategoryId;
}

const MAX_BAR_H = 74;

export function MonthlyBarsChart({ months, filter }: MonthlyBarsChartProps) {
  const accentColor =
    filter === 'all'
      ? COLORS.categories.learning
      : CATEGORY_BY_ID[filter].colorHex;
  const maxMinutes = Math.max(60, ...months.map((m) => m.totalMinutes));

  return (
    <ObsidianCard style={styles.card}>
      <Text style={styles.title}>Évolution mensuelle (12 mois)</Text>

      <View style={styles.barsRow}>
        {months.map((m) => {
          const height =
            m.totalMinutes > 0
              ? Math.max(5, Math.round((m.totalMinutes / maxMinutes) * MAX_BAR_H))
              : 3;
          return (
            <View key={m.monthIndex} style={styles.monthCol}>
              <View style={styles.barSlot}>
                <View
                  style={[
                    styles.bar,
                    {
                      height,
                      backgroundColor:
                        m.totalMinutes > 0
                          ? accentColor
                          : 'rgba(255, 255, 255, 0.06)',
                      opacity: m.totalMinutes > 0 ? 0.88 : 1,
                    },
                  ]}
                />
              </View>
              <Text style={styles.monthLabel}>{m.label}</Text>
            </View>
          );
        })}
      </View>
    </ObsidianCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: SPACING.md,
  },
  title: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 5,
    paddingTop: 4,
  },
  monthCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barSlot: {
    height: MAX_BAR_H,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '72%',
    maxWidth: 14,
    borderRadius: RADIUS.pill,
  },
  monthLabel: {
    fontFamily: FONTS.monoRegular,
    fontSize: 10,
    color: COLORS.textMuted,
    ...MONO_NUMERIC,
  },
});

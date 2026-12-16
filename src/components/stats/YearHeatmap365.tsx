import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { CATEGORY_BY_ID, DEFAULT_CATEGORIES } from '@/domain/categories';
import { formatMinutesCompact } from '@/domain/defaults';
import { CategoryId } from '@/domain/types';
import { YearStats } from '@/engines/statsAggregator';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface YearHeatmap365Props {
  stats: YearStats;
  selectedDateKey: string;
  onChangeFilter: (filter: 'all' | CategoryId) => void;
  onSelectCell: (dateKey: string) => void;
}

const INTENSITY_OPACITY: Record<0 | 1 | 2 | 3 | 4, number> = {
  0: 0,
  1: 0.25,
  2: 0.48,
  3: 0.72,
  4: 0.98,
};

export function YearHeatmap365({
  stats,
  selectedDateKey,
  onChangeFilter,
  onSelectCell,
}: YearHeatmap365Props) {
  const accentColor =
    stats.filter === 'all'
      ? COLORS.categories.work
      : CATEGORY_BY_ID[stats.filter].colorHex;

  return (
    <ObsidianCard style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Constance {stats.year}</Text>
          <Text style={styles.subtitle}>
            {stats.activeDays} jours actifs ·{' '}
            {formatMinutesCompact(stats.totalMinutes)} cumulées
          </Text>
        </View>
      </View>

      {/* Dynamic category filter pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <Pressable
          onPress={() => onChangeFilter('all')}
          accessibilityRole="button"
          accessibilityState={{ selected: stats.filter === 'all' }}
          accessibilityLabel="Filtrer Tout"
          style={[
            styles.filterPill,
            stats.filter === 'all' && {
              backgroundColor: 'rgba(56, 189, 248, 0.18)',
              borderColor: 'rgba(56, 189, 248, 0.5)',
            },
          ]}
        >
          <Text
            style={[
              styles.filterText,
              stats.filter === 'all' && styles.filterTextActive,
            ]}
          >
            Tout
          </Text>
        </Pressable>

        {DEFAULT_CATEGORIES.map((cat) => {
          const active = stats.filter === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => onChangeFilter(cat.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Filtrer ${cat.label}`}
              style={[
                styles.filterPill,
                active && {
                  backgroundColor: `${cat.colorHex}26`,
                  borderColor: `${cat.colorHex}80`,
                },
              ]}
            >
              <Text style={styles.filterEmoji}>{cat.lootIcon}</Text>
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 52-53 weeks x 7 days scrollable calendar heatmap */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.gridScroll}
      >
        <View style={styles.gridRow}>
          {stats.weeks.map((week, wIdx) => (
            <View key={wIdx} style={styles.weekCol}>
              {week.map((cell) => {
                const isSelected = cell.dateKey === selectedDateKey;
                const opacity = INTENSITY_OPACITY[cell.intensity];
                return (
                  <Pressable
                    key={cell.dateKey}
                    onPress={() => onSelectCell(cell.dateKey)}
                    accessibilityRole="button"
                    accessibilityLabel={`Jour ${cell.dateKey}, ${formatMinutesCompact(cell.minutes)}`}
                    style={[
                      styles.cell,
                      cell.intensity > 0 && {
                        backgroundColor: accentColor,
                        opacity,
                      },
                      isSelected && styles.cellSelected,
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>

      {/* 4-level intensity legend */}
      <View style={styles.legendRow}>
        <Text style={styles.legendLabel}>Moins</Text>
        {([0, 1, 2, 3, 4] as const).map((level) => (
          <View
            key={level}
            style={[
              styles.legendSwatch,
              level > 0 && {
                backgroundColor: accentColor,
                opacity: INTENSITY_OPACITY[level],
              },
            ]}
          />
        ))}
        <Text style={styles.legendLabel}>Plus</Text>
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
  subtitle: {
    fontFamily: FONTS.monoRegular,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    ...MONO_NUMERIC,
  },
  filterRow: {
    gap: 7,
    paddingRight: SPACING.sm,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  filterEmoji: {
    fontSize: 12,
  },
  filterText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.textPrimary,
  },
  gridScroll: {
    paddingVertical: 4,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 3,
  },
  weekCol: {
    gap: 3,
  },
  cell: {
    width: 11,
    height: 11,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  cellSelected: {
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    opacity: 1,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  legendLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 10,
    color: COLORS.textMuted,
  },
});

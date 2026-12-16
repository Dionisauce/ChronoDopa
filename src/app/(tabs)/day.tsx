import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { ScreenShell } from '@/components/ScreenShell';
import { CATEGORY_BY_ID, DEFAULT_CATEGORIES } from '@/domain/categories';
import { computeDayBudget } from '@/engines/dayBudgetEngine';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

const WEEK_DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export default function DayScreen() {
  const { settings } = useApp();
  const todayIndex = (new Date().getDay() + 6) % 7; // Mon=0 .. Sun=6

  const budget = computeDayBudget([
    { categoryId: 'sleep', plannedMinutes: settings.defaultSleepHours * 60 },
    { categoryId: 'work', plannedMinutes: settings.defaultWorkHours * 60 },
  ]);

  const allocatedHours = Math.round(budget.allocatedMinutes / 60);
  const freeHours = Math.round(budget.freeMinutes / 60);

  return (
    <ScreenShell>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 7-day ribbon preview */}
        <View style={styles.weekRibbon}>
          {WEEK_DAYS.map((day, index) => {
            const isToday = index === todayIndex;
            return (
              <View
                key={day}
                style={[styles.dayCell, isToday && styles.dayCellActive]}
              >
                <Text
                  style={[
                    styles.dayCellLabel,
                    isToday && styles.dayCellLabelActive,
                  ]}
                >
                  {day}
                </Text>
                <View
                  style={[
                    styles.dayIndicator,
                    isToday && styles.dayIndicatorActive,
                  ]}
                />
              </View>
            );
          })}
        </View>

        {/* 24h Hourglass Foundation Card */}
        <ObsidianCard style={styles.budgetCard}>
          <View style={styles.budgetHeader}>
            <Text style={styles.sectionTitle}>Sablier 24h</Text>
            <Text style={styles.budgetRatio}>
              {allocatedHours}h / 24h
            </Text>
          </View>

          <Text style={styles.budgetFreeText}>
            {freeHours}h libres à allouer aujourd&apos;hui
          </Text>

          <View style={styles.stackBar}>
            {budget.layers.map((layer) => (
              <View
                key={layer.categoryId}
                style={[
                  styles.stackSegment,
                  {
                    flex: layer.ratio,
                    backgroundColor: CATEGORY_BY_ID[layer.categoryId].colorHex,
                  },
                ]}
              />
            ))}
            {budget.freeMinutes > 0 && (
              <View style={{ flex: budget.freeMinutes / 1440 }} />
            )}
          </View>

          <View style={styles.foundationRow}>
            <View style={styles.foundationChip}>
              <Text style={styles.foundationLabel}>
                🌙 Sommeil · {settings.defaultSleepHours}h
              </Text>
            </View>
            <View style={styles.foundationChip}>
              <Text style={styles.foundationLabel}>
                🪙 Travail · {settings.defaultWorkHours}h
              </Text>
            </View>
          </View>
        </ObsidianCard>

        {/* Category Palette & Quick-Fill Preview */}
        <ObsidianCard style={styles.paletteCard}>
          <Text style={styles.sectionTitle}>Catégories & Loot</Text>
          <View style={styles.categoryGrid}>
            {DEFAULT_CATEGORIES.map((category) => (
              <View key={category.id} style={styles.categoryBadge}>
                <View
                  style={[
                    styles.categoryDot,
                    { backgroundColor: category.colorHex },
                  ]}
                />
                <Text style={styles.categoryName}>{category.label}</Text>
                <Text style={styles.categoryLoot}>{category.lootIcon}</Text>
              </View>
            ))}
          </View>
        </ObsidianCard>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  weekRibbon: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  dayCellActive: {
    borderColor: 'rgba(56, 189, 248, 0.4)',
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
  },
  dayCellLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  dayCellLabelActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.textPrimary,
  },
  dayIndicator: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  dayIndicatorActive: {
    backgroundColor: COLORS.categories.work,
  },
  budgetCard: {
    gap: SPACING.md,
  },
  budgetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  budgetRatio: {
    fontFamily: FONTS.monoBold,
    fontSize: 14,
    color: COLORS.categories.work,
    ...MONO_NUMERIC,
  },
  budgetFreeText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  stackBar: {
    height: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  stackSegment: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  foundationRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  foundationChip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  foundationLabel: {
    fontFamily: FONTS.monoRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    ...MONO_NUMERIC,
  },
  paletteCard: {
    gap: SPACING.md,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryName: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  categoryLoot: {
    fontSize: 12,
  },
});

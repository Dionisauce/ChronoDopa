import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { ScreenShell } from '@/components/ScreenShell';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

type StatsRange = 'week' | 'year';

export default function StatsScreen() {
  const [range, setRange] = useState<StatsRange>('week');
  const { settings, wallet } = useApp();

  const foundationHours = settings.defaultSleepHours + settings.defaultWorkHours;

  return (
    <ScreenShell>
      <View style={styles.container}>
        {/* Range Switcher */}
        <View style={styles.segmented}>
          <Pressable
            onPress={() => setRange('week')}
            accessibilityRole="button"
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

        {/* Clean KPI Row */}
        <View style={styles.kpiRow}>
          <ObsidianCard style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Socle / jour</Text>
            <Text style={styles.kpiValue}>{foundationHours}h00</Text>
          </ObsidianCard>

          <ObsidianCard style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Loot cumulé</Text>
            <Text style={styles.kpiValue}>{wallet.totalLifetimeLoot}</Text>
          </ObsidianCard>
        </View>

        {/* Calm Visualization Canvas Preview */}
        <ObsidianCard style={styles.canvasCard}>
          <Text style={styles.canvasTitle}>
            {range === 'week'
              ? 'Équilibre des 7 jours (base 24h)'
              : 'Constance annuelle · 365 jours'}
          </Text>
          <Text style={styles.canvasSubtitle}>
            {range === 'week'
              ? 'Les barres empilées par catégorie apparaîtront ici dès tes premières sessions planifiées.'
              : 'Ta heatmap annuelle filtrable par catégorie se remplira tranquillement au fil de tes journées.'}
          </Text>
        </ObsidianCard>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: SPACING.lg,
  },
  segmented: {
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
    paddingVertical: 10,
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
  kpiRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  kpiCard: {
    flex: 1,
    gap: 6,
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
  canvasCard: {
    flex: 1,
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  canvasTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  canvasSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
});

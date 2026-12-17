import React from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Share2 } from 'lucide-react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { buildShareableStatText } from '@/cowork/presenceAdapter';
import { CATEGORY_BY_ID } from '@/domain/categories';
import {
  formatMinutesCompact,
  formatShortDateFr,
  MINUTES_PER_DAY,
  parseDateKey,
} from '@/domain/defaults';
import { DayBudgetSummary } from '@/engines/dayBudgetEngine';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface ShareableStatsCardProps {
  dateKey: string;
  budget: DayBudgetSummary;
  completedTasks: number;
  totalTasks: number;
  totalLoot: number;
  onShared?: () => void;
}

export function ShareableStatsCard({
  dateKey,
  budget,
  completedTasks,
  totalTasks,
  totalLoot,
  onShared,
}: ShareableStatsCardProps) {
  const dateLabel = formatShortDateFr(parseDateKey(dateKey));

  const handleShare = async () => {
    const message = buildShareableStatText({
      dateLabel,
      allocatedMinutes: budget.allocatedMinutes,
      completedTasks,
      totalTasks,
      totalLoot,
    });
    try {
      await Share.share({ message });
      onShared?.();
    } catch {
      // User cancelled native share sheet
    }
  };

  return (
    <ObsidianCard accentColor={COLORS.categories.learning} style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>CARTE DU JOUR · {dateLabel}</Text>
          <Text style={styles.headline}>
            {formatMinutesCompact(budget.allocatedMinutes)} / 24h
          </Text>
        </View>
        <View style={styles.lootChip}>
          <Text style={styles.lootText}>🪙 {totalLoot}</Text>
        </View>
      </View>

      <View style={styles.barTrack}>
        {budget.layers.map((layer) => (
          <View
            key={layer.categoryId}
            style={[
              styles.barSeg,
              {
                flex: layer.ratio,
                backgroundColor: CATEGORY_BY_ID[layer.categoryId].colorHex,
              },
            ]}
          />
        ))}
        {budget.freeMinutes > 0 && (
          <View style={{ flex: budget.freeMinutes / MINUTES_PER_DAY }} />
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.meta}>
          {completedTasks}/{totalTasks} missions validées
        </Text>

        <Pressable
          onPress={handleShare}
          accessibilityRole="button"
          accessibilityLabel="Partager ma carte ChronoDopa"
          style={({ pressed }) => [styles.shareBtn, pressed && styles.pressed]}
        >
          <Share2 size={13} color={COLORS.categories.learning} />
          <Text style={styles.shareText}>Partager</Text>
        </Pressable>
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
  eyebrow: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10.5,
    color: COLORS.textMuted,
    letterSpacing: 0.6,
    ...MONO_NUMERIC,
  },
  headline: {
    fontFamily: FONTS.monoBold,
    fontSize: 20,
    color: COLORS.textPrimary,
    marginTop: 2,
    ...MONO_NUMERIC,
  },
  lootChip: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  lootText: {
    fontFamily: FONTS.monoBold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    ...MONO_NUMERIC,
  },
  barTrack: {
    height: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  barSeg: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(167, 139, 250, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.35)',
  },
  shareText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.categories.learning,
  },
  pressed: {
    opacity: 0.72,
  },
});

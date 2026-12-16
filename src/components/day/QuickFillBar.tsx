import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { formatMinutesCompact } from '@/domain/defaults';
import { CategoryId } from '@/domain/types';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

export interface QuickFillPreset {
  id: string;
  title: string;
  categoryId: CategoryId;
  plannedMinutes: number;
}

export const QUICK_FILL_PRESETS: readonly QuickFillPreset[] = [
  { id: 'sport-60', title: 'Sport', categoryId: 'sport', plannedMinutes: 60 },
  { id: 'chores-30', title: 'Corvées', categoryId: 'chores', plannedMinutes: 30 },
  {
    id: 'learning-60',
    title: 'Apprendre',
    categoryId: 'learning',
    plannedMinutes: 60,
  },
  { id: 'personal-60', title: 'Perso', categoryId: 'personal', plannedMinutes: 60 },
  { id: 'fun-90', title: 'Détente', categoryId: 'fun', plannedMinutes: 90 },
] as const;

interface QuickFillBarProps {
  onQuickAdd: (preset: QuickFillPreset) => void;
  onOpenCustom: () => void;
}

export function QuickFillBar({ onQuickAdd, onOpenCustom }: QuickFillBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionLabel}>Fill-up rapide (1 tap)</Text>
        <Pressable
          onPress={onOpenCustom}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Ajouter une mission personnalisée"
          style={({ pressed }) => [styles.customBtn, pressed && styles.pressed]}
        >
          <Plus size={14} color={COLORS.categories.work} strokeWidth={2.4} />
          <Text style={styles.customBtnText}>Nouveau</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {QUICK_FILL_PRESETS.map((preset) => {
          const cat = CATEGORY_BY_ID[preset.categoryId];
          const duration = formatMinutesCompact(preset.plannedMinutes);
          return (
            <Pressable
              key={preset.id}
              onPress={() => onQuickAdd(preset)}
              accessibilityRole="button"
              accessibilityLabel={`Ajouter ${preset.title} ${duration}`}
              style={({ pressed }) => [
                styles.chip,
                { borderColor: `${cat.colorHex}33` },
                pressed && styles.chipPressed,
              ]}
            >
              <Text style={styles.chipIcon}>{cat.lootIcon}</Text>
              <Text style={styles.chipTitle}>{preset.title}</Text>
              <Text style={[styles.chipDuration, { color: cat.colorHex }]}>
                {duration}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    letterSpacing: 0.2,
  },
  customBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.28)',
  },
  customBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.categories.work,
  },
  scrollContent: {
    gap: SPACING.sm,
    paddingRight: SPACING.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
  },
  chipPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  chipIcon: {
    fontSize: 13,
  },
  chipTitle: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  chipDuration: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    ...MONO_NUMERIC,
  },
  pressed: {
    opacity: 0.72,
  },
});

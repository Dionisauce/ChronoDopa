import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Play } from 'lucide-react-native';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { formatMinutesCompact } from '@/domain/defaults';
import { TaskBlock } from '@/domain/types';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface TaskListItemProps {
  task: TaskBlock;
  isActiveFocus: boolean;
  onToggleComplete: (task: TaskBlock) => void;
  onEdit: (task: TaskBlock) => void;
  onStartFocus: (task: TaskBlock) => void;
}

export function TaskListItem({
  task,
  isActiveFocus,
  onToggleComplete,
  onEdit,
  onStartFocus,
}: TaskListItemProps) {
  const category = CATEGORY_BY_ID[task.categoryId];
  const isDone = task.status === 'completed';

  return (
    <View
      style={[
        styles.row,
        isActiveFocus && { borderColor: `${category.colorHex}55` },
        isDone && styles.rowCompleted,
      ]}
    >
      {/* 1-tap completion toggle */}
      <Pressable
        onPress={() => onToggleComplete(task)}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isDone }}
        accessibilityLabel={`${isDone ? 'Dévalider' : 'Valider'} ${task.title}`}
        style={({ pressed }) => [
          styles.checkCircle,
          isDone
            ? {
                backgroundColor: category.colorHex,
                borderColor: category.colorHex,
              }
            : { borderColor: `${category.colorHex}80` },
          pressed && styles.pressed,
        ]}
      >
        {isDone && (
          <Check size={14} color={COLORS.background} strokeWidth={3} />
        )}
      </Pressable>

      {/* Main body -> tap to edit in Bottom Sheet */}
      <Pressable
        onPress={() => onEdit(task)}
        accessibilityRole="button"
        accessibilityLabel={`Modifier ${task.title}, ${formatMinutesCompact(task.plannedMinutes)}`}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}
      >
        <View style={styles.titleLine}>
          <Text
            style={[styles.title, isDone && styles.titleCompleted]}
            numberOfLines={1}
          >
            {task.title}
          </Text>
          {task.isFoundation && (
            <View style={styles.foundationTag}>
              <Text style={styles.foundationTagText}>Socle</Text>
            </View>
          )}
          {task.source !== 'manual' && (
            <View style={styles.foundationTag}>
              <Text style={styles.foundationTagText}>
                {task.source === 'strava'
                  ? 'Strava'
                  : task.source === 'health'
                    ? 'Santé'
                    : 'Agenda'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.metaLine}>
          <View
            style={[styles.catDot, { backgroundColor: category.colorHex }]}
          />
          <Text style={styles.metaText}>{category.label}</Text>
          <Text style={styles.metaSep}>·</Text>
          <Text style={styles.durationText}>
            {formatMinutesCompact(task.plannedMinutes)}
          </Text>
          <Text style={styles.metaSep}>·</Text>
          <Text style={styles.lootEmoji}>{category.lootIcon}</Text>
        </View>
      </Pressable>

      {/* Direct Focus Launch button */}
      <Pressable
        onPress={() => onStartFocus(task)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Lancer Focus sur ${task.title}`}
        style={({ pressed }) => [
          styles.playBtn,
          {
            backgroundColor: `${category.colorHex}1F`,
            borderColor: `${category.colorHex}44`,
          },
          pressed && styles.pressed,
        ]}
      >
        <Play size={14} color={category.colorHex} fill={category.colorHex} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  rowCompleted: {
    opacity: 0.62,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 4,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
  },
  foundationTag: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  foundationTagText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metaText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  metaSep: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  durationText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 12,
    color: COLORS.textPrimary,
    ...MONO_NUMERIC,
  },
  lootEmoji: {
    fontSize: 12,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },
});

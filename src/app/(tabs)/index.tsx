import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, Coffee, Hourglass, Pause, Play, SkipForward, Sparkles } from 'lucide-react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { ScreenShell } from '@/components/ScreenShell';
import { PixelActivity } from '@/components/avatar/PixelAvatarStage';
import { AnimatedFocusHourglass } from '@/components/focus/AnimatedFocusHourglass';
import { FloatingLootOverlay } from '@/components/focus/FloatingLootOverlay';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { formatMinutesCompact, MINUTES_PER_DAY } from '@/domain/defaults';
import { FEATURE_FLAGS } from '@/domain/featureFlags';
import { computeDayBudget } from '@/engines/dayBudgetEngine';
import { formatCountdown } from '@/engines/focusEngine';
import { useApp } from '@/state/AppContext';
import { useFocus } from '@/state/FocusContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

export default function FocusScreen() {
  const { settings, dayPlan, avatarProfile, setActiveTaskId } = useApp();
  const [preferAvatar, setPreferAvatar] = useState<boolean>(
    FEATURE_FLAGS.enablePixelAvatar
  );
  const {
    focusState,
    activeTask,
    lootDrops,
    backgroundRecap,
    dismissBackgroundRecap,
    setMode,
    toggleStartPause,
    skipStage,
    tapHourglass,
    completeActiveMission,
  } = useFocus();

  const dayBudget = useMemo(
    () => computeDayBudget(dayPlan.tasks),
    [dayPlan.tasks]
  );

  const activeCategory =
    CATEGORY_BY_ID[activeTask?.categoryId ?? 'work'] ?? CATEGORY_BY_ID.work;

  const isBreakPhase =
    focusState.status === 'STAGE_COMPLETE' ||
    focusState.status === 'RUNNING_BREAK' ||
    focusState.status === 'PAUSED_BREAK';

  const isRunning =
    focusState.status === 'RUNNING_WORK' ||
    focusState.status === 'RUNNING_BREAK';

  const stageAccent = isBreakPhase
    ? COLORS.categories.fun
    : activeCategory.colorHex;

  const progress =
    focusState.stageDurationSeconds > 0
      ? 1 - focusState.remainingSeconds / focusState.stageDurationSeconds
      : 0;

  const pixelActivity: PixelActivity = isBreakPhase
    ? 'break'
    : isRunning || focusState.status === 'PAUSED_WORK'
      ? activeCategory.id
      : activeCategory.id;

  const countdownLabel = formatCountdown(focusState.remainingSeconds);

  const primaryLabel =
    focusState.status === 'RUNNING_WORK' || focusState.status === 'RUNNING_BREAK'
      ? 'Pause'
      : focusState.status === 'PAUSED_WORK' || focusState.status === 'PAUSED_BREAK'
        ? 'Reprendre'
        : focusState.status === 'STAGE_COMPLETE'
          ? `Pause ${settings.pomodoroBreakMinutes}m`
          : 'Lancer le Focus';

  const stageSubtitle = (() => {
    if (focusState.status === 'STAGE_COMPLETE') {
      return `Bloc terminé · +15 ${activeCategory.lootIcon} coffre débloqué`;
    }
    if (focusState.status === 'RUNNING_BREAK') {
      return 'Respire tranquillement · 🌿 Pause';
    }
    if (focusState.status === 'PAUSED_BREAK') {
      return 'Pause suspendue · 🌿';
    }
    if (focusState.status === 'RUNNING_WORK') {
      return focusState.sessionLootEarned > 0
        ? `Farming actif · +${focusState.sessionLootEarned} ${activeCategory.lootIcon} cette session`
        : `Farming actif · ${activeCategory.lootIcon} ${activeCategory.lootLabel}`;
    }
    if (focusState.status === 'PAUSED_WORK') {
      return `En pause · +${focusState.sessionLootEarned} ${activeCategory.lootIcon} récoltés`;
    }
    return `Prêt à farmer · ${activeCategory.lootIcon} ${activeCategory.lootLabel}`;
  })();

  return (
    <ScreenShell>
      {/* Block 1: Discreet 24h Day Overview + Quick Switch Task Pills */}
      <View style={styles.overviewBlock}>
        <View style={styles.dayBarTrack}>
          {dayBudget.layers.map((layer) => (
            <View
              key={layer.categoryId}
              style={[
                styles.dayBarSegment,
                {
                  flex: layer.ratio,
                  backgroundColor: CATEGORY_BY_ID[layer.categoryId].colorHex,
                },
              ]}
            />
          ))}
          {dayBudget.freeMinutes > 0 && (
            <View style={{ flex: dayBudget.freeMinutes / MINUTES_PER_DAY }} />
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillRow}
        >
          {dayPlan.tasks.map((task) => {
            const cat = CATEGORY_BY_ID[task.categoryId];
            const isSelected = task.id === activeTask?.id;
            return (
              <Pressable
                key={task.id}
                disabled={isRunning}
                onPress={() => setActiveTaskId(task.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected, disabled: isRunning }}
                accessibilityLabel={`Sélectionner ${task.title} ${formatMinutesCompact(task.plannedMinutes)}`}
                style={[
                  styles.taskPill,
                  isSelected && {
                    borderColor: `${cat.colorHex}66`,
                    backgroundColor: `${cat.colorHex}1A`,
                  },
                  isRunning && !isSelected && styles.taskPillLocked,
                ]}
              >
                <View
                  style={[styles.pillDot, { backgroundColor: cat.colorHex }]}
                />
                <Text
                  style={
                    isSelected ? styles.taskPillTextActive : styles.taskPillText
                  }
                  numberOfLines={1}
                >
                  {task.title}
                </Text>
                <Text style={styles.taskPillDuration}>
                  {formatMinutesCompact(task.plannedMinutes)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Block 2: Central Focus & Farming Sanctuary */}
      <ObsidianCard accentColor={stageAccent} style={styles.stageCard}>
        {/* Discreet Rhythm Switcher (Pomodoro 25·5 | Continu) */}
        <View style={styles.modeSwitch}>
          <Pressable
            onPress={() => setMode('pomodoro')}
            accessibilityRole="button"
            accessibilityState={{ selected: focusState.mode === 'pomodoro' }}
            accessibilityLabel="Mode Pomodoro"
            style={[
              styles.modeOption,
              focusState.mode === 'pomodoro' && styles.modeOptionActive,
            ]}
          >
            <Text
              style={[
                styles.modeOptionText,
                focusState.mode === 'pomodoro' && styles.modeOptionTextActive,
              ]}
            >
              POMODORO {settings.pomodoroWorkMinutes}·{settings.pomodoroBreakMinutes}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setMode('flow')}
            accessibilityRole="button"
            accessibilityState={{ selected: focusState.mode === 'flow' }}
            accessibilityLabel="Mode Continu"
            style={[
              styles.modeOption,
              focusState.mode === 'flow' && styles.modeOptionActive,
            ]}
          >
            <Text
              style={[
                styles.modeOptionText,
                focusState.mode === 'flow' && styles.modeOptionTextActive,
              ]}
            >
              CONTINU
            </Text>
          </Pressable>
        </View>

        {/* Background Recap Banner when returning from phone lock / background */}
        {backgroundRecap && (
          <Pressable
            onPress={dismissBackgroundRecap}
            style={[styles.recapPill, { borderColor: `${stageAccent}55` }]}
            accessibilityLabel={backgroundRecap}
          >
            <Text style={styles.recapText}>{backgroundRecap}</Text>
          </Pressable>
        )}

        <Text style={styles.activeMissionTitle} numberOfLines={1}>
          {isBreakPhase
            ? 'Pause détente'
            : (activeTask?.title ?? activeCategory.label)}
        </Text>

        {/* Animated Hourglass / Pixel Avatar + Floating Loot Particles */}
        <View style={styles.stageCenter}>
          <FloatingLootOverlay drops={lootDrops} />
          <AnimatedFocusHourglass
            accentColor={stageAccent}
            progress={progress}
            isRunning={isRunning}
            onTap={tapHourglass}
            showPixelAvatar={FEATURE_FLAGS.enablePixelAvatar && preferAvatar}
            pixelActivity={pixelActivity}
            equippedItems={avatarProfile.equippedItems}
          />
          {FEATURE_FLAGS.enablePixelAvatar && (
            <Pressable
              onPress={() => setPreferAvatar((v) => !v)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={
                preferAvatar
                  ? 'Afficher le sablier classique'
                  : 'Afficher mon avatar pixel'
              }
              style={styles.stageToggleBtn}
            >
              {preferAvatar ? (
                <Hourglass size={14} color={COLORS.textSecondary} />
              ) : (
                <Sparkles size={14} color={stageAccent} />
              )}
            </Pressable>
          )}
        </View>

        <Text style={styles.timerDisplay} accessibilityLabel={`Minuteur ${countdownLabel}`}>
          {countdownLabel}
        </Text>
        <Text style={styles.stageSubtitle}>{stageSubtitle}</Text>

        {/* Pomodoro cycle progress dots */}
        {focusState.mode === 'pomodoro' && (
          <View style={styles.cycleDots}>
            {Array.from({ length: focusState.totalCycles }).map((_, idx) => {
              const completed = idx < focusState.completedPomodoros;
              const current = idx === focusState.currentCycle - 1;
              return (
                <View
                  key={idx}
                  style={[
                    styles.cycleDot,
                    completed && {
                      backgroundColor: activeCategory.colorHex,
                      borderColor: activeCategory.colorHex,
                    },
                    !completed &&
                      current && {
                        borderColor: stageAccent,
                        backgroundColor: `${stageAccent}55`,
                      },
                  ]}
                />
              );
            })}
          </View>
        )}
      </ObsidianCard>

      {/* Block 3: Minimalist Controls */}
      <View style={styles.controlsRow}>
        <Pressable
          onPress={skipStage}
          accessibilityRole="button"
          accessibilityLabel="Étape suivante"
          style={({ pressed }) => [
            styles.secondaryControl,
            pressed && styles.pressed,
          ]}
        >
          <SkipForward size={18} color={COLORS.textSecondary} strokeWidth={1.8} />
        </Pressable>

        <Pressable
          onPress={toggleStartPause}
          accessibilityRole="button"
          accessibilityLabel={primaryLabel}
          style={({ pressed }) => [
            styles.primaryControl,
            { backgroundColor: stageAccent },
            pressed && styles.pressed,
          ]}
        >
          {isRunning ? (
            <Pause size={20} color={COLORS.background} fill={COLORS.background} />
          ) : focusState.status === 'STAGE_COMPLETE' ? (
            <Coffee size={20} color={COLORS.background} strokeWidth={2.2} />
          ) : (
            <Play size={20} color={COLORS.background} fill={COLORS.background} />
          )}
          <Text style={styles.primaryControlText}>{primaryLabel}</Text>
        </Pressable>

        <Pressable
          onPress={completeActiveMission}
          accessibilityRole="button"
          accessibilityLabel="Valider la mission"
          style={({ pressed }) => [
            styles.secondaryControl,
            pressed && styles.pressed,
          ]}
        >
          <Check size={18} color={COLORS.textSecondary} strokeWidth={2} />
        </Pressable>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  overviewBlock: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  dayBarTrack: {
    height: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  dayBarSegment: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  pillRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingRight: SPACING.sm,
  },
  taskPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  taskPillLocked: {
    opacity: 0.45,
  },
  pillDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  taskPillText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
    maxWidth: 110,
  },
  taskPillTextActive: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.textPrimary,
    maxWidth: 110,
  },
  taskPillDuration: {
    fontFamily: FONTS.monoRegular,
    fontSize: 11,
    color: COLORS.textMuted,
    ...MONO_NUMERIC,
  },
  stageCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  modeSwitch: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  modeOption: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
  },
  modeOptionActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  modeOptionText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10.5,
    color: COLORS.textMuted,
    letterSpacing: 0.8,
    ...MONO_NUMERIC,
  },
  modeOptionTextActive: {
    color: COLORS.textPrimary,
  },
  recapPill: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
  },
  recapText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  activeMissionTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 16,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  stageCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    position: 'relative',
  },
  stageToggleBtn: {
    position: 'absolute',
    right: -14,
    bottom: 8,
    width: 32,
    height: 32,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerDisplay: {
    fontFamily: FONTS.monoBold,
    fontSize: 44,
    color: COLORS.textPrimary,
    letterSpacing: -1,
    ...MONO_NUMERIC,
  },
  stageSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  cycleDots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.xs,
  },
  cycleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  primaryControl: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 54,
    borderRadius: RADIUS.pill,
  },
  primaryControlText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.background,
  },
  secondaryControl: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
});

import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Check, Play, SkipForward } from 'lucide-react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { ScreenShell } from '@/components/ScreenShell';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { formatMinutesCompact, MINUTES_PER_DAY } from '@/domain/defaults';
import { computeDayBudget } from '@/engines/dayBudgetEngine';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

export default function FocusScreen() {
  const { settings, dayPlan, activeTaskId, setActiveTaskId } = useApp();

  const dayBudget = useMemo(
    () => computeDayBudget(dayPlan.tasks),
    [dayPlan.tasks]
  );

  const activeTask = useMemo(() => {
    if (activeTaskId) {
      const match = dayPlan.tasks.find((t) => t.id === activeTaskId);
      if (match) return match;
    }
    return (
      dayPlan.tasks.find((t) => t.categoryId !== 'sleep') ?? dayPlan.tasks[0]
    );
  }, [activeTaskId, dayPlan.tasks]);

  const activeCategory =
    CATEGORY_BY_ID[activeTask?.categoryId ?? 'work'] ?? CATEGORY_BY_ID.work;

  const suggestedCycles = Math.max(
    1,
    Math.min(6, Math.round((activeTask?.plannedMinutes ?? 120) / 30))
  );

  const workMinutesStr = `${String(settings.pomodoroWorkMinutes).padStart(2, '0')}:00`;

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
                onPress={() => setActiveTaskId(task.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`Sélectionner ${task.title} ${formatMinutesCompact(task.plannedMinutes)}`}
                style={[
                  styles.taskPill,
                  isSelected && {
                    borderColor: `${cat.colorHex}66`,
                    backgroundColor: `${cat.colorHex}1A`,
                  },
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
      <ObsidianCard
        accentColor={activeCategory.colorHex}
        style={styles.stageCard}
      >
        <View style={styles.modePill}>
          <Text style={styles.modePillText}>
            POMODORO {settings.pomodoroWorkMinutes}·{settings.pomodoroBreakMinutes}
          </Text>
        </View>

        <Text style={styles.activeMissionTitle} numberOfLines={1}>
          {activeTask?.title ?? activeCategory.label}
        </Text>

        <View style={styles.ringWrapper}>
          <Svg width={182} height={182} viewBox="0 0 188 188">
            <Circle
              cx={94}
              cy={94}
              r={84}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={5}
              fill={`${activeCategory.colorHex}0A`}
            />
            <Circle
              cx={94}
              cy={94}
              r={84}
              stroke={activeCategory.colorHex}
              strokeWidth={5}
              strokeDasharray="527.8"
              strokeDashoffset="132"
              strokeLinecap="round"
              fill="none"
              rotation={-90}
              origin="94, 94"
            />
            {/* Minimalist vector hourglass preview */}
            <Path
              d="M72 58 H116 L98 92 L116 130 H72 L90 92 Z"
              stroke="rgba(241,245,249,0.35)"
              strokeWidth={2}
              fill="none"
              strokeLinejoin="round"
            />
            <Path
              d="M78 65 H110 L94 88 Z"
              fill={activeCategory.colorHex}
              opacity={0.75}
            />
            <Path
              d="M80 125 H108 L94 109 Z"
              fill={activeCategory.colorHex}
              opacity={0.35}
            />
          </Svg>
        </View>

        <Text style={styles.timerDisplay}>{workMinutesStr}</Text>
        <Text style={styles.stageSubtitle}>
          Prêt à farmer · {activeCategory.lootIcon} {activeCategory.lootLabel}
        </Text>

        <View style={styles.cycleDots}>
          {Array.from({ length: suggestedCycles }).map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.cycleDot,
                idx === 0 && {
                  backgroundColor: activeCategory.colorHex,
                  borderColor: activeCategory.colorHex,
                },
              ]}
            />
          ))}
        </View>
      </ObsidianCard>

      {/* Block 3: Minimalist Controls */}
      <View style={styles.controlsRow}>
        <View style={styles.secondaryControl} accessibilityLabel="Étape suivante">
          <SkipForward size={18} color={COLORS.textSecondary} strokeWidth={1.8} />
        </View>

        <View
          style={[
            styles.primaryControl,
            { backgroundColor: activeCategory.colorHex },
          ]}
          accessibilityLabel="Lancer le focus"
        >
          <Play size={20} color={COLORS.background} fill={COLORS.background} />
          <Text style={styles.primaryControlText}>Lancer le Focus</Text>
        </View>

        <View
          style={styles.secondaryControl}
          accessibilityLabel="Valider la mission"
        >
          <Check size={18} color={COLORS.textSecondary} strokeWidth={2} />
        </View>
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
  modePill: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  modePillText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 11,
    color: COLORS.textSecondary,
    letterSpacing: 1,
    ...MONO_NUMERIC,
  },
  activeMissionTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 16,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.xs,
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
});

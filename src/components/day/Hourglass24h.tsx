import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { ClipPath, Defs, Line, Path, Rect } from 'react-native-svg';
import { Minus, Plus } from 'lucide-react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { formatMinutesCompact, MINUTES_PER_DAY } from '@/domain/defaults';
import { TaskBlock } from '@/domain/types';
import { DayBudgetSummary } from '@/engines/dayBudgetEngine';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface Hourglass24hProps {
  budget: DayBudgetSummary;
  sleepTask?: TaskBlock;
  workTask?: TaskBlock;
  onAdjustFoundation: (task: TaskBlock, deltaMinutes: number) => void;
}

// SVG coordinate constants for viewBox 0 0 140 184
const TOP_Y = 14;
const NECK_Y = 92;
const BOTTOM_Y = 170;
const BULB_HEIGHT = NECK_Y - TOP_Y; // 78px per bulb

const UPPER_BULB_PATH =
  'M 24 14 H 116 C 116 54 88 76 74 90 H 66 C 52 76 24 54 24 14 Z';
const LOWER_BULB_PATH =
  'M 66 94 H 74 C 88 108 116 130 116 170 H 24 C 24 130 52 108 66 94 Z';

export function Hourglass24h({
  budget,
  sleepTask,
  workTask,
  onAdjustFoundation,
}: Hourglass24hProps) {
  const freeRatio = Math.max(0, Math.min(1, budget.freeMinutes / MINUTES_PER_DAY));
  const upperSandHeight = freeRatio * BULB_HEIGHT;
  const upperSandY = NECK_Y - upperSandHeight;

  // Build stacked rectangles for lower bulb from bottom upward (pure reduce)
  const totalRatio = budget.layers.reduce((sum, l) => sum + l.ratio, 0);
  const scale = totalRatio > 1 ? 1 / totalRatio : 1;

  const { segments: lowerSegments } = budget.layers.reduce<{
    cursorY: number;
    segments: {
      categoryId: string;
      colorHex: string;
      y: number;
      height: number;
    }[];
  }>(
    (acc, layer) => {
      const height = Math.max(2, layer.ratio * scale * BULB_HEIGHT);
      const y = acc.cursorY - height;
      acc.segments.push({
        categoryId: layer.categoryId,
        colorHex: CATEGORY_BY_ID[layer.categoryId].colorHex,
        y,
        height,
      });
      acc.cursorY = y;
      return acc;
    },
    { cursorY: BOTTOM_Y, segments: [] }
  );

  const hasOverflow = budget.overflowMinutes > 0;

  return (
    <ObsidianCard style={styles.card}>
      <View style={styles.row}>
        {/* Left: Interactive 24h Glass Hourglass */}
        <View
          style={styles.glassContainer}
          accessibilityLabel={`Sablier 24h: ${formatMinutesCompact(budget.allocatedMinutes)} alloués, ${formatMinutesCompact(budget.freeMinutes)} libres`}
        >
          <Svg width={116} height={152} viewBox="0 0 140 184">
            <Defs>
              <ClipPath id="upperBulbClip">
                <Path d={UPPER_BULB_PATH} />
              </ClipPath>
              <ClipPath id="lowerBulbClip">
                <Path d={LOWER_BULB_PATH} />
              </ClipPath>
            </Defs>

            {/* Glass interior subtle tint */}
            <Path d={UPPER_BULB_PATH} fill="rgba(255, 255, 255, 0.03)" />
            <Path d={LOWER_BULB_PATH} fill="rgba(255, 255, 255, 0.03)" />

            {/* Upper bulb: free remaining time sand */}
            {upperSandHeight > 0.5 && (
              <>
                <Rect
                  x={16}
                  y={upperSandY}
                  width={108}
                  height={upperSandHeight + 2}
                  fill="rgba(226, 232, 240, 0.24)"
                  clipPath="url(#upperBulbClip)"
                />
                <Line
                  x1={20}
                  y1={upperSandY}
                  x2={120}
                  y2={upperSandY}
                  stroke="rgba(241, 245, 249, 0.55)"
                  strokeWidth={1.5}
                  clipPath="url(#upperBulbClip)"
                />
              </>
            )}

            {/* Lower bulb: stacked category layers */}
            {lowerSegments.map((seg) => (
              <Rect
                key={seg.categoryId}
                x={16}
                y={seg.y}
                width={108}
                height={seg.height + 0.5}
                fill={seg.colorHex}
                opacity={0.9}
                clipPath="url(#lowerBulbClip)"
              />
            ))}

            {/* Outer glass contour */}
            <Path
              d={UPPER_BULB_PATH}
              stroke="rgba(241, 245, 249, 0.28)"
              strokeWidth={2}
              fill="none"
              strokeLinejoin="round"
            />
            <Path
              d={LOWER_BULB_PATH}
              stroke={
                hasOverflow
                  ? 'rgba(251, 191, 36, 0.7)'
                  : 'rgba(241, 245, 249, 0.28)'
              }
              strokeWidth={2}
              fill="none"
              strokeLinejoin="round"
            />

            {/* Subtle glass specular reflection */}
            <Path
              d="M 33 24 C 35 46 48 64 60 78"
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 60 106 C 48 120 35 138 33 160"
              stroke="rgba(255, 255, 255, 0.12)"
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
            />

            {/* Top & bottom caps */}
            <Rect
              x={16}
              y={7}
              width={108}
              height={7}
              rx={3.5}
              fill="rgba(241, 245, 249, 0.24)"
            />
            <Rect
              x={16}
              y={170}
              width={108}
              height={7}
              rx={3.5}
              fill="rgba(241, 245, 249, 0.24)"
            />
          </Svg>
        </View>

        {/* Right: Free Budget Summary + Fast Foundation Steppers (+/- 30m) */}
        <View style={styles.details}>
          <View style={styles.summaryHeader}>
            <Text style={styles.title}>Sablier 24h</Text>
            <Text
              style={[
                styles.allocatedPill,
                hasOverflow && styles.allocatedPillOverflow,
              ]}
            >
              {formatMinutesCompact(budget.allocatedMinutes)} / 24h
            </Text>
          </View>

          {hasOverflow ? (
            <Text style={styles.overflowText}>
              +{formatMinutesCompact(budget.overflowMinutes)} au-delà de 24h
            </Text>
          ) : (
            <Text style={styles.freeText}>
              <Text style={styles.freeHighlight}>
                {formatMinutesCompact(budget.freeMinutes)}
              </Text>{' '}
              libres à allouer
            </Text>
          )}

          {/* Quick Foundation Adjustments (+/- 30m) */}
          <View style={styles.steppers}>
            {sleepTask && (
              <FoundationStepper
                icon="🌙"
                label="Sommeil"
                colorHex={COLORS.categories.sleep}
                minutes={sleepTask.plannedMinutes}
                onDecrease={() => onAdjustFoundation(sleepTask, -30)}
                onIncrease={() => onAdjustFoundation(sleepTask, 30)}
              />
            )}
            {workTask && (
              <FoundationStepper
                icon="🪙"
                label="Travail"
                colorHex={COLORS.categories.work}
                minutes={workTask.plannedMinutes}
                onDecrease={() => onAdjustFoundation(workTask, -30)}
                onIncrease={() => onAdjustFoundation(workTask, 30)}
              />
            )}
          </View>
        </View>
      </View>
    </ObsidianCard>
  );
}

interface FoundationStepperProps {
  icon: string;
  label: string;
  colorHex: string;
  minutes: number;
  onDecrease: () => void;
  onIncrease: () => void;
}

function FoundationStepper({
  icon,
  label,
  colorHex,
  minutes,
  onDecrease,
  onIncrease,
}: FoundationStepperProps) {
  return (
    <View style={styles.stepperRow}>
      <View style={styles.stepperLabelGroup}>
        <Text style={styles.stepperIcon}>{icon}</Text>
        <View>
          <Text style={styles.stepperLabel}>{label}</Text>
          <Text style={[styles.stepperValue, { color: colorHex }]}>
            {formatMinutesCompact(minutes)}
          </Text>
        </View>
      </View>

      <View style={styles.stepperButtons}>
        <Pressable
          onPress={onDecrease}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Réduire ${label} de 30 minutes`}
          style={({ pressed }) => [
            styles.stepBtn,
            pressed && styles.stepBtnPressed,
          ]}
        >
          <Minus size={14} color={COLORS.textSecondary} strokeWidth={2.2} />
        </Pressable>

        <Pressable
          onPress={onIncrease}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Augmenter ${label} de 30 minutes`}
          style={({ pressed }) => [
            styles.stepBtn,
            pressed && styles.stepBtnPressed,
          ]}
        >
          <Plus size={14} color={COLORS.textPrimary} strokeWidth={2.2} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  glassContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  details: {
    flex: 1,
    gap: SPACING.sm,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  title: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  allocatedPill: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    color: COLORS.categories.work,
    ...MONO_NUMERIC,
  },
  allocatedPillOverflow: {
    color: COLORS.categories.chores,
  },
  freeText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  freeHighlight: {
    fontFamily: FONTS.monoBold,
    color: COLORS.textPrimary,
    ...MONO_NUMERIC,
  },
  overflowText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 12,
    color: COLORS.categories.chores,
    ...MONO_NUMERIC,
  },
  steppers: {
    gap: 8,
    marginTop: 2,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  stepperLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  stepperIcon: {
    fontSize: 14,
  },
  stepperLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  stepperValue: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    ...MONO_NUMERIC,
  },
  stepperButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPressed: {
    opacity: 0.65,
    transform: [{ scale: 0.94 }],
  },
});

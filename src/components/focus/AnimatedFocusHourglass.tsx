import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Line, Path, Rect } from 'react-native-svg';
import {
  PixelActivity,
  PixelAvatarStage,
} from '@/components/avatar/PixelAvatarStage';

interface AnimatedFocusHourglassProps {
  accentColor: string;
  progress: number; // 0 (start) -> 1 (done)
  isRunning: boolean;
  onTap: () => void;
  showPixelAvatar?: boolean;
  pixelActivity?: PixelActivity;
  equippedItems?: readonly string[];
}

const SIZE = 196;
const RING_RADIUS = 88;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

// Inner hourglass geometry centered inside 196x196 viewBox
const UPPER_PATH = 'M 72 56 H 124 C 124 76 105 90 100 97 H 96 C 91 90 72 76 72 56 Z';
const LOWER_PATH = 'M 96 99 H 100 C 105 106 124 120 124 140 H 72 C 72 120 91 106 96 99 Z';
const BULB_H = 41;

export function AnimatedFocusHourglass({
  accentColor,
  progress,
  isRunning,
  onTap,
  showPixelAvatar = false,
  pixelActivity = 'idle',
  equippedItems = [],
}: AnimatedFocusHourglassProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const remainingRatio = 1 - clamped;
  const dashOffset = RING_CIRCUMFERENCE * remainingRatio;

  const upperHeight = remainingRatio * BULB_H;
  const upperY = 97 - upperHeight;
  const lowerHeight = Math.max(2, clamped * BULB_H);
  const lowerY = 140 - lowerHeight;

  const tapScale = useSharedValue(1);
  const streamOpacity = useSharedValue(0);
  const grainOffset = useSharedValue(0);

  useEffect(() => {
    if (isRunning) {
      streamOpacity.set(withTiming(1, { duration: 220 }));
      grainOffset.set(0);
      grainOffset.set(
        withRepeat(
          withTiming(1, { duration: 700, easing: Easing.linear }),
          -1,
          false
        )
      );
    } else {
      streamOpacity.set(withTiming(0, { duration: 200 }));
    }
  }, [isRunning, grainOffset, streamOpacity]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tapScale.value }],
  }));

  const grain1Style = useAnimatedStyle(() => ({
    opacity: streamOpacity.value * (1 - grainOffset.value * 0.4),
    transform: [{ translateY: grainOffset.value * 32 }],
  }));

  const grain2Style = useAnimatedStyle(() => {
    const shifted = (grainOffset.value + 0.5) % 1;
    return {
      opacity: streamOpacity.value * (1 - shifted * 0.4),
      transform: [{ translateY: shifted * 32 }],
    };
  });

  const handlePress = () => {
    tapScale.set(
      withSequence(
        withTiming(0.95, { duration: 75 }),
        withSpring(1, { damping: 12, stiffness: 260 })
      )
    );
    onTap();
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel="Sablier Focus interactif"
    >
      <Animated.View style={[styles.wrapper, containerStyle]}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <Defs>
            <ClipPath id="focusUpperBulb">
              <Path d={UPPER_PATH} />
            </ClipPath>
            <ClipPath id="focusLowerBulb">
              <Path d={LOWER_PATH} />
            </ClipPath>
          </Defs>

          {/* Subtle ambient halo circle */}
          <Circle
            cx={98}
            cy={98}
            r={RING_RADIUS}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={5.5}
            fill={`${accentColor}0D`}
          />

          {/* Live progress ring */}
          <Circle
            cx={98}
            cy={98}
            r={RING_RADIUS}
            stroke={accentColor}
            strokeWidth={5.5}
            strokeDasharray={`${RING_CIRCUMFERENCE}`}
            strokeDashoffset={`${dashOffset}`}
            strokeLinecap="round"
            fill="none"
            rotation={-90}
            origin="98, 98"
          />

          {!showPixelAvatar && (
            <>
              {/* Glass interior */}
              <Path d={UPPER_PATH} fill="rgba(255,255,255,0.03)" />
              <Path d={LOWER_PATH} fill="rgba(255,255,255,0.03)" />

              {/* Upper sand (drains as time elapses) */}
              {upperHeight > 0.5 && (
                <Rect
                  x={68}
                  y={upperY}
                  width={60}
                  height={upperHeight + 1}
                  fill={accentColor}
                  opacity={0.78}
                  clipPath="url(#focusUpperBulb)"
                />
              )}

              {/* Lower sand (fills as time elapses) */}
              <Rect
                x={68}
                y={lowerY}
                width={60}
                height={lowerHeight + 1}
                fill={accentColor}
                opacity={0.92}
                clipPath="url(#focusLowerBulb)"
              />

              {/* Pouring sand thread ONLY when RUNNING */}
              {isRunning && (
                <Line
                  x1={98}
                  y1={96}
                  x2={98}
                  y2={Math.max(100, lowerY + 2)}
                  stroke={accentColor}
                  strokeWidth={2}
                  strokeLinecap="round"
                  opacity={0.85}
                />
              )}

              {/* Hourglass glass outline */}
              <Path
                d={UPPER_PATH}
                stroke="rgba(241,245,249,0.38)"
                strokeWidth={2}
                fill="none"
                strokeLinejoin="round"
              />
              <Path
                d={LOWER_PATH}
                stroke="rgba(241,245,249,0.38)"
                strokeWidth={2}
                fill="none"
                strokeLinejoin="round"
              />

              {/* Caps */}
              <Rect
                x={68}
                y={51}
                width={60}
                height={5}
                rx={2.5}
                fill="rgba(241,245,249,0.32)"
              />
              <Rect
                x={68}
                y={140}
                width={60}
                height={5}
                rx={2.5}
                fill="rgba(241,245,249,0.32)"
              />
            </>
          )}
        </Svg>

        {/* V2 Pixel-Art Avatar centered inside progress ring */}
        {showPixelAvatar && (
          <View pointerEvents="none" style={styles.avatarCenter}>
            <PixelAvatarStage
              activity={pixelActivity}
              equippedItems={equippedItems}
              isRunning={isRunning}
              size={126}
            />
          </View>
        )}

        {/* Falling sand sparkle grains (60fps UI thread) */}
        {!showPixelAvatar && isRunning && (
          <View pointerEvents="none" style={styles.streamOverlay}>
            <Animated.View
              style={[
                styles.sandGrain,
                { backgroundColor: accentColor },
                grain1Style,
              ]}
            />
            <Animated.View
              style={[
                styles.sandGrainSmall,
                { backgroundColor: '#F8FAFC' },
                grain2Style,
              ]}
            />
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  streamOverlay: {
    position: 'absolute',
    top: 98,
    alignItems: 'center',
  },
  sandGrain: {
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
  },
  sandGrainSmall: {
    position: 'absolute',
    width: 2.5,
    height: 2.5,
    borderRadius: 1.5,
  },
});

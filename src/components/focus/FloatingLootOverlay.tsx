import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { COLORS } from '@/theme/colors';
import { RADIUS } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

export interface LootDropEvent {
  id: string;
  label: string;
  accentColor: string;
  isBonus?: boolean;
  offsetX: number;
}

interface FloatingLootOverlayProps {
  drops: readonly LootDropEvent[];
}

export function FloatingLootOverlay({ drops }: FloatingLootOverlayProps) {
  return (
    <View pointerEvents="none" style={styles.container}>
      {drops.map((drop) => (
        <FloatingDropBadge key={drop.id} drop={drop} />
      ))}
    </View>
  );
}

function FloatingDropBadge({ drop }: { drop: LootDropEvent }) {
  const translateY = useSharedValue(6);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  useEffect(() => {
    translateY.value = withTiming(drop.isBonus ? -66 : -52, {
      duration: drop.isBonus ? 1400 : 1050,
      easing: Easing.out(Easing.cubic),
    });
    scale.value = withSequence(
      withTiming(drop.isBonus ? 1.12 : 1.04, { duration: 180 }),
      withTiming(1, { duration: 160 })
    );
    opacity.value = withSequence(
      withTiming(1, { duration: 140 }),
      withDelay(
        drop.isBonus ? 850 : 520,
        withTiming(0, { duration: 360 })
      )
    );
  }, [drop.isBonus, opacity, scale, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: drop.offsetX },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.badge,
        drop.isBonus && styles.bonusBadge,
        { borderColor: `${drop.accentColor}66` },
        animStyle,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          drop.isBonus && { color: drop.accentColor, fontSize: 14 },
        ]}
      >
        {drop.label}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 32,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  badge: {
    position: 'absolute',
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(18, 22, 32, 0.94)',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  bonusBadge: {
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  badgeText: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    color: COLORS.textPrimary,
    ...MONO_NUMERIC,
  },
});

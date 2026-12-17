import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Volume2, VolumeX } from 'lucide-react-native';
import { CosmeticShopSheet } from '@/components/avatar/CosmeticShopSheet';
import { FEATURE_FLAGS } from '@/domain/featureFlags';
import { formatShortDateFr, parseDateKey } from '@/domain/defaults';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

export function TopBar() {
  const { selectedDateKey, settings, wallet, toggleSound } = useApp();
  const [shopOpen, setShopOpen] = useState(false);
  const dateLabel = formatShortDateFr(parseDateKey(selectedDateKey));

  const prevLootRef = useRef<number | null>(null);
  const walletScale = useSharedValue(1);

  useEffect(() => {
    const prev = prevLootRef.current;
    prevLootRef.current = wallet.totalLifetimeLoot;
    if (prev !== null && wallet.totalLifetimeLoot > prev) {
      walletScale.value = withSequence(
        withTiming(1.16, { duration: 110 }),
        withSpring(1, { damping: 10, stiffness: 260 })
      );
    }
  }, [wallet.totalLifetimeLoot, walletScale]);

  const walletAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: walletScale.value }],
  }));

  return (
    <View style={styles.container}>
      <View style={styles.datePill}>
        <View style={styles.dateDot} />
        <Text style={styles.dateText}>{dateLabel}</Text>
      </View>

      <View style={styles.rightGroup}>
        <Pressable
          disabled={!FEATURE_FLAGS.enablePixelAvatar}
          onPress={() => setShopOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`Portefeuille: ${wallet.totalLifetimeLoot} récompenses`}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <Animated.View style={[styles.walletPill, walletAnimStyle]}>
            <Text style={styles.walletIcon}>🪙</Text>
            <Text style={styles.walletCount}>{wallet.totalLifetimeLoot}</Text>
          </Animated.View>
        </Pressable>

        <Pressable
          onPress={toggleSound}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            settings.soundEnabled ? 'Son activé' : 'Son désactivé'
          }
          accessibilityState={{ selected: settings.soundEnabled }}
          style={({ pressed }) => [
            styles.soundButton,
            !settings.soundEnabled && styles.soundButtonMuted,
            pressed && styles.pressed,
          ]}
        >
          {settings.soundEnabled ? (
            <Volume2 size={18} color={COLORS.textPrimary} strokeWidth={1.8} />
          ) : (
            <VolumeX size={18} color={COLORS.textMuted} strokeWidth={1.8} />
          )}
        </Pressable>
      </View>

      {FEATURE_FLAGS.enablePixelAvatar && (
        <CosmeticShopSheet
          visible={shopOpen}
          onClose={() => setShopOpen(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  dateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.categories.work,
  },
  dateText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
    letterSpacing: 0.3,
    ...MONO_NUMERIC,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  walletIcon: {
    fontSize: 13,
  },
  walletCount: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    color: COLORS.textPrimary,
    ...MONO_NUMERIC,
  },
  soundButton: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  soundButtonMuted: {
    opacity: 0.72,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },
});

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Sparkles, X } from 'lucide-react-native';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS } from '@/theme/typography';

interface ImportRewardBannerProps {
  message: string;
  onDismiss: () => void;
}

export function ImportRewardBanner({
  message,
  onDismiss,
}: ImportRewardBannerProps) {
  return (
    <View
      style={styles.banner}
      accessibilityLabel={message}
    >
      <View style={styles.left}>
        <Sparkles size={15} color={COLORS.categories.sport} />
        <Text style={styles.text} numberOfLines={2}>
          {message}
        </Text>
      </View>

      <Pressable
        onPress={onDismiss}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Fermer la notification d'import"
        style={styles.close}
      >
        <X size={14} color={COLORS.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.sm,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  text: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    flex: 1,
  },
  close: {
    padding: 4,
  },
});

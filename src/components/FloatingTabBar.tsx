import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { BarChart3, CalendarDays, Hourglass, Users } from 'lucide-react-native';
import { FEATURE_FLAGS } from '@/domain/featureFlags';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS } from '@/theme/typography';

const TAB_META: Record<
  string,
  {
    label: string;
    renderIcon: (color: string) => React.ReactNode;
  }
> = {
  index: {
    label: 'Focus',
    renderIcon: (color) => <Hourglass size={19} color={color} strokeWidth={1.9} />,
  },
  day: {
    label: 'Journée',
    renderIcon: (color) => (
      <CalendarDays size={19} color={color} strokeWidth={1.9} />
    ),
  },
  stats: {
    label: 'Stats',
    renderIcon: (color) => <BarChart3 size={19} color={color} strokeWidth={1.9} />,
  },
  cowork: {
    label: 'Co-work',
    renderIcon: (color) => <Users size={19} color={color} strokeWidth={1.9} />,
  },
};

type FloatingTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: FloatingTabBarProps) {
  const { settings } = useApp();

  const visibleRoutes = state.routes.filter((route) => {
    if (
      route.name === 'cowork' &&
      !FEATURE_FLAGS.enableCoworkTab &&
      !settings.coworkEnabled
    ) {
      return false;
    }
    return route.name in TAB_META;
  });

  const isCompact = visibleRoutes.length >= 4;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, SPACING.md) },
      ]}
    >
      <View style={[styles.bar, isCompact && styles.barCompact]}>
        {visibleRoutes.map((route) => {
          const isFocused = state.routes[state.index]?.key === route.key;
          const meta = TAB_META[route.name];
          const { options } = descriptors[route.key];

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              if (settings.hapticsEnabled) {
                Haptics.selectionAsync().catch(() => {});
              }
              navigateToTab(route.key);
            }
          };

          const tint = isFocused ? COLORS.textPrimary : COLORS.textMuted;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? meta.label}
              onPress={onPress}
              style={({ pressed }) => [
                styles.tabItem,
                isCompact && styles.tabItemCompact,
                isFocused && styles.tabItemActive,
                pressed && styles.tabPressed,
              ]}
            >
              {meta.renderIcon(tint)}
              <Text
                style={[
                  styles.tabLabel,
                  isCompact && styles.tabLabelCompact,
                  isFocused && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surfaceTranslucent,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 12,
  },
  barCompact: {
    maxWidth: 400,
    padding: 5,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
  },
  tabItemCompact: {
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  tabItemActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  tabPressed: {
    opacity: 0.75,
  },
  tabLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  tabLabelCompact: {
    fontSize: 11.5,
  },
  tabLabelActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.textPrimary,
  },
});

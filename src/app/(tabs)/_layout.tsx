import React from 'react';
import { Tabs } from 'expo-router';
import { FloatingTabBar } from '@/components/FloatingTabBar';
import { COLORS } from '@/theme/colors';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: COLORS.background },
        animation: 'fade',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Focus',
          tabBarAccessibilityLabel: 'Onglet Focus',
        }}
      />
      <Tabs.Screen
        name="day"
        options={{
          title: 'Journée',
          tabBarAccessibilityLabel: 'Onglet Journée',
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Stats',
          tabBarAccessibilityLabel: 'Onglet Stats',
        }}
      />
      <Tabs.Screen
        name="cowork"
        options={{
          title: 'Co-work',
          tabBarAccessibilityLabel: 'Onglet Co-work',
        }}
      />
    </Tabs>
  );
}

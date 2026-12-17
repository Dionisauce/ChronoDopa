import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TopBar } from '@/components/TopBar';
import { ImportRewardBanner } from '@/components/integrations/ImportRewardBanner';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { SPACING } from '@/theme/spacing';

interface ScreenShellProps {
  children: React.ReactNode;
}

export function ScreenShell({ children }: ScreenShellProps) {
  const insets = useSafeAreaInsets();
  const { importBanner, dismissImportBanner } = useApp();

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, SPACING.md) + 76,
        },
      ]}
    >
      <TopBar />
      {importBanner && (
        <ImportRewardBanner
          message={importBanner}
          onDismiss={dismissImportBanner}
        />
      )}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
  },
});

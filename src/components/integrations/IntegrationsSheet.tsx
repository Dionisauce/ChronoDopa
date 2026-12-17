import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CheckCircle2, Link2, RefreshCw, Unlink, X } from 'lucide-react-native';
import { ALL_ADAPTERS } from '@/integrations/adapters';
import { ExternalProvider } from '@/domain/types';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface IntegrationsSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function IntegrationsSheet({
  visible,
  onClose,
}: IntegrationsSheetProps) {
  const {
    externalConnections,
    connectAndSyncProvider,
    disconnectProvider,
  } = useApp();
  const [busyProvider, setBusyProvider] = useState<ExternalProvider | null>(
    null
  );
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleConnectOrSync = async (provider: ExternalProvider) => {
    setBusyProvider(provider);
    setStatusNote(null);
    try {
      const result = await connectAndSyncProvider(provider);
      if (result.bannerMessage) {
        setStatusNote(result.bannerMessage);
      } else {
        setStatusNote('Déjà synchronisé pour aujourd’hui.');
      }
    } finally {
      setBusyProvider(null);
    }
  };

  const handleDisconnect = async (provider: ExternalProvider) => {
    setBusyProvider(provider);
    try {
      await disconnectProvider(provider);
      setStatusNote('Connecteur déconnecté.');
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Fermer les connecteurs"
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Link2 size={17} color={COLORS.categories.sport} />
              <Text style={styles.title}>Connecteurs & Synchro</Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              style={styles.closeBtn}
            >
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          {statusNote && (
            <View style={styles.notePill}>
              <Text style={styles.noteText}>{statusNote}</Text>
            </View>
          )}

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
          >
            {ALL_ADAPTERS.map((adapter) => {
              const conn = externalConnections.find(
                (c) => c.provider === adapter.provider
              );
              const isConnected = conn?.status === 'connected';
              const isBusy = busyProvider === adapter.provider;
              const liveConfigured = adapter.isLiveConfigured();

              return (
                <View
                  key={adapter.provider}
                  style={[
                    styles.card,
                    isConnected && { borderColor: `${adapter.accentHex}55` },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.cardTitleGroup}>
                      <Text style={styles.icon}>{adapter.icon}</Text>
                      <View style={styles.titleMeta}>
                        <View style={styles.nameRow}>
                          <Text style={styles.name}>{adapter.label}</Text>
                          <View style={styles.modeTag}>
                            <Text style={styles.modeTagText}>
                              {liveConfigured ? 'OAuth Live' : 'Démo locale'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.desc}>{adapter.description}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.actionsRow}>
                    <Pressable
                      disabled={isBusy}
                      onPress={() => handleConnectOrSync(adapter.provider)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isConnected
                          ? `Synchroniser ${adapter.label}`
                          : `Connecter ${adapter.label}`
                      }
                      style={({ pressed }) => [
                        styles.primaryBtn,
                        {
                          backgroundColor: `${adapter.accentHex}22`,
                          borderColor: `${adapter.accentHex}66`,
                        },
                        pressed && styles.pressed,
                      ]}
                    >
                      {isConnected ? (
                        <RefreshCw size={13} color={adapter.accentHex} />
                      ) : (
                        <CheckCircle2 size={13} color={adapter.accentHex} />
                      )}
                      <Text
                        style={[
                          styles.primaryBtnText,
                          { color: adapter.accentHex },
                        ]}
                      >
                        {isBusy
                          ? 'Synchro...'
                          : isConnected
                            ? 'Synchroniser'
                            : 'Connecter & importer'}
                      </Text>
                    </Pressable>

                    {isConnected && (
                      <Pressable
                        disabled={isBusy}
                        onPress={() => handleDisconnect(adapter.provider)}
                        accessibilityRole="button"
                        accessibilityLabel={`Déconnecter ${adapter.label}`}
                        style={({ pressed }) => [
                          styles.disconnectBtn,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Unlink size={14} color={COLORS.textMuted} />
                      </Pressable>
                    )}
                  </View>

                  {!liveConfigured && adapter.requiredEnvKey && (
                    <Text style={styles.envHint}>
                      Clé live requise : {adapter.requiredEnvKey}
                    </Text>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
    maxHeight: '86%',
    gap: SPACING.md,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 17,
    color: COLORS.textPrimary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notePill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
  },
  noteText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  list: {
    gap: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  card: {
    gap: SPACING.md,
    padding: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cardTitleGroup: {
    flexDirection: 'row',
    gap: 10,
    flex: 1,
  },
  icon: {
    fontSize: 20,
    marginTop: 2,
  },
  titleMeta: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  modeTag: {
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  modeTagText: {
    fontFamily: FONTS.monoRegular,
    fontSize: 10,
    color: COLORS.textSecondary,
    ...MONO_NUMERIC,
  },
  desc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  primaryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
  },
  disconnectBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  envHint: {
    fontFamily: FONTS.monoRegular,
    fontSize: 10.5,
    color: COLORS.textMuted,
    ...MONO_NUMERIC,
  },
  pressed: {
    opacity: 0.72,
  },
});

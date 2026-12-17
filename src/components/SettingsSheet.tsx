import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Link2, Minus, Plus, Sparkles, X } from 'lucide-react-native';
import { IntegrationsSheet } from '@/components/integrations/IntegrationsSheet';
import { FEATURE_FLAGS } from '@/domain/featureFlags';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

interface SettingsSheetProps {
  visible: boolean;
  hasDemoData: boolean;
  onToggleDemoData: () => Promise<void>;
  onClose: () => void;
}

export function SettingsSheet({
  visible,
  hasDemoData,
  onToggleDemoData,
  onClose,
}: SettingsSheetProps) {
  const { settings, patchSettings, externalConnections } = useApp();
  const [integrationsOpen, setIntegrationsOpen] = useState(false);
  const connectedCount = externalConnections.filter(
    (c) => c.status === 'connected'
  ).length;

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
          accessibilityLabel="Fermer les paramètres"
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Paramètres ChronoDopa</Text>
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

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {/* Daily foundation defaults */}
            <Text style={styles.sectionTitle}>Socle journalier par défaut</Text>
            <SettingStepper
              label="Sommeil par défaut"
              valueLabel={`${settings.defaultSleepHours}h`}
              onMinus={() =>
                patchSettings({
                  defaultSleepHours: Math.max(4, settings.defaultSleepHours - 1),
                })
              }
              onPlus={() =>
                patchSettings({
                  defaultSleepHours: Math.min(12, settings.defaultSleepHours + 1),
                })
              }
            />
            <SettingStepper
              label="Travail par défaut"
              valueLabel={`${settings.defaultWorkHours}h`}
              onMinus={() =>
                patchSettings({
                  defaultWorkHours: Math.max(1, settings.defaultWorkHours - 1),
                })
              }
              onPlus={() =>
                patchSettings({
                  defaultWorkHours: Math.min(12, settings.defaultWorkHours + 1),
                })
              }
            />

            {/* Pomodoro defaults */}
            <Text style={styles.sectionTitle}>Rythme Pomodoro</Text>
            <SettingStepper
              label="Durée Focus"
              valueLabel={`${settings.pomodoroWorkMinutes}m`}
              onMinus={() =>
                patchSettings({
                  pomodoroWorkMinutes: Math.max(
                    10,
                    settings.pomodoroWorkMinutes - 5
                  ),
                })
              }
              onPlus={() =>
                patchSettings({
                  pomodoroWorkMinutes: Math.min(
                    60,
                    settings.pomodoroWorkMinutes + 5
                  ),
                })
              }
            />
            <SettingStepper
              label="Durée Pause"
              valueLabel={`${settings.pomodoroBreakMinutes}m`}
              onMinus={() =>
                patchSettings({
                  pomodoroBreakMinutes: Math.max(
                    3,
                    settings.pomodoroBreakMinutes - 1
                  ),
                })
              }
              onPlus={() =>
                patchSettings({
                  pomodoroBreakMinutes: Math.min(
                    20,
                    settings.pomodoroBreakMinutes + 1
                  ),
                })
              }
            />

            {/* Sensory toggles */}
            <Text style={styles.sectionTitle}>Sensoriel</Text>
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel}>Sons doux</Text>
              <Switch
                value={settings.soundEnabled}
                onValueChange={(v) => patchSettings({ soundEnabled: v })}
                trackColor={{
                  false: 'rgba(255,255,255,0.1)',
                  true: 'rgba(56,189,248,0.5)',
                }}
                thumbColor={
                  settings.soundEnabled
                    ? COLORS.categories.work
                    : COLORS.textMuted
                }
              />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel}>Retours haptiques</Text>
              <Switch
                value={settings.hapticsEnabled}
                onValueChange={(v) => patchSettings({ hapticsEnabled: v })}
                trackColor={{
                  false: 'rgba(255,255,255,0.1)',
                  true: 'rgba(56,189,248,0.5)',
                }}
                thumbColor={
                  settings.hapticsEnabled
                    ? COLORS.categories.work
                    : COLORS.textMuted
                }
              />
            </View>

            {/* V3 External Connectors */}
            {FEATURE_FLAGS.enableExternalSync && (
              <>
                <Text style={styles.sectionTitle}>Écosystème connecté (V3)</Text>
                <Pressable
                  onPress={() => setIntegrationsOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Ouvrir les connecteurs Strava, Santé et Agenda"
                  style={({ pressed }) => [
                    styles.connectorBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Link2 size={15} color={COLORS.categories.sport} />
                  <Text style={styles.demoBtnText}>
                    Connecteurs · Strava, Santé, Agenda
                    {connectedCount > 0 ? ` (${connectedCount})` : ''}
                  </Text>
                </Pressable>
              </>
            )}

            {/* V4 Optional Co-working Mode */}
            <Text style={styles.sectionTitle}>Salon Co-work silencieux (V4)</Text>
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel}>Activer l&apos;onglet Co-work</Text>
              <Switch
                value={settings.coworkEnabled}
                onValueChange={(v) => patchSettings({ coworkEnabled: v })}
                accessibilityLabel="Activer l'onglet Co-work"
                trackColor={{
                  false: 'rgba(255,255,255,0.1)',
                  true: 'rgba(167,139,250,0.5)',
                }}
                thumbColor={
                  settings.coworkEnabled
                    ? COLORS.categories.learning
                    : COLORS.textMuted
                }
              />
            </View>

            {/* Dev / Annual demo dataset */}
            <Text style={styles.sectionTitle}>Données de démonstration</Text>
            <Pressable
              onPress={onToggleDemoData}
              accessibilityRole="button"
              accessibilityLabel={
                hasDemoData
                  ? 'Effacer les données démo 365j'
                  : 'Charger 365 jours de démonstration'
              }
              style={({ pressed }) => [
                styles.demoBtn,
                hasDemoData && styles.demoBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <Sparkles
                size={15}
                color={
                  hasDemoData
                    ? COLORS.categories.chores
                    : COLORS.categories.learning
                }
              />
              <Text style={styles.demoBtnText}>
                {hasDemoData
                  ? 'Effacer la démo annuelle 365j'
                  : 'Charger 365j de démonstration'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>

      {FEATURE_FLAGS.enableExternalSync && (
        <IntegrationsSheet
          visible={integrationsOpen}
          onClose={() => setIntegrationsOpen(false)}
        />
      )}
    </Modal>
  );
}

function SettingStepper({
  label,
  valueLabel,
  onMinus,
  onPlus,
}: {
  label: string;
  valueLabel: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <View style={styles.stepperRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.stepperControls}>
        <Pressable
          onPress={onMinus}
          accessibilityRole="button"
          accessibilityLabel={`Diminuer ${label}`}
          style={styles.stepBtn}
        >
          <Minus size={14} color={COLORS.textSecondary} />
        </Pressable>
        <Text style={styles.stepValue}>{valueLabel}</Text>
        <Pressable
          onPress={onPlus}
          accessibilityRole="button"
          accessibilityLabel={`Augmenter ${label}`}
          style={styles.stepBtn}
        >
          <Plus size={14} color={COLORS.textPrimary} />
        </Pressable>
      </View>
    </View>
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
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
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
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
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
  body: {
    gap: 10,
    paddingBottom: SPACING.md,
  },
  sectionTitle: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 8,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  rowLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontFamily: FONTS.monoBold,
    fontSize: 14,
    color: COLORS.categories.work,
    minWidth: 38,
    textAlign: 'center',
    ...MONO_NUMERIC,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(167, 139, 250, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.3)',
  },
  connectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.3)',
  },
  demoBtnActive: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  demoBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Eye, EyeOff, Sparkles } from 'lucide-react-native';
import { ObsidianCard } from '@/components/ObsidianCard';
import { ScreenShell } from '@/components/ScreenShell';
import { PixelAvatarStage } from '@/components/avatar/PixelAvatarStage';
import { ShareableStatsCard } from '@/components/cowork/ShareableStatsCard';
import {
  createDemoCoworkCircle,
  formatFriendActivityLine,
  isCoworkCloudConfigured,
} from '@/cowork/presenceAdapter';
import { CATEGORY_BY_ID } from '@/domain/categories';
import { FriendPresence } from '@/domain/types';
import { computeDayBudget } from '@/engines/dayBudgetEngine';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

export default function CoworkScreen() {
  const { settings, patchSettings, dayPlan, selectedDateKey, wallet } = useApp();
  const [friends] = useState<FriendPresence[]>(() => createDemoCoworkCircle());
  const [cheeredIds, setCheeredIds] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);

  const cloudLive = isCoworkCloudConfigured();
  const isPrivate = settings.coworkVisibility === 'private';

  const budget = useMemo(
    () => computeDayBudget(dayPlan.tasks),
    [dayPlan.tasks]
  );
  const completedTasks = useMemo(
    () => dayPlan.tasks.filter((t) => t.status === 'completed').length,
    [dayPlan.tasks]
  );

  const handleToggleVisibility = () => {
    patchSettings({
      coworkVisibility: isPrivate ? 'friends' : 'private',
    });
  };

  const handleSendCheer = (friend: FriendPresence) => {
    if (settings.hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setCheeredIds((prev) => ({
      ...prev,
      [friend.userId]: (prev[friend.userId] ?? 0) + 1,
    }));
    const msg = `Étincelle silencieuse envoyée à ${friend.displayName} ✨`;
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  return (
    <ScreenShell>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Silent Salon Header + Privacy Toggle */}
        <ObsidianCard style={styles.headerCard}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.title}>Salon Co-work silencieux</Text>
              <Text style={styles.subtitle}>
                Body doubling apaisant · sans feed ni bruit
              </Text>
            </View>

            <View style={styles.modeChip}>
              <Text style={styles.modeChipText}>
                {cloudLive ? 'Cloud Live' : 'Salon Démo'}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={handleToggleVisibility}
            accessibilityRole="button"
            accessibilityLabel={
              isPrivate
                ? 'Mode Privé actif, toucher pour passer visible aux amis'
                : 'Visible aux amis, toucher pour passer en mode Privé'
            }
            style={({ pressed }) => [
              styles.visibilityPill,
              isPrivate && styles.visibilityPillPrivate,
              pressed && styles.pressed,
            ]}
          >
            {isPrivate ? (
              <EyeOff size={14} color={COLORS.textSecondary} />
            ) : (
              <Eye size={14} color={COLORS.categories.sport} />
            )}
            <Text style={styles.visibilityText}>
              {isPrivate
                ? 'Mode Fantôme (invisible)'
                : 'Présence visible par ton cercle'}
            </Text>
          </Pressable>
        </ObsidianCard>

        {toast && (
          <View style={styles.toastPill} accessibilityLabel={toast}>
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}

        {/* Active Friends Circle (Animated Pixel Avatars) */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>
            Amis actifs en ce moment ({friends.length})
          </Text>

          {friends.map((friend) => {
            const catAccent = friend.isInBreak
              ? COLORS.categories.fun
              : CATEGORY_BY_ID[friend.currentCategoryId ?? 'work'].colorHex;
            const cheerCount = cheeredIds[friend.userId] ?? 0;

            return (
              <ObsidianCard
                key={friend.userId}
                accentColor={catAccent}
                style={styles.friendCard}
              >
                <View style={styles.friendRow}>
                  <View style={styles.avatarFrame}>
                    <PixelAvatarStage
                      activity={
                        friend.isInBreak
                          ? 'break'
                          : (friend.currentCategoryId ?? 'idle')
                      }
                      equippedItems={friend.avatarSnapshot.equippedItems}
                      isRunning={!friend.isInBreak}
                      size={52}
                    />
                  </View>

                  <View style={styles.friendInfo}>
                    <View style={styles.friendNameRow}>
                      <View
                        style={[styles.liveDot, { backgroundColor: catAccent }]}
                      />
                      <Text style={styles.friendName}>
                        {friend.displayName}
                      </Text>
                    </View>
                    <Text style={styles.friendStatus}>
                      {formatFriendActivityLine(friend)}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => handleSendCheer(friend)}
                    accessibilityRole="button"
                    accessibilityLabel={`Envoyer une étincelle à ${friend.displayName}`}
                    style={({ pressed }) => [
                      styles.cheerBtn,
                      cheerCount > 0 && {
                        borderColor: `${catAccent}66`,
                        backgroundColor: `${catAccent}1F`,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Sparkles size={15} color={catAccent} />
                    {cheerCount > 0 && (
                      <Text style={[styles.cheerCount, { color: catAccent }]}>
                        {cheerCount}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </ObsidianCard>
            );
          })}
        </View>

        {/* Shareable Daily Stat Card */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Partager ta constance</Text>
          <ShareableStatsCard
            dateKey={selectedDateKey}
            budget={budget}
            completedTasks={completedTasks}
            totalTasks={dayPlan.tasks.length}
            totalLoot={wallet.totalLifetimeLoot}
          />
        </View>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  headerCard: {
    gap: SPACING.md,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modeChip: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  modeChipText: {
    fontFamily: FONTS.monoRegular,
    fontSize: 10,
    color: COLORS.textSecondary,
    ...MONO_NUMERIC,
  },
  visibilityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.28)',
  },
  visibilityPillPrivate: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: COLORS.borderSubtle,
  },
  visibilityText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textPrimary,
  },
  toastPill: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(167, 139, 250, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.35)',
    alignItems: 'center',
  },
  toastText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  friendCard: {
    paddingVertical: 11,
    paddingHorizontal: 13,
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatarFrame: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendInfo: {
    flex: 1,
    gap: 4,
  },
  friendNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  friendName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  friendStatus: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  cheerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  cheerCount: {
    fontFamily: FONTS.monoBold,
    fontSize: 11.5,
    ...MONO_NUMERIC,
  },
  pressed: {
    opacity: 0.72,
  },
});

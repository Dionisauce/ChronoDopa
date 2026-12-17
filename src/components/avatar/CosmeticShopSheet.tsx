import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check, Lock, Sparkles, X } from 'lucide-react-native';
import {
  canAffordCosmetic,
  COSMETIC_CATALOG,
  CosmeticItem,
  CosmeticSlot,
} from '@/domain/avatarCatalog';
import { DEFAULT_CATEGORIES } from '@/domain/categories';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';
import { PixelAvatarStage } from './PixelAvatarStage';

interface CosmeticShopSheetProps {
  visible: boolean;
  onClose: () => void;
}

const SLOT_TABS: { slot: CosmeticSlot; label: string }[] = [
  { slot: 'headwear', label: 'Chapeaux' },
  { slot: 'outfit', label: 'Tenues' },
  { slot: 'companion', label: 'Compagnons' },
  { slot: 'backdrop', label: 'Décors' },
];

export function CosmeticShopSheet({ visible, onClose }: CosmeticShopSheetProps) {
  const { wallet, avatarProfile, buyOrEquipCosmetic } = useApp();
  const [slot, setSlot] = useState<CosmeticSlot>('headwear');
  const [feedback, setFeedback] = useState<string | null>(null);

  const items = COSMETIC_CATALOG.filter((item) => item.slot === slot);

  const handleSelectItem = async (item: CosmeticItem) => {
    const wasUnlocked = avatarProfile.unlockedItems.includes(item.id);
    const ok = await buyOrEquipCosmetic(item.id);
    if (ok) {
      setFeedback(
        wasUnlocked
          ? `${item.name} mis à jour !`
          : `${item.name} débloqué et équipé !`
      );
    } else {
      setFeedback(
        `Il te faut ${item.costAmount} ${item.costIcon} pour ${item.name}`
      );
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
          accessibilityLabel="Fermer l'atelier avatar"
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Sparkles size={17} color={COLORS.categories.work} />
              <Text style={styles.title}>Avatar & Boutique Loot</Text>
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

          {/* Live Pixel Avatar Preview + Wallet Currencies */}
          <View style={styles.previewCard}>
            <View style={styles.avatarBox}>
              <PixelAvatarStage
                activity="work"
                equippedItems={avatarProfile.equippedItems}
                isRunning
                size={96}
              />
            </View>

            <View style={styles.walletGrid}>
              <Text style={styles.walletHeading}>Tes ressources farmées</Text>
              <View style={styles.currencyWrap}>
                {DEFAULT_CATEGORIES.map((cat) => (
                  <View key={cat.lootType} style={styles.currencyPill}>
                    <Text style={styles.currencyIcon}>{cat.lootIcon}</Text>
                    <Text style={styles.currencyValue}>
                      {wallet.balancesByLootType[cat.lootType] ?? 0}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {feedback && (
            <Text style={styles.feedbackText}>{feedback}</Text>
          )}

          {/* Slot Tabs */}
          <View style={styles.slotRow}>
            {SLOT_TABS.map((t) => {
              const active = t.slot === slot;
              return (
                <Pressable
                  key={t.slot}
                  onPress={() => setSlot(t.slot)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Catégorie ${t.label}`}
                  style={[styles.slotTab, active && styles.slotTabActive]}
                >
                  <Text
                    style={[
                      styles.slotLabel,
                      active && styles.slotLabelActive,
                    ]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Cosmetic Items List */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.itemsList}
          >
            {items.map((item) => {
              const unlocked = avatarProfile.unlockedItems.includes(item.id);
              const equipped = avatarProfile.equippedItems.includes(item.id);
              const affordable = canAffordCosmetic(wallet, item);

              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleSelectItem(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}, ${equipped ? 'équipé' : unlocked ? 'équiper' : `${item.costAmount} ${item.costIcon}`}`}
                  style={({ pressed }) => [
                    styles.itemCard,
                    equipped && {
                      borderColor: `${item.accentHex}70`,
                      backgroundColor: `${item.accentHex}14`,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.itemLeft}>
                    <Text style={styles.itemEmoji}>{item.previewEmoji}</Text>
                    <View style={styles.itemMeta}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemDesc} numberOfLines={1}>
                        {item.description}
                      </Text>
                    </View>
                  </View>

                  {equipped ? (
                    <View
                      style={[
                        styles.badgePill,
                        { backgroundColor: `${item.accentHex}28` },
                      ]}
                    >
                      <Check size={13} color={item.accentHex} strokeWidth={2.5} />
                      <Text
                        style={[styles.badgeText, { color: item.accentHex }]}
                      >
                        Équipé
                      </Text>
                    </View>
                  ) : unlocked ? (
                    <View style={styles.badgePill}>
                      <Text style={styles.badgeText}>Équiper</Text>
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.pricePill,
                        affordable
                          ? {
                              backgroundColor: `${item.accentHex}22`,
                              borderColor: `${item.accentHex}66`,
                            }
                          : styles.pricePillLocked,
                      ]}
                    >
                      {!affordable && (
                        <Lock size={11} color={COLORS.textMuted} />
                      )}
                      <Text
                        style={[
                          styles.priceText,
                          !affordable && { color: COLORS.textMuted },
                        ]}
                      >
                        {item.costAmount} {item.costIcon}
                      </Text>
                    </View>
                  )}
                </Pressable>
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
    maxHeight: '88%',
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
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  avatarBox: {
    width: 102,
    height: 102,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletGrid: {
    flex: 1,
    gap: 8,
  },
  walletHeading: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  currencyWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  currencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  currencyIcon: {
    fontSize: 11,
  },
  currencyValue: {
    fontFamily: FONTS.monoBold,
    fontSize: 11.5,
    color: COLORS.textPrimary,
    ...MONO_NUMERIC,
  },
  feedbackText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.categories.work,
    textAlign: 'center',
  },
  slotRow: {
    flexDirection: 'row',
    gap: 6,
  },
  slotTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  slotTabActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
  },
  slotLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  slotLabelActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.textPrimary,
  },
  itemsList: {
    gap: 9,
    paddingBottom: SPACING.sm,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  itemEmoji: {
    fontSize: 20,
  },
  itemMeta: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  itemDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  badgeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.textPrimary,
  },
  pricePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  pricePillLocked: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderColor: COLORS.borderSubtle,
  },
  priceText: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    color: COLORS.textPrimary,
    ...MONO_NUMERIC,
  },
  pressed: {
    opacity: 0.74,
  },
});

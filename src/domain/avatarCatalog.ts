import { AvatarProfile, LootType, LootWallet } from './types';

export type CosmeticSlot = 'headwear' | 'outfit' | 'companion' | 'backdrop';

export interface CosmeticItem {
  id: string;
  name: string;
  slot: CosmeticSlot;
  costAmount: number;
  costLootType: LootType;
  costIcon: string;
  accentHex: string;
  previewEmoji: string;
  description: string;
}

export const COSMETIC_CATALOG: readonly CosmeticItem[] = [
  // Outfits
  {
    id: 'outfit_obsidian',
    name: 'Hoodie Obsidienne',
    slot: 'outfit',
    costAmount: 0,
    costLootType: 'coins',
    costIcon: '🪙',
    accentHex: '#38BDF8',
    previewEmoji: '🧥',
    description: 'Tenue de base calme et sobre',
  },
  {
    id: 'outfit_cyber',
    name: 'Veste Cyber',
    slot: 'outfit',
    costAmount: 20,
    costLootType: 'coins',
    costIcon: '🪙',
    accentHex: '#38BDF8',
    previewEmoji: '⚡',
    description: 'Veste néon taillée pour le deep work',
  },
  {
    id: 'outfit_runner',
    name: 'Tenue Runner',
    slot: 'outfit',
    costAmount: 18,
    costLootType: 'energy',
    costIcon: '⚡',
    accentHex: '#34D399',
    previewEmoji: '🏃',
    description: 'Maillot émeraude léger',
  },
  {
    id: 'outfit_mage',
    name: 'Robe Alchimiste',
    slot: 'outfit',
    costAmount: 20,
    costLootType: 'crystals',
    costIcon: '💎',
    accentHex: '#A78BFA',
    previewEmoji: '🧙',
    description: 'Pour les sessions d’apprentissage profond',
  },

  // Headwear
  {
    id: 'hat_visor',
    name: 'Visière Néon',
    slot: 'headwear',
    costAmount: 15,
    costLootType: 'coins',
    costIcon: '🪙',
    accentHex: '#38BDF8',
    previewEmoji: '🕶️',
    description: 'Focus laser anti-distractions',
  },
  {
    id: 'hat_crown',
    name: 'Couronne Pixel',
    slot: 'headwear',
    costAmount: 25,
    costLootType: 'coins',
    costIcon: '🪙',
    accentHex: '#FBBF24',
    previewEmoji: '👑',
    description: 'Récompense de constance dorée',
  },
  {
    id: 'hat_headband',
    name: 'Bandeau Zen',
    slot: 'headwear',
    costAmount: 12,
    costLootType: 'energy',
    costIcon: '⚡',
    accentHex: '#34D399',
    previewEmoji: '🎗️',
    description: 'Énergie constante pendant le sport',
  },
  {
    id: 'hat_starcap',
    name: 'Bonnet Étoilé',
    slot: 'headwear',
    costAmount: 12,
    costLootType: 'stars',
    costIcon: '⭐',
    accentHex: '#FBBF24',
    previewEmoji: '🧢',
    description: 'Gagné grâce aux corvées accomplies',
  },

  // Companions
  {
    id: 'pet_cat',
    name: 'Chat Pixel',
    slot: 'companion',
    costAmount: 18,
    costLootType: 'coins',
    costIcon: '🪙',
    accentHex: '#F472B6',
    previewEmoji: '🐱',
    description: 'Ronronne près de ton bureau',
  },
  {
    id: 'pet_bonsai',
    name: 'Bonsaï Zen',
    slot: 'companion',
    costAmount: 15,
    costLootType: 'mana',
    costIcon: '🌿',
    accentHex: '#34D399',
    previewEmoji: '🪴',
    description: 'Calme végétal sur la scène Focus',
  },
  {
    id: 'pet_bot',
    name: 'Mini Drone',
    slot: 'companion',
    costAmount: 24,
    costLootType: 'crystals',
    costIcon: '💎',
    accentHex: '#A78BFA',
    previewEmoji: '🤖',
    description: 'Compagnon flottant curieux',
  },

  // Backdrops
  {
    id: 'bg_obsidian',
    name: 'Nuit Obsidienne',
    slot: 'backdrop',
    costAmount: 0,
    costLootType: 'coins',
    costIcon: '🪙',
    accentHex: '#6366F1',
    previewEmoji: '🌑',
    description: 'Sanctuaire nocturne minimaliste',
  },
  {
    id: 'bg_stars',
    name: 'Ciel Étoilé',
    slot: 'backdrop',
    costAmount: 12,
    costLootType: 'coins',
    costIcon: '🪙',
    accentHex: '#6366F1',
    previewEmoji: '✨',
    description: 'Constellations douces en arrière-plan',
  },
  {
    id: 'bg_cyber_room',
    name: 'Atelier Cyber',
    slot: 'backdrop',
    costAmount: 20,
    costLootType: 'coins',
    costIcon: '🪙',
    accentHex: '#38BDF8',
    previewEmoji: '🌆',
    description: 'Horizon néon discret',
  },
] as const;

export const COSMETIC_BY_ID: Record<string, CosmeticItem> =
  COSMETIC_CATALOG.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<string, CosmeticItem>
  );

export const DEFAULT_AVATAR_PROFILE: AvatarProfile = {
  spritePackId: 'chronodopa_v2_24px',
  equippedItems: ['outfit_obsidian', 'bg_obsidian'],
  unlockedItems: ['outfit_obsidian', 'bg_obsidian'],
  currentActivityAnimation: 'idle',
};

export function canAffordCosmetic(
  wallet: LootWallet,
  item: CosmeticItem
): boolean {
  if (item.costAmount <= 0) return true;
  return (wallet.balancesByLootType[item.costLootType] ?? 0) >= item.costAmount;
}

export function equipCosmeticInProfile(
  profile: AvatarProfile,
  item: CosmeticItem
): AvatarProfile {
  const alreadyEquipped = profile.equippedItems.includes(item.id);
  const isRemovableSlot = item.slot === 'headwear' || item.slot === 'companion';

  if (alreadyEquipped && isRemovableSlot) {
    return {
      ...profile,
      equippedItems: profile.equippedItems.filter((id) => id !== item.id),
    };
  }

  // Replace any currently equipped item in the same slot
  const withoutSameSlot = profile.equippedItems.filter(
    (id) => COSMETIC_BY_ID[id]?.slot !== item.slot
  );

  return {
    ...profile,
    equippedItems: [...withoutSameSlot, item.id],
    unlockedItems: profile.unlockedItems.includes(item.id)
      ? profile.unlockedItems
      : [...profile.unlockedItems, item.id],
  };
}

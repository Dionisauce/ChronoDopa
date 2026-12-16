import { COLORS } from '@/theme/colors';
import { Category, CategoryId, LootType } from './types';

export const DEFAULT_CATEGORIES: readonly Category[] = [
  {
    id: 'work',
    label: 'Travail',
    icon: 'briefcase',
    colorHex: COLORS.categories.work,
    lootType: 'coins',
    lootIcon: '🪙',
    lootLabel: 'Pièces',
    isFoundation: true,
  },
  {
    id: 'learning',
    label: 'Apprentissage',
    icon: 'book-open',
    colorHex: COLORS.categories.learning,
    lootType: 'crystals',
    lootIcon: '💎',
    lootLabel: 'Cristaux',
    isFoundation: false,
  },
  {
    id: 'sport',
    label: 'Sport',
    icon: 'zap',
    colorHex: COLORS.categories.sport,
    lootType: 'energy',
    lootIcon: '⚡',
    lootLabel: 'Énergie',
    isFoundation: false,
  },
  {
    id: 'chores',
    label: 'Corvées',
    icon: 'sparkles',
    colorHex: COLORS.categories.chores,
    lootType: 'stars',
    lootIcon: '⭐',
    lootLabel: 'Étoiles',
    isFoundation: false,
  },
  {
    id: 'personal',
    label: 'Perso',
    icon: 'heart',
    colorHex: COLORS.categories.personal,
    lootType: 'vitality',
    lootIcon: '❤️',
    lootLabel: 'Vitalité',
    isFoundation: false,
  },
  {
    id: 'fun',
    label: 'Détente',
    icon: 'leaf',
    colorHex: COLORS.categories.fun,
    lootType: 'mana',
    lootIcon: '🌿',
    lootLabel: 'Mana',
    isFoundation: false,
  },
  {
    id: 'sleep',
    label: 'Sommeil',
    icon: 'moon',
    colorHex: COLORS.categories.sleep,
    lootType: 'rest',
    lootIcon: '🌙',
    lootLabel: 'Repos',
    isFoundation: true,
  },
] as const;

export const CATEGORY_BY_ID: Record<CategoryId, Category> = DEFAULT_CATEGORIES.reduce(
  (acc, category) => {
    acc[category.id] = category;
    return acc;
  },
  {} as Record<CategoryId, Category>
);

/**
 * Stable visual stacking order in the lower bulb of the 24h hourglass
 * (bottom -> top): sleep at the base, then work, sport, chores, learning, personal, fun.
 */
export const HOURGLASS_STACK_ORDER: readonly CategoryId[] = [
  'sleep',
  'work',
  'sport',
  'chores',
  'learning',
  'personal',
  'fun',
] as const;

export const ALL_LOOT_TYPES: readonly LootType[] = [
  'coins',
  'crystals',
  'energy',
  'stars',
  'vitality',
  'mana',
  'rest',
] as const;

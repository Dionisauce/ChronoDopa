import { CATEGORY_BY_ID } from '@/domain/categories';
import { formatMinutesCompact } from '@/domain/defaults';
import { FriendPresence } from '@/domain/types';

export function isCoworkCloudConfigured(): boolean {
  return Boolean(process.env.EXPO_PUBLIC_COWORK_CLOUD_URL?.trim());
}

export function createDemoCoworkCircle(nowMs: number = Date.now()): FriendPresence[] {
  return [
    {
      userId: 'friend-alex',
      displayName: 'Alex',
      avatarSnapshot: {
        spritePackId: 'chronodopa_v2_24px',
        equippedItems: ['outfit_cyber', 'hat_visor', 'bg_cyber_room'],
        unlockedItems: ['outfit_cyber', 'hat_visor', 'bg_cyber_room'],
        currentActivityAnimation: 'work',
      },
      currentCategoryId: 'work',
      sessionStartedAt: nowMs - 18 * 60 * 1000,
      isInBreak: false,
      visibilityMode: 'friends',
    },
    {
      userId: 'friend-sam',
      displayName: 'Sam',
      avatarSnapshot: {
        spritePackId: 'chronodopa_v2_24px',
        equippedItems: ['outfit_runner', 'hat_headband', 'bg_obsidian'],
        unlockedItems: ['outfit_runner', 'hat_headband', 'bg_obsidian'],
        currentActivityAnimation: 'sport',
      },
      currentCategoryId: 'sport',
      sessionStartedAt: nowMs - 32 * 60 * 1000,
      isInBreak: false,
      visibilityMode: 'friends',
    },
    {
      userId: 'friend-lea',
      displayName: 'Léa',
      avatarSnapshot: {
        spritePackId: 'chronodopa_v2_24px',
        equippedItems: ['outfit_mage', 'pet_cat', 'bg_stars'],
        unlockedItems: ['outfit_mage', 'pet_cat', 'bg_stars'],
        currentActivityAnimation: 'break',
      },
      currentCategoryId: 'learning',
      sessionStartedAt: nowMs - 4 * 60 * 1000,
      isInBreak: true,
      visibilityMode: 'friends',
    },
  ];
}

export function formatFriendActivityLine(
  friend: FriendPresence,
  nowMs: number = Date.now()
): string {
  if (friend.isInBreak) {
    return 'En pause au coin du feu · 🌿';
  }
  const elapsedMins = friend.sessionStartedAt
    ? Math.max(1, Math.floor((nowMs - friend.sessionStartedAt) / 60_000))
    : 1;

  if (!friend.currentCategoryId) {
    return 'Disponible dans le salon';
  }
  const cat = CATEGORY_BY_ID[friend.currentCategoryId];
  const verbByCategory: Record<string, string> = {
    work: 'Travaille',
    learning: 'Apprend',
    sport: 'Fait du sport',
    chores: 'Range',
    personal: 'Temps perso',
    fun: 'Se détend',
    sleep: 'Se repose',
  };
  const verb = verbByCategory[friend.currentCategoryId] ?? cat.label;
  return `${verb} depuis ${elapsedMins} min · ${cat.lootIcon}`;
}

export function buildShareableStatText(params: {
  dateLabel: string;
  allocatedMinutes: number;
  completedTasks: number;
  totalTasks: number;
  totalLoot: number;
}): string {
  const filled = formatMinutesCompact(params.allocatedMinutes);
  return [
    `⏳ ChronoDopa — ${params.dateLabel}`,
    `Sablier 24h : ${filled} / 24h`,
    `Missions validées : ${params.completedTasks}/${params.totalTasks}`,
    `Loot récolté : ${params.totalLoot} 🪙`,
  ].join('\n');
}

import {
  canAffordCosmetic,
  COSMETIC_BY_ID,
  DEFAULT_AVATAR_PROFILE,
  equipCosmeticInProfile,
} from '@/domain/avatarCatalog';
import { AvatarProfile, LootWallet } from '@/domain/types';
import { getDatabase } from '../database';
import { getLootWallet } from './walletRepository';

interface AvatarProfileRow {
  sprite_pack_id: string;
  equipped_json: string;
  unlocked_json: string;
}

export async function getAvatarProfile(): Promise<AvatarProfile> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<AvatarProfileRow>(
    `SELECT sprite_pack_id, equipped_json, unlocked_json FROM avatar_profile WHERE id = 1`
  );

  if (!row) {
    await saveAvatarProfile(DEFAULT_AVATAR_PROFILE);
    return DEFAULT_AVATAR_PROFILE;
  }

  try {
    return {
      spritePackId: row.sprite_pack_id,
      equippedItems: JSON.parse(row.equipped_json) as string[],
      unlockedItems: JSON.parse(row.unlocked_json) as string[],
      currentActivityAnimation: 'idle',
    };
  } catch {
    return DEFAULT_AVATAR_PROFILE;
  }
}

export async function saveAvatarProfile(
  profile: AvatarProfile
): Promise<AvatarProfile> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO avatar_profile (id, sprite_pack_id, equipped_json, unlocked_json)
     VALUES (1, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       sprite_pack_id = excluded.sprite_pack_id,
       equipped_json = excluded.equipped_json,
       unlocked_json = excluded.unlocked_json`,
    [
      profile.spritePackId,
      JSON.stringify(profile.equippedItems),
      JSON.stringify(profile.unlockedItems),
    ]
  );
  return profile;
}

export async function purchaseAndEquipCosmetic(
  itemId: string
): Promise<{
  ok: boolean;
  profile: AvatarProfile;
  wallet: LootWallet;
}> {
  const item = COSMETIC_BY_ID[itemId];
  const [profile, wallet] = await Promise.all([
    getAvatarProfile(),
    getLootWallet(),
  ]);

  if (!item) {
    return { ok: false, profile, wallet };
  }

  const alreadyUnlocked = profile.unlockedItems.includes(item.id);

  if (!alreadyUnlocked) {
    if (!canAffordCosmetic(wallet, item)) {
      return { ok: false, profile, wallet };
    }
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE loot_wallet
       SET balance = MAX(0, balance - ?)
       WHERE loot_type = ?`,
      [item.costAmount, item.costLootType]
    );
  }

  const nextProfile = equipCosmeticInProfile(profile, item);
  await saveAvatarProfile(nextProfile);
  const nextWallet = await getLootWallet();

  return { ok: true, profile: nextProfile, wallet: nextWallet };
}

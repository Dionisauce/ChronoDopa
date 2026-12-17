import {
  canAffordCosmetic,
  COSMETIC_BY_ID,
  COSMETIC_CATALOG,
  DEFAULT_AVATAR_PROFILE,
  equipCosmeticInProfile,
} from '@/domain/avatarCatalog';
import { createEmptyLootWallet } from '@/domain/defaults';

describe('Avatar Catalog & Cosmetic Shop Logic', () => {
  it('provides cosmetics across all 4 slots with free default outfit and backdrop', () => {
    const slots = new Set(COSMETIC_CATALOG.map((c) => c.slot));
    expect(slots).toEqual(new Set(['headwear', 'outfit', 'companion', 'backdrop']));
    expect(DEFAULT_AVATAR_PROFILE.unlockedItems).toContain('outfit_obsidian');
    expect(DEFAULT_AVATAR_PROFILE.unlockedItems).toContain('bg_obsidian');
  });

  it('checks currency affordability accurately per loot type', () => {
    const wallet = createEmptyLootWallet();
    const visor = COSMETIC_BY_ID.hat_visor; // 15 coins
    expect(canAffordCosmetic(wallet, visor)).toBe(false);

    wallet.balancesByLootType.coins = 15;
    expect(canAffordCosmetic(wallet, visor)).toBe(true);
  });

  it('replaces same-slot cosmetics and allows toggling optional headwear/companions off', () => {
    const visor = COSMETIC_BY_ID.hat_visor;
    const crown = COSMETIC_BY_ID.hat_crown;
    const cyberOutfit = COSMETIC_BY_ID.outfit_cyber;

    const p1 = equipCosmeticInProfile(DEFAULT_AVATAR_PROFILE, visor);
    expect(p1.equippedItems).toContain('hat_visor');

    // Equipping crown replaces visor in headwear slot
    const p2 = equipCosmeticInProfile(p1, crown);
    expect(p2.equippedItems).toContain('hat_crown');
    expect(p2.equippedItems).not.toContain('hat_visor');

    // Tapping crown again unequips optional headwear
    const p3 = equipCosmeticInProfile(p2, crown);
    expect(p3.equippedItems).not.toContain('hat_crown');

    // Equipping cyber outfit replaces default obsidian outfit
    const p4 = equipCosmeticInProfile(p3, cyberOutfit);
    expect(p4.equippedItems).toContain('outfit_cyber');
    expect(p4.equippedItems).not.toContain('outfit_obsidian');
  });
});

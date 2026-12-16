import { createEmptyLootWallet } from '@/domain/defaults';
import { LootType, LootWallet } from '@/domain/types';
import { getDatabase } from '../database';

interface WalletRow {
  loot_type: LootType;
  balance: number;
}

export async function getLootWallet(): Promise<LootWallet> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<WalletRow>(
    `SELECT loot_type, balance FROM loot_wallet`
  );

  const wallet = createEmptyLootWallet();
  let total = 0;

  for (const row of rows) {
    if (row.loot_type in wallet.balancesByLootType) {
      wallet.balancesByLootType[row.loot_type] = row.balance;
      total += row.balance;
    }
  }

  wallet.totalLifetimeLoot = total;
  return wallet;
}

export async function creditLoot(
  lootType: LootType,
  amount: number
): Promise<LootWallet> {
  if (amount <= 0) {
    return getLootWallet();
  }
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE loot_wallet SET balance = balance + ? WHERE loot_type = ?`,
    [amount, lootType]
  );
  return getLootWallet();
}

import { ExternalConnection, ExternalProvider } from '@/domain/types';
import { getDatabase } from '../database';
import { ALL_ADAPTERS } from '@/integrations/adapters';

interface ConnectionRow {
  provider: ExternalProvider;
  status: 'disconnected' | 'connected' | 'error';
  last_synced_at: number | null;
  category_mapping_json: string;
}

export async function getExternalConnections(): Promise<ExternalConnection[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ConnectionRow>(
    `SELECT provider, status, last_synced_at, category_mapping_json FROM external_connections`
  );

  const map = new Map<ExternalProvider, ExternalConnection>();
  for (const row of rows) {
    let mapping = {};
    try {
      mapping = JSON.parse(row.category_mapping_json);
    } catch {
      mapping = {};
    }
    map.set(row.provider, {
      provider: row.provider,
      status: row.status,
      lastSyncedAt: row.last_synced_at,
      categoryMapping: mapping,
    });
  }

  return ALL_ADAPTERS.map((adapter) => {
    return (
      map.get(adapter.provider) ?? {
        provider: adapter.provider,
        status: 'disconnected',
        lastSyncedAt: null,
        categoryMapping: {},
      }
    );
  });
}

export async function setExternalConnectionStatus(
  provider: ExternalProvider,
  status: 'disconnected' | 'connected' | 'error',
  lastSyncedAt: number | null = null
): Promise<ExternalConnection[]> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO external_connections (provider, status, last_synced_at, category_mapping_json)
     VALUES (?, ?, ?, '{}')
     ON CONFLICT(provider) DO UPDATE SET
       status = excluded.status,
       last_synced_at = COALESCE(excluded.last_synced_at, external_connections.last_synced_at)`,
    [provider, status, lastSyncedAt]
  );
  return getExternalConnections();
}

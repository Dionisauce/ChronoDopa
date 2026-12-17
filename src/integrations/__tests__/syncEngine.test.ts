import {
  buildStravaOAuthUrl,
  mapStravaActivityToImport,
} from '@/integrations/stravaAdapter';
import { deduplicateImportedActivities } from '@/integrations/syncEngine';

describe('External Connectors & SyncEngine', () => {
  it('builds a valid Strava mobile OAuth2 authorization URL', () => {
    const url = buildStravaOAuthUrl('12345', 'chronodopa://strava-callback');
    expect(url).toContain('https://www.strava.com/oauth/mobile/authorize?');
    expect(url).toContain('client_id=12345');
    expect(url).toContain('scope=activity%3Aread_all');
    expect(url).toContain('redirect_uri=chronodopa%3A%2F%2Fstrava-callback');
  });

  it('maps raw Strava workout JSON into a completed Sport TaskBlock with Energy loot', () => {
    const mapped = mapStravaActivityToImport({
      id: 998877,
      name: 'Morning Tempo Run',
      type: 'Run',
      moving_time: 45 * 60,
      start_date_local: '2026-12-17T07:30:00Z',
    });

    expect(mapped.externalId).toBe('strava-998877');
    expect(mapped.categoryId).toBe('sport');
    expect(mapped.source).toBe('strava');
    expect(mapped.durationMinutes).toBe(45);
    expect(mapped.dateKey).toBe('2026-12-17');
    expect(mapped.completed).toBe(true);
    expect(mapped.lootType).toBe('energy');
    expect(mapped.lootReward).toBe(45);
  });

  it('deduplicates already imported external activities strictly by externalId', () => {
    const act1 = mapStravaActivityToImport({
      id: 1,
      name: 'Run 1',
      type: 'Run',
      moving_time: 1800,
      start_date_local: '2026-12-17T08:00:00Z',
    });
    const act2 = mapStravaActivityToImport({
      id: 2,
      name: 'Run 2',
      type: 'Run',
      moving_time: 2700,
      start_date_local: '2026-12-17T18:00:00Z',
    });

    const filtered = deduplicateImportedActivities(
      [act1, act2, act2],
      new Set(['strava-1'])
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0].externalId).toBe('strava-2');
  });
});

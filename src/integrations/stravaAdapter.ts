import { COLORS } from '@/theme/colors';
import { ActivityImportAdapter, ImportedActivity } from './types';

export interface StravaApiActivity {
  id: number | string;
  name: string;
  type: string;
  moving_time: number; // seconds
  start_date_local: string; // ISO date
}

export function getStravaClientId(): string | null {
  const id = process.env.EXPO_PUBLIC_STRAVA_CLIENT_ID?.trim();
  return id && id.length > 0 ? id : null;
}

export function buildStravaOAuthUrl(
  clientId: string,
  redirectUri: string = 'chronodopa://strava-callback'
): string {
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    approval_prompt: 'auto',
    scope: 'activity:read_all',
  });
  return `https://www.strava.com/oauth/mobile/authorize?${params.toString()}`;
}

export function mapStravaActivityToImport(
  raw: StravaApiActivity
): ImportedActivity {
  const mins = Math.max(15, Math.round(raw.moving_time / 60 / 15) * 15);
  const dateKey = raw.start_date_local.slice(0, 10);
  const lootReward = Math.max(10, Math.round(raw.moving_time / 60));

  return {
    externalId: `strava-${raw.id}`,
    provider: 'strava',
    source: 'strava',
    title: raw.name || 'Séance Strava',
    categoryId: 'sport',
    durationMinutes: mins,
    dateKey,
    completed: true,
    lootType: 'energy',
    lootReward,
  };
}

export const stravaAdapter: ActivityImportAdapter = {
  provider: 'strava',
  label: 'Strava',
  icon: '🏃',
  accentHex: COLORS.categories.sport,
  description: 'Importe tes courses, sorties vélo et séances en catégorie Sport (+⚡).',
  requiredEnvKey: 'EXPO_PUBLIC_STRAVA_CLIENT_ID',
  isLiveConfigured: () => getStravaClientId() !== null,
  buildAuthUrl: (redirectUri) => {
    const clientId = getStravaClientId();
    return clientId ? buildStravaOAuthUrl(clientId, redirectUri) : null;
  },
  fetchActivities: async (dateKey: string): Promise<ImportedActivity[]> => {
    // Sandbox preview workout when user hasn't added their own Strava OAuth Client ID yet
    return [
      mapStravaActivityToImport({
        id: `demo-run-${dateKey}`,
        name: 'Course Strava · 45m',
        type: 'Run',
        moving_time: 45 * 60,
        start_date_local: `${dateKey}T08:00:00Z`,
      }),
    ];
  },
};

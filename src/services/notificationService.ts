import { Platform } from 'react-native';
import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';

const CHANNEL_ID = 'chronodopa-focus';
let activeNotificationId: string | null = null;
let configured = false;

async function ensureNotificationSetup(): Promise<boolean> {
  try {
    if (!configured) {
      configured = true;
      setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });

      if (Platform.OS === 'android') {
        await setNotificationChannelAsync(CHANNEL_ID, {
          name: 'Cycles Focus & Pomodoro',
          importance: AndroidImportance.DEFAULT,
          vibrationPattern: [0, 120, 80, 120],
          lightColor: '#38BDF8',
        });
      }
    }

    const current = await getPermissionsAsync();
    if (current.granted) return true;
    const requested = await requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function cancelFocusStageNotification(): Promise<void> {
  if (!activeNotificationId) return;
  const id = activeNotificationId;
  activeNotificationId = null;
  try {
    await cancelScheduledNotificationAsync(id);
  } catch {
    // Ignore if already delivered or dismissed
  }
}

export async function scheduleFocusStageNotification(params: {
  targetEndTimestamp: number;
  title: string;
  body: string;
}): Promise<void> {
  await cancelFocusStageNotification();
  const delaySeconds = Math.max(
    1,
    Math.round((params.targetEndTimestamp - Date.now()) / 1000)
  );

  const granted = await ensureNotificationSetup();
  if (!granted) return;

  try {
    activeNotificationId = await scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        sound: true,
      },
      trigger: {
        type: SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: delaySeconds,
        channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
      },
    });
  } catch {
    // Non-fatal if OS rejects exact scheduling
  }
}

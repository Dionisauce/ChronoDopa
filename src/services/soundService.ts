import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';

export type ChimeKind = 'drop' | 'break' | 'complete';

const SOUND_SOURCES: Record<ChimeKind, number> = {
  drop: require('../../assets/sounds/drop.wav'),
  break: require('../../assets/sounds/break.wav'),
  complete: require('../../assets/sounds/complete.wav'),
};

let audioModeConfigured = false;
const players: Partial<Record<ChimeKind, AudioPlayer>> = {};

async function ensureAudioMode(): Promise<void> {
  if (audioModeConfigured) return;
  audioModeConfigured = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
    });
  } catch {
    // Non-fatal on unsupported platforms/simulators
  }
}

function getOrCreatePlayer(kind: ChimeKind): AudioPlayer | null {
  try {
    if (!players[kind]) {
      players[kind] = createAudioPlayer(SOUND_SOURCES[kind]);
    }
    return players[kind] ?? null;
  } catch {
    return null;
  }
}

export async function playChime(kind: ChimeKind): Promise<void> {
  try {
    await ensureAudioMode();
    const player = getOrCreatePlayer(kind);
    if (!player) return;
    await player.seekTo(0);
    player.play();
  } catch {
    // Audio playback must never interrupt the Focus timer
  }
}

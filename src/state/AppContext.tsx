import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as Haptics from 'expo-haptics';
import {
  createEmptyLootWallet,
  DEFAULT_USER_SETTINGS,
  toDateKey,
} from '@/domain/defaults';
import { LootWallet, UserSettings } from '@/domain/types';
import {
  getUserSettings,
  updateUserSettings,
} from '@/data/repositories/settingsRepository';
import { getLootWallet } from '@/data/repositories/walletRepository';

interface AppContextValue {
  isReady: boolean;
  selectedDateKey: string;
  setSelectedDateKey: (dateKey: string) => void;
  settings: UserSettings;
  wallet: LootWallet;
  toggleSound: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey());
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [wallet, setWallet] = useState<LootWallet>(createEmptyLootWallet);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [loadedSettings, loadedWallet] = await Promise.all([
          getUserSettings(),
          getLootWallet(),
        ]);
        if (active) {
          setSettings(loadedSettings);
          setWallet(loadedWallet);
        }
      } finally {
        if (active) {
          setIsReady(true);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const toggleSound = useCallback(async () => {
    const nextSoundEnabled = !settings.soundEnabled;
    if (settings.hapticsEnabled) {
      Haptics.selectionAsync().catch(() => {});
    }
    setSettings((prev) => ({ ...prev, soundEnabled: nextSoundEnabled }));
    try {
      const persisted = await updateUserSettings({
        soundEnabled: nextSoundEnabled,
      });
      setSettings(persisted);
    } catch {
      // Keep optimistic state if storage call fails transiently
    }
  }, [settings.hapticsEnabled, settings.soundEnabled]);

  const value = useMemo<AppContextValue>(
    () => ({
      isReady,
      selectedDateKey,
      setSelectedDateKey,
      settings,
      wallet,
      toggleSound,
    }),
    [isReady, selectedDateKey, settings, wallet, toggleSound]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}

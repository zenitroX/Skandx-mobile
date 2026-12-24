// Theme state: follows the phone's light/dark setting by default, with an optional manual override
// (kept on the device). Exposes the current colours plus a Reanimated progress value
// (0 = light, 1 = dark) that animated surfaces interpolate, so a theme change can crossfade.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SystemUI from 'expo-system-ui';
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { flags } from '@/lib/flags';
import { palettes, type ThemeColors, type ThemeName } from './tokens';

export type ThemePreference = 'system' | ThemeName;

const STORAGE_KEY = 'skandx.theme.v1';
/** Crossfade length for a theme change (flag: themeCrossfade). */
export const THEME_CROSSFADE_MS = 300;

interface ThemeContextValue {
  /** The theme in use right now. */
  name: ThemeName;
  colors: ThemeColors;
  preference: ThemePreference;
  setPreference(next: ThemePreference): void;
  /** Flips between light and dark (sets an explicit preference). */
  toggle(): void;
  /** 0 = light, 1 = dark. Animates over THEME_CROSSFADE_MS when the crossfade flag is on. */
  progress: SharedValue<number>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface ThemeProviderProps {
  children: ReactNode;
}

/** Provides theme colours and the crossfade progress to the whole app. */
export function ThemeProvider({ children }: ThemeProviderProps) {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const target: ThemeName = preference === 'system' ? system : preference;

  // React-side colours (icons, borders, anything not driven by `progress`). With the crossfade
  // on, they flip at the midpoint of the animation so nothing visibly runs ahead of the rest;
  // without it they follow the target immediately.
  const [midpointName, setMidpointName] = useState<ThemeName>(target);
  const name = flags.themeCrossfade ? midpointName : target;
  const progress = useSharedValue(target === 'dark' ? 1 : 0);
  const midpointTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark' || v === 'system') setPreferenceState(v);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const to = target === 'dark' ? 1 : 0;
    if (midpointTimer.current) clearTimeout(midpointTimer.current);
    if (flags.themeCrossfade) {
      progress.set(withTiming(to, { duration: THEME_CROSSFADE_MS, easing: Easing.inOut(Easing.quad) }));
      midpointTimer.current = setTimeout(() => setMidpointName(target), THEME_CROSSFADE_MS / 2);
    } else {
      progress.set(to);
    }
    // The root view shows behind screens during navigation; keep it on the canvas colour.
    SystemUI.setBackgroundColorAsync(palettes[target].background).catch(() => {});
    return () => {
      if (midpointTimer.current) clearTimeout(midpointTimer.current);
    };
  }, [target, progress]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    setPreference(target === 'dark' ? 'light' : 'dark');
  }, [setPreference, target]);

  const value = useMemo<ThemeContextValue>(
    () => ({ name, colors: palettes[name], preference, setPreference, toggle, progress }),
    [name, preference, setPreference, toggle, progress],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Theme colours for icons. The light ones when there is no provider. */
export function useIconColors(): ThemeColors {
  return useContext(ThemeContext)?.colors ?? palettes.light;
}

/** Current theme colours, name and controls. */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>.');
  return ctx;
}

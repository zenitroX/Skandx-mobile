// Light haptic taps. On Android this uses the system haptic constants (no VIBRATE needed and it
// respects the user's touch-feedback setting); on iOS a light impact. Failures are ignored.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** A light tap, for tab changes and small toggles. */
export function lightTap(): void {
  const p =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  p.catch(() => {});
}

/** A light but slightly firmer confirmation, for a like. */
export function likeTap(): void {
  const p =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  p.catch(() => {});
}

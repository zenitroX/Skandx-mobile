// Blur placeholders shown by expo-image while a listing photo loads. The API has no per-photo
// blurhash yet, so these are soft neutral gradients (one per theme) encoded as blurhash.
import type { ThemeName } from '@/theme';

export const PHOTO_BLURHASH: Record<ThemeName, string> = {
  light: 'KYQv]~_4WC_4ozayWCayjt',
  dark: 'K039T8toRNtoaza{RNa{kB',
};

// Interactive Google map with a pin, for the Profile location editor. Renders nothing unless the
// build has a Google Maps key (GOOGLE_MAPS_ANDROID_API_KEY, see app.config.ts).
// shortcut: Android only; add AppleMaps.View (iOS 17+) when an iOS build is made.
import Constants from 'expo-constants';
import { GoogleMaps } from 'expo-maps';
import { Platform, StyleSheet } from 'react-native';

import { useTheme } from '@/theme';
import type { Coords } from '@/hooks/useCurrentPlace';

const MAPS_ENABLED = Platform.OS === 'android' && Constants.expoConfig?.extra?.googleMapsEnabled === true;

export function LocationMapPreview({ coords, title }: { coords: Coords; title?: string }) {
  const { name } = useTheme();
  if (!MAPS_ENABLED) return null;
  return (
    <GoogleMaps.View
      // A new fix moves the camera: remount so the initial position applies again.
      key={`${coords.latitude},${coords.longitude}`}
      style={styles.map}
      cameraPosition={{ coordinates: coords, zoom: 13 }}
      markers={[{ id: 'me', coordinates: coords, title }]}
      colorScheme={name === 'dark' ? GoogleMaps.MapColorScheme.DARK : GoogleMaps.MapColorScheme.LIGHT}
      uiSettings={{ mapToolbarEnabled: false, myLocationButtonEnabled: false, compassEnabled: false }}
    />
  );
}

const styles = StyleSheet.create({
  map: { height: 170, borderRadius: 12, overflow: 'hidden' },
});

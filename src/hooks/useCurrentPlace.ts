// "Use current location" for the profile: asks for foreground permission, gets a
// city-level fix and turns it into a place name. Coordinates are never stored.
import * as Location from 'expo-location';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';

import { type LocationFailure, placeFromAddress } from '@/lib/place';

/** Reverse geocoding only works on Android and iOS. */
export const CURRENT_PLACE_SUPPORTED = Platform.OS === 'android' || Platform.OS === 'ios';

type Result = { place: string } | { failure: LocationFailure };

async function findCurrentPlace(): Promise<Result> {
  if (!CURRENT_PLACE_SUPPORTED) return { failure: 'unsupported' };
  if (!(await Location.hasServicesEnabledAsync())) return { failure: 'services-off' };

  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return { failure: permission.canAskAgain ? 'denied' : 'blocked' };

  // A recent cached fix is fine for a city name and avoids waiting for GPS.
  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));

  const [address] = await Location.reverseGeocodeAsync({
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  });
  const place = placeFromAddress(address);
  return place ? { place } : { failure: 'no-place' };
}

export function useCurrentPlace() {
  const [detecting, setDetecting] = useState(false);

  const detect = useCallback(async (): Promise<Result> => {
    setDetecting(true);
    try {
      return await findCurrentPlace();
    } catch {
      return { failure: 'error' };
    } finally {
      setDetecting(false);
    }
  }, []);

  return { detect, detecting };
}

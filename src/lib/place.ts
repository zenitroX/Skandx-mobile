// Preferred-location helpers for the profile. Plain functions (no expo-location import)
// so they run in Jest's node environment. Only the place name is ever saved, never coordinates.

export const PLACE_MAX = 60;

/** The parts of expo-location's LocationGeocodedAddress used to name a place. */
export interface AddressParts {
  city?: string | null;
  subregion?: string | null;
  district?: string | null;
  region?: string | null;
}

/**
 * Picks a short, city-level name from a reverse-geocoded address: city first, then the
 * wider area (subregion, often the district in India), then the locality, then the state.
 */
export function placeFromAddress(address: AddressParts | null | undefined): string | null {
  if (!address) return null;
  for (const part of [address.city, address.subregion, address.district, address.region]) {
    const value = part?.trim();
    if (value) return value.slice(0, PLACE_MAX);
  }
  return null;
}

export type LocationFailure = 'unsupported' | 'services-off' | 'denied' | 'blocked' | 'no-place' | 'error';

/** User-facing text for each way "Use current location" can fail. */
export function locationFailureMessage(failure: LocationFailure): string {
  switch (failure) {
    case 'unsupported':
      return 'Current location is not available here. Type your city instead.';
    case 'services-off':
      return 'Location is turned off on this device. Turn it on, or type your city.';
    case 'denied':
      return 'Location permission was not given. You can type your city instead.';
    case 'blocked':
      return 'Location permission is off for Skandaxis. Turn it on in Settings, or type your city.';
    case 'no-place':
      return "Couldn't find a city for your location. Type it instead.";
    default:
      return "Couldn't get your location. Try again, or type your city.";
  }
}

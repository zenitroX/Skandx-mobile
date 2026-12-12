import { Share } from 'react-native';

import { config } from './config';
import type { Listing } from './listing';

/** Open the system share sheet with the listing's title and its website link (when configured). */
export async function shareListing(listing: Pick<Listing, 'title' | 'routeKey'>) {
  const url = config.webUrl ? `${config.webUrl}/properties/${listing.routeKey}` : null;
  await Share.share({ title: listing.title, message: [listing.title, url].filter(Boolean).join('\n') });
}

// Data services for the screens. This is a thin entry point over the existing, working layer:
// the website API client (lib/api.ts), the listing mapper that mirrors the web app's
// mapAuctionItem (lib/listing.ts), and the React Query hooks (hooks/queries.ts).
// Nothing is re-implemented here; the scraper and backend stay in the website repo and the
// app only calls the API.
export { api, ApiError } from '@/lib/api';
export { mapListing, typeBucketFor } from '@/lib/listing';
export {
  queryKeys,
  recordView,
  useAuction,
  useAuctionList,
  useAuctionsByIds,
  useClosingSoon,
  useCreateLead,
  useDistricts,
  useFacets,
  useMyLeads,
  useRecentlyViewedIds,
  useStats,
  useToggleSaved,
  useWatchlistIds,
} from '@/hooks/queries';
export { useLikes, type Likes } from './likes';

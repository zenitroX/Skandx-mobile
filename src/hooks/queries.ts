import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { mapListing, type Listing } from '@/lib/listing';
import { DEFAULT_SITE_SETTINGS, mergeSiteSettings } from '@/lib/siteSettings';
import { supabase } from '@/lib/supabase';
import type { AuctionFilters, CreateLeadBody } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

const PAGE_SIZE = 20;

export const queryKeys = {
  auctions: (filters: AuctionFilters) => ['auctions', filters] as const,
  auction: (key: string) => ['auction', key] as const,
  byIds: (ids: string[]) => ['auctions-by-ids', [...ids].sort()] as const,
  districts: ['districts'] as const,
  stats: ['stats'] as const,
  siteSettings: ['site-settings'] as const,
  closingSoon: ['closing-soon'] as const,
  facets: ['facets'] as const,
  myLeads: (uid?: string) => ['my-leads', uid] as const,
  watchlist: (uid?: string) => ['watchlist', uid] as const,
  recent: (uid?: string) => ['recently-viewed', uid] as const,
};

/** keepPrevious: show the last results while new filters load (live search and the price slider). */
export function useAuctionList(filters: AuctionFilters, opts?: { keepPrevious?: boolean }) {
  return useInfiniteQuery({
    queryKey: queryKeys.auctions(filters),
    placeholderData: opts?.keepPrevious ? keepPreviousData : undefined,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => api.listAuctions({ ...filters, page: pageParam, limit: PAGE_SIZE }, signal),
    getNextPageParam: (last, _all, lastPage) => {
      const p = last.pagination;
      if (p) return p.page < p.total_pages ? p.page + 1 : undefined;
      return (last.data?.length ?? 0) >= PAGE_SIZE ? lastPage + 1 : undefined;
    },
    select: (data) => ({
      listings: data.pages.flatMap((p) => (p.data ?? []).map(mapListing)),
      total: data.pages[0]?.pagination?.total ?? null,
      source: data.pages[data.pages.length - 1]?.source ?? null,
    }),
  });
}

export function useFacets() {
  return useQuery({
    queryKey: queryKeys.facets,
    queryFn: ({ signal }) => api.listAuctions({ page: 1, limit: 1, facets: true }, signal),
    select: (res) => ({ districts: res.facets?.districts ?? [], banks: res.facets?.banks ?? [] }),
    staleTime: 10 * 60_000,
  });
}

export function useClosingSoon() {
  return useQuery({
    queryKey: queryKeys.closingSoon,
    queryFn: ({ signal }) => api.listAuctions({ sort: 'deadline_asc', page: 1, limit: 10 }, signal),
    select: (res) => ({ listings: (res.data ?? []).map(mapListing), source: res.source ?? null }),
  });
}

export function useAuction(idOrSlug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.auction(idOrSlug ?? ''),
    enabled: !!idOrSlug,
    queryFn: ({ signal }) => api.getAuction(idOrSlug!, signal),
    select: (res) => ({ listing: mapListing(res.data), source: res.source ?? null }),
  });
}

/** Listings for specific ids, returned in the order given. */
export function useAuctionsByIds(ids: string[]) {
  return useQuery({
    queryKey: queryKeys.byIds(ids),
    // Keep the last rows while a changed id list loads, so removing one does not flash a spinner.
    placeholderData: keepPreviousData,
    enabled: ids.length > 0,
    queryFn: ({ signal }) => api.auctionsByIds(ids, signal),
    select: (res): Listing[] => {
      const mapped = (res.data ?? []).map(mapListing);
      const byId = new Map(mapped.map((l) => [l.id, l]));
      return ids.map((id) => byId.get(id)).filter((l): l is Listing => !!l);
    },
  });
}

export function useDistricts() {
  return useQuery({
    queryKey: queryKeys.districts,
    queryFn: ({ signal }) => api.districts(signal),
    staleTime: 10 * 60_000,
  });
}

export function useStats() {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: ({ signal }) => api.stats(signal),
    staleTime: 5 * 60_000,
  });
}

/**
 * Advisory desk contact details and bidding portals from Supabase `site_settings`, the table
 * the website reads. Shows the built-in defaults at once and if the table can't be read.
 */
export function useSiteSettings() {
  const { data } = useQuery({
    queryKey: queryKeys.siteSettings,
    queryFn: async () => {
      const { data: rows, error } = await supabase.from('site_settings').select('key, value');
      if (error) throw error;
      return mergeSiteSettings(rows);
    },
    staleTime: 30 * 60_000,
    retry: 1,
  });
  return data ?? DEFAULT_SITE_SETTINGS;
}

export function useMyLeads() {
  const { session } = useAuth();
  return useQuery({
    queryKey: queryKeys.myLeads(session?.user.id),
    enabled: !!session,
    queryFn: ({ signal }) => api.myLeads(session!.access_token, signal),
  });
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateLeadBody) => {
      // Always use the freshest token; supabase-js refreshes it if needed.
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw Object.assign(new Error('Please sign in again.'), { status: 401 });
      return api.createLead(body, token);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-leads'] }),
  });
}

// ---- Watchlist and recently viewed: direct Supabase access, RLS limits rows to the user's own ----

export function useWatchlistIds() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.watchlist(user?.id),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('saved_properties')
        .select('property_id, created_at')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => String(r.property_id));
    },
  });
}

export function useToggleSaved() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ propertyId, save }: { propertyId: string; save: boolean }) => {
      if (!user) throw new Error('Sign in to save properties.');
      if (save) {
        const { error } = await supabase
          .from('saved_properties')
          .upsert({ user_id: user.id, property_id: propertyId }, { onConflict: 'user_id,property_id' });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('saved_properties')
          .delete()
          .eq('user_id', user.id)
          .eq('property_id', propertyId);
        if (error) throw error;
      }
    },
    onMutate: async ({ propertyId, save }) => {
      const key = queryKeys.watchlist(user?.id);
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<string[]>(key);
      qc.setQueryData<string[]>(key, (old = []) =>
        save ? [propertyId, ...old.filter((x) => x !== propertyId)] : old.filter((x) => x !== propertyId),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.watchlist(user?.id), ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.watchlist(user?.id) }),
  });
}

export function useRecentlyViewedIds() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.recent(user?.id),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recently_viewed')
        .select('property_id, viewed_at')
        .eq('user_id', user!.id)
        .order('viewed_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []).map((r) => String(r.property_id));
    },
  });
}

export async function recordView(userId: string, propertyId: string) {
  const { error } = await supabase
    .from('recently_viewed')
    .upsert(
      { user_id: userId, property_id: propertyId, viewed_at: new Date().toISOString() },
      { onConflict: 'user_id,property_id' },
    );
  if (error) console.warn('recently_viewed upsert failed', error.message);
}

// Client for skandx-backend /api/v1. Listings are read ONLY through this API:
// migration 004 revoked SELECT on auction_properties for anon/authenticated.

import { config } from './config';
import type {
  AuctionDetailResponse,
  AuctionFilters,
  AuctionListResponse,
  CreateLeadBody,
  CreateLeadResponse,
  DistrictCount,
  MyLead,
  StatsResponse,
} from './types';

export class ApiError extends Error {
  status: number;
  code?: string;
  retryAfterSeconds?: number;

  constructor(status: number, message: string, code?: string, retryAfterSeconds?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const DEFAULT_TIMEOUT_MS = 45_000; // generous: the backend may cold-start after idle
const MAX_LIMIT = 50; // the most rows the API returns per call

type Query = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, query?: Query): string {
  if (!config.apiUrl) throw new ApiError(0, 'App is not configured: EXPO_PUBLIC_API_URL is missing.');
  const params = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `${config.apiUrl}${path}${params ? `?${params}` : ''}`;
}

async function request<T>(
  path: string,
  opts: { method?: string; query?: Query; body?: unknown; token?: string; signal?: AbortSignal } = {},
): Promise<T> {
  // Build the URL first: a missing config is a setup error, not a network error.
  const url = buildUrl(path, opts.query);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  opts.signal?.addEventListener('abort', onAbort);

  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;

    let res: Response;
    try {
      res = await fetch(url, {
        method: opts.method ?? 'GET',
        headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: controller.signal,
      });
    } catch (e) {
      if (opts.signal?.aborted) throw e;
      throw new ApiError(0, "Couldn't reach SKANDX. Check your connection and try again.");
    }

    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      const retryAfter = Number(res.headers.get('Retry-After'));
      throw new ApiError(
        res.status,
        json?.message || json?.error || `Request failed (${res.status})`,
        json?.error,
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
      );
    }
    return json as T;
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onAbort);
  }
}

const csv = (values?: string[]) => (values && values.length ? values.join(',') : undefined);

export function filtersToQuery(filters: AuctionFilters): Query {
  return {
    q: filters.q?.trim() || undefined,
    district: csv(filters.district),
    type: csv(filters.type),
    bank: csv(filters.bank),
    possession: filters.possession,
    min_price: filters.min_price,
    max_price: filters.max_price,
    deadline: filters.deadline,
    sort: filters.sort ?? 'deadline_asc',
  };
}

export const api = {
  listAuctions(
    params: AuctionFilters & { page?: number; limit?: number; facets?: boolean },
    signal?: AbortSignal,
  ) {
    return request<AuctionListResponse>('/api/v1/auctions', {
      query: {
        ...filtersToQuery(params),
        page: params.page ?? 1,
        limit: Math.min(params.limit ?? 20, MAX_LIMIT),
        facets: params.facets ? 1 : undefined,
      },
      signal,
    });
  },

  /** Fetch specific listings (watchlist, compare). Includes past auctions. Asks in batches of 50. */
  async auctionsByIds(ids: string[], signal?: AbortSignal): Promise<AuctionListResponse> {
    const batches: string[][] = [];
    for (let i = 0; i < ids.length; i += MAX_LIMIT) batches.push(ids.slice(i, i + MAX_LIMIT));
    const pages = await Promise.all(
      batches.map((batch) =>
        request<AuctionListResponse>('/api/v1/auctions', {
          query: { ids: batch.join(','), limit: MAX_LIMIT, include_expired: 1 },
          signal,
        }),
      ),
    );
    return { ...pages[0], data: pages.flatMap((p) => p.data ?? []) };
  },

  getAuction(idOrSlug: string, signal?: AbortSignal) {
    return request<AuctionDetailResponse>(`/api/v1/auctions/${encodeURIComponent(idOrSlug)}`, { signal });
  },

  async districts(signal?: AbortSignal): Promise<DistrictCount[]> {
    const res = await request<any>('/api/v1/districts', { signal });
    // Brief documents an array; accept a {data: [...]} envelope too.
    const rows = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
    return rows as DistrictCount[];
  },

  stats(signal?: AbortSignal) {
    return request<StatsResponse>('/api/v1/stats', { signal });
  },

  createLead(body: CreateLeadBody, token: string) {
    return request<CreateLeadResponse>('/api/v1/leads', { method: 'POST', body, token });
  },

  async myLeads(token: string, signal?: AbortSignal): Promise<MyLead[]> {
    const res = await request<{ status: string; leads: MyLead[] }>('/api/v1/me/leads', { token, signal });
    return res?.leads ?? [];
  },

  /** Deletes the signed-in customer's account and personal data. It cannot be undone. */
  deleteAccount(token: string) {
    return request<{ status: string }>('/api/v1/me', { method: 'DELETE', token });
  },
};

// Shapes returned by skandx-backend /api/v1 (see the developer brief).

export type DataSource =
  | 'SUPABASE_LIVE'
  | 'MEMORY_CACHE'
  | 'LOCAL_SNAPSHOT'
  | 'STALE_CACHE'
  | 'CIRCUIT_BREAKER_FALLBACK'
  | 'OFFLINE_EMPTY'
  | (string & {});

export const FRESH_SOURCES: DataSource[] = ['SUPABASE_LIVE', 'MEMORY_CACHE'];
export const isStaleSource = (source?: DataSource | null) => !!source && !FRESH_SOURCES.includes(source);

export interface Boundaries {
  north?: string | null;
  south?: string | null;
  east?: string | null;
  west?: string | null;
}

export interface VerificationDimensions {
  status?: string | null;
  reviewed_at?: string | null;
  review_period?: string | null;
}

/** A listing as the API sends it. Numbers may arrive as strings. */
export interface ApiListing {
  id: string;
  slug?: string | null;
  property_title?: string | null;
  bank_name?: string | null;
  branch_name?: string | null;
  source_portal?: string | null;
  source_pdf_url?: string | null;
  bidding_portal_url?: string | null;
  asset_category?: string | null;
  possession_type?: string | null;
  area_sqft?: number | string | null;
  area_description?: string | null;
  survey_numbers?: unknown;
  patta_or_door_no?: string | null;
  boundaries?: unknown;
  village_or_locality?: string | null;
  taluk?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  /** Map pin set by staff while verifying; the API sends it only when valid. */
  latitude?: number | null;
  longitude?: number | null;
  reserve_price_inr?: number | string | null;
  previous_reserve_price_inr?: number | string | null;
  price_drop_percentage?: number | string | null;
  emd_amount_inr?: number | string | null;
  bid_increment_inr?: number | string | null;
  auction_date?: string | null;
  emd_last_date?: string | null;
  inspection_date_info?: string | null;
  last_source_confirmed_at?: string | null;
  created_at?: string | null;
  publication_status?: string | null;
  review_status?: string | null;
  verification_dimensions?: unknown;
  risk_disclosures?: unknown;
  images?: unknown;
  metadata?: Record<string, unknown> | null;
  // Flattened from raw_extracted_json by the API
  beds?: number | string | null;
  baths?: number | string | null;
  furnishing?: string | null;
  project_name?: string | null;
  built_up_area?: string | number | null;
  desc?: string | null;
  video_url?: string | null;
  [key: string]: unknown;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface AuctionListResponse {
  status: string;
  source?: DataSource;
  count?: number;
  data: ApiListing[];
  pagination?: Pagination;
  facets?: { districts?: string[]; banks?: string[] };
}

export interface AuctionDetailResponse {
  status: string;
  source?: DataSource;
  data: ApiListing;
}

export interface Stats {
  assets_listed: number | null;
  auctions_tracked: number | null;
  auctioned_asset_value: number | null;
  registered_buyers: number | null;
}

export interface StatsResponse {
  status: string;
  source?: DataSource;
  data: Partial<Stats>;
}

export type InquiryType =
  | 'GENERAL_GUIDANCE'
  | 'PHYSICAL_INSPECTION'
  | 'DOCUMENT_REVIEW'
  | 'LEGAL_COORDINATION'
  | 'AUCTION_GUIDANCE'
  | 'COMPLETE_ASSISTANCE';

export type LeadStatus = 'REQUEST_RECEIVED' | 'CONTACTED' | 'IN_PROGRESS' | 'CLOSED' | (string & {});

export interface CreateLeadBody {
  propertyId: string;
  propertyTitle?: string;
  customerName?: string;
  phone: string;
  email?: string;
  preferredContact: string;
  inquiryType: InquiryType;
  message?: string;
  agreementAccepted?: boolean;
  acceptedName?: string;
  /** The agreement version the customer read; the server refuses any other. */
  agreementVersion?: string;
}

export interface CreateLeadResponse {
  status: string;
  leadId: string;
  leadCode: string;
  agreementId?: string | null;
  leadStatus: LeadStatus;
}

export interface MyLead {
  id: string;
  leadCode: string;
  propertyId: string;
  propertyTitle?: string | null;
  inquiryType: InquiryType | string;
  status: LeadStatus;
  createdAt: string;
  /** The agreement version the customer accepted; null for requests made before versions were recorded. */
  agreementVersion?: string | null;
}

export type TypeBucket = 'residential' | 'commercial' | 'land' | 'industrial';
export type SortOption = 'deadline_asc' | 'price_asc' | 'price_desc' | 'newest';
export type DeadlineOption = '7d' | '14d' | '30d';

export interface AuctionFilters {
  q?: string;
  district?: string[];
  type?: TypeBucket[];
  bank?: string[];
  possession?: string;
  min_price?: number;
  max_price?: number;
  deadline?: DeadlineOption;
  sort?: SortOption;
}

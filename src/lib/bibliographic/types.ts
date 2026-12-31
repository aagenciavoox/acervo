/**
 * Core types for the multi-API bibliographic resolution layer:
 * 5 providers (Bookinfo, BrasilAPI [CBL + Mercado Editorial], Google Books, ISBNLab, Open Library),
 * per-field provenance, conflict preservation, cover candidates, and provider health/quota telemetry.
 */

export type BibliographicProviderId =
  | 'bookinfo'
  | 'brasilapi_cbl'
  | 'brasilapi_mercado_editorial'
  | 'google_books'
  | 'isbnlab'
  | 'open_library';

export type ProviderFamilyId =
  | 'bookinfo'
  | 'brasilapi'
  | 'google_books'
  | 'isbnlab'
  | 'open_library';

export type BibliographicFieldName =
  | 'title'
  | 'subtitle'
  | 'authors'
  | 'translators'
  | 'illustrators'
  | 'publisher'
  | 'imprint'
  | 'publicationYear'
  | 'editionNumber'
  | 'language'
  | 'pages'
  | 'format'
  | 'seriesName'
  | 'seriesVolume'
  | 'genres'
  | 'subjects'
  | 'synopsis'
  | 'coverUrl';

export const BIBLIOGRAPHIC_PROVIDER_LABELS: Record<BibliographicProviderId, string> = {
  bookinfo: 'Bookinfo Metadados',
  brasilapi_cbl: 'BrasilAPI (CBL)',
  brasilapi_mercado_editorial: 'BrasilAPI (Mercado Editorial)',
  google_books: 'Google Books',
  isbnlab: 'ISBNLab',
  open_library: 'Open Library',
};

export interface FieldProvenanceEntry {
  source: BibliographicProviderId;
  sourceLabel: string;
  fetchedAt: string;
}

export type FieldProvenanceMap = Partial<Record<BibliographicFieldName, FieldProvenanceEntry>>;

export interface CoverCandidate {
  url: string;
  source: BibliographicProviderId;
  sourceLabel: string;
  coverId?: string | number;
  sizeLabel?: 'S' | 'M' | 'L' | 'original';
  isExactEditionMatch: boolean;
  isEbook: boolean;
  isForeignMismatch: boolean;
  isBoxMismatch: boolean;
  validated: boolean;
  validationStatus?: 'valid' | 'rejected' | 'unverified';
  contentType?: string;
  contentLength?: number;
  rejectedReason?: string;
}

export interface ProviderBookCandidate {
  provider: BibliographicProviderId;
  providerLabel: string;
  fetchedAt: string;
  latencyMs: number;
  isbn13?: string | null;
  isbn10?: string | null;
  /** True when provider returned at least one ISBN matching the queried ISBN-13 or equivalent ISBN-10 */
  matchedIsbnExact: boolean;
  /** True when provider returned ISBNs, none of which match the queried ISBN */
  isbnMismatch: boolean;
  title?: string | null;
  subtitle?: string | null;
  authors: string[];
  translators: string[];
  illustrators: string[];
  publisher?: string | null;
  imprint?: string | null;
  publicationYear?: number | null;
  editionNumber?: string | null;
  language?: string | null;
  languageCode?: string | null;
  pages?: number | null;
  format?: 'impresso' | 'ebook' | 'audiolivro' | 'box' | 'outro' | null;
  bindingType?: 'brochura' | 'capa_dura' | 'espiral' | 'especial' | 'outro' | null;
  physicalFormatRaw?: string | null;
  seriesName?: string | null;
  seriesVolume?: number | null;
  genres: string[];
  subjects: string[];
  synopsis?: string | null;
  isEbook: boolean;
  isBoxSet: boolean;
  coverCandidates: CoverCandidate[];
}

export type ProviderCallStatus =
  | 'found'
  | 'not_found'
  | 'rate_limited'
  | 'service_unavailable'
  | 'disabled'
  | 'unconfigured'
  | 'rejected_mismatch';

export interface ProviderTrace {
  provider: BibliographicProviderId;
  providerLabel: string;
  status: ProviderCallStatus;
  httpStatus?: number;
  latencyMs: number;
  attempts: number;
  matchedIsbnExact: boolean;
  fieldsReturned: BibliographicFieldName[];
  error?: string;
  retryAfterMs?: number;
}

export interface FieldConflictAlternative {
  value: string;
  source: BibliographicProviderId;
  sourceLabel: string;
  note?: string;
}

export interface FieldConflict {
  field: BibliographicFieldName;
  fieldLabel: string;
  chosenValue: string;
  chosenSource: BibliographicProviderId;
  chosenSourceLabel: string;
  alternatives: FieldConflictAlternative[];
}

export interface MergedBibliographicRecord {
  isbn: string;
  isbn13: string | null;
  isbn10: string | null;
  isBrazilianIsbn: boolean;
  overallStatus: 'found' | 'not_found' | 'service_unavailable';
  fromCache: boolean;
  fetchedAt: string;
  // Individual fields (18 bibliographic data points)
  title: string;
  subtitle?: string;
  authors: string[];
  translators: string[];
  illustrators: string[];
  publisher: string;
  imprint?: string;
  publicationYear: number | null;
  editionNumber?: string;
  language: string;
  pages: number;
  format: 'impresso' | 'ebook' | 'audiolivro' | 'box' | 'outro';
  bindingType?: 'brochura' | 'capa_dura' | 'espiral' | 'especial' | 'outro';
  seriesName?: string;
  seriesVolume?: number | null;
  genres: string[];
  subjects: string[];
  synopsis?: string;
  coverUrl: string | null;
  // Provenance, conflicts, covers, and provider telemetry
  fieldProvenance: FieldProvenanceMap;
  conflicts: FieldConflict[];
  coverCandidates: CoverCandidate[];
  rejectedCoverCandidates: CoverCandidate[];
  providerTraces: ProviderTrace[];
  primarySource: BibliographicProviderId | null;
  error?: string;
}

export type ProviderHealthState =
  | 'healthy'
  | 'degraded'
  | 'rate_limited'
  | 'unavailable'
  | 'disabled'
  | 'unconfigured';

export interface ProviderQuotaInfo {
  requestsPerSecond: number;
  dailyLimit: number | null;
  usedToday: number;
  remainingToday: number | null;
  backoffUntil: string | null;
}

export interface ProviderStatusSummary {
  id: BibliographicProviderId;
  family: ProviderFamilyId;
  name: string;
  description: string;
  enabled: boolean;
  requiresCredentials: boolean;
  /** True only when credentials exist on server env (raw secret is NEVER exposed) */
  credentialsConfigured: boolean;
  /** Specific authorization gate for Bookinfo */
  accessConfirmed?: boolean;
  envVarHint: string;
  priorityBr: number;
  priorityIntl: number;
  health: ProviderHealthState;
  lastError?: string | null;
  lastCheckedAt?: string | null;
  totalCalls: number;
  successCalls: number;
  notFoundCalls: number;
  rateLimitedCalls: number;
  errorCalls: number;
  avgLatencyMs: number | null;
  quota: ProviderQuotaInfo;
}

export interface BibliographicRuntimeConfig {
  enabledByProvider: Record<BibliographicProviderId, boolean>;
  priorityOrderBr: BibliographicProviderId[];
  priorityOrderIntl: BibliographicProviderId[];
}

export const DEFAULT_PRIORITY_ORDER_BR: BibliographicProviderId[] = [
  'bookinfo',
  'brasilapi_cbl',
  'brasilapi_mercado_editorial',
  'google_books',
  'isbnlab',
  'open_library',
];

export const DEFAULT_PRIORITY_ORDER_INTL: BibliographicProviderId[] = [
  'google_books',
  'isbnlab',
  'open_library',
  'brasilapi_cbl',
  'brasilapi_mercado_editorial',
  'bookinfo',
];

export const DEFAULT_ENABLED_BY_PROVIDER: Record<BibliographicProviderId, boolean> = {
  bookinfo: false, // STRICTLY disabled until credentials + authorized access are confirmed on server
  brasilapi_cbl: true,
  brasilapi_mercado_editorial: true,
  google_books: true,
  isbnlab: true, // Active automatically once ISBNLAB_API_TOKEN is configured on server
  open_library: true,
};

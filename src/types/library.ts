export type ReadingStatus =
  | 'lido'
  | 'nao_lido'
  | 'lendo'
  | 'relendo'
  | 'pausado'
  | 'abandonado';

export type AcquisitionType = 'comprado' | 'recebido' | 'presente';

export type AuthorGender =
  | 'feminino'
  | 'masculino'
  | 'nao_binario'
  | 'coletivo'
  | 'desconhecido';

export type EthnicIdentity =
  | 'branca'
  | 'negra'
  | 'parda'
  | 'indigena'
  | 'amarela'
  | 'arabe_magrebina'
  | 'desconhecido';

export type Continent =
  | 'América do Sul'
  | 'América do Norte'
  | 'Europa'
  | 'África'
  | 'Ásia'
  | 'Oceania'
  | 'América Central'
  | 'Desconhecido';

export type SeriesStatus = 'em_andamento' | 'concluida';

export type ReviewStatus = 'nao_aplicavel' | 'pendente' | 'rascunho' | 'publicada';

export type ContentPotential = 'nenhum' | 'resenha' | 'video' | 'carrossel' | 'lista';

export type ViewId =
  | 'painel'
  | 'biblioteca'
  | 'estantes'
  | 'autores'
  | 'series'
  | 'leituras'
  | 'explorar'
  | 'estatisticas'
  | 'pendencias'
  | 'lixeira'
  | 'configuracoes'
  | 'perfil';

export type QuickActionId =
  | 'cadastrar'
  | 'barcode'
  | 'massa'
  | 'realocar'
  | 'sortear'
  | 'pesquisar';

export interface ArcoCategory {
  id: string;
  code: string; // e.g. "A1", "ARC-BR"
  name: string;
  description: string;
  color: string;
  matchGenres: string[];
  matchThemes: string[];
  matchContinents: Continent[];
  matchLanguages: string[];
}

export interface LegacyContentRecord {
  id: string;
  source: string;
  preservedAt: string;
  data: Record<string, unknown>;
}

export type EditionFormat =
  | 'impresso'
  | 'ebook'
  | 'audiolivro'
  | 'pocket'
  | 'especial'
  | 'outro';

export type BindingType =
  | 'brochura'
  | 'capa_dura'
  | 'espiral'
  | 'grampeado'
  | 'couro'
  | 'digital'
  | 'nao_informado';

export type CopyCondition =
  | 'novo'
  | 'otimo'
  | 'bom'
  | 'regular'
  | 'danificado'
  | 'restaurado';

export interface ExternalAuthorIds {
  viaf?: string;
  wikidata?: string;
  orcid?: string;
  openLibrary?: string;
  isni?: string;
  other?: string;
}

export interface Author {
  id: string;
  name: string;
  // Campos principais mantidos sincronizados para compatibilidade com análises e filtros
  gender: AuthorGender;
  ethnicIdentity: EthnicIdentity;
  nationality: string; // e.g. "Brasil", "Japão", "Desconhecido"
  continent: Continent;
  originalLanguage: string; // e.g. "Português", "Inglês", "Desconhecido"
  // Campos estruturados completos (v3)
  fullName?: string;
  pseudonyms?: string[];
  photoUrl?: string | null;
  bio?: string;
  birthDate?: string; // YYYY-MM-DD ou YYYY
  deathDate?: string; // YYYY-MM-DD ou YYYY
  nationalities?: string[];
  birthCountry?: string;
  writingLanguages?: string[];
  ethnicIdentities?: EthnicIdentity[];
  genderIdentities?: AuthorGender[];
  informationSources?: string[];
  externalIds?: ExternalAuthorIds;
  notes?: string;
}

export interface Series {
  id: string;
  name: string;
  totalPublishedVolumes: number;
  status: SeriesStatus;
  notes?: string;
}

export interface Shelf {
  id: string;
  bookcaseId: string;
  number: number; // 1..N within bookcase
  capacity: number; // max physical books
  label?: string;
}

export interface Bookcase {
  id: string;
  code: string; // "E01".."E10"
  name: string;
  room: string;
  shelves: Shelf[];
}

export interface Work {
  id: string;
  workKey: string;
  title: string;
  originalTitle?: string;
  authorIds: string[];
  originalPublicationYear: number | null;
  originalLanguage: string;
  synopsis?: string;
  genres: string[];
  subgenres: string[];
  seriesId?: string | null;
  seriesVolume?: number | null;
  literaryUniverse?: string;
  arcoCodes: string[];
  bibliographicClassifications: string[];
  personalTags: string[];
  narrativeRepresentations: string[];
  // Metadados preservados de compatibilidade
  contentPotential?: ContentPotential;
}

export interface Edition {
  id: string;
  workId: string;
  isbn10?: string;
  isbn13?: string;
  publisher: string;
  imprint?: string;
  publicationYear: number | null;
  editionNumber?: string;
  translators: string[];
  illustrators: string[];
  language: string;
  pages: number;
  format: EditionFormat;
  bindingType: BindingType;
  dimensions?: string; // ex.: "21 × 14 × 2 cm"
  coverUrl?: string | null;
  coverTone: string;
  hasCover: boolean;
  barcode?: string;
  /** Origem e data de preenchimento por campo bibliográfico (proveniência multi-API) */
  fieldProvenance?: Record<string, { source: string; sourceLabel: string; fetchedAt: string }>;
}

export interface Copy {
  id: string;
  editionId: string;
  bookcaseId?: string | null;
  shelfId?: string | null;
  shelfPosition?: number | null;
  spineThicknessMm?: number | null;
  condition: CopyCondition;
  acquisitionDate: string; // YYYY-MM-DD
  acquisitionType: AcquisitionType;
  pricePaid?: number | null;
  autographed: boolean;
  dedication?: string;
  loaned: boolean;
  loanedTo?: string;
  physicalNotes?: string;
  // Metadados operacionais preservados
  registeredAt: string;
  isPartnership: boolean;
  reviewStatus: ReviewStatus;
  reviewUrl?: string;
  forDeclutter: boolean;
  awaitingReview: boolean;
  deletedAt?: string | null;
}

export interface ReadingProgressEntry {
  date: string; // YYYY-MM-DD
  page: number;
  note?: string;
}

export interface ReadingRecord {
  id: string;
  workId: string;
  editionId: string;
  copyId?: string | null;
  status: ReadingStatus;
  startedAt?: string | null; // YYYY-MM-DD
  finishedAt?: string | null; // YYYY-MM-DD
  currentPage: number;
  progressHistory: ReadingProgressEntry[];
  rating?: number | null; // 1..5
  readingNumber: number; // 1 = primeira leitura, 2+ = releitura
  abandonmentReason?: string;
  notes?: string;
  personalExperience?: string;
  experienceTags: string[];
}

export interface SchemaBackupMeta {
  backupKey: string;
  fromVersion: number;
  toVersion: number;
  createdAt: string;
  booksCount: number;
  authorsCount: number;
}

export interface Book {
  id: string;
  workKey: string; // normalized key to group multiple physical copies of the same work
  // Referências para o modelo relacional v3 (quando sincronizado)
  workId?: string;
  editionId?: string;
  copyId?: string;
  readingRecordId?: string;
  title: string;
  subtitle?: string;
  authorIds: string[];
  isbn?: string;
  publisher: string;
  publicationYear: number | null;
  pages: number;
  pagesRead: number;
  genre: string; // "" means missing classification
  subgenre?: string;
  themes: string[];
  originalLanguage: string;
  seriesId?: string | null;
  seriesVolume?: number | null;
  status: ReadingStatus;
  rating?: number | null; // 1..5
  acquisitionType: AcquisitionType;
  acquisitionDate: string; // YYYY-MM-DD
  registeredAt: string; // ISO date string
  finishedAt?: string | null; // YYYY-MM-DD
  bookcaseId?: string | null;
  shelfId?: string | null;
  shelfPosition?: number | null;
  coverUrl?: string | null;
  coverTone: string; // hex color for cloth-bound fallback cover
  hasCover: boolean; // explicit flag to track missing covers cleanly
  isPartnership: boolean;
  reviewStatus: ReviewStatus;
  reviewUrl?: string;
  contentPotential: ContentPotential;
  forDeclutter: boolean; // destinado ao desapego
  awaitingReview: boolean; // cadastro aguardando revisão
  arcoCode?: string | null; // código experimental no sistema ARCO
  notes?: string;
}

export interface TrashedBookItem {
  book: Book;
  deletedAt: string;
}

export interface LibrarySettings {
  ownerName: string;
  ownerHandle: string;
  ownerBio?: string;
  theme: 'light' | 'dark';
  yearlyReadingGoal: number;
  defaultBookCapacityPerShelf: number;
  sidebarCollapsed?: boolean;
}

export interface LibraryState {
  version: number;
  revision: number;
  updatedAt: string;
  // Coleções normalizadas (v3)
  works: Work[];
  editions: Edition[];
  copies: Copy[];
  readingRecords: ReadingRecord[];
  // Projeção consolidada compatível com todas as telas e análises existentes
  books: Book[];
  authors: Author[];
  series: Series[];
  bookcases: Bookcase[];
  settings: LibrarySettings;
  arcoCategories?: ArcoCategory[];
  legacyContents?: LegacyContentRecord[];
  schemaBackups?: SchemaBackupMeta[];
  // Estado persistido local adicional (incluído em exportação/backup JSON)
  favorites?: unknown[];
  notifications?: unknown[];
  recentSearches?: unknown[];
  dashboardLayout?: {
    order: string[];
    visible: Record<string, boolean>;
  };
  intake?: {
    defaults: {
      bookcaseCode: string;
      shelfNumber: number;
      awaitingShelf?: boolean;
      status: ReadingStatus;
      keepDefaultsOnNext: boolean;
    };
    readerPaused: boolean;
    soundEnabled: boolean;
    bulkTab: 'lista' | 'varias_fotos' | 'foto_mais_um';
    listRawText: string;
    queue: unknown[];
    scanEvents: unknown[];
    manualSavedIds: string[];
    nextOrder: number;
  };
}

export interface LibraryFilterPreset {
  status?: ReadingStatus | 'todos';
  genre?: string;
  acquisitionType?: AcquisitionType | 'todos';
  bookcaseId?: string;
  shelfId?: string;
  authorId?: string;
  seriesId?: string;
  arcoCode?: string;
  flag?:
    | 'none'
    | 'sem_capa'
    | 'sem_classificacao'
    | 'sem_localizacao'
    | 'duplicados'
    | 'desapego'
    | 'revisao'
    | 'parceria'
    | 'resenha_pendente'
    | 'resenhado'
    | 'potencial_conteudo'
    | 'unicos'
    | 'em_series';
  query?: string;
}

export const READING_STATUS_LABELS: Record<ReadingStatus, string> = {
  lido: 'Lidos',
  nao_lido: 'Não lidos',
  lendo: 'Lendo',
  relendo: 'Relendo',
  pausado: 'Pausados',
  abandonado: 'Abandonados',
};

export const READING_STATUS_SINGULAR: Record<ReadingStatus, string> = {
  lido: 'Lido',
  nao_lido: 'Não lido',
  lendo: 'Lendo',
  relendo: 'Relendo',
  pausado: 'Pausado',
  abandonado: 'Abandonado',
};

export const READING_STATUS_COLORS: Record<ReadingStatus, string> = {
  lido: '#1e5641',
  nao_lido: '#94a3b8',
  lendo: '#2e5a88',
  relendo: '#5e4b8b',
  pausado: '#b47b1e',
  abandonado: '#8b2635',
};

export const ACQUISITION_LABELS: Record<AcquisitionType, string> = {
  comprado: 'Comprados',
  recebido: 'Recebidos',
  presente: 'Presentes',
};

export const ACQUISITION_SINGULAR: Record<AcquisitionType, string> = {
  comprado: 'Comprado',
  recebido: 'Recebido',
  presente: 'Presente',
};

export const GENDER_LABELS: Record<AuthorGender, string> = {
  feminino: 'Feminino',
  masculino: 'Masculino',
  nao_binario: 'Não binário',
  coletivo: 'Coletivo / Antologia',
  desconhecido: 'Não informado',
};

export const ETHNIC_LABELS: Record<EthnicIdentity, string> = {
  branca: 'Branca',
  negra: 'Negra',
  parda: 'Parda',
  indigena: 'Indígena',
  amarela: 'Amarela',
  arabe_magrebina: 'Árabe / Magrebina',
  desconhecido: 'Não informado',
};

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  nao_aplicavel: 'Não aplicável',
  pendente: 'Resenha pendente',
  rascunho: 'Em rascunho',
  publicada: 'Resenhado',
};

export const CONTENT_POTENTIAL_LABELS: Record<ContentPotential, string> = {
  nenhum: 'Nenhum',
  resenha: 'Resenha',
  video: 'Vídeo / Reels',
  carrossel: 'Carrossel',
  lista: 'Lista temática',
};

export const EDITION_FORMAT_LABELS: Record<EditionFormat, string> = {
  impresso: 'Impresso',
  ebook: 'E-book',
  audiolivro: 'Audiolivro',
  pocket: 'Pocket / Bolso',
  especial: 'Edição especial',
  outro: 'Outro',
};

export const BINDING_TYPE_LABELS: Record<BindingType, string> = {
  brochura: 'Brochura',
  capa_dura: 'Capa dura',
  espiral: 'Espiral',
  grampeado: 'Grampeado',
  couro: 'Couro / Luxo',
  digital: 'Digital',
  nao_informado: 'Não informado',
};

export const COPY_CONDITION_LABELS: Record<CopyCondition, string> = {
  novo: 'Novo',
  otimo: 'Ótimo',
  bom: 'Bom',
  regular: 'Regular',
  danificado: 'Danificado',
  restaurado: 'Restaurado',
};

import { ReadingStatus, READING_STATUS_SINGULAR } from '../types/library';
import { OFFICIAL_BOOKCASES_CONFIG } from './officialLocations';
import { classifyScanInput } from '../lib/locationCodes';
import type { ScanAudioKind } from '../lib/scanAudio';

export type IntakePreviewScreen = 'none' | 'manual' | 'leitor' | 'massa' | 'fila';
export type BulkInputTab = 'lista' | 'varias_fotos' | 'foto_mais_um';
export type PublicationKind = 'livro' | 'gibi' | 'revista' | 'outro';
export type QueueOrigin = 'manual' | 'leitor_usb' | 'lista' | 'varias_fotos' | 'foto_mais_um';
export type QueueFilter = 'todos' | 'prontos' | 'repetidos' | 'preencher' | 'erros';
export type DuplicateKind = 'na_fila' | 'na_biblioteca';
export type DuplicateResolution = 'pular' | 'outro_exemplar';
export type QueueItemStatus = 'pronto' | 'repetido' | 'preencher' | 'erro';
export type PhotoSlotStatus = 'lendo' | 'encontrado' | 'ilegivel' | 'repetido';

export interface IntakeShelf {
  id: string;
  number: number;
  code: string; // Ex.: "P01"
  capacity: number;
  theme: string;
}

export interface IntakeBookcase {
  id: string;
  code: string; // Ex.: "E01" .. "E10"
  name: string;
  room: string;
  shelves: IntakeShelf[];
}

export interface IntakeCatalogRecord {
  id: string;
  isbn: string; // Always string to preserve leading zeros
  title: string;
  issueNumber?: string;
  author: string;
  publisher: string;
  year: number | null;
  pages: number | null;
  locationCode: string; // Ex.: "E02-P03"
  coverUrl: string | null;
  coverTone: string;
  hasCover: boolean;
  inExistingLibrary: boolean;
  existingCopies: number;
  publicationKind: PublicationKind;
}

export interface IntakeSessionDefaults {
  bookcaseCode: string;
  shelfNumber: number;
  awaitingShelf?: boolean;
  status: ReadingStatus;
  keepDefaultsOnNext: boolean;
}

export type ScanEventKind =
  | 'estante'
  | 'prateleira'
  | 'livro_aceito'
  | 'livro_consulta'
  | 'livro_duplicado'
  | 'endereco_invalido'
  | 'ean_nao_bibliografico'
  | 'aguardando_prateleira'
  | 'erro';

export interface ScanEventEntry {
  id: string;
  kind: ScanEventKind;
  code: string;
  message: string;
  detail?: string;
  locationCode?: string;
  positionOnShelf?: number | null;
  createdAtLabel: string;
}

export interface AsyncLookupUpdate {
  title: string;
  subtitle?: string;
  authorName: string;
  translators?: string[];
  illustrators?: string[];
  publisher?: string;
  imprint?: string;
  publicationYear?: number | null;
  editionNumber?: string;
  language?: string;
  pages?: number;
  genre?: string;
  subjects?: string[];
  seriesName?: string;
  seriesVolume?: number | null;
  synopsis?: string;
  format?: 'impresso' | 'ebook' | 'audiolivro' | 'box' | 'outro';
  coverUrl?: string | null;
  source?: string;
  fieldProvenance?: Record<string, { source: string; sourceLabel: string; fetchedAt: string }>;
  conflicts?: Array<{
    field: string;
    fieldLabel: string;
    chosenValue: string;
    chosenSource: string;
    chosenSourceLabel: string;
    alternatives: Array<{ value: string; source: string; sourceLabel: string; note?: string }>;
  }>;
  coverCandidates?: Array<{
    url: string;
    source: string;
    sourceLabel: string;
    validated?: boolean;
    validationStatus?: 'valid' | 'rejected' | 'unverified';
  }>;
}

export interface ManualFormState {
  publicationKind: PublicationKind;
  isbn: string;
  title: string;
  issueNumber: string;
  author: string;
  coverMode: 'nenhuma' | 'cor' | 'arquivo' | 'exemplo';
  coverTone: string;
  coverUrl: string | null;
  coverFileName: string | null;
  bookcaseCode: string;
  shelfNumber: number;
  status: ReadingStatus;
  publisher: string;
  year: string;
  pages: string;
  language: string;
  notes: string;
  keepDefaultsOnNext: boolean;
}

export interface BulkListLine {
  id: string;
  lineNumber: number;
  raw: string;
  normalizedCode: string;
  status: 'reconhecido' | 'vazio' | 'incompleto' | 'duplicado_lista' | 'duplicado_biblioteca' | 'desconhecido';
  matchedTitle: string | null;
  matchedAuthor: string | null;
  duplicateOfLine: number | null;
  sentToQueue: boolean;
}

export interface PhotoBatchItem {
  id: string;
  order: number;
  fileName: string;
  previewUrl: string | null;
  status: PhotoSlotStatus;
  code: string; // preserved string with leading zeros
  title: string | null;
  author: string | null;
  sourceNote: string; // Explicitly marks simulated test codes
  isTestSample: boolean;
  locationCode: string;
  readingStatus: ReadingStatus;
  duplicateKind?: DuplicateKind;
  sentToQueue: boolean;
}

export interface IntakeQueueItem {
  id: string;
  order: number;
  origin: QueueOrigin;
  rawCode: string;
  code: string; // Normalized string preserving leading zeros; "" when no ISBN
  publicationKind: PublicationKind;
  title: string;
  subtitle?: string;
  issueNumber?: string;
  author: string;
  translators?: string[];
  illustrators?: string[];
  publisher?: string;
  imprint?: string;
  editionNumber?: string;
  year?: string;
  pages?: string;
  language?: string;
  genre?: string;
  subjects?: string[];
  seriesName?: string;
  seriesVolume?: number | null;
  synopsis?: string;
  format?: 'impresso' | 'ebook' | 'audiolivro' | 'box' | 'outro';
  notes?: string;
  coverUrl?: string | null;
  coverTone?: string;
  hasCover?: boolean;
  bookcaseCode: string;
  shelfNumber: number;
  locationCode: string; // Snapshot frozen at scan/entry time!
  positionOnShelf: number | null;
  readingStatus: ReadingStatus;
  status: QueueItemStatus;
  duplicateKind?: DuplicateKind;
  duplicateResolution: DuplicateResolution;
  duplicateRefTitle?: string;
  duplicateRefLocation?: string;
  errorReason?: string;
  createdAtLabel: string;
  isTestCode?: boolean;
  lookupStatus?: 'idle' | 'loading' | 'found' | 'not_found' | 'service_unavailable';
  lookupSource?: string;
  lookupError?: string;
  lookupAttempts?: number;
  fieldProvenance?: Record<string, { source: string; sourceLabel: string; fetchedAt: string }>;
  conflicts?: AsyncLookupUpdate['conflicts'];
  coverCandidates?: AsyncLookupUpdate['coverCandidates'];
  manuallyEditedFields?: Array<'title' | 'author' | 'publisher' | 'year' | 'pages' | 'coverUrl'>;
  simulationResult?: 'cadastrado' | 'outro_exemplar' | 'pulado_duplicado' | 'pendente_sem_ficha' | 'erro';
}

export interface QueueSimulationSummary {
  total: number;
  toRegisterNew: number;
  toRegisterExtraCopy: number;
  skippedDuplicates: number;
  pendingIncomplete: number;
  errors: number;
}

export interface IntakePreviewState {
  defaults: IntakeSessionDefaults;
  readerPaused: boolean;
  soundEnabled: boolean;
  bulkTab: BulkInputTab;
  listRawText: string;
  listLines: BulkListLine[];
  photoItems: PhotoBatchItem[];
  photoPlusOneCount: number;
  queue: IntakeQueueItem[];
  scanEvents: ScanEventEntry[];
  queueFilter: QueueFilter;
  manualSavedIds: string[];
  nextOrder: number;
}

export const PUBLICATION_KIND_LABELS: Record<PublicationKind, string> = {
  livro: 'Livro',
  gibi: 'Gibi / HQ',
  revista: 'Revista',
  outro: 'Outro',
};

export const QUEUE_ORIGIN_LABELS: Record<QueueOrigin, string> = {
  manual: 'Cadastro manual',
  leitor_usb: 'Leitor USB',
  lista: 'Lista de ISBNs',
  varias_fotos: 'Várias fotos',
  foto_mais_um: 'Foto +1',
};

export const QUEUE_FILTER_LABELS: Record<QueueFilter, string> = {
  todos: 'Todos',
  prontos: 'Prontos',
  repetidos: 'Repetidos',
  preencher: 'Preencher',
  erros: 'Erros',
};

export const COVER_TONE_PRESETS: Array<{ hex: string; label: string }> = [
  { hex: '#1e5641', label: 'Verde mata' },
  { hex: '#243447', label: 'Azul noite' },
  { hex: '#6b2f26', label: 'Vinho tijolo' },
  { hex: '#4a3b52', label: 'Ameixa' },
  { hex: '#7c5321', label: 'Ocre' },
  { hex: '#235963', label: 'Petróleo' },
];

export const EXAMPLE_COVER_PRESETS: Array<{ id: string; label: string; url: string; tone: string }> = [
  {
    id: 'ex-1',
    label: 'Cartas do Planalto',
    url: '/src/assets/images/prev_cover_cartas_planalto_1798594036865.jpg',
    tone: '#1e5641',
  },
  {
    id: 'ex-2',
    label: 'Águas Baixas',
    url: '/src/assets/images/prev_cover_aguas_baixas_1798594037401.jpg',
    tone: '#235963',
  },
  {
    id: 'ex-3',
    label: 'Jardim de Pedra',
    url: '/src/assets/images/prev_cover_jardim_pedra_1798594038151.jpg',
    tone: '#4a3b52',
  },
  {
    id: 'ex-4',
    label: 'Ponte da Névoa',
    url: '/src/assets/images/prev_cover_ponte_nevoa_1798594038602.jpg',
    tone: '#243447',
  },
];

export const INTAKE_BOOKCASES: IntakeBookcase[] = OFFICIAL_BOOKCASES_CONFIG.map((cfg) => ({
  id: cfg.id,
  code: cfg.code,
  name: cfg.name,
  room: cfg.room,
  shelves: cfg.shelves.map((sh) => ({
    id: `${cfg.id}-p${sh.number}`,
    number: sh.number,
    code: sh.code,
    capacity: sh.defaultCapacity,
    theme: sh.temaImpresso,
  })),
}));

/**
 * Isolated fictional preview catalog — completely separate from the real Acervo database.
 * Includes ISBNs with leading zeros to verify string fidelity in USB barcode scans.
 */
export const INTAKE_MOCK_CATALOG: IntakeCatalogRecord[] = [
  {
    id: 'mock-cat-1',
    isbn: '9788535902778',
    title: 'Cartas do Planalto',
    author: 'Helena Moura',
    publisher: 'Editora Varanda',
    year: 2023,
    pages: 264,
    locationCode: 'E02-P03',
    coverUrl: '/src/assets/images/prev_cover_cartas_planalto_1798594036865.jpg',
    coverTone: '#1e5641',
    hasCover: true,
    inExistingLibrary: true,
    existingCopies: 1,
    publicationKind: 'livro',
  },
  {
    id: 'mock-cat-2',
    isbn: '9786555871234',
    title: 'Águas Baixas',
    author: 'Rafael Duarte',
    publisher: 'Casa do Rio',
    year: 2024,
    pages: 312,
    locationCode: 'E03-P02',
    coverUrl: '/src/assets/images/prev_cover_aguas_baixas_1798594037401.jpg',
    coverTone: '#235963',
    hasCover: true,
    inExistingLibrary: false,
    existingCopies: 0,
    publicationKind: 'livro',
  },
  {
    id: 'mock-cat-3',
    isbn: '9788595081512',
    title: 'O Jardim de Pedra',
    author: 'Beatriz Linhares',
    publisher: 'Folha Norte',
    year: 2022,
    pages: 218,
    locationCode: 'E01-P04',
    coverUrl: '/src/assets/images/prev_cover_jardim_pedra_1798594038151.jpg',
    coverTone: '#4a3b52',
    hasCover: true,
    inExistingLibrary: false,
    existingCopies: 0,
    publicationKind: 'livro',
  },
  {
    id: 'mock-cat-4',
    isbn: '9788551009994',
    title: 'Observatório do Sul',
    author: 'Caio Medeiros',
    publisher: 'Meridiano',
    year: 2021,
    pages: 405,
    locationCode: 'E04-P05',
    coverUrl: '/src/assets/images/prev_cover_observatorio_sul_1798594038433.jpg',
    coverTone: '#7c5321',
    hasCover: true,
    inExistingLibrary: false,
    existingCopies: 0,
    publicationKind: 'livro',
  },
  {
    id: 'mock-cat-5',
    isbn: '9788542218886',
    title: 'A Ponte da Névoa',
    author: 'Lívia Nogueira',
    publisher: 'Estação Gráfica',
    year: 2025,
    pages: 288,
    locationCode: 'E05-P01',
    coverUrl: '/src/assets/images/prev_cover_ponte_nevoa_1798594038602.jpg',
    coverTone: '#243447',
    hasCover: true,
    inExistingLibrary: false,
    existingCopies: 0,
    publicationKind: 'livro',
  },
  {
    id: 'mock-cat-6',
    isbn: '0012345678905',
    title: 'Cadernos da Serra (ed. bolso)',
    author: 'Marta Alencar',
    publisher: 'Oficina de Papel',
    year: 2020,
    pages: 144,
    locationCode: 'E07-P02',
    coverUrl: null,
    coverTone: '#3c4d3e',
    hasCover: true,
    inExistingLibrary: false,
    existingCopies: 0,
    publicationKind: 'livro',
  },
  {
    id: 'mock-cat-7',
    isbn: '9788535914849',
    title: 'Crônicas da Oficina',
    author: 'Paulo Amaral',
    publisher: 'Tipografia Central',
    year: 2019,
    pages: 196,
    locationCode: 'E06-P03',
    coverUrl: null,
    coverTone: '#6b2f26',
    hasCover: true,
    inExistingLibrary: true,
    existingCopies: 1,
    publicationKind: 'livro',
  },
  {
    id: 'mock-cat-8',
    isbn: '',
    title: 'Almanaque da Vila',
    issueNumber: 'Nº 14',
    author: 'Estúdio Lápis',
    publisher: 'Selo Quadrinhos',
    year: 2024,
    pages: 64,
    locationCode: 'E10-P01',
    coverUrl: null,
    coverTone: '#7c5321',
    hasCover: true,
    inExistingLibrary: true,
    existingCopies: 1,
    publicationKind: 'gibi',
  },
];

export const TEST_LOCATION_LABELS: Array<{ code: string; label: string; note: string; isInvalid?: boolean }> = [
  { code: 'E01', label: 'E01', note: 'Só estante (aguarda prateleira)' },
  { code: 'E01-P01', label: 'E01-P01', note: 'Ficção científica' },
  { code: 'E01-P02', label: 'E01-P02', note: 'Trocar para P02' },
  { code: 'E02-P05', label: 'E02-P05', note: 'Espadas e fantasias' },
  { code: 'E07-P01', label: 'E07-P01', note: 'Clássicos e biografias' },
  { code: 'E10-P01', label: 'E10-P01', note: 'Gibis Turma da Mônica' },
  { code: 'E07-P06', label: 'E07-P06', note: 'Inexistente (teste erro)', isInvalid: true },
];

export const TEST_BARCODES_USB: Array<{ code: string; label: string; note: string }> = [
  { code: '9788576573135', label: '9788576573135', note: 'Duna · consulta real' },
  { code: '9788535914061', label: '9788535914061', note: 'Capitães da Areia' },
  { code: '0012345678905', label: '0012345678905', note: 'Zeros iniciais · conhecido' },
  { code: '9786555871234', label: '9786555871234', note: 'Novo · Águas Baixas' },
  { code: '9788535902778', label: '9788535902778', note: 'Já no acervo' },
  { code: '97885123', label: '97885123', note: 'Código incompleto' },
];

export const SAMPLE_BULK_LIST = `978-65-5587-123-4

978 85 9508 151 2
0012345678905
978-65-5587-123-4

978-85-123
978-85-359-0277-8`;

export const INITIAL_SHELF_BASE_COUNTS: Record<string, number> = {
  'E01-P01': 0,
  'E02-P03': 0,
  'E03-P02': 0,
  'E10-P01': 0,
};

export function formatLocationCode(bookcaseCode: string, shelfNumber: number): string {
  return `${bookcaseCode}-P${String(shelfNumber).padStart(2, '0')}`;
}

export function getBookcaseByCode(code: string): IntakeBookcase {
  return INTAKE_BOOKCASES.find((b) => b.code === code) ?? INTAKE_BOOKCASES[0];
}

export function getShelfTheme(bookcaseCode: string, shelfNumber: number): string {
  const bc = getBookcaseByCode(bookcaseCode);
  return bc.shelves.find((s) => s.number === shelfNumber)?.theme ?? bc.name;
}

export function normalizeBarcodePreservingZeros(raw: string): string {
  return raw.replace(/[\s-]+/g, '').trim();
}

export function isValidBarcodeFormat(normalized: string): boolean {
  if (!normalized) return false;
  if (/^\d{13}$/.test(normalized)) return true;
  if (/^\d{9}[\dXx]$/.test(normalized)) return true;
  return false;
}

export function normalizeTextKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function findCatalogRecordByCode(rawCode: string): IntakeCatalogRecord | null {
  const normalized = normalizeBarcodePreservingZeros(rawCode).toUpperCase();
  if (!normalized) return null;
  return (
    INTAKE_MOCK_CATALOG.find(
      (rec) => rec.isbn && normalizeBarcodePreservingZeros(rec.isbn).toUpperCase() === normalized
    ) ?? null
  );
}

export interface RealLibraryIsbnInfo {
  title: string;
  author?: string;
  locationCode: string;
  coverUrl?: string | null;
  coverTone?: string;
  hasCover?: boolean;
  publisher?: string;
  year?: string;
  pages?: string;
}

export interface RealLibraryBookSummary {
  id: string;
  isbn?: string;
  title: string;
  author: string;
  locationCode: string;
  coverUrl?: string | null;
  coverTone?: string;
  hasCover?: boolean;
}

export function findManualMatch(
  form: Pick<ManualFormState, 'isbn' | 'title' | 'issueNumber' | 'author'>,
  existingQueue: IntakeQueueItem[],
  realBooks?: RealLibraryBookSummary[]
): {
  title: string;
  issueNumber?: string;
  author: string;
  isbn: string;
  locationCode: string;
  source: 'biblioteca' | 'fila';
  duplicateKind: DuplicateKind;
  coverUrl?: string | null;
  coverTone?: string;
  hasCover?: boolean;
} | null {
  const normIsbn = normalizeBarcodePreservingZeros(form.isbn).toUpperCase();
  const useRealCatalog = Array.isArray(realBooks);

  if (normIsbn && isValidBarcodeFormat(normIsbn)) {
    if (useRealCatalog) {
      const inReal = realBooks.find(
        (b) => b.isbn && normalizeBarcodePreservingZeros(b.isbn).toUpperCase() === normIsbn
      );
      if (inReal) {
        return {
          title: inReal.title,
          author: inReal.author,
          isbn: inReal.isbn ?? normIsbn,
          locationCode: inReal.locationCode,
          source: 'biblioteca',
          duplicateKind: 'na_biblioteca',
          coverUrl: inReal.coverUrl,
          coverTone: inReal.coverTone,
          hasCover: inReal.hasCover,
        };
      }
    } else {
      const inCatalog = INTAKE_MOCK_CATALOG.find(
        (c) =>
          c.inExistingLibrary &&
          c.isbn &&
          normalizeBarcodePreservingZeros(c.isbn).toUpperCase() === normIsbn
      );
      if (inCatalog) {
        return {
          title: inCatalog.title,
          issueNumber: inCatalog.issueNumber,
          author: inCatalog.author,
          isbn: inCatalog.isbn,
          locationCode: inCatalog.locationCode,
          source: 'biblioteca',
          duplicateKind: 'na_biblioteca',
          coverUrl: inCatalog.coverUrl,
          coverTone: inCatalog.coverTone,
          hasCover: inCatalog.hasCover,
        };
      }
    }

    const inQueue = existingQueue.find(
      (q) => q.code && normalizeBarcodePreservingZeros(q.code).toUpperCase() === normIsbn
    );
    if (inQueue) {
      return {
        title: inQueue.title || 'Sem título',
        issueNumber: inQueue.issueNumber,
        author: inQueue.author,
        isbn: inQueue.code,
        locationCode: inQueue.locationCode,
        source: 'fila',
        duplicateKind: 'na_fila',
        coverUrl: inQueue.coverUrl,
        coverTone: inQueue.coverTone,
        hasCover: inQueue.hasCover,
      };
    }
  }

  const titleKey = normalizeTextKey(form.title);
  if (!titleKey) return null;
  const issueKey = normalizeTextKey(form.issueNumber);
  const authorKey = normalizeTextKey(form.author);

  if (useRealCatalog) {
    const matchInReal = realBooks.find((b) => {
      const sameTitle = normalizeTextKey(b.title) === titleKey;
      if (!sameTitle) return false;
      if (authorKey && b.author) {
        return normalizeTextKey(b.author) === authorKey;
      }
      return true;
    });

    if (matchInReal) {
      return {
        title: matchInReal.title,
        author: matchInReal.author,
        isbn: matchInReal.isbn ?? '',
        locationCode: matchInReal.locationCode,
        source: 'biblioteca',
        duplicateKind: 'na_biblioteca',
        coverUrl: matchInReal.coverUrl,
        coverTone: matchInReal.coverTone,
        hasCover: matchInReal.hasCover,
      };
    }
  } else {
    const matchInCatalog = INTAKE_MOCK_CATALOG.find((c) => {
      if (!c.inExistingLibrary) return false;
      const sameTitle = normalizeTextKey(c.title) === titleKey;
      if (!sameTitle) return false;
      if (issueKey || c.issueNumber) {
        return normalizeTextKey(c.issueNumber ?? '') === issueKey;
      }
      return true;
    });

    if (matchInCatalog) {
      return {
        title: matchInCatalog.title,
        issueNumber: matchInCatalog.issueNumber,
        author: matchInCatalog.author,
        isbn: matchInCatalog.isbn,
        locationCode: matchInCatalog.locationCode,
        source: 'biblioteca',
        duplicateKind: 'na_biblioteca',
        coverUrl: matchInCatalog.coverUrl,
        coverTone: matchInCatalog.coverTone,
        hasCover: matchInCatalog.hasCover,
      };
    }
  }

  const matchInQueue = existingQueue.find((q) => {
    const sameTitle = normalizeTextKey(q.title) === titleKey;
    if (!sameTitle) return false;
    if (issueKey || q.issueNumber) {
      return normalizeTextKey(q.issueNumber ?? '') === issueKey;
    }
    return true;
  });

  if (matchInQueue) {
    return {
      title: matchInQueue.title,
      issueNumber: matchInQueue.issueNumber,
      author: matchInQueue.author,
      isbn: matchInQueue.code,
      locationCode: matchInQueue.locationCode,
      source: 'fila',
      duplicateKind: 'na_fila',
      coverUrl: matchInQueue.coverUrl,
      coverTone: matchInQueue.coverTone,
      hasCover: matchInQueue.hasCover,
    };
  }

  return null;
}

export function createInitialManualForm(defaults: IntakeSessionDefaults): ManualFormState {
  return {
    publicationKind: 'livro',
    isbn: '',
    title: '',
    issueNumber: '',
    author: '',
    coverMode: 'cor',
    coverTone: '#1e5641',
    coverUrl: null,
    coverFileName: null,
    bookcaseCode: defaults.bookcaseCode,
    shelfNumber: defaults.shelfNumber,
    status: defaults.status,
    publisher: '',
    year: '',
    pages: '',
    language: 'Português',
    notes: '',
    keepDefaultsOnNext: defaults.keepDefaultsOnNext,
  };
}

/**
 * Resets all previous title fields for "Salvar e cadastrar outro".
 * Preserves location and status ONLY when keepDefaultsOnNext is enabled.
 */
export function resetManualFormForNext(
  previous: ManualFormState,
  fallbackDefaults: IntakeSessionDefaults
): ManualFormState {
  const bookcaseCode = previous.keepDefaultsOnNext
    ? previous.bookcaseCode
    : fallbackDefaults.bookcaseCode;
  const shelfNumber = previous.keepDefaultsOnNext
    ? previous.shelfNumber
    : fallbackDefaults.shelfNumber;
  const status = previous.keepDefaultsOnNext ? previous.status : 'nao_lido';

  return {
    publicationKind: previous.keepDefaultsOnNext ? previous.publicationKind : 'livro',
    isbn: '',
    title: '',
    issueNumber: '',
    author: '',
    coverMode: 'cor',
    coverTone: '#1e5641',
    coverUrl: null,
    coverFileName: null,
    bookcaseCode,
    shelfNumber,
    status,
    publisher: '',
    year: '',
    pages: '',
    language: 'Português',
    notes: '',
    keepDefaultsOnNext: previous.keepDefaultsOnNext,
  };
}

export function validateManualForm(form: ManualFormState): {
  valid: boolean;
  errors: { title?: string; issueNumber?: string; isbn?: string };
} {
  const errors: { title?: string; issueNumber?: string; isbn?: string } = {};
  const trimmedTitle = form.title.trim();
  const normalizedIsbn = normalizeBarcodePreservingZeros(form.isbn);

  if (!trimmedTitle) {
    errors.title = 'Informe o título da publicação.';
  }

  if (normalizedIsbn && !isValidBarcodeFormat(normalizedIsbn)) {
    errors.isbn = 'Use um ISBN de 10 ou 13 dígitos (ou deixe em branco para obras sem ISBN).';
  }

  const needsIssue =
    !normalizedIsbn &&
    (form.publicationKind === 'gibi' || form.publicationKind === 'revista');

  if (needsIssue && !form.issueNumber.trim()) {
    errors.issueNumber = 'Sem ISBN, informe o número ou edição (ex.: Nº 42).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createInitialIntakePreviewState(): IntakePreviewState {
  return {
    defaults: {
      bookcaseCode: 'E10',
      shelfNumber: 1,
      awaitingShelf: false,
      status: 'nao_lido',
      keepDefaultsOnNext: true,
    },
    readerPaused: false,
    soundEnabled: true,
    bulkTab: 'lista',
    listRawText: '',
    listLines: [],
    photoItems: [],
    photoPlusOneCount: 0,
    queue: [],
    scanEvents: [],
    queueFilter: 'todos',
    manualSavedIds: [],
    nextOrder: 1,
  };
}

export function getNextShelfPosition(
  queue: IntakeQueueItem[],
  bookcaseCode: string,
  shelfNumber: number,
  baseCountsOverride?: Record<string, number>
): number {
  const loc = formatLocationCode(bookcaseCode, shelfNumber);
  const base =
    baseCountsOverride !== undefined
      ? (baseCountsOverride[loc] ?? 0)
      : (INITIAL_SHELF_BASE_COUNTS[loc] ?? 0);
  // Count unique accepted, pending-fill, or extra-copy placements on this shelf
  const count = queue.filter(
    (item) =>
      item.locationCode === loc &&
      (item.status === 'pronto' ||
        item.status === 'preencher' ||
        (item.status === 'repetido' && item.duplicateResolution === 'outro_exemplar'))
  ).length;
  return base + count + 1;
}

export function classifyCodeForQueue(
  rawCode: string,
  existingQueue: IntakeQueueItem[],
  options?: {
    existingLibraryIsbns?: Map<string, RealLibraryIsbnInfo>;
    disableMockCatalog?: boolean;
  }
): {
  code: string;
  status: QueueItemStatus;
  duplicateKind?: DuplicateKind;
  duplicateRefTitle?: string;
  duplicateRefLocation?: string;
  title: string;
  author: string;
  publisher?: string;
  year?: string;
  pages?: string;
  coverUrl?: string | null;
  coverTone?: string;
  hasCover?: boolean;
  publicationKind: PublicationKind;
  errorReason?: string;
} {
  const code = normalizeBarcodePreservingZeros(rawCode);
  if (!code) {
    return {
      code: '',
      status: 'erro',
      title: '',
      author: '',
      publicationKind: 'livro',
      errorReason: 'Código vazio.',
    };
  }

  if (!isValidBarcodeFormat(code)) {
    return {
      code,
      status: 'erro',
      title: '',
      author: '',
      publicationKind: 'livro',
      errorReason: `Código incompleto ou inválido (${code.length} caractere${code.length === 1 ? '' : 's'}).`,
    };
  }

  const useMock = !(options?.disableMockCatalog || options?.existingLibraryIsbns);
  const catalogHit = useMock ? findCatalogRecordByCode(code) : null;
  const normUpper = code.toUpperCase();
  const realHit = options?.existingLibraryIsbns?.get(normUpper);

  const existingInQueue = existingQueue.find(
    (item) => item.code && normalizeBarcodePreservingZeros(item.code).toUpperCase() === normUpper
  );

  if (existingInQueue) {
    return {
      code,
      status: 'repetido',
      duplicateKind: 'na_fila',
      duplicateRefTitle: existingInQueue.title || realHit?.title || 'Item sem título',
      duplicateRefLocation: existingInQueue.locationCode,
      title: existingInQueue.title || realHit?.title || catalogHit?.title || '',
      author: existingInQueue.author || realHit?.author || catalogHit?.author || '',
      publisher: existingInQueue.publisher ?? realHit?.publisher ?? catalogHit?.publisher,
      year: existingInQueue.year ?? realHit?.year ?? (catalogHit?.year ? String(catalogHit.year) : undefined),
      pages: existingInQueue.pages ?? realHit?.pages ?? (catalogHit?.pages ? String(catalogHit.pages) : undefined),
      coverUrl: existingInQueue.coverUrl ?? realHit?.coverUrl ?? catalogHit?.coverUrl ?? null,
      coverTone: existingInQueue.coverTone ?? realHit?.coverTone ?? catalogHit?.coverTone ?? '#1e5641',
      hasCover: existingInQueue.hasCover ?? realHit?.hasCover ?? catalogHit?.hasCover ?? false,
      publicationKind: catalogHit?.publicationKind ?? existingInQueue.publicationKind ?? 'livro',
    };
  }

  if (realHit) {
    return {
      code,
      status: 'repetido',
      duplicateKind: 'na_biblioteca',
      duplicateRefTitle: realHit.title,
      duplicateRefLocation: realHit.locationCode,
      title: realHit.title,
      author: realHit.author ?? '',
      publisher: realHit.publisher,
      year: realHit.year,
      pages: realHit.pages,
      coverUrl: realHit.coverUrl ?? null,
      coverTone: realHit.coverTone ?? '#1e5641',
      hasCover: Boolean(realHit.hasCover ?? realHit.coverUrl),
      publicationKind: 'livro',
    };
  }

  if (catalogHit && catalogHit.inExistingLibrary) {
    return {
      code,
      status: 'repetido',
      duplicateKind: 'na_biblioteca',
      duplicateRefTitle: catalogHit.title,
      duplicateRefLocation: catalogHit.locationCode,
      title: catalogHit.title,
      author: catalogHit.author,
      publisher: catalogHit.publisher,
      year: catalogHit.year ? String(catalogHit.year) : undefined,
      pages: catalogHit?.pages ? String(catalogHit.pages) : undefined,
      coverUrl: catalogHit.coverUrl,
      coverTone: catalogHit.coverTone,
      hasCover: catalogHit.hasCover,
      publicationKind: catalogHit.publicationKind,
    };
  }

  if (catalogHit) {
    return {
      code,
      status: 'pronto',
      title: catalogHit.title,
      author: catalogHit.author,
      publisher: catalogHit.publisher,
      year: catalogHit.year ? String(catalogHit.year) : undefined,
      pages: catalogHit.pages ? String(catalogHit.pages) : undefined,
      coverUrl: catalogHit.coverUrl,
      coverTone: catalogHit.coverTone,
      hasCover: catalogHit.hasCover,
      publicationKind: catalogHit.publicationKind,
    };
  }

  return {
    code,
    status: 'preencher',
    title: '',
    author: '',
    coverUrl: null,
    coverTone: '#2c4a3e',
    hasCover: false,
    publicationKind: 'livro',
  };
}

function nowTimeLabel(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(
    now.getSeconds()
  ).padStart(2, '0')}`;
}

export interface SmartScanResult {
  state: IntakePreviewState;
  sound: ScanAudioKind;
  event: ScanEventEntry;
  /** Item inserido na fila que pode disparar consulta bibliográfica assíncrona */
  queuedItemForLookup: IntakeQueueItem | null;
}

export function processSmartScan(
  state: IntakePreviewState,
  rawCode: string,
  options?: {
    origin?: QueueOrigin;
    isTestCode?: boolean;
    baseCountsByLocation?: Record<string, number>;
    existingLibraryIsbns?: Map<string, RealLibraryIsbnInfo>;
    disableMockCatalog?: boolean;
  }
): SmartScanResult {
  const origin = options?.origin ?? 'leitor_usb';
  const isTestCode = Boolean(options?.isTestCode);
  const createdAtLabel = nowTimeLabel();
  const classification = classifyScanInput(rawCode);

  const pushEvent = (
    nextState: IntakePreviewState,
    event: Omit<ScanEventEntry, 'id' | 'createdAtLabel'>
  ): { state: IntakePreviewState; event: ScanEventEntry } => {
    const fullEvent: ScanEventEntry = {
      ...event,
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAtLabel,
    };
    return {
      state: {
        ...nextState,
        scanEvents: [fullEvent, ...nextState.scanEvents].slice(0, 40),
      },
      event: fullEvent,
    };
  };

  // 1) Etiqueta oficial de estante (ex.: E01) -> seleciona estante e aguarda prateleira
  if (classification.kind === 'estante') {
    const bc = getBookcaseByCode(classification.bookcaseCode);
    const updatedState: IntakePreviewState = {
      ...state,
      defaults: {
        ...state.defaults,
        bookcaseCode: bc.code,
        awaitingShelf: true,
      },
    };
    const { state: withEvent, event } = pushEvent(updatedState, {
      kind: 'estante',
      code: classification.code,
      message: `Estante ${classification.bookcaseCode} selecionada`,
      detail: `${classification.temaImpresso} · aguarde ler a prateleira`,
      locationCode: classification.code,
    });
    return { state: withEvent, sound: 'awaiting_shelf', event, queuedItemForLookup: null };
  }

  // 2) Etiqueta oficial de prateleira (ex.: E01-P01) -> troca direto, sem precisar ler a estante antes
  if (classification.kind === 'prateleira') {
    const nextPos = getNextShelfPosition(
      state.queue,
      classification.bookcaseCode,
      classification.shelfNumber,
      options?.baseCountsByLocation
    );
    const updatedState: IntakePreviewState = {
      ...state,
      defaults: {
        ...state.defaults,
        bookcaseCode: classification.bookcaseCode,
        shelfNumber: classification.shelfNumber,
        awaitingShelf: false,
      },
    };
    const { state: withEvent, event } = pushEvent(updatedState, {
      kind: 'prateleira',
      code: classification.code,
      message: `Endereço ativo: ${classification.code}`,
      detail: `${classification.temaImpresso} · próxima posição #${String(nextPos).padStart(2, '0')}`,
      locationCode: classification.code,
      positionOnShelf: nextPos,
    });
    return { state: withEvent, sound: 'location', event, queuedItemForLookup: null };
  }

  // 3) Endereço com formato de etiqueta, mas inexistente no JSON oficial de 81 códigos
  if (classification.kind === 'endereco_invalido') {
    const { state: withEvent, event } = pushEvent(state, {
      kind: 'endereco_invalido',
      code: classification.normalizedCode,
      message: `Etiqueta inválida: ${classification.normalizedCode}`,
      detail: classification.reason,
    });
    return { state: withEvent, sound: 'error', event, queuedItemForLookup: null };
  }

  // 3b) EAN/UPC de produto comercial não bibliográfico (789..., 977..., UPC-A, EAN-8) -> rejeitar antes de consultar livros
  if (classification.kind === 'ean_nao_bibliografico') {
    const { state: withEvent, event } = pushEvent(state, {
      kind: 'ean_nao_bibliografico',
      code: classification.code,
      message: `EAN não bibliográfico ignorado: ${classification.code}`,
      detail: classification.reason,
    });
    return { state: withEvent, sound: 'error', event, queuedItemForLookup: null };
  }

  // 4) Bloqueio: se leu apenas uma estante (ex.: E01), aguarda selecionar prateleira antes de cadastrar livros
  if (state.defaults.awaitingShelf && origin === 'leitor_usb') {
    const { state: withEvent, event } = pushEvent(state, {
      kind: 'aguardando_prateleira',
      code: rawCode.trim(),
      message: `Estante ${state.defaults.bookcaseCode} aguardando prateleira`,
      detail: `Passe uma etiqueta ${state.defaults.bookcaseCode}-P01... antes de escanear livros.`,
      locationCode: state.defaults.bookcaseCode,
    });
    return { state: withEvent, sound: 'error', event, queuedItemForLookup: null };
  }

  // 5) ISBN válido ou código inválido (nunca etiqueta de localização)
  const { bookcaseCode, shelfNumber, status: readingStatus } = state.defaults;
  const locationCode = formatLocationCode(bookcaseCode, shelfNumber);
  const classified = classifyCodeForQueue(rawCode, state.queue, {
    existingLibraryIsbns: options?.existingLibraryIsbns,
    disableMockCatalog: options?.disableMockCatalog ?? Boolean(options?.existingLibraryIsbns),
  });

  const finalStatus: QueueItemStatus = classified.status;
  const finalDuplicateKind = classified.duplicateKind;
  const finalDuplicateRefTitle = classified.duplicateRefTitle;
  const finalDuplicateRefLocation = classified.duplicateRefLocation;
  const finalTitle = classified.title;

  const positionOnShelf =
    finalStatus === 'erro'
      ? null
      : getNextShelfPosition(
          state.queue,
          bookcaseCode,
          shelfNumber,
          options?.baseCountsByLocation
        );

  const shouldLookupAsync =
    classification.kind === 'isbn' &&
    finalStatus === 'preencher';

  const newItem: IntakeQueueItem = {
    id: `q-${state.nextOrder}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    order: state.nextOrder,
    origin,
    rawCode,
    code: classified.code,
    publicationKind: classified.publicationKind,
    title: finalTitle,
    author: classified.author,
    publisher: classified.publisher,
    year: classified.year,
    pages: classified.pages,
    coverUrl: classified.coverUrl,
    coverTone: classified.coverTone,
    hasCover: classified.hasCover,
    bookcaseCode,
    shelfNumber,
    locationCode,
    positionOnShelf,
    readingStatus,
    status: finalStatus,
    duplicateKind: finalDuplicateKind,
    duplicateResolution: 'pular',
    duplicateRefTitle: finalDuplicateRefTitle,
    duplicateRefLocation: finalDuplicateRefLocation,
    errorReason: classified.errorReason,
    createdAtLabel,
    isTestCode,
    lookupStatus: shouldLookupAsync ? 'loading' : finalStatus === 'pronto' ? 'found' : 'idle',
  };

  const nextState: IntakePreviewState = {
    ...state,
    queue: [...state.queue, newItem],
    nextOrder: state.nextOrder + 1,
  };

  let sound: ScanAudioKind = 'success';
  let eventKind: ScanEventKind = 'livro_aceito';
  let message = `${newItem.title || newItem.code} registrado`;
  let detail = `${locationCode}${positionOnShelf ? ` · #${String(positionOnShelf).padStart(2, '0')}` : ''}`;

  if (finalStatus === 'erro') {
    sound = 'error';
    eventKind = 'erro';
    message = `Código inválido: ${newItem.code || rawCode.trim()}`;
    detail = newItem.errorReason ?? 'Verifique o código de barras.';
  } else if (finalStatus === 'repetido') {
    sound = 'duplicate';
    eventKind = 'livro_duplicado';
    message = `Duplicidade: ${finalTitle || newItem.code}`;
    detail =
      finalDuplicateKind === 'na_fila'
        ? `Já lido nesta sessão (${finalDuplicateRefLocation ?? locationCode})`
        : `Já no acervo (${finalDuplicateRefLocation ?? 'sem local'})`;
  } else if (shouldLookupAsync) {
    sound = 'success';
    eventKind = 'livro_consulta';
    message = `${newItem.code} na posição #${String(positionOnShelf ?? 0).padStart(2, '0')}`;
    detail = `${locationCode} · consultando ficha e capa...`;
  }

  const { state: withEvent, event } = pushEvent(nextState, {
    kind: eventKind,
    code: newItem.code || rawCode.trim(),
    message,
    detail,
    locationCode,
    positionOnShelf,
  });

  return {
    state: withEvent,
    sound,
    event,
    queuedItemForLookup: shouldLookupAsync ? newItem : null,
  };
}

/**
 * Intercala um livro sem ISBN diretamente na sessão ativa do leitor USB,
 * preservando a sequência física exata (#01, #02, #03...) na prateleira selecionada.
 */
export function appendManualBookToReaderQueue(
  state: IntakePreviewState,
  input: {
    title: string;
    author?: string;
    publicationKind?: PublicationKind;
    issueNumber?: string;
    notes?: string;
  },
  options?: {
    baseCountsByLocation?: Record<string, number>;
  }
): { state: IntakePreviewState; item: IntakeQueueItem | null; error?: string } {
  const cleanTitle = input.title.trim();
  if (!cleanTitle) {
    return { state, item: null, error: 'Informe o título do livro sem ISBN.' };
  }
  if (state.defaults.awaitingShelf) {
    return {
      state,
      item: null,
      error: `Selecione uma prateleira da estante ${state.defaults.bookcaseCode} antes de registrar o livro.`,
    };
  }

  const locationCode = formatLocationCode(state.defaults.bookcaseCode, state.defaults.shelfNumber);
  const positionOnShelf = getNextShelfPosition(
    state.queue,
    state.defaults.bookcaseCode,
    state.defaults.shelfNumber,
    options?.baseCountsByLocation
  );
  const createdAtLabel = nowTimeLabel();
  const cleanAuthor = (input.author ?? '').trim();

  const newItem: IntakeQueueItem = {
    id: `q-usb-noisbn-${state.nextOrder}-${Date.now()}`,
    order: state.nextOrder,
    origin: 'leitor_usb',
    rawCode: '',
    code: '',
    publicationKind: input.publicationKind ?? 'livro',
    title: cleanTitle,
    issueNumber: input.issueNumber?.trim() || undefined,
    author: cleanAuthor,
    notes: input.notes?.trim() || undefined,
    coverUrl: null,
    coverTone: '#1e5641',
    hasCover: false,
    bookcaseCode: state.defaults.bookcaseCode,
    shelfNumber: state.defaults.shelfNumber,
    locationCode,
    positionOnShelf,
    readingStatus: state.defaults.status,
    status: 'pronto',
    duplicateResolution: 'pular',
    createdAtLabel,
    isTestCode: false,
    lookupStatus: 'idle',
    manuallyEditedFields: ['title', ...(cleanAuthor ? (['author'] as const) : [])],
  };

  const event: ScanEventEntry = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'livro_aceito',
    code: 'SEM-ISBN',
    message: `${cleanTitle} registrado sem ISBN`,
    detail: `${locationCode} · #${String(positionOnShelf).padStart(2, '0')}`,
    locationCode,
    positionOnShelf,
    createdAtLabel,
  };

  return {
    state: {
      ...state,
      queue: [...state.queue, newItem],
      nextOrder: state.nextOrder + 1,
      scanEvents: [event, ...state.scanEvents].slice(0, 40),
    },
    item: newItem,
  };
}

/**
 * Atualiza os metadados bibliográficos de um item já enfileirado quando a consulta
 * assíncrona termina, SEM alterar sua ordem física, localização, posição na prateleira
 * nem sobrescrever dados já editados manualmente.
 */
export function applyAsyncLookupResult(
  state: IntakePreviewState,
  itemId: string,
  result: AsyncLookupUpdate | null,
  outcome?: {
    status?: 'found' | 'not_found' | 'service_unavailable';
    error?: string;
    attempts?: number;
  }
): IntakePreviewState {
  const exists = state.queue.some((item) => item.id === itemId);
  if (!exists) return state;

  return {
    ...state,
    queue: state.queue.map((item) => {
      if (item.id !== itemId) return item;
      const edited = new Set(item.manuallyEditedFields ?? []);
      const attempts = outcome?.attempts ?? (item.lookupAttempts ?? 0) + 1;

      if (!result) {
        const failureStatus =
          outcome?.status === 'service_unavailable' ? 'service_unavailable' : 'not_found';
        return {
          ...item,
          lookupStatus: failureStatus,
          lookupError: outcome?.error,
          lookupAttempts: attempts,
        };
      }

      const nextTitle =
        edited.has('title') && item.title.trim()
          ? item.title
          : item.title.trim() && edited.size > 0
            ? item.title
            : result.title || item.title;
      const nextAuthor =
        edited.has('author') && item.author.trim()
          ? item.author
          : result.authorName || item.author;
      const nextPublisher =
        edited.has('publisher') && item.publisher?.trim()
          ? item.publisher
          : result.publisher ?? item.publisher;
      const nextYear =
        edited.has('year') && item.year?.trim()
          ? item.year
          : result.publicationYear != null
            ? String(result.publicationYear)
            : item.year;
      const nextPages =
        edited.has('pages') && item.pages?.trim()
          ? item.pages
          : result.pages
            ? String(result.pages)
            : item.pages;
      const nextCoverUrl =
        edited.has('coverUrl') && item.coverUrl
          ? item.coverUrl
          : result.coverUrl ?? item.coverUrl ?? null;

      return {
        ...item,
        title: nextTitle,
        subtitle: result.subtitle ?? item.subtitle,
        author: nextAuthor,
        translators: result.translators?.length ? result.translators : item.translators,
        illustrators: result.illustrators?.length ? result.illustrators : item.illustrators,
        publisher: nextPublisher,
        imprint: result.imprint ?? item.imprint,
        editionNumber: result.editionNumber ?? item.editionNumber,
        year: nextYear,
        pages: nextPages,
        language: result.language ?? item.language,
        genre: result.genre ?? item.genre,
        subjects: result.subjects?.length ? result.subjects : item.subjects,
        seriesName: result.seriesName ?? item.seriesName,
        seriesVolume: result.seriesVolume ?? item.seriesVolume,
        synopsis: result.synopsis ?? item.synopsis,
        format: result.format ?? item.format,
        coverUrl: nextCoverUrl,
        hasCover: Boolean(nextCoverUrl || item.hasCover),
        status: item.status === 'preencher' && nextTitle.trim() ? 'pronto' : item.status,
        lookupStatus: 'found',
        lookupSource: result.source,
        lookupError: undefined,
        lookupAttempts: attempts,
        fieldProvenance: result.fieldProvenance ?? item.fieldProvenance,
        conflicts: result.conflicts ?? item.conflicts,
        coverCandidates: result.coverCandidates ?? item.coverCandidates,
      };
    }),
  };
}

/**
 * Marca itens com consulta falha (serviço indisponível) ou interrompida para reprocessamento em lote,
 * preservando ordem física, localização e campos editados manualmente.
 */
export function markQueueItemsForRetry(
  state: IntakePreviewState,
  itemIds?: string[]
): { state: IntakePreviewState; itemsToRetry: IntakeQueueItem[] } {
  const filterSet = itemIds ? new Set(itemIds) : null;
  const itemsToRetry: IntakeQueueItem[] = [];

  const nextQueue = state.queue.map((item) => {
    if (!item.code || item.status === 'erro') return item;
    if (filterSet && !filterSet.has(item.id)) return item;
    const isRetryable =
      filterSet !== null
        ? item.lookupStatus !== 'loading'
        : item.lookupStatus === 'service_unavailable' ||
          (item.lookupStatus === 'not_found' && Boolean(item.lookupError));
    if (!isRetryable) return item;
    const updated: IntakeQueueItem = {
      ...item,
      lookupStatus: 'loading',
      lookupError: undefined,
    };
    itemsToRetry.push(updated);
    return updated;
  });

  return {
    state: {
      ...state,
      queue: nextQueue,
    },
    itemsToRetry,
  };
}

export function appendScannedCode(
  state: IntakePreviewState,
  rawCode: string,
  origin: QueueOrigin = 'leitor_usb',
  isTestCode = false,
  options?: {
    baseCountsByLocation?: Record<string, number>;
    existingLibraryIsbns?: Map<string, RealLibraryIsbnInfo>;
    disableMockCatalog?: boolean;
  }
): IntakePreviewState {
  // Nunca cadastra uma etiqueta de localização como livro
  const smart = classifyScanInput(rawCode);
  if (
    smart.kind === 'estante' ||
    smart.kind === 'prateleira' ||
    smart.kind === 'endereco_invalido'
  ) {
    return processSmartScan(state, rawCode, { origin, isTestCode, ...options }).state;
  }

  const code = normalizeBarcodePreservingZeros(rawCode);
  if (!code) return state;

  const { bookcaseCode, shelfNumber, status: readingStatus } = state.defaults;
  const locationCode = formatLocationCode(bookcaseCode, shelfNumber);
  const classified = classifyCodeForQueue(rawCode, state.queue, {
    existingLibraryIsbns: options?.existingLibraryIsbns,
    disableMockCatalog: options?.disableMockCatalog ?? Boolean(options?.existingLibraryIsbns),
  });
  const positionOnShelf =
    classified.status === 'erro'
      ? null
      : getNextShelfPosition(state.queue, bookcaseCode, shelfNumber, options?.baseCountsByLocation);

  const shouldLookup =
    smart.kind === 'isbn' &&
    classified.status === 'preencher' &&
    Boolean(options?.disableMockCatalog || options?.existingLibraryIsbns);

  const newItem: IntakeQueueItem = {
    id: `q-${state.nextOrder}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    order: state.nextOrder,
    origin,
    rawCode,
    code: classified.code,
    publicationKind: classified.publicationKind,
    title: classified.title,
    author: classified.author,
    publisher: classified.publisher,
    year: classified.year,
    pages: classified.pages,
    coverUrl: classified.coverUrl,
    coverTone: classified.coverTone,
    hasCover: classified.hasCover,
    bookcaseCode,
    shelfNumber,
    locationCode,
    positionOnShelf,
    readingStatus,
    status: classified.status,
    duplicateKind: classified.duplicateKind,
    duplicateResolution: 'pular',
    duplicateRefTitle: classified.duplicateRefTitle,
    duplicateRefLocation: classified.duplicateRefLocation,
    errorReason: classified.errorReason,
    createdAtLabel: nowTimeLabel(),
    isTestCode,
    lookupStatus: shouldLookup ? 'loading' : classified.status === 'pronto' ? 'found' : 'idle',
  };

  return {
    ...state,
    queue: [...state.queue, newItem],
    nextOrder: state.nextOrder + 1,
  };
}

export function undoLastReaderItem(state: IntakePreviewState): IntakePreviewState {
  const lastIndex = [...state.queue]
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => item.origin === 'leitor_usb')
    .pop()?.idx;

  if (lastIndex === undefined) return state;
  const nextQueue = state.queue.filter((_, idx) => idx !== lastIndex);
  return {
    ...state,
    queue: nextQueue,
  };
}

export function parseBulkListLines(
  rawText: string,
  existingSentKeys?: Set<string>,
  realExistingIsbns?: Map<string, RealLibraryIsbnInfo>
): BulkListLine[] {
  const rawLines = rawText.split(/\r?\n/);
  const seenAt = new Map<string, number>();
  const useMock = !realExistingIsbns;

  return rawLines.map((raw, idx) => {
    const lineNumber = idx + 1;
    const normalized = normalizeBarcodePreservingZeros(raw);

    if (!normalized) {
      return {
        id: `bl-${lineNumber}`,
        lineNumber,
        raw,
        normalizedCode: '',
        status: 'vazio',
        matchedTitle: null,
        matchedAuthor: null,
        duplicateOfLine: null,
        sentToQueue: false,
      };
    }

    const valid = isValidBarcodeFormat(normalized);
    const key = normalized.toUpperCase();
    const sentToQueue = Boolean(existingSentKeys?.has(`${lineNumber}:${key}`));

    if (!valid) {
      return {
        id: `bl-${lineNumber}`,
        lineNumber,
        raw,
        normalizedCode: normalized,
        status: 'incompleto',
        matchedTitle: null,
        matchedAuthor: null,
        duplicateOfLine: null,
        sentToQueue,
      };
    }

    const realHit = realExistingIsbns?.get(key) ?? null;
    const catalogHit = useMock ? findCatalogRecordByCode(normalized) : null;
    const firstSeenLine = seenAt.get(key);
    if (firstSeenLine !== undefined) {
      return {
        id: `bl-${lineNumber}`,
        lineNumber,
        raw,
        normalizedCode: normalized,
        status: 'duplicado_lista',
        matchedTitle: realHit?.title ?? catalogHit?.title ?? null,
        matchedAuthor: realHit?.author ?? catalogHit?.author ?? null,
        duplicateOfLine: firstSeenLine,
        sentToQueue,
      };
    }

    seenAt.set(key, lineNumber);

    if (realHit) {
      return {
        id: `bl-${lineNumber}`,
        lineNumber,
        raw,
        normalizedCode: normalized,
        status: 'duplicado_biblioteca',
        matchedTitle: realHit.title,
        matchedAuthor: realHit.author ?? null,
        duplicateOfLine: null,
        sentToQueue,
      };
    }

    if (catalogHit && catalogHit.inExistingLibrary) {
      return {
        id: `bl-${lineNumber}`,
        lineNumber,
        raw,
        normalizedCode: normalized,
        status: 'duplicado_biblioteca',
        matchedTitle: catalogHit.title,
        matchedAuthor: catalogHit.author,
        duplicateOfLine: null,
        sentToQueue,
      };
    }

    if (catalogHit) {
      return {
        id: `bl-${lineNumber}`,
        lineNumber,
        raw,
        normalizedCode: normalized,
        status: 'reconhecido',
        matchedTitle: catalogHit.title,
        matchedAuthor: catalogHit.author,
        duplicateOfLine: null,
        sentToQueue,
      };
    }

    return {
      id: `bl-${lineNumber}`,
      lineNumber,
      raw,
      normalizedCode: normalized,
      status: 'desconhecido',
      matchedTitle: null,
      matchedAuthor: null,
      duplicateOfLine: null,
      sentToQueue,
    };
  });
}

/**
 * Edits a single line in place without reordering the list or touching any other line.
 */
export function updateBulkListLine(
  lines: BulkListLine[],
  lineId: string,
  newRawValue: string,
  realExistingIsbns?: Map<string, RealLibraryIsbnInfo>
): BulkListLine[] {
  const updatedRaw = lines.map((line) => (line.id === lineId ? newRawValue : line.raw)).join('\n');
  const reparsed = parseBulkListLines(updatedRaw, undefined, realExistingIsbns);
  return reparsed.map((item, idx) => ({
    ...item,
    id: lines[idx]?.id ?? item.id,
    sentToQueue: lines[idx]?.id === lineId ? false : Boolean(lines[idx]?.sentToQueue),
  }));
}

export function removeBulkListLine(
  lines: BulkListLine[],
  lineId: string,
  realExistingIsbns?: Map<string, RealLibraryIsbnInfo>
): BulkListLine[] {
  const remaining = lines.filter((line) => line.id !== lineId);
  const updatedRaw = remaining.map((line) => line.raw).join('\n');
  return parseBulkListLines(updatedRaw, undefined, realExistingIsbns).map((item, idx) => ({
    ...item,
    id: remaining[idx]?.id ?? item.id,
    sentToQueue: Boolean(remaining[idx]?.sentToQueue),
  }));
}

export function getBulkListSummary(lines: BulkListLine[]) {
  return {
    totalLines: lines.length,
    reconhecidos: lines.filter((l) => l.status === 'reconhecido').length,
    vazias: lines.filter((l) => l.status === 'vazio').length,
    incompletos: lines.filter((l) => l.status === 'incompleto').length,
    duplicatas: lines.filter(
      (l) => l.status === 'duplicado_lista' || l.status === 'duplicado_biblioteca'
    ).length,
    duplicatasLista: lines.filter((l) => l.status === 'duplicado_lista').length,
    duplicatasBiblioteca: lines.filter((l) => l.status === 'duplicado_biblioteca').length,
    desconhecidos: lines.filter((l) => l.status === 'desconhecido').length,
    enviaveis: lines.filter((l) => l.status !== 'vazio').length,
  };
}

export function sendBulkListToQueue(
  state: IntakePreviewState,
  options?: {
    baseCountsByLocation?: Record<string, number>;
    existingLibraryIsbns?: Map<string, RealLibraryIsbnInfo>;
    disableMockCatalog?: boolean;
  }
): IntakePreviewState {
  const nonEmpty = state.listLines.filter((line) => line.status !== 'vazio' && !line.sentToQueue);
  if (nonEmpty.length === 0) return state;

  let nextState = state;
  for (const line of nonEmpty) {
    nextState = appendScannedCode(nextState, line.raw, 'lista', false, options);
  }

  return {
    ...nextState,
    listLines: nextState.listLines.map((line) =>
      line.status !== 'vazio' ? { ...line, sentToQueue: true } : line
    ),
  };
}

export function createSamplePhotoBatch(defaults: IntakeSessionDefaults): PhotoBatchItem[] {
  const locationCode = formatLocationCode(defaults.bookcaseCode, defaults.shelfNumber);
  return [
    {
      id: `photo-sample-1-${Date.now()}`,
      order: 1,
      fileName: 'foto_01_aguas_baixas.jpg',
      previewUrl: '/src/assets/images/prev_cover_aguas_baixas_1798594037401.jpg',
      status: 'encontrado',
      code: '9786555871234',
      title: 'Águas Baixas',
      author: 'Rafael Duarte',
      sourceNote: 'Código de teste simulado',
      isTestSample: true,
      locationCode,
      readingStatus: defaults.status,
      sentToQueue: false,
    },
    {
      id: `photo-sample-2-${Date.now() + 1}`,
      order: 2,
      fileName: 'foto_02_reflexo_ilegivel.jpg',
      previewUrl: null,
      status: 'ilegivel',
      code: '',
      title: null,
      author: null,
      sourceNote: 'Reflexo na etiqueta (código de teste)',
      isTestSample: true,
      locationCode,
      readingStatus: defaults.status,
      sentToQueue: false,
    },
    {
      id: `photo-sample-3-${Date.now() + 2}`,
      order: 3,
      fileName: 'foto_03_jardim_pedra.jpg',
      previewUrl: '/src/assets/images/prev_cover_jardim_pedra_1798594038151.jpg',
      status: 'encontrado',
      code: '9788595081512',
      title: 'O Jardim de Pedra',
      author: 'Beatriz Linhares',
      sourceNote: 'Código de teste simulado',
      isTestSample: true,
      locationCode,
      readingStatus: defaults.status,
      sentToQueue: false,
    },
  ];
}

export function fixPhotoBatchItemCode(
  items: PhotoBatchItem[],
  itemId: string,
  rawCode: string,
  realExistingIsbns?: Map<string, RealLibraryIsbnInfo>
): PhotoBatchItem[] {
  const code = normalizeBarcodePreservingZeros(rawCode);
  const valid = isValidBarcodeFormat(code);
  const realHit = valid && realExistingIsbns ? realExistingIsbns.get(code.toUpperCase()) ?? null : null;
  const catalogHit = valid && !realExistingIsbns ? findCatalogRecordByCode(code) : null;

  return items.map((item) => {
    if (item.id !== itemId) return item;

    if (!valid) {
      return {
        ...item,
        code,
        status: 'ilegivel',
        title: null,
        author: null,
        duplicateKind: undefined,
        sourceNote: 'Código informado está incompleto ou inválido.',
      };
    }

    const dupInBatch = items.some(
      (other) =>
        other.id !== itemId &&
        other.code &&
        normalizeBarcodePreservingZeros(other.code).toUpperCase() === code.toUpperCase()
    );

    if (dupInBatch) {
      return {
        ...item,
        code,
        status: 'repetido',
        title: realHit?.title ?? catalogHit?.title ?? 'Código repetido no lote',
        author: realHit?.author ?? catalogHit?.author ?? null,
        duplicateKind: 'na_fila',
        sourceNote: 'Corrigido manualmente · repetido no lote',
      };
    }

    if (realHit) {
      return {
        ...item,
        code,
        status: 'repetido',
        title: realHit.title,
        author: realHit.author ?? null,
        duplicateKind: 'na_biblioteca',
        sourceNote: 'Corrigido manualmente · já existe na biblioteca',
      };
    }

    if (catalogHit?.inExistingLibrary) {
      return {
        ...item,
        code,
        status: 'repetido',
        title: catalogHit.title,
        author: catalogHit.author,
        duplicateKind: 'na_biblioteca',
        sourceNote: 'Corrigido manualmente · já existe na biblioteca',
      };
    }

    return {
      ...item,
      code,
      status: 'encontrado',
      title: catalogHit?.title ?? 'ISBN válido (consulta automática ao enviar para a fila)',
      author: catalogHit?.author ?? null,
      duplicateKind: undefined,
      sourceNote: 'Corrigido manualmente',
    };
  });
}

export function replacePhotoBatchItemFile(
  items: PhotoBatchItem[],
  itemId: string,
  fileName: string,
  previewUrl: string | null
): PhotoBatchItem[] {
  return items.map((item) =>
    item.id === itemId
      ? {
          ...item,
          fileName,
          previewUrl,
          status: item.code && isValidBarcodeFormat(item.code) ? item.status : 'ilegivel',
          sourceNote: 'Foto substituída localmente',
          isTestSample: false,
        }
      : item
  );
}

export function sendPhotosToQueue(
  state: IntakePreviewState,
  options?: {
    baseCountsByLocation?: Record<string, number>;
    existingLibraryIsbns?: Map<string, RealLibraryIsbnInfo>;
    disableMockCatalog?: boolean;
  }
): IntakePreviewState {
  const unsent = state.photoItems.filter((p) => !p.sentToQueue);
  if (unsent.length === 0) return state;

  let nextState = state;
  for (const photo of unsent) {
    if (photo.code) {
      nextState = appendScannedCode(
        nextState,
        photo.code,
        'varias_fotos',
        photo.isTestSample,
        options
      );
    } else {
      const locationCode = formatLocationCode(
        nextState.defaults.bookcaseCode,
        nextState.defaults.shelfNumber
      );
      const errItem: IntakeQueueItem = {
        id: `q-${nextState.nextOrder}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        order: nextState.nextOrder,
        origin: 'varias_fotos',
        rawCode: '',
        code: '',
        publicationKind: 'livro',
        title: '',
        author: '',
        bookcaseCode: nextState.defaults.bookcaseCode,
        shelfNumber: nextState.defaults.shelfNumber,
        locationCode,
        positionOnShelf: null,
        readingStatus: nextState.defaults.status,
        status: 'erro',
        duplicateResolution: 'pular',
        errorReason: `Imagem ilegível (${photo.fileName}).`,
        createdAtLabel: nowTimeLabel(),
        isTestCode: photo.isTestSample,
      };
      nextState = {
        ...nextState,
        queue: [...nextState.queue, errItem],
        nextOrder: nextState.nextOrder + 1,
      };
    }
  }

  return {
    ...nextState,
    photoItems: nextState.photoItems.map((p) => ({ ...p, sentToQueue: true })),
  };
}

/**
 * Exact 5-item acceptance scenario for the Queue & Duplicate Resolution screen.
 * 2 ready, 1 repeated (in library), 1 missing title (fill), 1 invalid (error).
 */
export function createFiveItemAcceptanceQueue(defaults: IntakeSessionDefaults): IntakeQueueItem[] {
  const loc = formatLocationCode(defaults.bookcaseCode, defaults.shelfNumber);
  const basePos = INITIAL_SHELF_BASE_COUNTS[loc] ?? 0;

  return [
    {
      id: 'acc-1',
      order: 1,
      origin: 'leitor_usb',
      rawCode: '9786555871234',
      code: '9786555871234',
      publicationKind: 'livro',
      title: 'Águas Baixas',
      author: 'Rafael Duarte',
      publisher: 'Casa do Rio',
      year: '2024',
      pages: '312',
      coverUrl: '/src/assets/images/prev_cover_aguas_baixas_1798594037401.jpg',
      coverTone: '#235963',
      hasCover: true,
      bookcaseCode: defaults.bookcaseCode,
      shelfNumber: defaults.shelfNumber,
      locationCode: loc,
      positionOnShelf: basePos + 1,
      readingStatus: defaults.status,
      status: 'pronto',
      duplicateResolution: 'pular',
      createdAtLabel: '14:02:11',
      isTestCode: true,
    },
    {
      id: 'acc-2',
      order: 2,
      origin: 'lista',
      rawCode: '0012345678905',
      code: '0012345678905',
      publicationKind: 'livro',
      title: 'Cadernos da Serra (ed. bolso)',
      author: 'Marta Alencar',
      publisher: 'Oficina de Papel',
      year: '2020',
      pages: '144',
      coverUrl: null,
      coverTone: '#3c4d3e',
      hasCover: true,
      bookcaseCode: defaults.bookcaseCode,
      shelfNumber: defaults.shelfNumber,
      locationCode: loc,
      positionOnShelf: basePos + 2,
      readingStatus: defaults.status,
      status: 'pronto',
      duplicateResolution: 'pular',
      createdAtLabel: '14:02:24',
      isTestCode: true,
    },
    {
      id: 'acc-3',
      order: 3,
      origin: 'leitor_usb',
      rawCode: '9788535902778',
      code: '9788535902778',
      publicationKind: 'livro',
      title: 'Cartas do Planalto',
      author: 'Helena Moura',
      publisher: 'Editora Varanda',
      year: '2023',
      pages: '264',
      coverUrl: '/src/assets/images/prev_cover_cartas_planalto_1798594036865.jpg',
      coverTone: '#1e5641',
      hasCover: true,
      bookcaseCode: defaults.bookcaseCode,
      shelfNumber: defaults.shelfNumber,
      locationCode: loc,
      positionOnShelf: basePos + 3,
      readingStatus: defaults.status,
      status: 'repetido',
      duplicateKind: 'na_biblioteca',
      duplicateResolution: 'pular',
      duplicateRefTitle: 'Cartas do Planalto',
      duplicateRefLocation: 'E02-P03',
      createdAtLabel: '14:02:38',
      isTestCode: true,
    },
    {
      id: 'acc-4',
      order: 4,
      origin: 'varias_fotos',
      rawCode: '9788575229996',
      code: '9788575229996',
      publicationKind: 'livro',
      title: '',
      author: '',
      coverUrl: null,
      coverTone: '#2c4a3e',
      hasCover: false,
      bookcaseCode: defaults.bookcaseCode,
      shelfNumber: defaults.shelfNumber,
      locationCode: loc,
      positionOnShelf: basePos + 4,
      readingStatus: defaults.status,
      status: 'preencher',
      duplicateResolution: 'pular',
      createdAtLabel: '14:02:51',
      isTestCode: true,
    },
    {
      id: 'acc-5',
      order: 5,
      origin: 'foto_mais_um',
      rawCode: '978-85-123',
      code: '97885123',
      publicationKind: 'livro',
      title: '',
      author: '',
      bookcaseCode: defaults.bookcaseCode,
      shelfNumber: defaults.shelfNumber,
      locationCode: loc,
      positionOnShelf: null,
      readingStatus: defaults.status,
      status: 'erro',
      duplicateResolution: 'pular',
      errorReason: 'Código incompleto (8 dígitos). Corrija para 10 ou 13 dígitos.',
      createdAtLabel: '14:03:05',
      isTestCode: true,
    },
  ];
}

export function getQueueCounts(queue: IntakeQueueItem[]) {
  return {
    todos: queue.length,
    prontos: queue.filter((i) => i.status === 'pronto').length,
    repetidos: queue.filter((i) => i.status === 'repetido').length,
    repetidosFila: queue.filter((i) => i.status === 'repetido' && i.duplicateKind === 'na_fila').length,
    repetidosBiblioteca: queue.filter(
      (i) => i.status === 'repetido' && i.duplicateKind === 'na_biblioteca'
    ).length,
    preencher: queue.filter((i) => i.status === 'preencher').length,
    erros: queue.filter((i) => i.status === 'erro').length,
  };
}

export function filterQueueItems(queue: IntakeQueueItem[], filter: QueueFilter): IntakeQueueItem[] {
  if (filter === 'todos') return queue;
  if (filter === 'prontos') return queue.filter((i) => i.status === 'pronto');
  if (filter === 'repetidos') return queue.filter((i) => i.status === 'repetido');
  if (filter === 'preencher') return queue.filter((i) => i.status === 'preencher');
  return queue.filter((i) => i.status === 'erro');
}

export function computeSimulationSummary(queue: IntakeQueueItem[]): QueueSimulationSummary {
  return {
    total: queue.length,
    toRegisterNew: queue.filter((i) => i.status === 'pronto').length,
    toRegisterExtraCopy: queue.filter(
      (i) => i.status === 'repetido' && i.duplicateResolution === 'outro_exemplar'
    ).length,
    skippedDuplicates: queue.filter(
      (i) => i.status === 'repetido' && i.duplicateResolution === 'pular'
    ).length,
    pendingIncomplete: queue.filter((i) => i.status === 'preencher').length,
    errors: queue.filter((i) => i.status === 'erro').length,
  };
}

export function resolveSimulationOutcome(
  item: IntakeQueueItem
): NonNullable<IntakeQueueItem['simulationResult']> {
  if (item.status === 'pronto') return 'cadastrado';
  if (item.status === 'repetido') {
    return item.duplicateResolution === 'outro_exemplar' ? 'outro_exemplar' : 'pulado_duplicado';
  }
  if (item.status === 'preencher') return 'pendente_sem_ficha';
  return 'erro';
}

export function getStatusLabel(status: ReadingStatus): string {
  return READING_STATUS_SINGULAR[status];
}

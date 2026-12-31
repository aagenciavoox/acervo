import type { Book, ReadingStatus } from '../types/library';

export type SeriesEditorialStatus =
  | 'em_publicacao'
  | 'concluida'
  | 'hiato'
  | 'cancelada'
  | 'desconhecida';

export type VolumeKind =
  | 'principal'
  | 'conto'
  | 'extra'
  | 'prequela'
  | 'fracionario';

export type VolumeOwnership = 'na_estante' | 'ausente' | 'emprestado_de_terceiro';

export type SeriesCatalogTab = 'series' | 'universos';

export type SeriesCatalogFilter =
  | 'todas'
  | 'colecao_completa'
  | 'faltam_volumes'
  | 'em_publicacao'
  | 'nao_iniciada'
  | 'leitura_em_andamento'
  | 'leitura_concluida';

export type UniverseViewMode = 'por_serie' | 'publicacao' | 'personalizada';

export type SeriesPreviewRoute =
  | { kind: 'catalogo' }
  | { kind: 'serie'; seriesId: string }
  | { kind: 'universo'; universeId: string; returnToSeriesId?: string }
  | {
      kind: 'formulario';
      initialEntityType: 'serie' | 'universo';
      editingSeriesId?: string;
      editingUniverseId?: string;
      preselectedUniverseId?: string;
      focusVolumeSection?: boolean;
      returnTo:
        | { kind: 'catalogo' }
        | { kind: 'serie'; seriesId: string }
        | { kind: 'universo'; universeId: string }
        | { kind: 'ficha_livro'; workId: string };
    };

export interface PreviewCatalogWork {
  id: string;
  title: string;
  author: string;
  publicationYear: number;
  pages: number;
  editionLabel: string | null;
  shelfLocation: string | null;
  ownership: VolumeOwnership;
  readingStatus: ReadingStatus;
  readViaLoan?: boolean;
  coverTone: string;
  hasCover: boolean;
  shortNote?: string;
}

export interface SeriesVolumeEntry {
  id: string;
  /** References an existing PreviewCatalogWork.id when linked, or null for known missing volumes */
  workId: string | null;
  /** Title shown when workId is null (e.g., known missing unpublished/unowned slot) */
  placeholderTitle?: string;
  /** Display numbering in Brazilian format, e.g. "1", "1,5", "2", "0" */
  numberLabel: string;
  /** Sortable numeric position */
  sortOrder: number;
  kind: VolumeKind;
  /** Optional volume excluded from principal published denominator by default */
  isOptional: boolean;
  /** Override ownership/read state for simulated missing or loan volumes */
  ownership: VolumeOwnership;
  readingStatus: ReadingStatus;
  readViaLoan?: boolean;
  publicationYear?: number;
  editionLabel?: string | null;
  note?: string;
}

export interface PreviewSeries {
  id: string;
  name: string;
  author: string;
  universeId: string | null;
  editorialStatus: SeriesEditorialStatus;
  /** When false, totals are unknown and percentages must NOT be computed or shown */
  totalKnown: boolean;
  /** Principal volumes already published (null when totalKnown is false) */
  totalPublishedPrincipal: number | null;
  description: string;
  volumes: SeriesVolumeEntry[];
}

export interface UniverseWorkRef {
  workId: string;
  role: 'romance_independente' | 'texto_curto';
  note?: string;
}

export interface ReadingPathStep {
  id: string;
  workId: string;
  /** Optional branch attached to a previous step rather than the main spine */
  isBranch?: boolean;
  branchLabel?: string;
  comment?: string;
  hasSpoiler?: boolean;
}

export interface ReadingPath {
  id: string;
  name: string;
  description: string;
  steps: ReadingPathStep[];
}

export interface PreviewUniverse {
  id: string;
  name: string;
  author: string;
  description: string;
  seriesIds: string[];
  standaloneWorks: UniverseWorkRef[];
  readingPaths: ReadingPath[];
  activePathId: string;
}

export interface BookDraftState {
  workId: string;
  title: string;
  editionNote: string;
  shelfLocation: string;
  readingStatus: ReadingStatus;
  personalNote: string;
  linkedSeriesLabel?: string;
}

export interface SeriesProvisionalReturn {
  kind: 'ficha_livro';
  workId: string;
  fromRoute: SeriesPreviewRoute;
  contextLabel: string;
  activePathId?: string;
  universeViewMode?: UniverseViewMode;
  editingDraft?: boolean;
}

export interface SeriesPreviewState {
  showLegacyMode: boolean;
  catalogTab: SeriesCatalogTab;
  catalogFilter: SeriesCatalogFilter;
  catalogSearch: string;
  includeOptionalInDetail: boolean;
  universeViewMode: UniverseViewMode;
  revealAllSpoilers: boolean;
  revealedStepIds: string[];
  route: SeriesPreviewRoute;
  provisional: SeriesProvisionalReturn | null;
  bookDrafts: Record<string, BookDraftState>;
  works: PreviewCatalogWork[];
  seriesList: PreviewSeries[];
  universes: PreviewUniverse[];
  lastActionNotice: string | null;
}

export interface SeriesComputedSummary {
  series: PreviewSeries;
  editorialLabel: string;
  /** Main published denominator when known; null if unknown */
  knownPrincipalTotal: number | null;
  /** Number of principal volumes physically on the shelf */
  ownedPrincipalCount: number;
  /** Number of principal volumes read (including via loan) */
  readPrincipalCount: number;
  /** Number of principal volumes read via loan while absent from shelf */
  readByLoanAbsentCount: number;
  /** Number of principal volumes absent from shelf (owned !== 'na_estante') */
  missingPrincipalCount: number;
  /** Optional/extra/conto/prequela/fracionario counts */
  optionalTotalCount: number;
  optionalOwnedCount: number;
  optionalReadCount: number;
  /** Combined totals when user opts to inspect complementaries */
  combinedTotalCount: number | null;
  combinedOwnedCount: number;
  combinedReadCount: number;
  /** Null when totalKnown is false so UI omits percentage */
  ownedPercent: number | null;
  readPercent: number | null;
  isCollectionComplete: boolean;
  hasMissingVolumes: boolean;
  isOngoing: boolean;
  readingState: 'nao_iniciada' | 'em_andamento' | 'concluida';
  nextVolumeLabel: string;
  nextVolumeWorkId: string | null;
  totalNote: string;
  optionalExclusionExplanation: string;
}

export interface DuplicateNumberWarning {
  numberLabel: string;
  entryIndices: number[];
  labels: string[];
}

export const EDITORIAL_STATUS_LABELS: Record<SeriesEditorialStatus, string> = {
  em_publicacao: 'Em publicação',
  concluida: 'Concluída',
  hiato: 'Em hiato',
  cancelada: 'Cancelada',
  desconhecida: 'Situação desconhecida',
};

export const VOLUME_KIND_LABELS: Record<VolumeKind, string> = {
  principal: 'Principal',
  conto: 'Conto',
  extra: 'Extra',
  prequela: 'Prequela',
  fracionario: 'Fracionário',
};

export const OWNERSHIP_LABELS: Record<VolumeOwnership, string> = {
  na_estante: 'Na estante',
  ausente: 'Ausente da estante',
  emprestado_de_terceiro: 'Por empréstimo (não está na estante)',
};

export const CATALOG_FILTER_OPTIONS: Array<{
  id: SeriesCatalogFilter;
  label: string;
}> = [
  { id: 'todas', label: 'Todas' },
  { id: 'colecao_completa', label: 'Coleção completa' },
  { id: 'faltam_volumes', label: 'Faltam volumes' },
  { id: 'em_publicacao', label: 'Em publicação' },
  { id: 'nao_iniciada', label: 'Não iniciada' },
  { id: 'leitura_em_andamento', label: 'Leitura em andamento' },
  { id: 'leitura_concluida', label: 'Leitura concluída' },
];

export function parseVolumeNumber(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  const match = normalized.match(/-?\d+(\.\d+)?/);
  if (!match) return 9999;
  const parsed = Number.parseFloat(match[0]);
  return Number.isFinite(parsed) ? parsed : 9999;
}

export function formatVolumeNumberPt(raw: string): string {
  return raw.trim().replace('.', ',');
}

export function isVolumeOwned(entry: { ownership: VolumeOwnership }): boolean {
  return entry.ownership === 'na_estante';
}

export function isVolumeRead(entry: { readingStatus: ReadingStatus }): boolean {
  return entry.readingStatus === 'lido';
}

export function isMainSeriesVolume(entry: Pick<SeriesVolumeEntry, 'kind' | 'isOptional'>): boolean {
  return entry.kind === 'principal' && !entry.isOptional;
}

export function computeSeriesSummary(
  series: PreviewSeries,
  worksById: Map<string, PreviewCatalogWork>
): SeriesComputedSummary {
  const sortedVolumes = [...series.volumes].sort((a, b) => a.sortOrder - b.sortOrder);
  const principalEntries = sortedVolumes.filter(isMainSeriesVolume);
  const optionalEntries = sortedVolumes.filter((v) => !isMainSeriesVolume(v));

  const ownedPrincipalCount = principalEntries.filter(isVolumeOwned).length;
  const readPrincipalCount = principalEntries.filter(isVolumeRead).length;
  const readByLoanAbsentCount = principalEntries.filter(
    (v) => !isVolumeOwned(v) && isVolumeRead(v) && (v.readViaLoan || v.ownership === 'emprestado_de_terceiro')
  ).length;

  const knownPrincipalTotal =
    series.totalKnown && typeof series.totalPublishedPrincipal === 'number'
      ? Math.max(0, series.totalPublishedPrincipal)
      : null;

  const listedMissingPrincipal = principalEntries.filter((v) => !isVolumeOwned(v)).length;
  const unlistedGap =
    knownPrincipalTotal !== null
      ? Math.max(0, knownPrincipalTotal - principalEntries.length)
      : 0;
  const missingPrincipalCount = listedMissingPrincipal + unlistedGap;

  const optionalTotalCount = optionalEntries.length;
  const optionalOwnedCount = optionalEntries.filter(isVolumeOwned).length;
  const optionalReadCount = optionalEntries.filter(isVolumeRead).length;

  const combinedTotalCount =
    knownPrincipalTotal !== null ? knownPrincipalTotal + optionalTotalCount : null;
  const combinedOwnedCount = ownedPrincipalCount + optionalOwnedCount;
  const combinedReadCount = readPrincipalCount + optionalReadCount;

  const ownedPercent =
    knownPrincipalTotal !== null && knownPrincipalTotal > 0
      ? Math.min(100, Math.round((ownedPrincipalCount / knownPrincipalTotal) * 100))
      : null;
  const readPercent =
    knownPrincipalTotal !== null && knownPrincipalTotal > 0
      ? Math.min(100, Math.round((readPrincipalCount / knownPrincipalTotal) * 100))
      : null;

  const isCollectionComplete =
    knownPrincipalTotal !== null &&
    knownPrincipalTotal > 0 &&
    ownedPrincipalCount >= knownPrincipalTotal;

  const hasMissingVolumes =
    knownPrincipalTotal !== null
      ? ownedPrincipalCount < knownPrincipalTotal
      : listedMissingPrincipal > 0;

  const isOngoing = series.editorialStatus === 'em_publicacao';

  let readingState: SeriesComputedSummary['readingState'] = 'nao_iniciada';
  if (knownPrincipalTotal !== null && knownPrincipalTotal > 0 && readPrincipalCount >= knownPrincipalTotal) {
    readingState = 'concluida';
  } else if (
    readPrincipalCount > 0 ||
    optionalReadCount > 0 ||
    sortedVolumes.some((v) => v.readingStatus === 'lendo' || v.readingStatus === 'relendo' || v.readingStatus === 'pausado')
  ) {
    readingState = 'em_andamento';
  }

  // Next unread principal volume first, then optional unread if all principal read
  const nextUnreadPrincipal = principalEntries.find((v) => !isVolumeRead(v));
  const nextUnreadOptional = optionalEntries.find((v) => !isVolumeRead(v));
  let nextVolumeLabel = 'Todos os volumes lidos';
  let nextVolumeWorkId: string | null = null;

  if (nextUnreadPrincipal) {
    const work = nextUnreadPrincipal.workId ? worksById.get(nextUnreadPrincipal.workId) : undefined;
    const title = work?.title ?? nextUnreadPrincipal.placeholderTitle ?? `Volume ${nextUnreadPrincipal.numberLabel}`;
    const absenceTag = !isVolumeOwned(nextUnreadPrincipal) ? ' (ausente)' : '';
    nextVolumeLabel = `Vol. ${nextUnreadPrincipal.numberLabel} — ${title}${absenceTag}`;
    nextVolumeWorkId = nextUnreadPrincipal.workId;
  } else if (unlistedGap > 0) {
    nextVolumeLabel = `Volume seguinte não cadastrado`;
  } else if (nextUnreadOptional) {
    const work = nextUnreadOptional.workId ? worksById.get(nextUnreadOptional.workId) : undefined;
    const title = work?.title ?? nextUnreadOptional.placeholderTitle ?? `Extra ${nextUnreadOptional.numberLabel}`;
    nextVolumeLabel = `${VOLUME_KIND_LABELS[nextUnreadOptional.kind]} ${nextUnreadOptional.numberLabel} — ${title} (opcional)`;
    nextVolumeWorkId = nextUnreadOptional.workId;
  } else if (isOngoing) {
    nextVolumeLabel = 'Aguardando próximo volume publicado';
  }

  let totalNote = 'Total de volumes principais concluído.';
  if (!series.totalKnown || knownPrincipalTotal === null) {
    totalNote = 'Total desconhecido — exibindo apenas quantidades, sem percentual.';
  } else if (isOngoing) {
    totalNote = `Total considera apenas volumes já publicados (${knownPrincipalTotal} principais).`;
  } else if (series.editorialStatus === 'hiato') {
    totalNote = `Série em hiato — total considera apenas ${knownPrincipalTotal} volumes já publicados.`;
  } else if (series.editorialStatus === 'cancelada') {
    totalNote = `Série cancelada — total considera ${knownPrincipalTotal} volumes lançados.`;
  } else {
    totalNote = `Total editorial de ${knownPrincipalTotal} volumes principais publicados.`;
  }

  let optionalExclusionExplanation =
    'Apenas volumes principais obrigatórios entram no denominador oficial da série.';
  if (optionalTotalCount > 0) {
    const kindsLabel = Array.from(
      new Set(optionalEntries.map((v) => VOLUME_KIND_LABELS[v.kind].toLowerCase()))
    ).join(', ');
    optionalExclusionExplanation = `${optionalTotalCount} volume(ns) complementar(es) (${kindsLabel}) não entra(m) no total principal para não distorcer a conclusão da série; você pode exibi-los na contagem combinada abaixo.`;
  }

  return {
    series,
    editorialLabel: EDITORIAL_STATUS_LABELS[series.editorialStatus],
    knownPrincipalTotal,
    ownedPrincipalCount,
    readPrincipalCount,
    readByLoanAbsentCount,
    missingPrincipalCount,
    optionalTotalCount,
    optionalOwnedCount,
    optionalReadCount,
    combinedTotalCount,
    combinedOwnedCount,
    combinedReadCount,
    ownedPercent,
    readPercent,
    isCollectionComplete,
    hasMissingVolumes,
    isOngoing,
    readingState,
    nextVolumeLabel,
    nextVolumeWorkId,
    totalNote,
    optionalExclusionExplanation,
  };
}

export function matchesSeriesFilter(
  summary: SeriesComputedSummary,
  filter: SeriesCatalogFilter
): boolean {
  switch (filter) {
    case 'todas':
      return true;
    case 'colecao_completa':
      return summary.isCollectionComplete;
    case 'faltam_volumes':
      return summary.hasMissingVolumes;
    case 'em_publicacao':
      return summary.isOngoing;
    case 'nao_iniciada':
      return summary.readingState === 'nao_iniciada';
    case 'leitura_em_andamento':
      return summary.readingState === 'em_andamento';
    case 'leitura_concluida':
      return summary.readingState === 'concluida';
  }
}

export function filterSeriesSummaries(
  summaries: SeriesComputedSummary[],
  filter: SeriesCatalogFilter,
  query: string
): SeriesComputedSummary[] {
  const q = query.trim().toLowerCase();
  return summaries.filter((summary) => {
    if (!matchesSeriesFilter(summary, filter)) return false;
    if (!q) return true;
    return (
      summary.series.name.toLowerCase().includes(q) ||
      summary.series.author.toLowerCase().includes(q) ||
      summary.nextVolumeLabel.toLowerCase().includes(q)
    );
  });
}

export function detectDuplicateVolumeNumbers(
  entries: Array<{ numberLabel: string; label: string }>
): DuplicateNumberWarning[] {
  const groups = new Map<string, Array<{ index: number; label: string }>>();
  entries.forEach((entry, index) => {
    const key = formatVolumeNumberPt(entry.numberLabel);
    if (!key) return;
    const list = groups.get(key) ?? [];
    list.push({ index, label: entry.label });
    groups.set(key, list);
  });

  const warnings: DuplicateNumberWarning[] = [];
  for (const [numberLabel, items] of groups.entries()) {
    if (items.length > 1) {
      warnings.push({
        numberLabel,
        entryIndices: items.map((i) => i.index),
        labels: items.map((i) => i.label),
      });
    }
  }
  return warnings;
}

export function reorderReadingPathSteps(
  steps: ReadingPathStep[],
  fromIndex: number,
  toIndex: number
): ReadingPathStep[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= steps.length ||
    toIndex >= steps.length ||
    fromIndex === toIndex
  ) {
    return steps;
  }
  const copy = [...steps];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function getNextBookInPath(
  path: ReadingPath,
  worksById: Map<string, PreviewCatalogWork>
): { stepIndex: number; step: ReadingPathStep; work: PreviewCatalogWork } | null {
  for (let idx = 0; idx < path.steps.length; idx++) {
    const step = path.steps[idx];
    if (step.isBranch) continue;
    const work = worksById.get(step.workId);
    if (work && work.readingStatus !== 'lido') {
      return { stepIndex: idx, step, work };
    }
  }
  for (let idx = 0; idx < path.steps.length; idx++) {
    const step = path.steps[idx];
    const work = worksById.get(step.workId);
    if (work && work.readingStatus !== 'lido') {
      return { stepIndex: idx, step, work };
    }
  }
  return null;
}

export function toPreviewCoverBookFromWork(work: PreviewCatalogWork): Book {
  return {
    id: work.id,
    workKey: work.id,
    title: work.title,
    authorIds: ['preview-author'],
    publisher: 'Prévia',
    publicationYear: work.publicationYear,
    pages: work.pages,
    pagesRead: work.readingStatus === 'lido' ? work.pages : 0,
    genre: 'Ficção',
    subgenre: '',
    themes: [],
    originalLanguage: 'Inglês',
    status: work.readingStatus,
    rating: null,
    acquisitionType: 'comprado',
    acquisitionDate: '2026-01-01',
    registeredAt: '2026-01-01T00:00:00.000Z',
    coverTone: work.coverTone,
    hasCover: work.hasCover,
    isPartnership: false,
    reviewStatus: 'nao_aplicavel',
    contentPotential: 'nenhum',
    forDeclutter: false,
    awaitingReview: false,
  };
}

export function createInitialSeriesPreviewWorks(): PreviewCatalogWork[] {
  return [
    // Cosmere — Mistborn Era 1 (Trilogia: 3 na estante, 1 lido)
    {
      id: 'cw-mistborn-1',
      title: 'O Império Final',
      author: 'Brandon Sanderson',
      publicationYear: 2006,
      pages: 641,
      editionLabel: 'Trama · Capa dura',
      shelfLocation: 'E03-P02',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#1f3644',
      hasCover: true,
      shortNote: 'Primeiro volume da Era 1 de Mistborn.',
    },
    {
      id: 'cw-mistborn-2',
      title: 'O Poço da Ascensão',
      author: 'Brandon Sanderson',
      publicationYear: 2007,
      pages: 781,
      editionLabel: 'Trama · Capa dura',
      shelfLocation: 'E03-P02',
      ownership: 'na_estante',
      readingStatus: 'lendo',
      coverTone: '#2b4754',
      hasCover: true,
      shortNote: 'Segundo volume da trilogia; exemplar já na estante.',
    },
    {
      id: 'cw-mistborn-3',
      title: 'O Herói das Eras',
      author: 'Brandon Sanderson',
      publicationYear: 2008,
      pages: 724,
      editionLabel: 'Trama · Capa dura',
      shelfLocation: 'E03-P02',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#394f56',
      hasCover: true,
      shortNote: 'Terceiro volume da trilogia; ainda não iniciado.',
    },
    {
      id: 'cw-mistborn-11m',
      title: 'O Décimo Primeiro Metal',
      author: 'Brandon Sanderson',
      publicationYear: 2011,
      pages: 48,
      editionLabel: 'Edição digital / conto',
      shelfLocation: 'E03-P03',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#4f5d52',
      hasCover: true,
      shortNote: 'Conto curto ligado ao passado de Kelsier.',
    },
    // Cosmere — Stormlight Archive (em publicação)
    {
      id: 'cw-stormlight-1',
      title: 'O Caminho dos Reis',
      author: 'Brandon Sanderson',
      publicationYear: 2010,
      pages: 1248,
      editionLabel: 'Trama · Capa dura',
      shelfLocation: 'E03-P01',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#1b3e5b',
      hasCover: true,
      shortNote: 'Volume inicial de Os Relatos da Guerra das Tempestades.',
    },
    {
      id: 'cw-stormlight-2',
      title: 'Palavras de Radiância',
      author: 'Brandon Sanderson',
      publicationYear: 2014,
      pages: 1328,
      editionLabel: 'Trama · Capa dura',
      shelfLocation: 'E03-P01',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#2c483d',
      hasCover: true,
      shortNote: 'Segundo volume já publicado no Brasil.',
    },
    {
      id: 'cw-stormlight-2-5',
      title: 'Dançarina do Gume',
      author: 'Brandon Sanderson',
      publicationYear: 2016,
      pages: 272,
      editionLabel: 'Novela complementar',
      shelfLocation: 'E03-P03',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#496356',
      hasCover: true,
      shortNote: 'Novela situada entre os volumes 2 e 3.',
    },
    // Cosmere — Independentes e textos curtos
    {
      id: 'cw-elantris',
      title: 'Elantris',
      author: 'Brandon Sanderson',
      publicationYear: 2005,
      pages: 638,
      editionLabel: 'Trama · Brochura',
      shelfLocation: 'E03-P03',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#5b4331',
      hasCover: true,
      shortNote: 'Romance independente do Cosmere.',
    },
    {
      id: 'cw-warbreaker',
      title: 'O Sopro dos Deuses',
      author: 'Brandon Sanderson',
      publicationYear: 2009,
      pages: 688,
      editionLabel: 'Trama · Brochura',
      shelfLocation: 'E03-P03',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#572d44',
      hasCover: true,
      shortNote: 'Romance independente sobre Nalthis.',
    },
    {
      id: 'cw-emperor-soul',
      title: 'A Alma do Imperador',
      author: 'Brandon Sanderson',
      publicationYear: 2012,
      pages: 176,
      editionLabel: 'Trama · Edição bolso',
      shelfLocation: 'E03-P03',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#6f4e37',
      hasCover: true,
      shortNote: 'Novela curta ambientada no mesmo planeta de Elantris.',
    },
    // Série fictícia para teste 08.02: Vol 1,5 opcional + Vol 2 ausente lido por empréstimo
    {
      id: 'cw-obs-1',
      title: 'Mapa das Marés Altas',
      author: 'Helena Vasconcelos',
      publicationYear: 2020,
      pages: 342,
      editionLabel: '1ª edição · Brochura',
      shelfLocation: 'E05-P04',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#1e5641',
      hasCover: true,
      shortNote: 'Abertura fictícia das Crônicas do Observatório.',
    },
    {
      id: 'cw-obs-1-5',
      title: 'Diário da Torre Sul',
      author: 'Helena Vasconcelos',
      publicationYear: 2021,
      pages: 118,
      editionLabel: 'Edição especial · Livreto',
      shelfLocation: 'E05-P04',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#3c6e5c',
      hasCover: true,
      shortNote: 'Volume fracionário opcional entre os livros 1 e 2.',
    },
    {
      id: 'cw-obs-2',
      title: 'O Sextante Quebrado',
      author: 'Helena Vasconcelos',
      publicationYear: 2022,
      pages: 388,
      editionLabel: 'Exemplar emprestado',
      shelfLocation: null,
      ownership: 'emprestado_de_terceiro',
      readingStatus: 'lido',
      readViaLoan: true,
      coverTone: '#5a6b73',
      hasCover: false,
      shortNote: 'Exemplar não pertence à estante; leitura concluída com livro emprestado.',
    },
    {
      id: 'cw-obs-3',
      title: 'Eclipse de Outubro',
      author: 'Helena Vasconcelos',
      publicationYear: 2024,
      pages: 416,
      editionLabel: '1ª edição · Capa dura',
      shelfLocation: 'E05-P04',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#253b4a',
      hasCover: true,
      shortNote: 'Encerramento do arco principal.',
    },
    // Duologia concluída e totalmente lida (para diferenciar do filtro Coleção completa)
    {
      id: 'cw-sal-1',
      title: 'A Estrada do Sal',
      author: 'Caio Medeiros',
      publicationYear: 2019,
      pages: 290,
      editionLabel: '2ª edição · Brochura',
      shelfLocation: 'E02-P03',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#725c3a',
      hasCover: true,
    },
    {
      id: 'cw-sal-2',
      title: 'O Porto das Cinzas',
      author: 'Caio Medeiros',
      publicationYear: 2021,
      pages: 312,
      editionLabel: '1ª edição · Brochura',
      shelfLocation: 'E02-P03',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#544634',
      hasCover: true,
    },
    // Série com total desconhecido
    {
      id: 'cw-porto-1',
      title: 'Caderno da Chuva',
      author: 'Marta Alencar',
      publicationYear: 2021,
      pages: 210,
      editionLabel: 'Brochura',
      shelfLocation: 'E06-P02',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#445764',
      hasCover: true,
    },
    {
      id: 'cw-porto-2',
      title: 'Caderno do Vento',
      author: 'Marta Alencar',
      publicationYear: 2023,
      pages: 228,
      editionLabel: 'Brochura',
      shelfLocation: 'E06-P02',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#324854',
      hasCover: true,
    },
    // Série não iniciada
    {
      id: 'cw-vidro-1',
      title: 'A Cidade de Vidro Fino',
      author: 'Lívia Nogueira',
      publicationYear: 2022,
      pages: 364,
      editionLabel: 'Capa dura',
      shelfLocation: 'E04-P05',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#3d5866',
      hasCover: true,
    },
    // Obras avulsas do catálogo fictício para vincular no formulário 08.04
    {
      id: 'cw-avulso-1',
      title: 'Manual do Relojoeiro',
      author: 'Henrique Tavares',
      publicationYear: 2023,
      pages: 256,
      editionLabel: '1ª edição · Brochura',
      shelfLocation: 'E07-P01',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#4a3d33',
      hasCover: true,
      shortNote: 'Obra já cadastrada — pronta para ser vinculada sem duplicar.',
    },
    {
      id: 'cw-avulso-2',
      title: 'Epílogo de Inverno',
      author: 'Henrique Tavares',
      publicationYear: 2024,
      pages: 96,
      editionLabel: 'Brochura curta',
      shelfLocation: 'E07-P01',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#5a636b',
      hasCover: true,
      shortNote: 'Texto extra já presente no catálogo de prévia.',
    },
    {
      id: 'cw-cinzas-1',
      title: 'A Ponte sobre o Nevoeiro',
      author: 'Rafael Duarte',
      publicationYear: 2018,
      pages: 380,
      editionLabel: '1ª edição · Brochura',
      shelfLocation: 'E08-P02',
      ownership: 'na_estante',
      readingStatus: 'lido',
      coverTone: '#3d3c42',
      hasCover: true,
    },
    {
      id: 'cw-cinzas-2',
      title: 'Cartas de uma Cidade Vazia',
      author: 'Rafael Duarte',
      publicationYear: 2020,
      pages: 140,
      editionLabel: 'Edição independente',
      shelfLocation: 'E08-P02',
      ownership: 'na_estante',
      readingStatus: 'nao_lido',
      coverTone: '#554d47',
      hasCover: true,
    },
  ];
}

export function createInitialSeriesPreviewList(): PreviewSeries[] {
  return [
    {
      id: 'ps-mistborn-era1',
      name: 'Mistborn: Nascidos da Bruma (Era 1)',
      author: 'Brandon Sanderson',
      universeId: 'pu-cosmere',
      editorialStatus: 'concluida',
      totalKnown: true,
      totalPublishedPrincipal: 3,
      description: 'Trilogia completa na estante física, com apenas o primeiro volume lido até agora.',
      volumes: [
        {
          id: 'pv-mb-1',
          workId: 'cw-mistborn-1',
          numberLabel: '1',
          sortOrder: 1,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'lido',
          publicationYear: 2006,
          editionLabel: 'Trama · Capa dura',
        },
        {
          id: 'pv-mb-2',
          workId: 'cw-mistborn-2',
          numberLabel: '2',
          sortOrder: 2,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'lendo',
          publicationYear: 2007,
          editionLabel: 'Trama · Capa dura',
        },
        {
          id: 'pv-mb-3',
          workId: 'cw-mistborn-3',
          numberLabel: '3',
          sortOrder: 3,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'nao_lido',
          publicationYear: 2008,
          editionLabel: 'Trama · Capa dura',
        },
        {
          id: 'pv-mb-0',
          workId: 'cw-mistborn-11m',
          numberLabel: '0,5',
          sortOrder: 0.5,
          kind: 'prequela',
          isOptional: true,
          ownership: 'na_estante',
          readingStatus: 'nao_lido',
          publicationYear: 2011,
          editionLabel: 'Conto complementar',
          note: 'Prequela opcional; não altera o total principal da trilogia.',
        },
      ],
    },
    {
      id: 'ps-observatorio',
      name: 'Crônicas do Observatório',
      author: 'Helena Vasconcelos',
      universeId: null,
      editorialStatus: 'concluida',
      totalKnown: true,
      totalPublishedPrincipal: 3,
      description: 'Exemplo com volume 1,5 fracionário opcional e volume 2 ausente da estante, lido por empréstimo.',
      volumes: [
        {
          id: 'pv-obs-1',
          workId: 'cw-obs-1',
          numberLabel: '1',
          sortOrder: 1,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'lido',
          publicationYear: 2020,
          editionLabel: '1ª edição · Brochura',
        },
        {
          id: 'pv-obs-1-5',
          workId: 'cw-obs-1-5',
          numberLabel: '1,5',
          sortOrder: 1.5,
          kind: 'fracionario',
          isOptional: true,
          ownership: 'na_estante',
          readingStatus: 'lido',
          publicationYear: 2021,
          editionLabel: 'Edição especial · Livreto',
          note: 'Interlúdio opcional; não soma nos 3 volumes principais.',
        },
        {
          id: 'pv-obs-2',
          workId: 'cw-obs-2',
          numberLabel: '2',
          sortOrder: 2,
          kind: 'principal',
          isOptional: false,
          ownership: 'emprestado_de_terceiro',
          readingStatus: 'lido',
          readViaLoan: true,
          publicationYear: 2022,
          editionLabel: 'Exemplar emprestado',
          note: 'Ausente da estante física, mas concluído via empréstimo.',
        },
        {
          id: 'pv-obs-3',
          workId: 'cw-obs-3',
          numberLabel: '3',
          sortOrder: 3,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'nao_lido',
          publicationYear: 2024,
          editionLabel: '1ª edição · Capa dura',
        },
      ],
    },
    {
      id: 'ps-tempestades',
      name: 'Os Relatos da Guerra das Tempestades',
      author: 'Brandon Sanderson',
      universeId: 'pu-cosmere',
      editorialStatus: 'em_publicacao',
      totalKnown: true,
      totalPublishedPrincipal: 4,
      description: 'Série longa ainda em publicação; o progresso considera somente volumes já lançados.',
      volumes: [
        {
          id: 'pv-st-1',
          workId: 'cw-stormlight-1',
          numberLabel: '1',
          sortOrder: 1,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'lido',
          publicationYear: 2010,
          editionLabel: 'Trama · Capa dura',
        },
        {
          id: 'pv-st-2',
          workId: 'cw-stormlight-2',
          numberLabel: '2',
          sortOrder: 2,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'nao_lido',
          publicationYear: 2014,
          editionLabel: 'Trama · Capa dura',
        },
        {
          id: 'pv-st-2-5',
          workId: 'cw-stormlight-2-5',
          numberLabel: '2,5',
          sortOrder: 2.5,
          kind: 'extra',
          isOptional: true,
          ownership: 'na_estante',
          readingStatus: 'nao_lido',
          publicationYear: 2016,
          editionLabel: 'Novela complementar',
        },
        {
          id: 'pv-st-3',
          workId: null,
          placeholderTitle: 'Juramentada',
          numberLabel: '3',
          sortOrder: 3,
          kind: 'principal',
          isOptional: false,
          ownership: 'ausente',
          readingStatus: 'nao_lido',
          publicationYear: 2017,
          editionLabel: null,
          note: 'Volume conhecido já publicado, ainda ausente da estante.',
        },
        {
          id: 'pv-st-4',
          workId: null,
          placeholderTitle: 'Ritmo da Guerra',
          numberLabel: '4',
          sortOrder: 4,
          kind: 'principal',
          isOptional: false,
          ownership: 'ausente',
          readingStatus: 'nao_lido',
          publicationYear: 2020,
          editionLabel: null,
          note: 'Volume conhecido já publicado, ainda ausente da estante.',
        },
      ],
    },
    {
      id: 'ps-estrada-sal',
      name: 'Duologia da Estrada do Sal',
      author: 'Caio Medeiros',
      universeId: null,
      editorialStatus: 'concluida',
      totalKnown: true,
      totalPublishedPrincipal: 2,
      description: 'Coleção completa e leitura totalmente concluída.',
      volumes: [
        {
          id: 'pv-sal-1',
          workId: 'cw-sal-1',
          numberLabel: '1',
          sortOrder: 1,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'lido',
          publicationYear: 2019,
          editionLabel: '2ª edição · Brochura',
        },
        {
          id: 'pv-sal-2',
          workId: 'cw-sal-2',
          numberLabel: '2',
          sortOrder: 2,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'lido',
          publicationYear: 2021,
          editionLabel: '1ª edição · Brochura',
        },
      ],
    },
    {
      id: 'ps-cadernos-porto',
      name: 'Cadernos de Porto Velho',
      author: 'Marta Alencar',
      universeId: null,
      editorialStatus: 'desconhecida',
      totalKnown: false,
      totalPublishedPrincipal: null,
      description: 'Quantidade total ainda não confirmada; exibe apenas contagens sem percentual.',
      volumes: [
        {
          id: 'pv-cp-1',
          workId: 'cw-porto-1',
          numberLabel: '1',
          sortOrder: 1,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'lido',
          publicationYear: 2021,
          editionLabel: 'Brochura',
        },
        {
          id: 'pv-cp-2',
          workId: 'cw-porto-2',
          numberLabel: '2',
          sortOrder: 2,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'nao_lido',
          publicationYear: 2023,
          editionLabel: 'Brochura',
        },
      ],
    },
    {
      id: 'ps-ciclo-vidro',
      name: 'Ciclo do Vidro',
      author: 'Lívia Nogueira',
      universeId: null,
      editorialStatus: 'em_publicacao',
      totalKnown: true,
      totalPublishedPrincipal: 2,
      description: 'Série ainda não iniciada na leitura, com o segundo volume pendente de compra.',
      volumes: [
        {
          id: 'pv-cv-1',
          workId: 'cw-vidro-1',
          numberLabel: '1',
          sortOrder: 1,
          kind: 'principal',
          isOptional: false,
          ownership: 'na_estante',
          readingStatus: 'nao_lido',
          publicationYear: 2022,
          editionLabel: 'Capa dura',
        },
        {
          id: 'pv-cv-2',
          workId: null,
          placeholderTitle: 'Espelhos da Serra',
          numberLabel: '2',
          sortOrder: 2,
          kind: 'principal',
          isOptional: false,
          ownership: 'ausente',
          readingStatus: 'nao_lido',
          publicationYear: 2025,
          editionLabel: null,
        },
      ],
    },
  ];
}

export function createInitialSeriesPreviewUniverses(): PreviewUniverse[] {
  return [
    {
      id: 'pu-cosmere',
      name: 'Cosmere',
      author: 'Brandon Sanderson',
      description:
        'Agrupamento editorial pessoal reunindo séries, romances independentes e textos curtos ambientados no mesmo universo. Nenhum percurso abaixo é apresentado como ordem oficial.',
      seriesIds: ['ps-mistborn-era1', 'ps-tempestades'],
      standaloneWorks: [
        { workId: 'cw-elantris', role: 'romance_independente', note: 'Primeiro romance publicado do agrupamento.' },
        { workId: 'cw-warbreaker', role: 'romance_independente', note: 'História independente com ligações discretas com Roshar.' },
        { workId: 'cw-emperor-soul', role: 'texto_curto', note: 'Novela curta premiada.' },
        { workId: 'cw-mistborn-11m', role: 'texto_curto', note: 'Conto curto complementar de Mistborn.' },
        { workId: 'cw-stormlight-2-5', role: 'texto_curto', note: 'Novela ligada a Roshar.' },
      ],
      activePathId: 'path-cosmere-entrada',
      readingPaths: [
        {
          id: 'path-cosmere-entrada',
          name: 'Porta de entrada gradual',
          description: 'Começa por obras independentes e textos curtos antes das séries longas.',
          steps: [
            {
              id: 'step-a-1',
              workId: 'cw-elantris',
              comment: 'Boa apresentação inicial ao estilo de construção de mundo.',
              hasSpoiler: false,
            },
            {
              id: 'step-a-2',
              workId: 'cw-emperor-soul',
              isBranch: true,
              branchLabel: 'Desvio curto opcional',
              comment: 'Mesmo planeta, mas em outro império — amplia o sistema de magia sem depender do final de Elantris.',
              hasSpoiler: false,
            },
            {
              id: 'step-a-3',
              workId: 'cw-mistborn-1',
              comment: 'Entrada principal na trilogia Era 1.',
              hasSpoiler: false,
            },
            {
              id: 'step-a-4',
              workId: 'cw-mistborn-2',
              comment: 'Atenção ao arco de confiança entre Vin e Zane perto do desfecho.',
              hasSpoiler: true,
            },
            {
              id: 'step-a-5',
              workId: 'cw-mistborn-3',
              comment: 'Fecha os mistérios iniciados no Império Final e introduz forças maiores do universo.',
              hasSpoiler: true,
            },
            {
              id: 'step-a-6',
              workId: 'cw-warbreaker',
              comment: 'Recomendado antes de avançar demais na série das Tempestades.',
              hasSpoiler: false,
            },
            {
              id: 'step-a-7',
              workId: 'cw-stormlight-1',
              comment: 'Ponto de partida da série mais extensa do agrupamento.',
              hasSpoiler: false,
            },
            {
              id: 'step-a-8',
              workId: 'cw-stormlight-2',
              comment: 'Traz uma revelação direta sobre um personagem vindo de Nalthis.',
              hasSpoiler: true,
            },
            {
              id: 'step-a-9',
              workId: 'cw-stormlight-2-5',
              isBranch: true,
              branchLabel: 'Ramificação opcional',
              comment: 'Novela dedicada a Lift entre os volumes 2 e 3.',
              hasSpoiler: false,
            },
          ],
        },
        {
          id: 'path-cosmere-mistborn',
          name: 'Foco em Mistborn primeiro',
          description: 'Alternativa que mergulha direto em Scadrial antes de visitar outros planetas.',
          steps: [
            {
              id: 'step-b-1',
              workId: 'cw-mistborn-1',
              comment: 'Começa direto pela trilogia concluída.',
              hasSpoiler: false,
            },
            {
              id: 'step-b-2',
              workId: 'cw-mistborn-11m',
              isBranch: true,
              branchLabel: 'Conto opcional',
              comment: 'Mostra o passado de Kelsier na busca pelo metal antes do golpe.',
              hasSpoiler: true,
            },
            {
              id: 'step-b-3',
              workId: 'cw-mistborn-2',
              comment: 'Continuação direta.',
              hasSpoiler: false,
            },
            {
              id: 'step-b-4',
              workId: 'cw-mistborn-3',
              comment: 'Conclusão da trilogia inicial.',
              hasSpoiler: false,
            },
            {
              id: 'step-b-5',
              workId: 'cw-warbreaker',
              comment: 'Ponte temática interessante antes de Roshar.',
              hasSpoiler: false,
            },
            {
              id: 'step-b-6',
              workId: 'cw-stormlight-1',
              comment: 'Início do arco mais amplo.',
              hasSpoiler: false,
            },
            {
              id: 'step-b-7',
              workId: 'cw-stormlight-2',
              comment: 'Segundo volume publicado.',
              hasSpoiler: false,
            },
            {
              id: 'step-b-8',
              workId: 'cw-elantris',
              comment: 'Fica para depois como leitura independente.',
              hasSpoiler: false,
            },
          ],
        },
      ],
    },
    {
      id: 'pu-cinzas',
      name: 'Terras de Cinza',
      author: 'Rafael Duarte',
      description: 'Universo fictício secundário reunindo uma narrativa independente e um conto epistolar.',
      seriesIds: [],
      standaloneWorks: [
        { workId: 'cw-cinzas-1', role: 'romance_independente' },
        { workId: 'cw-cinzas-2', role: 'texto_curto' },
      ],
      activePathId: 'path-cinzas-1',
      readingPaths: [
        {
          id: 'path-cinzas-1',
          name: 'Ordem sugerida pessoal',
          description: 'Do romance central para o conto de apoio.',
          steps: [
            { id: 'sc-1', workId: 'cw-cinzas-1', comment: 'Apresenta a cidade antes da névoa.', hasSpoiler: false },
            { id: 'sc-2', workId: 'cw-cinzas-2', isBranch: true, branchLabel: 'Epistolar opcional', comment: 'Cartas trocadas durante os acontecimentos finais.', hasSpoiler: true },
          ],
        },
      ],
    },
  ];
}

export function createInitialSeriesPreviewState(): SeriesPreviewState {
  const works = createInitialSeriesPreviewWorks();
  const seriesList = createInitialSeriesPreviewList();
  const universes = createInitialSeriesPreviewUniverses();

  return {
    showLegacyMode: false,
    catalogTab: 'series',
    catalogFilter: 'todas',
    catalogSearch: '',
    includeOptionalInDetail: false,
    universeViewMode: 'personalizada',
    revealAllSpoilers: false,
    revealedStepIds: [],
    route: { kind: 'catalogo' },
    provisional: null,
    bookDrafts: {
      'cw-avulso-1': {
        workId: 'cw-avulso-1',
        title: 'Manual do Relojoeiro',
        editionNote: '1ª edição · Brochura',
        shelfLocation: 'E07-P01',
        readingStatus: 'lido',
        personalNote: 'Revisar vínculo com futura série de contos mecânicos.',
      },
    },
    works,
    seriesList,
    universes,
    lastActionNotice: null,
  };
}

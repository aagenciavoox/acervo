import type { ReadingStatus } from '../types/library';
import { PREVIEW_WORKS as EXPLORE_PREVIEW_WORKS } from './explorePreview';

export type StatsTabId =
  | 'visao_geral'
  | 'autoria'
  | 'representacao'
  | 'generos'
  | 'tematicas'
  | 'tropes'
  | 'atmosfera'
  | 'leitura'
  | 'series'
  | 'estantes'
  | 'cruzamentos';

export type AnalysisUnit = 'exemplares' | 'obras' | 'edicoes';
export type DiversityUnit = 'autores' | 'obras' | 'exemplares' | 'leituras';
export type PeriodFilter = 'tudo' | '2026' | '12m' | '2025';
export type BookFormat = 'Brochura' | 'Capa dura' | 'Edição de bolso' | 'Box';
export type MeasurementStatus = 'completa' | 'parcial' | 'sem_medidas' | 'estimativa';

export interface StatsAuthor {
  id: string;
  name: string;
  gender: string | null; // null = sem registro público / não informado (nunca inferido)
  ethnicIdentity: string[] | null; // múltiplas identidades permitidas
  nationalities: string[] | null; // dupla nacionalidade permitida
  regions: string[]; // regiões geográficas derivadas apenas de nationalities declaradas
  hasPublicInfo: boolean;
}

export interface StatsEdition {
  id: string;
  workId: string;
  label: string;
  publisher: string;
  format: BookFormat;
  language: string;
  publicationYear: number;
  decade: string;
  pages: number | null; // null = páginas ausentes
  isbn: string;
}

export interface StatsCopy {
  id: string;
  workId: string;
  editionId: string;
  shelfCode: string | null; // null = sem localização
  spineWidthCm: number | null; // null = medida pendente
  acquiredAt: string; // YYYY-MM-DD
  pricePaid: number | null; // null = valor ausente
  conditionNote?: string;
}

export interface StatsReadingEvent {
  id: string;
  workId: string;
  copyId: string | null;
  status: ReadingStatus;
  startedAt: string | null;
  finishedAt: string | null;
  daysToFinish: number | null; // null = tempo ausente
  isReread: boolean;
  rating: number | null; // 1–5 ou null
  waitDaysFromAcquisition: number | null; // null = sem data suficiente
}

export interface StatsRepresentationEntry {
  workId: string;
  axis: 'protagonismo' | 'secundarios' | 'culturas' | 'contextos';
  dimension: 'racial_etnica' | 'genero' | 'lgbtqia' | 'religiosa' | 'deficiencia' | 'neurodivergencia';
  label: string;
  hasSpoiler: boolean;
  spoilerDetail?: string;
}

export interface StatsThemeTag {
  id: string;
  label: string;
  kind: 'tema' | 'alerta' | 'impressao';
  exploreTermId?: string;
}

export interface StatsTropeTag {
  id: string;
  label: string;
  kind: 'recurso' | 'dinamica_romantica';
}

export interface StatsVibeTag {
  id: string;
  label: string;
  category: 'tom_emocional' | 'estetica' | 'criaturas' | 'ambientacoes' | 'sistemas_magia';
}

export interface StatsWork {
  id: string;
  title: string;
  authorIds: string[];
  genres: string[]; // uma obra pode pertencer a mais de um gênero
  subgenres: string[];
  originalLanguage: string;
  firstPublicationYear: number;
  status: ReadingStatus;
  rating: number | null;
  isFavorite: boolean;
  seriesId: string | null;
  isStandalone: boolean;
  themeIds: string[]; // temas, alertas e impressões ficam separados por kind
  hasThemeClassification: boolean;
  tropeIds: string[];
  vibeIds: string[];
  exploreWorkId?: string; // vínculo explícito com explorar quando aplicável
  summaryNote: string;
  coverTone: string;
}

export interface StatsSeriesVolume {
  number: number;
  title: string;
  required: boolean;
  published: boolean;
  owned: boolean;
  read: boolean;
  pages: number | null;
}

export interface StatsSeries {
  id: string;
  name: string;
  universe: string;
  editorialStatus: 'em_publicacao' | 'finalizada';
  volumes: StatsSeriesVolume[];
}

export interface StatsShelf {
  id: string;
  code: string;
  number: number;
  usableWidthCm: number | null; // null = sem medida de largura útil
  measurementStatus: MeasurementStatus;
  note?: string;
}

export interface StatsBookcase {
  id: string;
  code: string;
  name: string;
  room: string;
  shelves: StatsShelf[];
}

export interface SavedPivotAnalysis {
  id: string;
  name: string;
  createdAt: string;
  unit: AnalysisUnit;
  rowDim: PivotDimension;
  colMode: PivotColMode;
  metric: PivotMetric;
  period: PeriodFilter;
  format: 'tabela' | 'barras' | 'matriz';
}

export type PivotDimension = 'genero' | 'autoria' | 'idioma' | 'tema' | 'estante';
export type PivotColMode = 'tenho_li_pct' | 'status' | 'periodo';
export type PivotMetric = 'contagem' | 'percentual' | 'media_paginas' | 'mediana_paginas' | 'soma_paginas' | 'taxa_lida';

export interface StatsDrilldownRequest {
  title: string;
  subtitle: string;
  workIds: string[];
  copyIds?: string[];
  basisNote: string;
  fromTab: StatsTabId;
}

export interface StatsPreviewState {
  activeTab: StatsTabId;
  overviewUnit: AnalysisUnit;
  overviewPeriod: PeriodFilter;
  overviewSection: 'resumo' | 'distribuicao' | 'paginas' | 'atalhos';
  overviewAcquisitionsOpen: boolean;
  diversityUnit: DiversityUnit;
  diversityPeriod: PeriodFilter;
  diversityShowTable: boolean;
  diversityDenominator: 'disponivel' | 'elegivel';
  diversitySelectedFilter: { dimension: 'genero' | 'etnia' | 'nacionalidade' | 'regiao'; value: string } | null;
  repAxis: 'todos' | 'protagonismo' | 'secundarios' | 'culturas' | 'contextos';
  repDimension: 'todos' | StatsRepresentationEntry['dimension'];
  repRevealSpoilers: boolean;
  genresSortBy: 'volume' | 'percentual';
  genresPeriod: PeriodFilter;
  selectedGenre: string | null;
  themesSelectedPair: { aId: string; bId: string } | null;
  themesKindFilter: 'tema' | 'alerta' | 'impressao';
  tropesKindFilter: 'todos' | 'recurso' | 'dinamica_romantica';
  tropesGenreFilter: string;
  tropesAuthorFilter: string;
  tropesFavoritesOnly: boolean;
  tropesSelectedIds: string[];
  vibeCategory: StatsVibeTag['category'];
  vibeGenreFilter: string;
  vibeSortBy: 'volume' | 'nota';
  readingPeriod: PeriodFilter;
  selectedBookcaseId: string | null;
  relocationDraft: { copyId: string; targetShelfCode: string } | null;
  relocationApplied: Record<string, string>; // copyId -> shelfCode apenas em memória
  expandedSeriesIds: string[];
  pivot: {
    unit: AnalysisUnit;
    rowDim: PivotDimension;
    colMode: PivotColMode;
    metric: PivotMetric;
    period: PeriodFilter;
    genreFilter: string;
    format: 'tabela' | 'barras' | 'matriz';
    mobilePane: 'configurar' | 'resultado';
  };
  savedAnalyses: SavedPivotAnalysis[];
  drilldown: StatsDrilldownRequest | null;
  previousFilterNote: string | null;
  showExportPreview: boolean;
  showLegacyStats: boolean;
  toastMessage: string | null;
}

export const STATS_AUTHORS: StatsAuthor[] = [
  {
    id: 'sa-helena',
    name: 'Helena Vasconcelos',
    gender: 'Mulher cis',
    ethnicIdentity: ['Branca'],
    nationalities: ['Brasil', 'Portugal'],
    regions: ['América do Sul', 'Europa'],
    hasPublicInfo: true,
  },
  {
    id: 'sa-kenji',
    name: 'Kenji Takahashi',
    gender: 'Homem cis',
    ethnicIdentity: ['Amarela'],
    nationalities: ['Japão'],
    regions: ['Ásia'],
    hasPublicInfo: true,
  },
  {
    id: 'sa-beatriz',
    name: 'Beatriz Alencar',
    gender: 'Mulher cis',
    ethnicIdentity: ['Parda'],
    nationalities: ['Brasil'],
    regions: ['América do Sul'],
    hasPublicInfo: true,
  },
  {
    id: 'sa-noemi',
    name: 'Noemi Okafor',
    gender: 'Mulher cis',
    ethnicIdentity: ['Negra'],
    nationalities: ['Nigéria'],
    regions: ['África'],
    hasPublicInfo: true,
  },
  {
    id: 'sa-lucas',
    name: 'Lucas Ferreira',
    gender: 'Pessoa não binária',
    ethnicIdentity: ['Negra', 'Indígena'],
    nationalities: ['Brasil'],
    regions: ['América do Sul'],
    hasPublicInfo: true,
  },
  {
    id: 'sa-nadia',
    name: 'Nadia Haddad',
    gender: 'Mulher cis',
    ethnicIdentity: ['Árabe / Magrebina'],
    nationalities: ['Líbano'],
    regions: ['Ásia'],
    hasPublicInfo: true,
  },
  {
    id: 'sa-tomasz',
    name: 'Tomasz Zielinski',
    gender: 'Homem cis',
    ethnicIdentity: ['Branca'],
    nationalities: ['Polônia'],
    regions: ['Europa'],
    hasPublicInfo: true,
  },
  {
    id: 'sa-sm-duarte',
    name: 'S. M. Duarte',
    gender: null,
    ethnicIdentity: null,
    nationalities: null,
    regions: [],
    hasPublicInfo: false,
  },
  {
    id: 'sa-anon-k',
    name: 'K. Ribeiro',
    gender: null,
    ethnicIdentity: null,
    nationalities: ['Brasil'],
    regions: ['América do Sul'],
    hasPublicInfo: false,
  },
  {
    id: 'sa-mira',
    name: 'Mira Solis',
    gender: null,
    ethnicIdentity: null,
    nationalities: null,
    regions: [],
    hasPublicInfo: false,
  },
];

export const STATS_THEME_TAGS: StatsThemeTag[] = [
  { id: 'st-imortalidade', label: 'Imortalidade', kind: 'tema', exploreTermId: 'arco-tema-imortalidade' },
  { id: 'st-luto', label: 'Luto', kind: 'tema', exploreTermId: 'arco-tema-luto' },
  { id: 'st-memoria', label: 'Memória', kind: 'tema', exploreTermId: 'arco-tema-memoria' },
  { id: 'st-politica', label: 'Política e poder', kind: 'tema', exploreTermId: 'arco-tema-politica' },
  { id: 'st-familia', label: 'Família', kind: 'tema', exploreTermId: 'arco-tema-familia' },
  { id: 'st-religiao', label: 'Religião e fé', kind: 'tema', exploreTermId: 'arco-tema-religiao' },
  { id: 'st-identidade', label: 'Identidade e pertencimento', kind: 'tema' },
  { id: 'st-tempo', label: 'Passagem do tempo', kind: 'tema' },
  { id: 'al-luto', label: 'Luto e perda explícita', kind: 'alerta', exploreTermId: 'arco-aviso-luto' },
  { id: 'al-violencia', label: 'Violência emocional', kind: 'alerta' },
  { id: 'im-inverno', label: 'Leitura de inverno', kind: 'impressao', exploreTermId: 'pessoal-leitura-inverno' },
  { id: 'im-favorito', label: 'Marcou meu ano', kind: 'impressao', exploreTermId: 'pessoal-favorito-pessoal' },
];

export const STATS_TROPE_TAGS: StatsTropeTag[] = [
  { id: 'tr-casa', label: 'Casa amaldiçoada', kind: 'recurso' },
  { id: 'tr-narrador', label: 'Narrador não confiável', kind: 'recurso' },
  { id: 'tr-arquivos', label: 'Arquivos e cartas perdidas', kind: 'recurso' },
  { id: 'tr-viagem', label: 'Viagem iniciática', kind: 'recurso' },
  { id: 'tr-inimigos', label: 'Rivalidade que vira afeto', kind: 'dinamica_romantica' },
  { id: 'tr-devagar', label: 'Romance de construção lenta', kind: 'dinamica_romantica' },
  { id: 'tr-segunda', label: 'Segunda chance', kind: 'dinamica_romantica' },
];

export const STATS_VIBE_TAGS: StatsVibeTag[] = [
  { id: 'vb-melancolico', label: 'Melancólico', category: 'tom_emocional' },
  { id: 'vb-tenso', label: 'Tenso e claustrofóbico', category: 'tom_emocional' },
  { id: 'vb-contemplativo', label: 'Contemplativo', category: 'tom_emocional' },
  { id: 'vb-gotico', label: 'Gótico brumoso', category: 'estetica' },
  { id: 'vb-solarpunk', label: 'Urbano luminoso', category: 'estetica' },
  { id: 'vb-vampiros', label: 'Vampiros', category: 'criaturas' },
  { id: 'vb-automatos', label: 'Autômatos de arquivo', category: 'criaturas' },
  { id: 'vb-sereias', label: 'Criaturas de estuário', category: 'criaturas' },
  { id: 'vb-litoral', label: 'Cidade costeira', category: 'ambientacoes' },
  { id: 'vb-arquivos', label: 'Bibliotecas e arquivos', category: 'ambientacoes' },
  { id: 'vb-serra', label: 'Vilarejo de serra', category: 'ambientacoes' },
  { id: 'vb-sangue', label: 'Pactos de sangue', category: 'sistemas_magia' },
  { id: 'vb-sal', label: 'Alquimia do sal', category: 'sistemas_magia' },
];

export const STATS_WORKS: StatsWork[] = [
  {
    id: 'sw-ultimo-inverno',
    title: 'O último inverno',
    authorIds: ['sa-helena'],
    genres: ['Fantasia', 'Horror'],
    subgenres: ['Gótica'],
    originalLanguage: 'Português',
    firstPublicationYear: 2021,
    status: 'lido',
    rating: 5,
    isFavorite: true,
    seriesId: null,
    isStandalone: true,
    themeIds: ['st-imortalidade', 'st-luto', 'st-memoria', 'al-luto', 'im-inverno', 'im-favorito'],
    hasThemeClassification: true,
    tropeIds: ['tr-casa', 'tr-narrador', 'tr-devagar'],
    vibeIds: ['vb-melancolico', 'vb-gotico', 'vb-vampiros', 'vb-serra', 'vb-sangue'],
    exploreWorkId: 'w-ultimo-inverno',
    summaryNote: 'Crônica gótica sobre imortalidade, perda e pactos de inverno.',
    coverTone: '#1e5641',
  },
  {
    id: 'sw-arquivo-amanha',
    title: 'Arquivo de amanhã',
    authorIds: ['sa-kenji'],
    genres: ['Ficção científica'],
    subgenres: ['Especulativa'],
    originalLanguage: 'Japonês',
    firstPublicationYear: 2023,
    status: 'nao_lido',
    rating: null,
    isFavorite: false,
    seriesId: null,
    isStandalone: true,
    themeIds: ['st-imortalidade', 'st-memoria', 'st-tempo'],
    hasThemeClassification: true,
    tropeIds: ['tr-arquivos', 'tr-narrador'],
    vibeIds: ['vb-contemplativo', 'vb-solarpunk', 'vb-automatos', 'vb-arquivos'],
    exploreWorkId: 'w-arquivo-amanha',
    summaryNote: 'Um arquivista cataloga lembranças de cidadãos que já não envelhecem.',
    coverTone: '#2e5a88',
  },
  {
    id: 'sw-casa-vazia',
    title: 'A casa vazia',
    authorIds: ['sa-beatriz'],
    genres: ['Ficção literária'],
    subgenres: ['Drama familiar'],
    originalLanguage: 'Português',
    firstPublicationYear: 2019,
    status: 'lido',
    rating: 4,
    isFavorite: false,
    seriesId: null,
    isStandalone: true,
    themeIds: ['st-luto', 'st-memoria', 'st-familia', 'al-luto', 'im-inverno'],
    hasThemeClassification: true,
    tropeIds: ['tr-casa', 'tr-segunda'],
    vibeIds: ['vb-melancolico', 'vb-serra'],
    exploreWorkId: 'w-casa-vazia',
    summaryNote: 'Dois irmãos reorganizam a casa da infância para elaborar a ausência.',
    coverTone: '#6b4226',
  },
  {
    id: 'sw-cartas-nevoa',
    title: 'Cartas sob a névoa',
    authorIds: ['sa-helena'],
    genres: ['Fantasia'],
    subgenres: ['Fantasia histórica'],
    originalLanguage: 'Português',
    firstPublicationYear: 2022,
    status: 'lido',
    rating: 4,
    isFavorite: false,
    seriesId: 'ss-mar-cinza',
    isStandalone: false,
    themeIds: ['st-memoria', 'st-politica'],
    hasThemeClassification: true,
    tropeIds: ['tr-arquivos', 'tr-inimigos'],
    vibeIds: ['vb-gotico', 'vb-vampiros', 'vb-arquivos', 'vb-sangue'],
    summaryNote: 'Correspondência secreta entre duas cidades antigas ligadas pelo rio.',
    coverTone: '#235963',
  },
  {
    id: 'sw-atlas-mare',
    title: 'Atlas da maré baixa',
    authorIds: ['sa-helena'],
    genres: ['Fantasia', 'Romance'],
    subgenres: ['Fantasia costeira'],
    originalLanguage: 'Português',
    firstPublicationYear: 2024,
    status: 'nao_lido',
    rating: null,
    isFavorite: false,
    seriesId: 'ss-mar-cinza',
    isStandalone: false,
    themeIds: ['st-identidade', 'st-tempo'],
    hasThemeClassification: true,
    tropeIds: ['tr-viagem', 'tr-devagar'],
    vibeIds: ['vb-contemplativo', 'vb-litoral', 'vb-sereias'],
    summaryNote: 'Cartógrafas mapeiam ilhas móveis ao largo da costa atlântica.',
    coverTone: '#3c5a74',
  },
  {
    id: 'sw-estuario-1',
    title: 'Maré de ferro',
    authorIds: ['sa-noemi'],
    genres: ['Fantasia'],
    subgenres: ['Fantasia épica'],
    originalLanguage: 'Inglês',
    firstPublicationYear: 2022,
    status: 'nao_lido',
    rating: null,
    isFavorite: false,
    seriesId: 'ss-estuario',
    isStandalone: false,
    themeIds: ['st-politica', 'st-religiao'],
    hasThemeClassification: true,
    tropeIds: ['tr-viagem'],
    vibeIds: ['vb-tenso', 'vb-litoral', 'vb-sereias', 'vb-sal'],
    summaryNote: 'Volume inaugural das Crônicas do Estuário.',
    coverTone: '#29485f',
  },
  {
    id: 'sw-estuario-2',
    title: 'Os sinos do delta',
    authorIds: ['sa-noemi'],
    genres: ['Fantasia'],
    subgenres: ['Fantasia épica'],
    originalLanguage: 'Inglês',
    firstPublicationYear: 2024,
    status: 'nao_lido',
    rating: null,
    isFavorite: false,
    seriesId: 'ss-estuario',
    isStandalone: false,
    themeIds: ['st-politica', 'st-familia'],
    hasThemeClassification: true,
    tropeIds: ['tr-viagem', 'tr-arquivos'],
    vibeIds: ['vb-tenso', 'vb-litoral', 'vb-sal'],
    summaryNote: 'Segundo volume das Crônicas do Estuário.',
    coverTone: '#34586f',
  },
  {
    id: 'sw-estuario-3',
    title: 'Torre das águas paradas',
    authorIds: ['sa-noemi'],
    genres: ['Fantasia'],
    subgenres: ['Fantasia épica'],
    originalLanguage: 'Inglês',
    firstPublicationYear: 2025,
    status: 'nao_lido',
    rating: null,
    isFavorite: false,
    seriesId: 'ss-estuario',
    isStandalone: false,
    themeIds: ['st-religiao', 'st-politica'],
    hasThemeClassification: true,
    tropeIds: ['tr-inimigos'],
    vibeIds: ['vb-tenso', 'vb-litoral', 'vb-sereias'],
    summaryNote: 'Terceiro volume lançado; série segue em publicação.',
    coverTone: '#203c4d',
  },
  {
    id: 'sw-caderno-pedra',
    title: 'Caderno de pedra e sal',
    authorIds: ['sa-lucas'],
    genres: ['Poesia'],
    subgenres: ['Lírica contemporânea'],
    originalLanguage: 'Português',
    firstPublicationYear: 2023,
    status: 'lido',
    rating: 5,
    isFavorite: true,
    seriesId: null,
    isStandalone: true,
    themeIds: ['st-identidade', 'st-memoria', 'im-favorito'],
    hasThemeClassification: true,
    tropeIds: [],
    vibeIds: ['vb-contemplativo', 'vb-litoral'],
    summaryNote: 'Poemas breves sobre corpo, paisagem e pertencimento.',
    coverTone: '#6f4e37',
  },
  {
    id: 'sw-margens-tardias',
    title: 'Margens tardias',
    authorIds: ['sa-beatriz'],
    genres: ['Poesia'],
    subgenres: ['Prosa poética'],
    originalLanguage: 'Português',
    firstPublicationYear: 2020,
    status: 'lido',
    rating: 4,
    isFavorite: false,
    seriesId: null,
    isStandalone: true,
    themeIds: ['st-tempo', 'st-familia'],
    hasThemeClassification: true,
    tropeIds: ['tr-arquivos'],
    vibeIds: ['vb-melancolico', 'vb-arquivos'],
    summaryNote: 'Ensaios líricos e fragmentos sobre o tempo cotidiano.',
    coverTone: '#5a4e6b',
  },
  {
    id: 'sw-mosteiro-sal',
    title: 'Mosteiro do sal',
    authorIds: ['sa-nadia'],
    genres: ['Ficção histórica'],
    subgenres: ['Mistério monástico'],
    originalLanguage: 'Árabe',
    firstPublicationYear: 2018,
    status: 'abandonado',
    rating: null,
    isFavorite: false,
    seriesId: null,
    isStandalone: true,
    themeIds: ['st-religiao', 'al-violencia'],
    hasThemeClassification: true,
    tropeIds: ['tr-casa', 'tr-narrador'],
    vibeIds: ['vb-tenso', 'vb-gotico', 'vb-vampiros', 'vb-arquivos', 'vb-sal'],
    summaryNote: 'Crônica claustrofóbica em um convento isolado junto a salinas.',
    coverTone: '#8b2635',
  },
  {
    id: 'sw-relicario-cinzas',
    title: 'Relicário de cinzas',
    authorIds: ['sa-sm-duarte'], // Autoria SEM informação pública!
    genres: ['Ficção científica'],
    subgenres: ['Distopia suave'],
    originalLanguage: 'Português',
    firstPublicationYear: 2025,
    status: 'lido',
    rating: 5,
    isFavorite: true,
    seriesId: null,
    isStandalone: true,
    themeIds: ['st-identidade', 'st-politica'],
    hasThemeClassification: true,
    tropeIds: ['tr-viagem', 'tr-devagar'],
    vibeIds: ['vb-contemplativo', 'vb-solarpunk', 'vb-arquivos'],
    summaryNote: 'Obra com representação registrada, mas autoria sem dados biográficos públicos.',
    coverTone: '#495057',
  },
  {
    id: 'sw-noite-polaca',
    title: 'Relógios de Gdansk',
    authorIds: ['sa-tomasz'],
    genres: ['Ficção literária'],
    subgenres: ['Histórica'],
    originalLanguage: 'Polonês',
    firstPublicationYear: 1998,
    status: 'lendo',
    rating: null,
    isFavorite: false,
    seriesId: null,
    isStandalone: true,
    themeIds: [],
    hasThemeClassification: false, // Obra sem classificação temática
    tropeIds: [],
    vibeIds: ['vb-melancolico'],
    summaryNote: 'Em leitura atual; ainda sem classificação de temas e tropes.',
    coverTone: '#3f4f63',
  },
  {
    id: 'sw-manual-orquideas',
    title: 'Diário de inverno sem título',
    authorIds: ['sa-anon-k', 'sa-mira'],
    genres: ['Não ficção'],
    subgenres: ['Ensaios'],
    originalLanguage: 'Português',
    firstPublicationYear: 2015,
    status: 'nao_lido',
    rating: null,
    isFavorite: false,
    seriesId: null,
    isStandalone: true,
    themeIds: [],
    hasThemeClassification: false, // Obra sem classificação temática
    tropeIds: [],
    vibeIds: [],
    summaryNote: 'Caderno de ensaios ainda pendente de revisão de ficha e medidas.',
    coverTone: '#6b7280',
  },
];

// Duas edições e três cópias para "O último inverno" (teste de aceitação 11.01)
export const STATS_EDITIONS: StatsEdition[] = [
  { id: 'ed-ui-1', workId: 'sw-ultimo-inverno', label: '1ª ed. capa dura (2021)', publisher: 'Editora Sabiá', format: 'Capa dura', language: 'Português', publicationYear: 2021, decade: '2020s', pages: 368, isbn: '978-65-0001-101-1' },
  { id: 'ed-ui-2', workId: 'sw-ultimo-inverno', label: 'Ed. comemorativa brochura (2024)', publisher: 'Editora Sabiá', format: 'Brochura', language: 'Português', publicationYear: 2024, decade: '2020s', pages: 404, isbn: '978-65-0001-102-8' },
  { id: 'ed-aa-1', workId: 'sw-arquivo-amanha', label: 'Ed. brasileira (2023)', publisher: 'Norte Sul', format: 'Brochura', language: 'Português', publicationYear: 2023, decade: '2020s', pages: 312, isbn: '978-65-0002-201-8' },
  { id: 'ed-cv-1', workId: 'sw-casa-vazia', label: '1ª ed. (2019)', publisher: 'Casa da Serra', format: 'Brochura', language: 'Português', publicationYear: 2019, decade: '2010s', pages: 244, isbn: '978-65-0003-301-5' },
  { id: 'ed-cn-1', workId: 'sw-cartas-nevoa', label: '1ª ed. (2022)', publisher: 'Editora Sabiá', format: 'Capa dura', language: 'Português', publicationYear: 2022, decade: '2020s', pages: 416, isbn: '978-65-0001-401-2' },
  { id: 'ed-am-1', workId: 'sw-atlas-mare', label: '1ª ed. (2024)', publisher: 'Editora Sabiá', format: 'Brochura', language: 'Português', publicationYear: 2024, decade: '2020s', pages: 388, isbn: '978-65-0001-501-9' },
  { id: 'ed-es-1', workId: 'sw-estuario-1', label: 'Vol. 1 (2022)', publisher: 'Arco & Pena', format: 'Capa dura', language: 'Português', publicationYear: 2022, decade: '2020s', pages: 512, isbn: '978-65-0004-601-6' },
  { id: 'ed-es-2', workId: 'sw-estuario-2', label: 'Vol. 2 (2024)', publisher: 'Arco & Pena', format: 'Capa dura', language: 'Português', publicationYear: 2024, decade: '2020s', pages: 540, isbn: '978-65-0004-602-3' },
  { id: 'ed-es-3', workId: 'sw-estuario-3', label: 'Vol. 3 (2025)', publisher: 'Arco & Pena', format: 'Capa dura', language: 'Português', publicationYear: 2025, decade: '2020s', pages: 586, isbn: '978-65-0004-603-0' },
  { id: 'ed-cp-1', workId: 'sw-caderno-pedra', label: 'Ed. bolso (2023)', publisher: 'Oficina Lírica', format: 'Edição de bolso', language: 'Português', publicationYear: 2023, decade: '2020s', pages: 112, isbn: '978-65-0005-701-3' },
  { id: 'ed-mt-1', workId: 'sw-margens-tardias', label: '1ª ed. (2020)', publisher: 'Oficina Lírica', format: 'Brochura', language: 'Português', publicationYear: 2020, decade: '2020s', pages: 148, isbn: '978-65-0005-801-0' },
  { id: 'ed-ms-1', workId: 'sw-mosteiro-sal', label: 'Ed. importada (2018)', publisher: 'Al-Bahr Press', format: 'Brochura', language: 'Inglês', publicationYear: 2018, decade: '2010s', pages: 320, isbn: '978-1-0006-901-7' },
  { id: 'ed-rc-1', workId: 'sw-relicario-cinzas', label: '1ª ed. (2025)', publisher: 'Norte Sul', format: 'Brochura', language: 'Português', publicationYear: 2025, decade: '2020s', pages: 296, isbn: '978-65-0002-991-0' },
  { id: 'ed-np-1', workId: 'sw-noite-polaca', label: 'Ed. clássica (1998)', publisher: 'Vistula', format: 'Edição de bolso', language: 'Inglês', publicationYear: 1998, decade: '1990s', pages: 274, isbn: '978-1-0007-111-2' },
  { id: 'ed-mo-1', workId: 'sw-manual-orquideas', label: 'Tiragem independente (2015)', publisher: 'Autoedição', format: 'Brochura', language: 'Português', publicationYear: 2015, decade: '2010s', pages: null, isbn: 'Sem ISBN' },
];

export const STATS_COPIES: StatsCopy[] = [
  // Três cópias de "O último inverno" em duas edições!
  { id: 'cp-ui-1a', workId: 'sw-ultimo-inverno', editionId: 'ed-ui-1', shelfCode: 'E02-P01', spineWidthCm: 2.1, acquiredAt: '2024-03-10', pricePaid: 79.9 },
  { id: 'cp-ui-1b', workId: 'sw-ultimo-inverno', editionId: 'ed-ui-1', shelfCode: 'E02-P02', spineWidthCm: 4.8, acquiredAt: '2025-05-14', pricePaid: 65.0, conditionNote: 'Exemplar anotado' },
  { id: 'cp-ui-2a', workId: 'sw-ultimo-inverno', editionId: 'ed-ui-2', shelfCode: 'E02-P01', spineWidthCm: 2.3, acquiredAt: '2026-01-18', pricePaid: 89.9, conditionNote: 'Edição comemorativa' },
  // Restante do acervo
  { id: 'cp-aa-1', workId: 'sw-arquivo-amanha', editionId: 'ed-aa-1', shelfCode: 'E02-P01', spineWidthCm: 1.9, acquiredAt: '2025-11-22', pricePaid: 58.0 },
  { id: 'cp-cv-1', workId: 'sw-casa-vazia', editionId: 'ed-cv-1', shelfCode: 'E02-P01', spineWidthCm: 2.1, acquiredAt: '2024-08-03', pricePaid: 42.5 },
  { id: 'cp-cn-1', workId: 'sw-cartas-nevoa', editionId: 'ed-cn-1', shelfCode: 'E02-P02', spineWidthCm: 4.2, acquiredAt: '2025-02-19', pricePaid: 74.0 },
  { id: 'cp-am-1', workId: 'sw-atlas-mare', editionId: 'ed-am-1', shelfCode: 'E02-P02', spineWidthCm: 4.9, acquiredAt: '2026-02-04', pricePaid: null }, // valor ausente
  { id: 'cp-es-1', workId: 'sw-estuario-1', editionId: 'ed-es-1', shelfCode: 'E02-P02', spineWidthCm: 4.7, acquiredAt: '2025-08-11', pricePaid: 94.0 },
  { id: 'cp-es-2', workId: 'sw-estuario-2', editionId: 'ed-es-2', shelfCode: 'E03-P01', spineWidthCm: 4.4, acquiredAt: '2025-09-02', pricePaid: 98.0 },
  { id: 'cp-es-3', workId: 'sw-estuario-3', editionId: 'ed-es-3', shelfCode: 'E03-P01', spineWidthCm: 4.8, acquiredAt: '2026-03-08', pricePaid: 109.9 },
  { id: 'cp-cp-1', workId: 'sw-caderno-pedra', editionId: 'ed-cp-1', shelfCode: 'E01-P01', spineWidthCm: 1.1, acquiredAt: '2025-06-15', pricePaid: 34.0 },
  { id: 'cp-mt-1', workId: 'sw-margens-tardias', editionId: 'ed-mt-1', shelfCode: 'E01-P01', spineWidthCm: 1.3, acquiredAt: '2025-07-01', pricePaid: null },
  { id: 'cp-ms-1', workId: 'sw-mosteiro-sal', editionId: 'ed-ms-1', shelfCode: 'E02-P03', spineWidthCm: null, acquiredAt: '2025-04-09', pricePaid: 68.0 }, // sem medida
  { id: 'cp-rc-1', workId: 'sw-relicario-cinzas', editionId: 'ed-rc-1', shelfCode: 'E04-P01', spineWidthCm: 2.2, acquiredAt: '2026-01-27', pricePaid: 62.0 },
  { id: 'cp-np-1', workId: 'sw-noite-polaca', editionId: 'ed-np-1', shelfCode: null, spineWidthCm: 1.8, acquiredAt: '2026-03-14', pricePaid: null }, // sem localização
  { id: 'cp-mo-1', workId: 'sw-manual-orquideas', editionId: 'ed-mo-1', shelfCode: null, spineWidthCm: null, acquiredAt: '2024-12-01', pricePaid: null }, // sem localização e sem medida
];

// Histórico de leitura: "O último inverno" concluído DUAS vezes -> 1 obra, 2 conclusões, 1 releitura!
export const STATS_READING_EVENTS: StatsReadingEvent[] = [
  {
    id: 're-ui-1',
    workId: 'sw-ultimo-inverno',
    copyId: 'cp-ui-1a',
    status: 'lido',
    startedAt: '2024-06-28',
    finishedAt: '2024-07-12',
    daysToFinish: 14,
    isReread: false,
    rating: 5,
    waitDaysFromAcquisition: 110,
  },
  {
    id: 're-ui-2',
    workId: 'sw-ultimo-inverno',
    copyId: 'cp-ui-2a',
    status: 'lido',
    startedAt: '2026-02-10',
    finishedAt: '2026-02-18',
    daysToFinish: 8,
    isReread: true,
    rating: 5,
    waitDaysFromAcquisition: 23,
  },
  {
    id: 're-cv-1',
    workId: 'sw-casa-vazia',
    copyId: 'cp-cv-1',
    status: 'lido',
    startedAt: '2025-01-05',
    finishedAt: '2025-01-11',
    daysToFinish: 6,
    isReread: false,
    rating: 4,
    waitDaysFromAcquisition: 155,
  },
  {
    id: 're-cn-1',
    workId: 'sw-cartas-nevoa',
    copyId: 'cp-cn-1',
    status: 'lido',
    startedAt: '2025-05-02',
    finishedAt: '2025-05-19',
    daysToFinish: 17,
    isReread: false,
    rating: 4,
    waitDaysFromAcquisition: 72,
  },
  {
    id: 're-cp-1',
    workId: 'sw-caderno-pedra',
    copyId: 'cp-cp-1',
    status: 'lido',
    startedAt: '2025-10-03',
    finishedAt: '2025-10-05',
    daysToFinish: 2,
    isReread: false,
    rating: 5,
    waitDaysFromAcquisition: 110,
  },
  {
    id: 're-mt-1',
    workId: 'sw-margens-tardias',
    copyId: 'cp-mt-1',
    status: 'lido',
    startedAt: null, // sem data de início -> tempo médio ignora ausência
    finishedAt: '2026-01-14',
    daysToFinish: null,
    isReread: false,
    rating: 4,
    waitDaysFromAcquisition: null,
  },
  {
    id: 're-rc-1',
    workId: 'sw-relicario-cinzas',
    copyId: 'cp-rc-1',
    status: 'lido',
    startedAt: '2026-02-22',
    finishedAt: '2026-03-04',
    daysToFinish: 10,
    isReread: false,
    rating: 5,
    waitDaysFromAcquisition: 26,
  },
  {
    id: 're-ms-1',
    workId: 'sw-mosteiro-sal',
    copyId: 'cp-ms-1',
    status: 'abandonado',
    startedAt: '2025-07-02',
    finishedAt: null,
    daysToFinish: null,
    isReread: false,
    rating: null,
    waitDaysFromAcquisition: 84,
  },
  {
    id: 're-np-1',
    workId: 'sw-noite-polaca',
    copyId: 'cp-np-1',
    status: 'lendo',
    startedAt: '2026-03-20',
    finishedAt: null,
    daysToFinish: null,
    isReread: false,
    rating: null,
    waitDaysFromAcquisition: 6,
  },
];

export const STATS_REPRESENTATION: StatsRepresentationEntry[] = [
  {
    workId: 'sw-relicario-cinzas',
    axis: 'protagonismo',
    dimension: 'neurodivergencia',
    label: 'Protagonista neurodivergente',
    hasSpoiler: false,
  },
  {
    workId: 'sw-relicario-cinzas',
    axis: 'culturas',
    dimension: 'racial_etnica',
    label: 'Comunidade costeira sul-americana fictícia',
    hasSpoiler: true,
    spoilerDetail: 'O desfecho revela o pacto linguístico que protege o arquivo da comunidade.',
  },
  {
    workId: 'sw-ultimo-inverno',
    axis: 'protagonismo',
    dimension: 'lgbtqia',
    label: 'Protagonista sáfica',
    hasSpoiler: false,
  },
  {
    workId: 'sw-ultimo-inverno',
    axis: 'secundarios',
    dimension: 'deficiencia',
    label: 'Mentor com baixa visão',
    hasSpoiler: true,
    spoilerDetail: 'A perda de visão ocorre no início do segundo ato durante o incêndio do arquivo.',
  },
  {
    workId: 'sw-estuario-1',
    axis: 'protagonismo',
    dimension: 'racial_etnica',
    label: 'Protagonismo negro',
    hasSpoiler: false,
  },
  {
    workId: 'sw-estuario-1',
    axis: 'contextos',
    dimension: 'religiosa',
    label: 'Tradição espiritual fluvial fictícia',
    hasSpoiler: false,
  },
  {
    workId: 'sw-caderno-pedra',
    axis: 'protagonismo',
    dimension: 'genero',
    label: 'Eu lírico não binário',
    hasSpoiler: false,
  },
  {
    workId: 'sw-caderno-pedra',
    axis: 'protagonismo',
    dimension: 'lgbtqia',
    label: 'Vivência queer explícita',
    hasSpoiler: false,
  },
  {
    workId: 'sw-casa-vazia',
    axis: 'secundarios',
    dimension: 'neurodivergencia',
    label: 'Irmão com diagnóstico tardio de TDAH',
    hasSpoiler: false,
  },
  {
    workId: 'sw-mosteiro-sal',
    axis: 'contextos',
    dimension: 'religiosa',
    label: 'Ordem monástica mediterrânea',
    hasSpoiler: false,
  },
];

export const STATS_SERIES: StatsSeries[] = [
  {
    id: 'ss-estuario',
    name: 'Crônicas do Estuário',
    universe: 'Arquipélago de Ferro',
    editorialStatus: 'em_publicacao',
    volumes: [
      { number: 1, title: 'Maré de ferro', required: true, published: true, owned: true, read: false, pages: 512 },
      { number: 2, title: 'Os sinos do delta', required: true, published: true, owned: true, read: false, pages: 540 },
      { number: 3, title: 'Torre das águas paradas', required: true, published: true, owned: true, read: false, pages: 586 },
      { number: 4, title: 'Volume 4 (anunciado)', required: true, published: false, owned: false, read: false, pages: null },
    ],
  },
  {
    id: 'ss-mar-cinza',
    name: 'Duologia Mar Cinza',
    universe: 'Costa Atlântica',
    editorialStatus: 'finalizada',
    volumes: [
      { number: 1, title: 'Cartas sob a névoa', required: true, published: true, owned: true, read: true, pages: 416 },
      { number: 2, title: 'Atlas da maré baixa', required: true, published: true, owned: true, read: false, pages: 388 },
      { number: 3, title: 'Contos da travessia (extra)', required: false, published: true, owned: false, read: false, pages: 164 },
    ],
  },
  {
    id: 'ss-torres-vento',
    name: 'Trilogia Torres do Vento',
    universe: 'Costa Atlântica',
    editorialStatus: 'finalizada',
    volumes: [
      { number: 1, title: 'O sino partido', required: true, published: true, owned: true, read: true, pages: 320 },
      { number: 2, title: 'A escada de pedra', required: true, published: true, owned: false, read: false, pages: 356 },
      { number: 3, title: 'Último farol', required: true, published: true, owned: false, read: false, pages: 410 },
    ],
  },
];

// 10 estantes; em E02, P01 e P02 têm mesma largura (80cm) e mesma contagem (4 exemplares) com lombadas diferentes; P03 está sem medidas
export const STATS_BOOKCASES: StatsBookcase[] = [
  {
    id: 'bc-e01',
    code: 'E01',
    name: 'Poesia e ensaios',
    room: 'Escritório',
    shelves: [
      { id: 'sh-e01-p01', code: 'E01-P01', number: 1, usableWidthCm: 80, measurementStatus: 'completa' },
      { id: 'sh-e01-p02', code: 'E01-P02', number: 2, usableWidthCm: 80, measurementStatus: 'completa' },
    ],
  },
  {
    id: 'bc-e02',
    code: 'E02',
    name: 'Fantasia e gótico',
    room: 'Sala',
    shelves: [
      { id: 'sh-e02-p01', code: 'E02-P01', number: 1, usableWidthCm: 80, measurementStatus: 'completa', note: '4 exemplares com lombadas finas' },
      { id: 'sh-e02-p02', code: 'E02-P02', number: 2, usableWidthCm: 80, measurementStatus: 'completa', note: '4 exemplares com lombadas largas' },
      { id: 'sh-e02-p03', code: 'E02-P03', number: 3, usableWidthCm: null, measurementStatus: 'sem_medidas', note: 'Largura útil e lombadas pendentes' },
    ],
  },
  {
    id: 'bc-e03',
    code: 'E03',
    name: 'Séries em publicação',
    room: 'Sala',
    shelves: [
      { id: 'sh-e03-p01', code: 'E03-P01', number: 1, usableWidthCm: 80, measurementStatus: 'completa' },
    ],
  },
  {
    id: 'bc-e04',
    code: 'E04',
    name: 'Ficção científica',
    room: 'Escritório',
    shelves: [
      { id: 'sh-e04-p01', code: 'E04-P01', number: 1, usableWidthCm: 75, measurementStatus: 'parcial', note: 'Aguardando conferência de folga lateral' },
    ],
  },
  {
    id: 'bc-e05',
    code: 'E05',
    name: 'Literatura brasileira',
    room: 'Sala',
    shelves: [
      { id: 'sh-e05-p01', code: 'E05-P01', number: 1, usableWidthCm: 80, measurementStatus: 'estimativa', note: 'Ocupação estimada a partir do formato' },
    ],
  },
  {
    id: 'bc-e06',
    code: 'E06',
    name: 'História e mito',
    room: 'Corredor',
    shelves: [
      { id: 'sh-e06-p01', code: 'E06-P01', number: 1, usableWidthCm: 70, measurementStatus: 'completa' },
    ],
  },
  {
    id: 'bc-e07',
    code: 'E07',
    name: 'Romance e drama',
    room: 'Quarto',
    shelves: [
      { id: 'sh-e07-p01', code: 'E07-P01', number: 1, usableWidthCm: 80, measurementStatus: 'completa' },
    ],
  },
  {
    id: 'bc-e08',
    code: 'E08',
    name: 'Edições especiais',
    room: 'Sala',
    shelves: [
      { id: 'sh-e08-p01', code: 'E08-P01', number: 1, usableWidthCm: 65, measurementStatus: 'parcial', note: 'Caixa comemorativa sem espessura registrada' },
    ],
  },
  {
    id: 'bc-e09',
    code: 'E09',
    name: 'Emprestados e fila',
    room: 'Corredor',
    shelves: [
      { id: 'sh-e09-p01', code: 'E09-P01', number: 1, usableWidthCm: null, measurementStatus: 'sem_medidas' },
    ],
  },
  {
    id: 'bc-e10',
    code: 'E10',
    name: 'Reserva e arquivo',
    room: 'Escritório',
    shelves: [
      { id: 'sh-e10-p01', code: 'E10-P01', number: 1, usableWidthCm: 80, measurementStatus: 'estimativa' },
    ],
  },
];

// Referência direta para o conjunto de coocorrência exibido em Explorar
export const EXPLORE_COOCCURRENCE_IMORTALIDADE_LUTO = EXPLORE_PREVIEW_WORKS.filter(
  (w) =>
    w.termIds.includes('arco-tema-imortalidade') &&
    w.termIds.includes('arco-tema-luto')
);

export function createInitialStatsPreviewState(): StatsPreviewState {
  return {
    activeTab: 'visao_geral',
    overviewUnit: 'obras',
    overviewPeriod: 'tudo',
    overviewSection: 'resumo',
    overviewAcquisitionsOpen: false,
    diversityUnit: 'autores',
    diversityPeriod: 'tudo',
    diversityShowTable: false,
    diversityDenominator: 'disponivel',
    diversitySelectedFilter: null,
    repAxis: 'todos',
    repDimension: 'todos',
    repRevealSpoilers: false,
    genresSortBy: 'volume',
    genresPeriod: 'tudo',
    selectedGenre: null,
    themesSelectedPair: null,
    themesKindFilter: 'tema',
    tropesKindFilter: 'todos',
    tropesGenreFilter: 'todos',
    tropesAuthorFilter: 'todos',
    tropesFavoritesOnly: false,
    tropesSelectedIds: [],
    vibeCategory: 'criaturas',
    vibeGenreFilter: 'todos',
    vibeSortBy: 'volume',
    readingPeriod: 'tudo',
    selectedBookcaseId: 'bc-e02',
    relocationDraft: null,
    relocationApplied: {},
    expandedSeriesIds: ['ss-estuario'],
    pivot: {
      unit: 'obras',
      rowDim: 'genero',
      colMode: 'tenho_li_pct',
      metric: 'contagem',
      period: 'tudo',
      genreFilter: 'todos',
      format: 'tabela',
      mobilePane: 'resultado',
    },
    savedAnalyses: [
      {
        id: 'sa-inicial',
        name: 'Gêneros: volume × taxa lida',
        createdAt: '2026-03-18',
        unit: 'obras',
        rowDim: 'genero',
        colMode: 'tenho_li_pct',
        metric: 'contagem',
        period: 'tudo',
        format: 'tabela',
      },
    ],
    drilldown: null,
    previousFilterNote: null,
    showExportPreview: false,
    showLegacyStats: false,
    toastMessage: null,
  };
}

// ---------- Helpers estatísticos puros ----------

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function average(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function matchesPeriod(dateStr: string | null, period: PeriodFilter): boolean {
  if (period === 'tudo') return true;
  if (!dateStr) return false;
  if (period === '2026') return dateStr.startsWith('2026');
  if (period === '2025') return dateStr.startsWith('2025');
  // Últimos 12 meses tendo 2026-03-31 como referência determinística da amostra
  return dateStr >= '2025-04-01' && dateStr <= '2026-12-31';
}

export function formatCurrencyBRL(value: number | null): string {
  if (value === null) return '—';
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatCmBR(value: number | null): string {
  if (value === null) return '—';
  return `${value.toFixed(1).replace('.', ',')} cm`;
}

// 11.01 Visão geral por unidade (Exemplares | Obras | Edições)
export interface UnitPageStats {
  unit: AnalysisUnit;
  totalCount: number;
  totalPages: number;
  withPagesCount: number;
  missingPagesCount: number;
  avgPages: number | null;
  medianPages: number | null;
  byPublisher: Array<{ label: string; count: number; workIds: string[] }>;
  byFormat: Array<{ label: string; count: number; workIds: string[] }>;
  byLanguage: Array<{ label: string; count: number; workIds: string[] }>;
  byDecade: Array<{ label: string; count: number; workIds: string[] }>;
}

export function computeUnitPageStats(unit: AnalysisUnit): UnitPageStats {
  const editionsById = new Map(STATS_EDITIONS.map((e) => [e.id, e]));
  const worksById = new Map(STATS_WORKS.map((w) => [w.id, w]));

  const rows: Array<{
    workId: string;
    pages: number | null;
    publisher: string;
    format: string;
    language: string;
    decade: string;
  }> = [];

  if (unit === 'exemplares') {
    for (const copy of STATS_COPIES) {
      const ed = editionsById.get(copy.editionId);
      if (!ed) continue;
      rows.push({
        workId: copy.workId,
        pages: ed.pages,
        publisher: ed.publisher,
        format: ed.format,
        language: ed.language,
        decade: ed.decade,
      });
    }
  } else if (unit === 'edicoes') {
    for (const ed of STATS_EDITIONS) {
      rows.push({
        workId: ed.workId,
        pages: ed.pages,
        publisher: ed.publisher,
        format: ed.format,
        language: ed.language,
        decade: ed.decade,
      });
    }
  } else {
    // Obras: usa a primeira edição cadastrada como referência editorial da obra
    for (const work of STATS_WORKS) {
      const primaryEd = STATS_EDITIONS.find((e) => e.workId === work.id);
      const decadeNum = Math.floor(work.firstPublicationYear / 10) * 10;
      rows.push({
        workId: work.id,
        pages: primaryEd?.pages ?? null,
        publisher: primaryEd?.publisher ?? 'Sem editora',
        format: primaryEd?.format ?? 'Não informado',
        language: work.originalLanguage,
        decade: `${decadeNum}s`,
      });
    }
  }

  const validPages = rows.filter((r) => typeof r.pages === 'number').map((r) => r.pages as number);
  const group = (getter: (r: (typeof rows)[number]) => string) => {
    const map = new Map<string, { count: number; workIds: Set<string> }>();
    for (const r of rows) {
      const key = getter(r);
      const prev = map.get(key) ?? { count: 0, workIds: new Set<string>() };
      prev.count += 1;
      prev.workIds.add(r.workId);
      map.set(key, prev);
    }
    return [...map.entries()]
      .map(([label, v]) => ({ label, count: v.count, workIds: [...v.workIds] }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'pt-BR'));
  };

  // Sanity guard to avoid unused warning
  void worksById;

  return {
    unit,
    totalCount: rows.length,
    totalPages: validPages.reduce((a, b) => a + b, 0),
    withPagesCount: validPages.length,
    missingPagesCount: rows.length - validPages.length,
    avgPages: average(validPages),
    medianPages: median(validPages),
    byPublisher: group((r) => r.publisher),
    byFormat: group((r) => r.format),
    byLanguage: group((r) => r.language),
    byDecade: group((r) => r.decade).sort((a, b) => a.label.localeCompare(b.label)),
  };
}

// 11.02 Autoria e diversidade
export interface DiversityBucket {
  key: string;
  label: string;
  owned: number;
  read: number;
  pctOwned: number;
  pctRead: number;
  workIds: string[];
  authorIds: string[];
}

export interface DiversityDimensionReport {
  dimension: 'genero' | 'etnia' | 'nacionalidade' | 'regiao';
  title: string;
  allowMultiple: boolean;
  eligibleTotal: number;
  withDataTotal: number;
  missingTotal: number;
  buckets: DiversityBucket[];
}

export function computeDiversityReport(
  unit: DiversityUnit,
  period: PeriodFilter,
  denominatorMode: 'disponivel' | 'elegivel'
): DiversityDimensionReport[] {
  const worksById = new Map(STATS_WORKS.map((w) => [w.id, w]));
  const authorsById = new Map(STATS_AUTHORS.map((a) => [a.id, a]));
  const readWorkIdsInPeriod = new Set(
    STATS_READING_EVENTS.filter((e) => e.status === 'lido' && matchesPeriod(e.finishedAt, period)).map((e) => e.workId)
  );

  // Constrói registros conforme a unidade escolhida
  type Entry = { key: string; author: StatsAuthor; workId: string; isRead: boolean };
  const entries: Entry[] = [];

  if (unit === 'autores') {
    for (const a of STATS_AUTHORS) {
      const works = STATS_WORKS.filter((w) => w.authorIds.includes(a.id));
      const readAny = works.some((w) => readWorkIdsInPeriod.has(w.id));
      entries.push({ key: a.id, author: a, workId: works[0]?.id ?? '', isRead: readAny });
    }
  } else if (unit === 'obras') {
    for (const w of STATS_WORKS) {
      for (const aId of w.authorIds) {
        const a = authorsById.get(aId);
        if (a) {
          entries.push({ key: `${w.id}:${a.id}`, author: a, workId: w.id, isRead: readWorkIdsInPeriod.has(w.id) });
        }
      }
    }
  } else if (unit === 'exemplares') {
    for (const c of STATS_COPIES) {
      const w = worksById.get(c.workId);
      if (!w) continue;
      for (const aId of w.authorIds) {
        const a = authorsById.get(aId);
        if (a) {
          entries.push({ key: `${c.id}:${a.id}`, author: a, workId: w.id, isRead: readWorkIdsInPeriod.has(w.id) });
        }
      }
    }
  } else {
    // leituras
    for (const ev of STATS_READING_EVENTS.filter((e) => e.status === 'lido' && matchesPeriod(e.finishedAt, period))) {
      const w = worksById.get(ev.workId);
      if (!w) continue;
      for (const aId of w.authorIds) {
        const a = authorsById.get(aId);
        if (a) {
          entries.push({ key: `${ev.id}:${a.id}`, author: a, workId: w.id, isRead: true });
        }
      }
    }
  }

  const buildDim = (
    dimension: DiversityDimensionReport['dimension'],
    title: string,
    allowMultiple: boolean,
    extract: (a: StatsAuthor) => string[] | null
  ): DiversityDimensionReport => {
    const eligibleTotal = entries.length;
    const withDataEntries = entries.filter((e) => {
      const vals = extract(e.author);
      return Array.isArray(vals) && vals.length > 0;
    });
    const withDataTotal = withDataEntries.length;
    const denom = denominatorMode === 'disponivel' ? withDataTotal : eligibleTotal;
    const bucketMap = new Map<string, { owned: number; read: number; workIds: Set<string>; authorIds: Set<string> }>();

    for (const e of withDataEntries) {
      const vals = extract(e.author) ?? [];
      for (const v of vals) {
        const curr = bucketMap.get(v) ?? { owned: 0, read: 0, workIds: new Set<string>(), authorIds: new Set<string>() };
        curr.owned += 1;
        if (e.isRead) curr.read += 1;
        if (e.workId) curr.workIds.add(e.workId);
        curr.authorIds.add(e.author.id);
        bucketMap.set(v, curr);
      }
    }

    // For authors unit, include ALL works of matching authors in drilldown
    const buckets: DiversityBucket[] = [...bucketMap.entries()]
      .map(([label, d]) => {
        const expandedWorkIds =
          unit === 'autores'
            ? STATS_WORKS.filter((w) => w.authorIds.some((id) => d.authorIds.has(id))).map((w) => w.id)
            : [...d.workIds];
        return {
          key: label,
          label,
          owned: d.owned,
          read: d.read,
          pctOwned: denom > 0 ? Math.round((d.owned / denom) * 1000) / 10 : 0,
          pctRead: denom > 0 ? Math.round((d.read / denom) * 1000) / 10 : 0,
          workIds: expandedWorkIds,
          authorIds: [...d.authorIds],
        };
      })
      .sort((a, b) => b.owned - a.owned || a.label.localeCompare(b.label, 'pt-BR'));

    return {
      dimension,
      title,
      allowMultiple,
      eligibleTotal,
      withDataTotal,
      missingTotal: eligibleTotal - withDataTotal,
      buckets,
    };
  };

  return [
    buildDim('genero', 'Gênero autodeclarado', false, (a) => (a.gender ? [a.gender] : null)),
    buildDim('etnia', 'Identidade racial e étnica', true, (a) => a.ethnicIdentity),
    buildDim('nacionalidade', 'Nacionalidade', true, (a) => a.nationalities),
    buildDim('regiao', 'Região geográfica', true, (a) => (a.regions.length ? a.regions : null)),
  ];
}

// 11.04 Gêneros e subgêneros
export interface GenreRow {
  genre: string;
  ownedWorks: number;
  readWorks: number;
  pctRead: number;
  avgPages: number | null;
  avgRating: number | null;
  ratingCount: number;
  subgenres: string[];
  combinations: string[];
  shelves: string[];
  workIds: string[];
  readWorkIds: string[];
  hasMultiGenreOverlap: boolean;
}

export function computeGenresReport(period: PeriodFilter, sortBy: 'volume' | 'percentual'): GenreRow[] {
  const readInPeriod = new Set(
    STATS_READING_EVENTS.filter((e) => e.status === 'lido' && matchesPeriod(e.finishedAt, period)).map((e) => e.workId)
  );
  const allGenres = [...new Set(STATS_WORKS.flatMap((w) => w.genres))];
  const rows: GenreRow[] = allGenres.map((genre) => {
    const works = STATS_WORKS.filter((w) => w.genres.includes(genre));
    const readWorks = works.filter((w) => readInPeriod.has(w.id));
    const pages = works
      .map((w) => STATS_EDITIONS.find((e) => e.workId === w.id)?.pages ?? null)
      .filter((p): p is number => typeof p === 'number');
    const ratings = works.map((w) => w.rating).filter((r): r is number => typeof r === 'number');
    const combos = new Set<string>();
    const shelves = new Set<string>();
    const subgenres = new Set<string>();
    let hasMultiGenreOverlap = false;

    for (const w of works) {
      w.subgenres.forEach((sg) => subgenres.add(sg));
      if (w.genres.length > 1) {
        hasMultiGenreOverlap = true;
        w.genres.filter((g) => g !== genre).forEach((g) => combos.add(g));
      }
      STATS_COPIES.filter((c) => c.workId === w.id).forEach((c) => {
        if (c.shelfCode) shelves.add(c.shelfCode);
      });
    }

    return {
      genre,
      ownedWorks: works.length,
      readWorks: readWorks.length,
      pctRead: works.length > 0 ? Math.round((readWorks.length / works.length) * 1000) / 10 : 0,
      avgPages: average(pages),
      avgRating: average(ratings),
      ratingCount: ratings.length,
      subgenres: [...subgenres],
      combinations: [...combos],
      shelves: [...shelves].sort(),
      workIds: works.map((w) => w.id),
      readWorkIds: readWorks.map((w) => w.id),
      hasMultiGenreOverlap,
    };
  });

  return rows.sort((a, b) =>
    sortBy === 'percentual'
      ? b.pctRead - a.pctRead || b.ownedWorks - a.ownedWorks
      : b.ownedWorks - a.ownedWorks || b.pctRead - a.pctRead
  );
}

// 11.05 Temáticas e conceitos (interseção Imortalidade × Luto coincide com explorar!)
export function getSharedThemeWorks(themeAId: string, themeBId: string): StatsWork[] {
  return STATS_WORKS.filter(
    (w) => w.themeIds.includes(themeAId) && w.themeIds.includes(themeBId)
  );
}

// 11.06 Tropes (sem duplicar obras com múltiplos exemplares)
export function getSharedTropeWorks(tropeIds: string[], genreFilter: string, authorFilter: string, favoritesOnly: boolean): StatsWork[] {
  return STATS_WORKS.filter((w) => {
    if (genreFilter !== 'todos' && !w.genres.includes(genreFilter)) return false;
    if (authorFilter !== 'todos' && !w.authorIds.includes(authorFilter)) return false;
    if (favoritesOnly && !w.isFavorite) return false;
    return tropeIds.every((id) => w.tropeIds.includes(id));
  });
}

// 11.08 Comportamento de leitura (1 obra concluída duas vezes = 1 obra, 2 conclusões, 1 releitura)
export interface ReadingBehaviorSummary {
  uniqueReadWorks: number;
  totalCompletions: number;
  rereadsCount: number;
  firstReadsCount: number;
  registeredPagesRead: number;
  avgDaysToFinish: number | null;
  daysSampleCount: number;
  avgWaitDays: number | null;
  waitSampleCount: number;
  abandonedCount: number;
  readingNowCount: number;
  unreadWorksCount: number;
  ratingsCount: number;
  avgRating: number | null;
  acquiredInPeriod: number;
  finishedInPeriod: number;
}

export function computeReadingBehavior(period: PeriodFilter): ReadingBehaviorSummary {
  const completions = STATS_READING_EVENTS.filter((e) => e.status === 'lido' && matchesPeriod(e.finishedAt, period));
  const uniqueReadIds = new Set(completions.map((e) => e.workId));
  const rereads = completions.filter((e) => e.isReread);
  const firstReads = completions.filter((e) => !e.isReread);
  const pagesRead = completions.reduce((sum, ev) => {
    const ed = STATS_EDITIONS.find((e) => e.workId === ev.workId);
    return sum + (ed?.pages ?? 0);
  }, 0);
  const days = completions.map((e) => e.daysToFinish).filter((v): v is number => typeof v === 'number');
  const waits = completions.map((e) => e.waitDaysFromAcquisition).filter((v): v is number => typeof v === 'number');
  const ratings = completions.map((e) => e.rating).filter((v): v is number => typeof v === 'number');
  const acquired = STATS_COPIES.filter((c) => matchesPeriod(c.acquiredAt, period));

  return {
    uniqueReadWorks: uniqueReadIds.size,
    totalCompletions: completions.length,
    rereadsCount: rereads.length,
    firstReadsCount: firstReads.length,
    registeredPagesRead: pagesRead,
    avgDaysToFinish: average(days),
    daysSampleCount: days.length,
    avgWaitDays: average(waits),
    waitSampleCount: waits.length,
    abandonedCount: STATS_WORKS.filter((w) => w.status === 'abandonado').length,
    readingNowCount: STATS_WORKS.filter((w) => w.status === 'lendo').length,
    unreadWorksCount: STATS_WORKS.filter((w) => w.status === 'nao_lido').length,
    ratingsCount: ratings.length,
    avgRating: average(ratings),
    acquiredInPeriod: acquired.length,
    finishedInPeriod: completions.length,
  };
}

// 11.09 Séries e universos
export interface SeriesHealthSummary {
  series: StatsSeries;
  publishedRequiredCount: number;
  ownedPublishedRequiredCount: number;
  readPublishedRequiredCount: number;
  missingPublishedRequiredCount: number;
  extrasCount: number;
  upToDateWithPublished: boolean;
  editorialClosed: boolean;
  startedReading: boolean;
  notStarted: boolean;
  remainingKnownPages: number;
}

export function computeSeriesHealth(series: StatsSeries): SeriesHealthSummary {
  const pubReq = series.volumes.filter((v) => v.required && v.published);
  const ownedPubReq = pubReq.filter((v) => v.owned);
  const readPubReq = pubReq.filter((v) => v.read);
  const missingPubReq = pubReq.filter((v) => !v.owned);
  const extras = series.volumes.filter((v) => !v.required);
  const remainingKnownPages = series.volumes
    .filter((v) => v.required && v.published && !v.read && typeof v.pages === 'number')
    .reduce((acc, v) => acc + (v.pages as number), 0);

  return {
    series,
    publishedRequiredCount: pubReq.length,
    ownedPublishedRequiredCount: ownedPubReq.length,
    readPublishedRequiredCount: readPubReq.length,
    missingPublishedRequiredCount: missingPubReq.length,
    extrasCount: extras.length,
    upToDateWithPublished: missingPubReq.length === 0 && pubReq.length > 0,
    editorialClosed: series.editorialStatus === 'finalizada',
    startedReading: readPubReq.length > 0,
    notStarted: readPubReq.length === 0,
    remainingKnownPages,
  };
}

// 11.10 Organização física (com suporte a simulação de realocação em memória)
export interface ShelfOccupancySummary {
  shelf: StatsShelf;
  copies: StatsCopy[];
  measuredWidthCm: number;
  unmeasuredCopiesCount: number;
  effectiveStatus: MeasurementStatus;
  occupancyPct: number | null; // null quando sem largura útil ou sem medidas completas
  freeWidthCm: number | null;
}

export function computeShelfOccupancy(
  shelf: StatsShelf,
  relocationApplied: Record<string, string>
): ShelfOccupancySummary {
  const copies = STATS_COPIES.filter((c) => {
    const loc = relocationApplied[c.id] ?? c.shelfCode;
    return loc === shelf.code;
  });
  const measured = copies.filter((c) => typeof c.spineWidthCm === 'number');
  const unmeasuredCopiesCount = copies.length - measured.length;
  const measuredWidthCm = Math.round(measured.reduce((acc, c) => acc + (c.spineWidthCm ?? 0), 0) * 10) / 10;

  let effectiveStatus: MeasurementStatus = shelf.measurementStatus;
  if (shelf.usableWidthCm === null) {
    effectiveStatus = 'sem_medidas';
  } else if (unmeasuredCopiesCount > 0 && shelf.measurementStatus === 'completa') {
    effectiveStatus = 'parcial';
  }

  const canComputeExact = shelf.usableWidthCm !== null && effectiveStatus === 'completa' && unmeasuredCopiesCount === 0;
  const occupancyPct =
    shelf.usableWidthCm !== null && (effectiveStatus === 'completa' || effectiveStatus === 'estimativa') && measuredWidthCm > 0
      ? Math.round((measuredWidthCm / shelf.usableWidthCm) * 1000) / 10
      : null;

  return {
    shelf,
    copies,
    measuredWidthCm,
    unmeasuredCopiesCount,
    effectiveStatus,
    occupancyPct,
    freeWidthCm: canComputeExact && shelf.usableWidthCm !== null ? Math.round((shelf.usableWidthCm - measuredWidthCm) * 10) / 10 : null,
  };
}

// 11.11 Construtor de relatório cruzado
export interface PivotRowResult {
  key: string;
  label: string;
  owned: number;
  read: number;
  unread: number;
  reading: number;
  abandoned: number;
  pctRead: number;
  avgPages: number | null;
  medianPages: number | null;
  sumPages: number;
  workIds: string[];
}

export function isPivotCombinationCompatible(
  unit: AnalysisUnit,
  colMode: PivotColMode,
  metric: PivotMetric
): { compatible: boolean; reason?: string } {
  if (metric === 'soma_paginas' && colMode === 'tenho_li_pct') {
    return {
      compatible: false,
      reason: 'Soma de páginas não se combina com a coluna percentual lida; use “Por estado” ou “Contagem distinta”.',
    };
  }
  if (unit === 'edicoes' && colMode === 'status') {
    return {
      compatible: false,
      reason: 'Estado de leitura é registrado por obra ou exemplar, não por edição isolada.',
    };
  }
  return { compatible: true };
}

export function computePivotTable(config: {
  unit: AnalysisUnit;
  rowDim: PivotDimension;
  period: PeriodFilter;
  genreFilter: string;
}): PivotRowResult[] {
  const editionsById = new Map(STATS_EDITIONS.map((e) => [e.id, e]));
  const authorsById = new Map(STATS_AUTHORS.map((a) => [a.id, a]));
  const themesById = new Map(STATS_THEME_TAGS.map((t) => [t.id, t]));
  const readWorkIds = new Set(
    STATS_READING_EVENTS.filter((e) => e.status === 'lido' && matchesPeriod(e.finishedAt, config.period)).map((e) => e.workId)
  );

  const works = STATS_WORKS.filter((w) => config.genreFilter === 'todos' || w.genres.includes(config.genreFilter));

  interface PivotItem {
    workId: string;
    status: ReadingStatus;
    isRead: boolean;
    pages: number | null;
    labels: string[];
  }

  const items: PivotItem[] = [];
  const getLabels = (w: StatsWork, shelfCode: string | null): string[] => {
    if (config.rowDim === 'genero') return w.genres;
    if (config.rowDim === 'idioma') return [w.originalLanguage];
    if (config.rowDim === 'autoria') return w.authorIds.map((id) => authorsById.get(id)?.name ?? 'Não informado');
    if (config.rowDim === 'tema') {
      const themeLabels = w.themeIds
        .map((id) => themesById.get(id))
        .filter((t): t is StatsThemeTag => Boolean(t && t.kind === 'tema'))
        .map((t) => t.label);
      return themeLabels.length ? themeLabels : ['Sem tema'];
    }
    const bc = shelfCode ? shelfCode.split('-')[0] : 'Sem local';
    return [bc];
  };

  if (config.unit === 'exemplares') {
    for (const c of STATS_COPIES) {
      const w = works.find((item) => item.id === c.workId);
      if (!w) continue;
      const ed = editionsById.get(c.editionId);
      items.push({ workId: w.id, status: w.status, isRead: readWorkIds.has(w.id), pages: ed?.pages ?? null, labels: getLabels(w, c.shelfCode) });
    }
  } else if (config.unit === 'edicoes') {
    for (const ed of STATS_EDITIONS) {
      const w = works.find((item) => item.id === ed.workId);
      if (!w) continue;
      const copy = STATS_COPIES.find((c) => c.editionId === ed.id);
      items.push({ workId: w.id, status: w.status, isRead: readWorkIds.has(w.id), pages: ed.pages, labels: getLabels(w, copy?.shelfCode ?? null) });
    }
  } else {
    for (const w of works) {
      const ed = STATS_EDITIONS.find((e) => e.workId === w.id);
      const copy = STATS_COPIES.find((c) => c.workId === w.id);
      items.push({ workId: w.id, status: w.status, isRead: readWorkIds.has(w.id), pages: ed?.pages ?? null, labels: getLabels(w, copy?.shelfCode ?? null) });
    }
  }

  const bucket = new Map<
    string,
    { owned: number; read: number; unread: number; reading: number; abandoned: number; pages: number[]; workIds: Set<string> }
  >();

  for (const item of items) {
    for (const label of item.labels) {
      const curr = bucket.get(label) ?? {
        owned: 0,
        read: 0,
        unread: 0,
        reading: 0,
        abandoned: 0,
        pages: [],
        workIds: new Set<string>(),
      };
      curr.owned += 1;
      if (item.isRead) curr.read += 1;
      if (item.status === 'nao_lido') curr.unread += 1;
      if (item.status === 'lendo') curr.reading += 1;
      if (item.status === 'abandonado') curr.abandoned += 1;
      if (typeof item.pages === 'number') curr.pages.push(item.pages);
      curr.workIds.add(item.workId);
      bucket.set(label, curr);
    }
  }

  return [...bucket.entries()]
    .map(([label, d]) => ({
      key: label,
      label,
      owned: d.owned,
      read: d.read,
      unread: d.unread,
      reading: d.reading,
      abandoned: d.abandoned,
      pctRead: d.owned > 0 ? Math.round((d.read / d.owned) * 1000) / 10 : 0,
      avgPages: average(d.pages),
      medianPages: median(d.pages),
      sumPages: d.pages.reduce((a, b) => a + b, 0),
      workIds: [...d.workIds],
    }))
    .sort((a, b) => b.owned - a.owned || b.pctRead - a.pctRead);
}

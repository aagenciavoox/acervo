import { Book, LibraryFilterPreset } from '../types/library';

export type PreviewScenario = 'com_fila' | 'sem_fila' | 'vazio';

export type PreviewSectionId =
  | 'continuar'
  | 'pendencias'
  | 'lendo'
  | 'estantes'
  | 'recentes'
  | 'conexao'
  | 'perfil_autoria'
  | 'generos'
  | 'tematicas'
  | 'progresso_classificacao';

export interface PreviewSectionConfig {
  id: PreviewSectionId;
  label: string;
  description: string;
  optional?: boolean;
}

export const PREVIEW_SECTIONS: PreviewSectionConfig[] = [
  {
    id: 'continuar',
    label: 'Continuar organização',
    description: 'Última prateleira trabalhada e retomada de fila',
  },
  {
    id: 'pendencias',
    label: 'Pendências',
    description: 'Três motivos prioritários com contagem e revisão',
  },
  {
    id: 'lendo',
    label: 'Lendo agora',
    description: 'Capas em leitura, progresso de páginas e sorteio',
  },
  {
    id: 'estantes',
    label: 'Minhas estantes',
    description: 'Duas paredes, dez estantes e atalho para o mapa',
  },
  {
    id: 'recentes',
    label: 'Adicionados recentemente',
    description: 'Últimos exemplares incluídos no acervo',
  },
  {
    id: 'conexao',
    label: 'Conexão temática',
    description: 'Ponte entre obras com atalho para Explorar',
  },
  {
    id: 'perfil_autoria',
    label: 'Perfil de autoria',
    description: 'Distribuição de autoria e origem no acervo',
    optional: true,
  },
  {
    id: 'generos',
    label: 'Gêneros',
    description: 'Principais gêneros literários com acesso filtrado',
    optional: true,
  },
  {
    id: 'tematicas',
    label: 'Temáticas',
    description: 'Assuntos recorrentes entre as estantes',
    optional: true,
  },
  {
    id: 'progresso_classificacao',
    label: 'Progresso da classificação',
    description: 'Cobertura de local, capa, tema e revisão',
    optional: true,
  },
];

export const DEFAULT_SECTION_ORDER: PreviewSectionId[] = PREVIEW_SECTIONS.map((s) => s.id);

export interface DashboardLayoutConfig {
  order: PreviewSectionId[];
  visible: Record<PreviewSectionId, boolean>;
}

export interface PreviewQueueCode {
  code: string;
  title: string;
  isbn: string;
}

export interface PreviewShelfOption {
  shelfCode: string; // ex.: "E02-P03"
  bookcaseId: string;
  bookcaseCode: string;
  shelfId: string;
  shelfNumber: number;
  wallName: string;
  theme: string;
  checkedCount: number;
  totalCount: number;
  pausedLabel: string;
  recentCodes: PreviewQueueCode[];
}

export interface PreviewPendingReason {
  id: 'sem_localizacao' | 'sem_capa' | 'revisao';
  label: string;
  description: string;
  count: number;
  filterPreset: LibraryFilterPreset;
}

export interface PreviewReadingBook {
  id: string;
  title: string;
  author: string;
  publisher: string;
  pages: number;
  currentPage: number;
  shelfCode: string;
  coverTone: string;
  startedLabel: string;
}

export interface PreviewDrawCandidate {
  id: string;
  title: string;
  author: string;
  publisher: string;
  pages: number;
  genre: string;
  shelfCode: string;
  coverTone: string;
}

export interface PreviewBookcaseTile {
  id: string;
  code: string;
  name: string;
  wallId: 'norte' | 'sul';
  shelvesCount: number;
  booksCount: number;
  capacity: number;
  firstShelfId: string;
}

export interface PreviewWall {
  id: 'norte' | 'sul';
  name: string;
  rangeLabel: string;
  bookcases: PreviewBookcaseTile[];
}

export interface PreviewRecentBook {
  id: string;
  title: string;
  author: string;
  publisher: string;
  pages: number;
  genre: string;
  shelfCode: string;
  addedLabel: string;
  coverTone: string;
  acquisitionLabel: string;
}

export interface PreviewThematicConnection {
  title: string;
  axisLabel: string;
  summary: string;
  books: Array<{
    id: string;
    title: string;
    author: string;
    shelfCode: string;
  }>;
}

export interface PreviewKpiSummary {
  exemplares: number;
  obras: number;
  autores: number;
  lidos: number;
  semLocal: number;
  duplicados: number;
}

export interface PreviewAuthorshipProfile {
  totalAuthors: number;
  groups: Array<{ label: string; count: number; pct: number; color: string }>;
  brazilianCount: number;
  brazilianPct: number;
  foreignCount: number;
  foreignPct: number;
}

export interface PreviewGenreItem {
  label: string;
  genreKey: string;
  count: number;
  pct: number;
}

export interface PreviewThemeItem {
  label: string;
  count: number;
  shelfHint: string;
}

export interface PreviewClassificationItem {
  id: string;
  label: string;
  done: number;
  total: number;
  pct: number;
  filterPreset?: LibraryFilterPreset;
}

export type ProvisionalDestination =
  | {
      kind: 'retomar_fila';
      queue: PreviewShelfOption;
    }
  | {
      kind: 'obras';
      totalObras: number;
      totalExemplares: number;
      duplicados: number;
    }
  | {
      kind: 'primeiro_cadastro';
    }
  | {
      kind: 'livro_previa';
      book: PreviewRecentBook;
    };

export interface DashboardPreviewState {
  scenario: PreviewScenario;
  activeQueue: PreviewShelfOption | null;
  layout: DashboardLayoutConfig;
  currentReadings: PreviewReadingBook[];
  drawnBook: PreviewDrawCandidate | null;
  provisional: ProvisionalDestination | null;
}

export const PREVIEW_KPI_POPULATED: PreviewKpiSummary = {
  exemplares: 148,
  obras: 139,
  autores: 64,
  lidos: 82,
  semLocal: 9,
  duplicados: 9,
};

export const PREVIEW_KPI_EMPTY: PreviewKpiSummary = {
  exemplares: 0,
  obras: 0,
  autores: 0,
  lidos: 0,
  semLocal: 0,
  duplicados: 0,
};

export const PREVIEW_SHELF_OPTIONS: PreviewShelfOption[] = [
  {
    shelfCode: 'E02-P03',
    bookcaseId: 'bc-e02',
    bookcaseCode: 'E02',
    shelfId: 'sh-e02-3',
    shelfNumber: 3,
    wallName: 'Parede Norte',
    theme: 'Clássicos Universais — Literatura Russa e Francesa',
    checkedCount: 11,
    totalCount: 18,
    pausedLabel: 'Pausada hoje às 14:20',
    recentCodes: [
      { code: 'E02-P03-09', title: 'Cadernos do Subsolo', isbn: '978-85-7326-646-7' },
      { code: 'E02-P03-10', title: 'A Educação Sentimental', isbn: '978-85-359-1484-9' },
      { code: 'E02-P03-11', title: 'Contos de Petersburgo', isbn: '978-85-7326-412-8' },
    ],
  },
  {
    shelfCode: 'E04-P02',
    bookcaseId: 'bc-e04',
    bookcaseCode: 'E04',
    shelfId: 'sh-e04-2',
    shelfNumber: 2,
    wallName: 'Parede Norte',
    theme: 'Fantasia e Ficção Científica — Terras e Mundos',
    checkedCount: 6,
    totalCount: 16,
    pausedLabel: 'Pronta para iniciar',
    recentCodes: [
      { code: 'E04-P02-04', title: 'A Cidade e as Estrelas', isbn: '978-85-7657-320-1' },
      { code: 'E04-P02-05', title: 'Os Despossuídos', isbn: '978-85-7657-401-7' },
      { code: 'E04-P02-06', title: 'Crônicas do Observatório', isbn: '978-65-5525-114-8' },
    ],
  },
  {
    shelfCode: 'E07-P01',
    bookcaseId: 'bc-e07',
    bookcaseCode: 'E07',
    shelfId: 'sh-e07-1',
    shelfNumber: 1,
    wallName: 'Parede Sul',
    theme: 'Poesia e Contos — Cadernos Brasileiros',
    checkedCount: 4,
    totalCount: 14,
    pausedLabel: 'Pronta para iniciar',
    recentCodes: [
      { code: 'E07-P01-02', title: 'Poemas do Cais', isbn: '978-85-359-2901-0' },
      { code: 'E07-P01-03', title: 'Antologia da Manhã', isbn: '978-65-5921-044-2' },
      { code: 'E07-P01-04', title: 'Breve Inventário do Vento', isbn: '978-85-8086-712-9' },
    ],
  },
  {
    shelfCode: 'E09-P03',
    bookcaseId: 'bc-e09',
    bookcaseCode: 'E09',
    shelfId: 'sh-e09-3',
    shelfNumber: 3,
    wallName: 'Parede Sul',
    theme: 'Parcerias e Editoras — Recebidos do Trimestre',
    checkedCount: 3,
    totalCount: 12,
    pausedLabel: 'Pronta para iniciar',
    recentCodes: [
      { code: 'E09-P03-01', title: 'Diário de Travessia', isbn: '978-65-5692-310-4' },
      { code: 'E09-P03-02', title: 'Cartas do Planalto', isbn: '978-65-8649-182-1' },
      { code: 'E09-P03-03', title: 'O Jardim de Pedra', isbn: '978-65-5692-408-8' },
    ],
  },
];

export const PREVIEW_PENDING_REASONS: PreviewPendingReason[] = [
  {
    id: 'sem_localizacao',
    label: 'Sem localização definida',
    description: 'Exemplares aguardando estante e prateleira',
    count: 9,
    filterPreset: { flag: 'sem_localizacao' },
  },
  {
    id: 'sem_capa',
    label: 'Sem capa registrada',
    description: 'Fichas sem imagem ou acabamento visual',
    count: 5,
    filterPreset: { flag: 'sem_capa' },
  },
  {
    id: 'revisao',
    label: 'Aguardando revisão',
    description: 'Cadastros rápidos com metadados incompletos',
    count: 4,
    filterPreset: { flag: 'revisao' },
  },
];

export const INITIAL_PREVIEW_READINGS: PreviewReadingBook[] = [
  {
    id: 'prev-read-1',
    title: 'O Caderno das Marés',
    author: 'Beatriz Nogueira',
    publisher: 'Editora Marítima',
    pages: 288,
    currentPage: 164,
    shelfCode: 'E01-P02',
    coverTone: '#1e5641',
    startedLabel: 'Iniciado em 14/12',
  },
  {
    id: 'prev-read-2',
    title: 'Cartografia do Silêncio',
    author: 'Henrique Valadares',
    publisher: 'Meridiano',
    pages: 340,
    currentPage: 92,
    shelfCode: 'E03-P04',
    coverTone: '#2e5a88',
    startedLabel: 'Iniciado em 21/12',
  },
  {
    id: 'prev-read-3',
    title: 'Pequeno Atlas da Memória',
    author: 'Sofia Alencar',
    publisher: 'Casa Cais',
    pages: 212,
    currentPage: 180,
    shelfCode: 'E06-P01',
    coverTone: '#5e4b8b',
    startedLabel: 'Iniciado em 09/12',
  },
];

export const PREVIEW_DRAW_POOL: PreviewDrawCandidate[] = [
  {
    id: 'prev-draw-1',
    title: 'As Pontes de Lisboa',
    author: 'Mateus Sequeira',
    publisher: 'Estação Sul',
    pages: 244,
    genre: 'Romance',
    shelfCode: 'E03-P02',
    coverTone: '#3c5a47',
  },
  {
    id: 'prev-draw-2',
    title: 'Crônicas do Cerrado',
    author: 'Lúcia Mendonça',
    publisher: 'Vereda',
    pages: 196,
    genre: 'Contos',
    shelfCode: 'E01-P04',
    coverTone: '#7c5329',
  },
  {
    id: 'prev-draw-3',
    title: 'O Relojoeiro de Praga',
    author: 'Tomás Novak',
    publisher: 'Norte Editorial',
    pages: 318,
    genre: 'Mistério',
    shelfCode: 'E05-P02',
    coverTone: '#324861',
  },
  {
    id: 'prev-draw-4',
    title: 'Cadernos de Inverno',
    author: 'Clara Vasconcelos',
    publisher: 'Oficina Breve',
    pages: 152,
    genre: 'Ensaios',
    shelfCode: 'E06-P03',
    coverTone: '#6b3a47',
  },
  {
    id: 'prev-draw-5',
    title: 'A Casa das Jabuticabeiras',
    author: 'Renato Magalhães',
    publisher: 'Quintal',
    pages: 276,
    genre: 'Literatura Brasileira',
    shelfCode: 'E01-P05',
    coverTone: '#255240',
  },
];

export const PREVIEW_WALLS: PreviewWall[] = [
  {
    id: 'norte',
    name: 'Parede Norte',
    rangeLabel: 'Estantes E01 a E05',
    bookcases: [
      { id: 'bc-e01', code: 'E01', name: 'Literatura Brasileira', wallId: 'norte', shelvesCount: 8, booksCount: 22, capacity: 32, firstShelfId: 'sh-e01-1' },
      { id: 'bc-e02', code: 'E02', name: 'Clássicos Universais', wallId: 'norte', shelvesCount: 8, booksCount: 18, capacity: 32, firstShelfId: 'sh-e02-3' },
      { id: 'bc-e03', code: 'E03', name: 'Ficção Contemporânea', wallId: 'norte', shelvesCount: 7, booksCount: 19, capacity: 28, firstShelfId: 'sh-e03-1' },
      { id: 'bc-e04', code: 'E04', name: 'Fantasia e Ficção Científica', wallId: 'norte', shelvesCount: 7, booksCount: 16, capacity: 28, firstShelfId: 'sh-e04-1' },
      { id: 'bc-e05', code: 'E05', name: 'Mistério e Thriller', wallId: 'norte', shelvesCount: 7, booksCount: 11, capacity: 28, firstShelfId: 'sh-e05-1' },
    ],
  },
  {
    id: 'sul',
    name: 'Parede Sul',
    rangeLabel: 'Estantes E06 a E10',
    bookcases: [
      { id: 'bc-e06', code: 'E06', name: 'Não Ficção e Ensaios', wallId: 'sul', shelvesCount: 7, booksCount: 15, capacity: 28, firstShelfId: 'sh-e06-1' },
      { id: 'bc-e07', code: 'E07', name: 'Poesia e Contos', wallId: 'sul', shelvesCount: 7, booksCount: 12, capacity: 28, firstShelfId: 'sh-e07-1' },
      { id: 'bc-e08', code: 'E08', name: 'Biografias e Memórias', wallId: 'sul', shelvesCount: 7, booksCount: 10, capacity: 28, firstShelfId: 'sh-e08-1' },
      { id: 'bc-e09', code: 'E09', name: 'Parcerias e Editoras', wallId: 'sul', shelvesCount: 7, booksCount: 11, capacity: 28, firstShelfId: 'sh-e09-1' },
      { id: 'bc-e10', code: 'E10', name: 'Triagem e Desapego', wallId: 'sul', shelvesCount: 6, booksCount: 5, capacity: 24, firstShelfId: 'sh-e10-1' },
    ],
  },
];

export const PREVIEW_RECENT_BOOKS: PreviewRecentBook[] = [
  {
    id: 'prev-rec-1',
    title: 'Contos de Petersburgo',
    author: 'Nikolai Gógol',
    publisher: 'Editora 34',
    pages: 264,
    genre: 'Contos',
    shelfCode: 'E02-P03',
    addedLabel: 'Hoje',
    coverTone: '#2f4558',
    acquisitionLabel: 'Comprado',
  },
  {
    id: 'prev-rec-2',
    title: 'Diário de Travessia',
    author: 'Helena Bastos',
    publisher: 'Oficina do Sul',
    pages: 184,
    genre: 'Não Ficção',
    shelfCode: 'E09-P03',
    addedLabel: 'Ontem',
    coverTone: '#1e5641',
    acquisitionLabel: 'Recebido',
  },
  {
    id: 'prev-rec-3',
    title: 'Crônicas do Cerrado',
    author: 'Lúcia Mendonça',
    publisher: 'Vereda',
    pages: 196,
    genre: 'Contos',
    shelfCode: 'E01-P04',
    addedLabel: '27/12',
    coverTone: '#7c5329',
    acquisitionLabel: 'Presente',
  },
  {
    id: 'prev-rec-4',
    title: 'O Jardim de Pedra',
    author: 'Afonso Peixoto',
    publisher: 'Casa Cais',
    pages: 232,
    genre: 'Romance',
    shelfCode: 'Sem local',
    addedLabel: '24/12',
    coverTone: '#594263',
    acquisitionLabel: 'Comprado',
  },
];

export const PREVIEW_THEMATIC_CONNECTION: PreviewThematicConnection = {
  title: 'Memória e paisagem na narrativa contemporânea',
  axisLabel: 'Eixo temático · 3 títulos no acervo',
  summary:
    'Três obras de estantes diferentes compartilham a escrita da memória ligada ao território, ao mar e às pequenas geografias afetivas.',
  books: [
    { id: 'prev-read-1', title: 'O Caderno das Marés', author: 'Beatriz Nogueira', shelfCode: 'E01-P02' },
    { id: 'prev-read-3', title: 'Pequeno Atlas da Memória', author: 'Sofia Alencar', shelfCode: 'E06-P01' },
    { id: 'prev-rec-3', title: 'Crônicas do Cerrado', author: 'Lúcia Mendonça', shelfCode: 'E01-P04' },
  ],
};

// Optional blocks (fictional preview data, isolated in memory)
export const PREVIEW_AUTHORSHIP_PROFILE: PreviewAuthorshipProfile = {
  totalAuthors: 64,
  groups: [
    { label: 'Autoras mulheres', count: 37, pct: 58, color: '#1e5641' },
    { label: 'Autores homens', count: 23, pct: 36, color: '#2e5a88' },
    { label: 'Coletivos e não binários', count: 4, pct: 6, color: '#5e4b8b' },
  ],
  brazilianCount: 29,
  brazilianPct: 45,
  foreignCount: 35,
  foreignPct: 55,
};

export const PREVIEW_GENRES_SUMMARY: PreviewGenreItem[] = [
  { label: 'Romance', genreKey: 'Romance', count: 54, pct: 36 },
  { label: 'Não Ficção', genreKey: 'Não Ficção', count: 31, pct: 21 },
  { label: 'Contos', genreKey: 'Contos', count: 24, pct: 16 },
  { label: 'Ficção Científica', genreKey: 'Ficção Científica', count: 21, pct: 14 },
  { label: 'Poesia', genreKey: 'Poesia', count: 18, pct: 12 },
];

export const PREVIEW_THEMES_SUMMARY: PreviewThemeItem[] = [
  { label: 'Memória e território', count: 28, shelfHint: 'E01 · E06' },
  { label: 'Escrita de si', count: 22, shelfHint: 'E06 · E08' },
  { label: 'Ficção especulativa', count: 19, shelfHint: 'E04' },
  { label: 'Narrativa urbana', count: 17, shelfHint: 'E03 · E05' },
  { label: 'Família e herança', count: 15, shelfHint: 'E01 · E02' },
  { label: 'Natureza e paisagem', count: 13, shelfHint: 'E01 · E07' },
];

export const PREVIEW_CLASSIFICATION_PROGRESS: PreviewClassificationItem[] = [
  {
    id: 'local',
    label: 'Localização física',
    done: 139,
    total: 148,
    pct: 94,
    filterPreset: { flag: 'sem_localizacao' },
  },
  {
    id: 'capas',
    label: 'Capas registradas',
    done: 143,
    total: 148,
    pct: 97,
    filterPreset: { flag: 'sem_capa' },
  },
  {
    id: 'temas',
    label: 'Classificação temática',
    done: 126,
    total: 148,
    pct: 85,
    filterPreset: { flag: 'sem_classificacao' },
  },
  {
    id: 'revisao',
    label: 'Metadados revisados',
    done: 144,
    total: 148,
    pct: 97,
    filterPreset: { flag: 'revisao' },
  },
];

export function createDefaultVisibleSections(): Record<PreviewSectionId, boolean> {
  return {
    continuar: true,
    pendencias: true,
    lendo: true,
    estantes: true,
    recentes: true,
    conexao: true,
    perfil_autoria: false,
    generos: false,
    tematicas: false,
    progresso_classificacao: false,
  };
}

export function createDefaultLayoutConfig(): DashboardLayoutConfig {
  return {
    order: [...DEFAULT_SECTION_ORDER],
    visible: createDefaultVisibleSections(),
  };
}

export function cloneLayoutConfig(config: DashboardLayoutConfig): DashboardLayoutConfig {
  return {
    order: [...config.order],
    visible: { ...config.visible },
  };
}

export function areLayoutConfigsEqual(
  a: DashboardLayoutConfig,
  b: DashboardLayoutConfig
): boolean {
  if (a.order.length !== b.order.length) return false;
  for (let i = 0; i < a.order.length; i += 1) {
    if (a.order[i] !== b.order[i]) return false;
  }
  for (const section of PREVIEW_SECTIONS) {
    if (a.visible[section.id] !== b.visible[section.id]) return false;
  }
  return true;
}

export function isDefaultSectionOrder(order: PreviewSectionId[]): boolean {
  if (order.length !== DEFAULT_SECTION_ORDER.length) return false;
  return order.every((id, index) => id === DEFAULT_SECTION_ORDER[index]);
}

export function moveSectionInOrder(
  order: PreviewSectionId[],
  sectionId: PreviewSectionId,
  direction: 'up' | 'down'
): PreviewSectionId[] {
  const index = order.indexOf(sectionId);
  if (index === -1) return order;
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= order.length) return order;
  const next = [...order];
  const [moved] = next.splice(index, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

export function reorderSectionByDrag(
  order: PreviewSectionId[],
  sourceId: PreviewSectionId,
  targetId: PreviewSectionId
): PreviewSectionId[] {
  if (sourceId === targetId) return order;
  const fromIndex = order.indexOf(sourceId);
  const toIndex = order.indexOf(targetId);
  if (fromIndex === -1 || toIndex === -1) return order;
  const next = [...order];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Computes balanced 12-column desktop spans for any ordered list of visible blocks.
 * Keeps 2:1 when Continuar organização + Pendências share a row, 7:5 for Recentes + Conexão,
 * 6:6 for all other pairs, and full-width 12 for a trailing lone section.
 */
export function computeDesktopSpanClasses(
  visibleIds: PreviewSectionId[]
): Record<string, string> {
  const spans: Record<string, string> = {};
  for (let i = 0; i < visibleIds.length; i += 2) {
    const left = visibleIds[i];
    const right = visibleIds[i + 1];
    if (!right) {
      spans[left] = 'lg:col-span-12';
      continue;
    }
    if (left === 'continuar' && right === 'pendencias') {
      spans[left] = 'lg:col-span-8';
      spans[right] = 'lg:col-span-4';
    } else if (left === 'pendencias' && right === 'continuar') {
      spans[left] = 'lg:col-span-4';
      spans[right] = 'lg:col-span-8';
    } else if (left === 'recentes' && right === 'conexao') {
      spans[left] = 'lg:col-span-7';
      spans[right] = 'lg:col-span-5';
    } else if (left === 'conexao' && right === 'recentes') {
      spans[left] = 'lg:col-span-5';
      spans[right] = 'lg:col-span-7';
    } else {
      spans[left] = 'lg:col-span-6';
      spans[right] = 'lg:col-span-6';
    }
  }
  return spans;
}

export function createInitialDashboardPreviewState(): DashboardPreviewState {
  return {
    scenario: 'com_fila',
    activeQueue: PREVIEW_SHELF_OPTIONS[0], // E02-P03
    layout: createDefaultLayoutConfig(),
    currentReadings: INITIAL_PREVIEW_READINGS.map((item) => ({ ...item })),
    drawnBook: null,
    provisional: null,
  };
}

export function setPreviewScenario(
  state: DashboardPreviewState,
  scenario: PreviewScenario
): DashboardPreviewState {
  if (scenario === 'com_fila') {
    return {
      ...state,
      scenario: 'com_fila',
      activeQueue: state.activeQueue ?? PREVIEW_SHELF_OPTIONS[0],
      provisional: null,
    };
  }
  if (scenario === 'sem_fila') {
    return {
      ...state,
      scenario: 'sem_fila',
      activeQueue: null,
      provisional: null,
    };
  }
  return {
    ...state,
    scenario: 'vazio',
    activeQueue: null,
    drawnBook: null,
    provisional: null,
  };
}

export function activatePreviewQueue(
  state: DashboardPreviewState,
  shelfCode: string
): DashboardPreviewState {
  const chosen =
    PREVIEW_SHELF_OPTIONS.find((item) => item.shelfCode === shelfCode) ?? PREVIEW_SHELF_OPTIONS[0];
  return {
    ...state,
    scenario: 'com_fila',
    activeQueue: chosen,
  };
}

export function clearPreviewQueue(state: DashboardPreviewState): DashboardPreviewState {
  return {
    ...state,
    scenario: 'sem_fila',
    activeQueue: null,
    provisional: null,
  };
}

export function applyPreviewProgressUpdate(
  readings: PreviewReadingBook[],
  bookId: string,
  nextPage: number
): PreviewReadingBook[] {
  return readings.map((book) => {
    if (book.id !== bookId) return book;
    const clamped = Math.max(0, Math.min(book.pages, Math.round(nextPage)));
    return { ...book, currentPage: clamped };
  });
}

export function pickRandomPreviewBook(
  readings: PreviewReadingBook[],
  previousDrawnId?: string | null,
  randomFn: () => number = Math.random
): PreviewDrawCandidate | null {
  const activeTitles = new Set(readings.map((b) => b.title.toLowerCase()));
  const eligible = PREVIEW_DRAW_POOL.filter((item) => !activeTitles.has(item.title.toLowerCase()));
  if (eligible.length === 0) return null;
  const withoutPrevious =
    eligible.length > 1 && previousDrawnId
      ? eligible.filter((item) => item.id !== previousDrawnId)
      : eligible;
  const pool = withoutPrevious.length > 0 ? withoutPrevious : eligible;
  const index = Math.floor(randomFn() * pool.length) % pool.length;
  return pool[index];
}

/**
 * Lightweight Book-shaped adapter strictly for reusing BookCover without touching real catalog records.
 */
export function toPreviewCoverBook(item: {
  id: string;
  title: string;
  publisher: string;
  pages: number;
  coverTone: string;
}): Book {
  return {
    id: item.id,
    workKey: item.id,
    title: item.title,
    authorIds: [],
    publisher: item.publisher,
    publicationYear: null,
    pages: item.pages,
    pagesRead: 0,
    genre: '',
    themes: [],
    originalLanguage: 'Português',
    status: 'lendo',
    acquisitionType: 'comprado',
    acquisitionDate: '2026-12-01',
    registeredAt: '2026-12-01T12:00:00.000Z',
    coverUrl: null,
    coverTone: item.coverTone,
    hasCover: true,
    isPartnership: false,
    reviewStatus: 'nao_aplicavel',
    contentPotential: 'nenhum',
    forDeclutter: false,
    awaitingReview: false,
  };
}

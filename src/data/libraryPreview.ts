import {
  AcquisitionType,
  LibraryFilterPreset,
  ReadingStatus,
  READING_STATUS_SINGULAR,
} from '../types/library';
import { OFFICIAL_BOOKCASES_CONFIG } from './officialLocations';
import type { FullRecordTab } from './fullRecordPreview';
import type { WorkArcoSessionState } from './arcoClassification';

export type LibraryPreviewViewMode = 'capas' | 'lista' | 'tabela' | 'colecoes';
export type LibraryPreviewScenario = 'populado' | 'vazio';
export type LibraryPreviewSortKey = 'recentes' | 'titulo' | 'autor' | 'localizacao' | 'paginas';
export type LibraryPreviewSpecialFlag =
  | 'todos'
  | 'sem_capa'
  | 'sem_localizacao'
  | 'sem_classificacao'
  | 'duas_edicoes'
  | 'em_serie'
  | 'revisao';

export interface PreviewCatalogItem {
  id: string;
  workId: string;
  copyCode: string; // Ex.: "EX-001"
  editionLabel: string; // Ex.: "1ª edição · Capa dura"
  title: string;
  author: string;
  authorIds?: string[];
  publisher: string;
  publicationYear: number;
  binding: string;
  pages: number;
  currentPage: number;
  isbn: string;
  genre: string;
  themes?: string[];
  status: ReadingStatus;
  acquisitionType: AcquisitionType;
  locationCode: string | null; // Ex.: "E02-P03" or null ("Sem local")
  bookcaseCode: string | null; // Ex.: "E02"
  shelfTheme: string | null;
  hasCover: boolean;
  coverUrl: string | null;
  coverScaleClass?: string;
  coverTone: string;
  seriesId?: string | null;
  seriesLabel?: string | null;
  seriesName?: string | null;
  seriesVolume?: number | null;
  arcoCode?: string | null;
  awaitingReview?: boolean;
  addedOrder: number; // higher = more recent
  notes?: string;
}

export interface LibraryPreviewFilters {
  query: string;
  status: ReadingStatus | 'todos';
  genre: string;
  bookcaseCode: string;
  flag: LibraryPreviewSpecialFlag;
  authorId?: string;
  seriesId?: string;
  arcoCode?: string;
}

export interface ActiveFilterChip {
  key: 'query' | 'status' | 'genre' | 'bookcaseCode' | 'flag' | 'authorId' | 'seriesId' | 'arcoCode';
  label: string;
  valueLabel: string;
}

export type LibraryProvisionalDestination =
  | {
      kind: 'ficha_completa';
      item: PreviewCatalogItem;
    }
  | {
      kind: 'ficha_autor';
      author: string;
      fromItem: PreviewCatalogItem;
      worksCount: number;
      copiesCount: number;
      returnToFullRecord?: boolean;
    }
  | {
      kind: 'editar_livro';
      item: PreviewCatalogItem;
      returnToFullRecord?: boolean;
    }
  | {
      kind: 'realocar_copia';
      item: PreviewCatalogItem;
      returnToFullRecord?: boolean;
    }
  | {
      kind: 'registrar_leitura';
      item: PreviewCatalogItem;
      returnToFullRecord?: boolean;
    }
  | {
      kind: 'endereco_fisico';
      locationCode: string | null;
      bookcaseCode: string | null;
      shelfTheme: string | null;
      item: PreviewCatalogItem;
      returnToFullRecord?: boolean;
    }
  | {
      kind: 'adicionar_capa';
      item: PreviewCatalogItem;
      returnToFullRecord?: boolean;
    }
  | {
      kind: 'cadastrar_primeiro';
    }
  | {
      kind: 'realocar_lote';
      selectedItems: PreviewCatalogItem[];
    };

export interface ReadingProgressSummary {
  currentPage: number;
  totalPages: number;
  percent: number;
  headline: string;
  detail: string;
}

export interface QuickRecordNeighbors {
  prevId: string | null;
  nextId: string | null;
  currentIndex: number; // 0-based
  totalCount: number;
}

export interface TrashedPreviewRecord {
  item: PreviewCatalogItem;
  index: number;
}

export interface PreviewWorkGroup {
  workId: string;
  title: string;
  author: string;
  genre: string;
  seriesLabel: string | null;
  primaryItem: PreviewCatalogItem;
  exemplars: PreviewCatalogItem[];
  totalWorkCopies: number;
  maxAddedOrder: number;
  sortLocation: string;
}

export interface FullRecordSessionState {
  itemId: string;
  activeTab: FullRecordTab;
  expandedEditionIds: string[];
  synopsisOpen: boolean;
  revealedSpoilerIds: string[];
}

export interface LibraryPreviewState {
  scenario: LibraryPreviewScenario;
  viewMode: LibraryPreviewViewMode;
  lastActiveViewMode: 'capas' | 'lista';
  items: PreviewCatalogItem[];
  filters: LibraryPreviewFilters;
  sortKey: LibraryPreviewSortKey;
  selectedIds: string[];
  selectionMode: boolean;
  expandedWorkIds: string[];
  coverWidth: number;
  scrollY: number;
  quickRecordItemId: string | null;
  fullRecord: FullRecordSessionState | null;
  arcoByWorkId: Record<string, WorkArcoSessionState>;
  provisional: LibraryProvisionalDestination | null;
  lastTrashed: TrashedPreviewRecord | null;
}

export const COVER_WIDTH_MIN = 136;
export const COVER_WIDTH_MAX = 232;
export const COVER_WIDTH_DEFAULT = 176;

export const PREVIEW_COVER_IMAGES = {
  aguasBaixas: '/src/assets/images/prev_cover_aguas_baixas_1798594037401.jpg',
  cartasPlanalto: '/src/assets/images/prev_cover_cartas_planalto_1798594036865.jpg',
  observatorioSul: '/src/assets/images/prev_cover_observatorio_sul_1798594038433.jpg',
  jardimPedra: '/src/assets/images/prev_cover_jardim_pedra_1798594038151.jpg',
  ponteNevoa: '/src/assets/images/prev_cover_ponte_nevoa_1798594038602.jpg',
} as const;

export const PREVIEW_BOOKCASES_LIST: Array<{ code: string; name: string }> = [
  { code: 'E01', name: 'Literatura Brasileira' },
  { code: 'E02', name: 'Clássicos Universais' },
  { code: 'E03', name: 'Ficção Contemporânea' },
  { code: 'E04', name: 'Fantasia e Ficção Científica' },
  { code: 'E05', name: 'Mistério e Thriller' },
  { code: 'E06', name: 'Não Ficção e Ensaios' },
  { code: 'E07', name: 'Poesia e Contos' },
  { code: 'E08', name: 'Biografias e Memórias' },
  { code: 'E09', name: 'Parcerias e Editoras' },
  { code: 'E10', name: 'Triagem e Desapego' },
];

export const SPECIAL_FLAG_LABELS: Record<LibraryPreviewSpecialFlag, string> = {
  todos: 'Todos os critérios',
  sem_capa: 'Sem capa',
  sem_localizacao: 'Sem local',
  sem_classificacao: 'Sem classificação',
  duas_edicoes: 'Com mais de uma edição',
  em_serie: 'Em série',
  revisao: 'Aguardando revisão',
};

export const SORT_KEY_LABELS: Record<LibraryPreviewSortKey, string> = {
  recentes: 'Inclusão',
  titulo: 'Título (A–Z)',
  autor: 'Autor (A–Z)',
  localizacao: 'Localização física',
  paginas: 'Mais páginas',
};

export const VIEW_MODE_LABELS: Record<LibraryPreviewViewMode, string> = {
  capas: 'Capas',
  lista: 'Lista',
  tabela: 'Tabela',
  colecoes: 'Coleções',
};

export const INITIAL_PREVIEW_CATALOG_ITEMS: PreviewCatalogItem[] = [
  {
    id: 'prev-cat-01',
    workId: 'prev-work-mares',
    copyCode: 'EX-001',
    editionLabel: 'Edição de colecionador · Capa dura',
    title: 'O Caderno das Marés',
    author: 'Beatriz Nogueira',
    publisher: 'Editora Marítima',
    publicationYear: 2021,
    binding: 'Capa dura',
    pages: 288,
    currentPage: 164,
    isbn: '978-65-8812-104-2',
    genre: 'Romance',
    status: 'lendo',
    acquisitionType: 'comprado',
    locationCode: 'E01-P02',
    bookcaseCode: 'E01',
    shelfTheme: 'Literatura Brasileira — Prosa costeira',
    hasCover: true,
    coverUrl: PREVIEW_COVER_IMAGES.aguasBaixas,
    coverScaleClass: 'scale-[1.24]',
    coverTone: '#1e5641',
    seriesLabel: 'Ciclo do Litoral · Vol. 1',
    seriesName: 'Ciclo do Litoral',
    seriesVolume: 1,
    addedOrder: 18,
    notes: 'Exemplar anotado a lápis nas margens dos capítulos iniciais.',
  },
  {
    id: 'prev-cat-02',
    workId: 'prev-work-inverno',
    copyCode: 'EX-002',
    editionLabel: '1ª edição · Brochura',
    title: 'Cadernos de Inverno',
    author: 'Clara Vasconcelos',
    publisher: 'Oficina Breve',
    publicationYear: 2022,
    binding: 'Brochura',
    pages: 152,
    currentPage: 0,
    isbn: '978-65-9104-088-6',
    genre: 'Ensaios',
    status: 'nao_lido',
    acquisitionType: 'presente',
    locationCode: 'E06-P03',
    bookcaseCode: 'E06',
    shelfTheme: 'Não Ficção e Ensaios — Cadernos e diários',
    hasCover: false,
    coverUrl: null,
    coverTone: '#5a3a45',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 17,
    notes: 'Edição artesanal numerada; capa ainda não fotografada.',
  },
  {
    id: 'prev-cat-03',
    workId: 'prev-work-planalto',
    copyCode: 'EX-003',
    editionLabel: '1ª edição · Brochura',
    title: 'Cartas do Planalto',
    author: 'Lúcia Mendonça',
    publisher: 'Vereda',
    publicationYear: 2019,
    binding: 'Brochura',
    pages: 224,
    currentPage: 224,
    isbn: '978-65-8649-182-1',
    genre: 'Contos',
    status: 'lido',
    acquisitionType: 'comprado',
    locationCode: 'E01-P04',
    bookcaseCode: 'E01',
    shelfTheme: 'Literatura Brasileira — Cerrado e sertão',
    hasCover: true,
    coverUrl: PREVIEW_COVER_IMAGES.cartasPlanalto,
    coverScaleClass: 'scale-[1.16]',
    coverTone: '#7c5329',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 16,
    notes: 'Primeira tiragem com posfácio sobre paisagens do Brasil Central.',
  },
  {
    id: 'prev-cat-04',
    workId: 'prev-work-observatorio',
    copyCode: 'EX-004',
    editionLabel: 'Edição ilustrada · Capa dura',
    title: 'Crônicas do Observatório',
    author: 'Henrique Valadares',
    publisher: 'Meridiano',
    publicationYear: 2023,
    binding: 'Capa dura',
    pages: 340,
    currentPage: 92,
    isbn: '978-65-5525-114-8',
    genre: 'Ficção Científica',
    status: 'lendo',
    acquisitionType: 'comprado',
    locationCode: 'E04-P02',
    bookcaseCode: 'E04',
    shelfTheme: 'Fantasia e Ficção Científica — Terras e Mundos',
    hasCover: true,
    coverUrl: PREVIEW_COVER_IMAGES.observatorioSul,
    coverScaleClass: 'scale-[1.09]',
    coverTone: '#1f3554',
    seriesLabel: 'Cartografias Celestes · Vol. 2',
    seriesName: 'Cartografias Celestes',
    seriesVolume: 2,
    addedOrder: 15,
    notes: 'Contém mapas estelares dobráveis no caderno central.',
  },
  {
    id: 'prev-cat-05',
    workId: 'prev-work-jardim',
    copyCode: 'EX-005',
    editionLabel: '1ª edição · Brochura',
    title: 'O Jardim de Pedra',
    author: 'Afonso Peixoto',
    publisher: 'Casa Cais',
    publicationYear: 2024,
    binding: 'Brochura',
    pages: 232,
    currentPage: 0,
    isbn: '978-65-5692-408-8',
    genre: 'Romance',
    status: 'nao_lido',
    acquisitionType: 'recebido',
    locationCode: null,
    bookcaseCode: null,
    shelfTheme: null,
    hasCover: true,
    coverUrl: PREVIEW_COVER_IMAGES.jardimPedra,
    coverScaleClass: 'scale-[1.24]',
    coverTone: '#5a5b55',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    awaitingReview: true,
    addedOrder: 14,
    notes: 'Recebido recentemente; falta definir estante definitiva.',
  },
  {
    id: 'prev-cat-06',
    workId: 'prev-work-pontes',
    copyCode: 'EX-006',
    editionLabel: 'Edição portuguesa · Brochura',
    title: 'As Pontes de Lisboa',
    author: 'Mateus Sequeira',
    publisher: 'Estação Sul',
    publicationYear: 2020,
    binding: 'Brochura',
    pages: 244,
    currentPage: 244,
    isbn: '978-65-8011-309-4',
    genre: 'Romance',
    status: 'lido',
    acquisitionType: 'comprado',
    locationCode: 'E03-P02',
    bookcaseCode: 'E03',
    shelfTheme: 'Ficção Contemporânea — Narrativa urbana',
    hasCover: true,
    coverUrl: PREVIEW_COVER_IMAGES.ponteNevoa,
    coverScaleClass: 'scale-[1.24]',
    coverTone: '#4f3b3c',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 13,
  },
  {
    id: 'prev-cat-07',
    workId: 'prev-work-mares',
    copyCode: 'EX-007',
    editionLabel: 'Edição de bolso · Brochura',
    title: 'O Caderno das Marés',
    author: 'Beatriz Nogueira',
    publisher: 'Oficina Breve',
    publicationYear: 2024,
    binding: 'Brochura',
    pages: 272,
    currentPage: 0,
    isbn: '978-65-9104-228-6',
    genre: 'Romance',
    status: 'nao_lido',
    acquisitionType: 'presente',
    locationCode: 'E02-P03',
    bookcaseCode: 'E02',
    shelfTheme: 'Clássicos Universais — Prateleira em revisão',
    hasCover: true,
    coverUrl: null,
    coverTone: '#255240',
    seriesLabel: 'Ciclo do Litoral · Vol. 1',
    seriesName: 'Ciclo do Litoral',
    seriesVolume: 1,
    addedOrder: 12,
    notes: 'Segunda edição da mesma obra, reservada para leitura em viagem.',
  },
  {
    id: 'prev-cat-08',
    workId: 'prev-work-petersburgo',
    copyCode: 'EX-008',
    editionLabel: 'Edição comentada · Capa dura',
    title: 'Contos de Petersburgo',
    author: 'Nikolai Gógol',
    publisher: 'Editora 34',
    publicationYear: 2018,
    binding: 'Capa dura',
    pages: 264,
    currentPage: 264,
    isbn: '978-85-7326-412-8',
    genre: 'Contos',
    status: 'lido',
    acquisitionType: 'comprado',
    locationCode: 'E02-P03',
    bookcaseCode: 'E02',
    shelfTheme: 'Clássicos Universais — Literatura Russa e Francesa',
    hasCover: true,
    coverUrl: null,
    coverTone: '#2f4558',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 11,
  },
  {
    id: 'prev-cat-09',
    workId: 'prev-work-vento',
    copyCode: 'EX-009',
    editionLabel: 'Edição independente · Brochura',
    title: 'Breve Inventário do Vento',
    author: 'Afonso Peixoto',
    publisher: 'Casa Cais',
    publicationYear: 2020,
    binding: 'Brochura',
    pages: 136,
    currentPage: 136,
    isbn: '978-85-8086-712-9',
    genre: 'Poesia',
    status: 'lido',
    acquisitionType: 'comprado',
    locationCode: 'E07-P01',
    bookcaseCode: 'E07',
    shelfTheme: 'Poesia e Contos — Cadernos Brasileiros',
    hasCover: false,
    coverUrl: null,
    coverTone: '#3c5a47',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 10,
    notes: 'Sem capa cadastrada — lombada tipográfica provisória.',
  },
  {
    id: 'prev-cat-10',
    workId: 'prev-work-atlas',
    copyCode: 'EX-010',
    editionLabel: '1ª edição · Brochura',
    title: 'Pequeno Atlas da Memória',
    author: 'Sofia Alencar',
    publisher: 'Casa Cais',
    publicationYear: 2023,
    binding: 'Brochura',
    pages: 212,
    currentPage: 180,
    isbn: '978-65-5692-118-6',
    genre: 'Ensaios',
    status: 'lendo',
    acquisitionType: 'comprado',
    locationCode: 'E06-P01',
    bookcaseCode: 'E06',
    shelfTheme: 'Não Ficção e Ensaios — Memória e território',
    hasCover: true,
    coverUrl: null,
    coverTone: '#5e4b8b',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 9,
  },
  {
    id: 'prev-cat-11',
    workId: 'prev-work-relojoeiro',
    copyCode: 'EX-011',
    editionLabel: '1ª edição · Brochura',
    title: 'O Relojoeiro de Praga',
    author: 'Tomás Novak',
    publisher: 'Norte Editorial',
    publicationYear: 2021,
    binding: 'Brochura',
    pages: 318,
    currentPage: 112,
    isbn: '978-65-8901-445-3',
    genre: 'Mistério',
    status: 'pausado',
    acquisitionType: 'comprado',
    locationCode: 'E05-P02',
    bookcaseCode: 'E05',
    shelfTheme: 'Mistério e Thriller — Europa Central',
    hasCover: true,
    coverUrl: null,
    coverTone: '#324861',
    seriesLabel: 'Arquivos de Praga · Vol. 1',
    seriesName: 'Arquivos de Praga',
    seriesVolume: 1,
    addedOrder: 8,
  },
  {
    id: 'prev-cat-12',
    workId: 'prev-work-travessia',
    copyCode: 'EX-012',
    editionLabel: '1ª edição · Brochura',
    title: 'Diário de Travessia',
    author: 'Helena Bastos',
    publisher: 'Oficina do Sul',
    publicationYear: 2025,
    binding: 'Brochura',
    pages: 184,
    currentPage: 0,
    isbn: '978-65-5692-310-4',
    genre: 'Não Ficção',
    status: 'nao_lido',
    acquisitionType: 'recebido',
    locationCode: 'E09-P03',
    bookcaseCode: 'E09',
    shelfTheme: 'Parcerias e Editoras — Recebidos do Trimestre',
    hasCover: true,
    coverUrl: null,
    coverTone: '#1e5641',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 7,
  },
  {
    id: 'prev-cat-13',
    workId: 'prev-work-jabuticabeiras',
    copyCode: 'EX-013',
    editionLabel: '2ª edição · Brochura',
    title: 'A Casa das Jabuticabeiras',
    author: 'Renato Magalhães',
    publisher: 'Quintal',
    publicationYear: 2022,
    binding: 'Brochura',
    pages: 276,
    currentPage: 276,
    isbn: '978-65-8741-209-1',
    genre: 'Romance',
    status: 'lido',
    acquisitionType: 'presente',
    locationCode: 'E01-P05',
    bookcaseCode: 'E01',
    shelfTheme: 'Literatura Brasileira — Família e herança',
    hasCover: true,
    coverUrl: null,
    coverTone: '#2c5945',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 6,
  },
  {
    id: 'prev-cat-14',
    workId: 'prev-work-planalto',
    copyCode: 'EX-014',
    editionLabel: 'Edição comemorativa · Capa dura',
    title: 'Cartas do Planalto',
    author: 'Lúcia Mendonça',
    publisher: 'Vereda',
    publicationYear: 2025,
    binding: 'Capa dura',
    pages: 260,
    currentPage: 84,
    isbn: '978-65-8649-510-2',
    genre: 'Contos',
    status: 'relendo',
    acquisitionType: 'recebido',
    locationCode: 'E09-P03',
    bookcaseCode: 'E09',
    shelfTheme: 'Parcerias e Editoras — Edições especiais',
    hasCover: true,
    coverUrl: null,
    coverTone: '#6b4728',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 5,
    notes: 'Edição comemorativa com quatro cartas inéditas e caderno de notas.',
  },
  {
    id: 'prev-cat-15',
    workId: 'prev-work-oficina',
    copyCode: 'EX-015',
    editionLabel: 'Tiragem de prova · Brochura',
    title: 'Apontamentos de Oficina',
    author: 'Helena Bastos',
    publisher: 'Estação Sul',
    publicationYear: 2023,
    binding: 'Brochura',
    pages: 168,
    currentPage: 48,
    isbn: '978-65-8011-620-0',
    genre: 'Ensaios',
    status: 'pausado',
    acquisitionType: 'recebido',
    locationCode: null,
    bookcaseCode: null,
    shelfTheme: null,
    hasCover: false,
    coverUrl: null,
    coverTone: '#49525e',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    awaitingReview: true,
    addedOrder: 4,
    notes: 'Exemplar sem capa e ainda sem estante definida.',
  },
  {
    id: 'prev-cat-16',
    workId: 'prev-work-silencio',
    copyCode: 'EX-016',
    editionLabel: '1ª edição · Brochura',
    title: 'Cartografia do Silêncio',
    author: 'Henrique Valadares',
    publisher: 'Meridiano',
    publicationYear: 2022,
    binding: 'Brochura',
    pages: 312,
    currentPage: 312,
    isbn: '978-65-5525-072-1',
    genre: 'Ficção Científica',
    status: 'lido',
    acquisitionType: 'comprado',
    locationCode: 'E03-P04',
    bookcaseCode: 'E03',
    shelfTheme: 'Ficção Contemporânea — Narrativas de espaço',
    hasCover: true,
    coverUrl: null,
    coverTone: '#2e5a88',
    seriesLabel: 'Cartografias Celestes · Vol. 1',
    seriesName: 'Cartografias Celestes',
    seriesVolume: 1,
    addedOrder: 3,
  },
  {
    id: 'prev-cat-17',
    workId: 'prev-work-cais',
    copyCode: 'EX-017',
    editionLabel: '1ª edição · Brochura',
    title: 'Poemas do Cais',
    author: 'Sofia Alencar',
    publisher: 'Editora Marítima',
    publicationYear: 2020,
    binding: 'Brochura',
    pages: 118,
    currentPage: 118,
    isbn: '978-85-359-2901-0',
    genre: 'Poesia',
    status: 'lido',
    acquisitionType: 'comprado',
    locationCode: 'E07-P01',
    bookcaseCode: 'E07',
    shelfTheme: 'Poesia e Contos — Cadernos Brasileiros',
    hasCover: true,
    coverUrl: null,
    coverTone: '#3c5364',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 2,
  },
  {
    id: 'prev-cat-18',
    workId: 'prev-work-subsolo',
    copyCode: 'EX-018',
    editionLabel: 'Edição bilíngue · Brochura',
    title: 'Cadernos do Subsolo',
    author: 'Fiódor Dostoiévski',
    publisher: 'Editora 34',
    publicationYear: 2017,
    binding: 'Brochura',
    pages: 176,
    currentPage: 176,
    isbn: '978-85-7326-646-7',
    genre: 'Romance',
    status: 'lido',
    acquisitionType: 'comprado',
    locationCode: 'E02-P03',
    bookcaseCode: 'E02',
    shelfTheme: 'Clássicos Universais — Literatura Russa e Francesa',
    hasCover: true,
    coverUrl: null,
    coverTone: '#5b3939',
    seriesLabel: null,
    seriesName: null,
    seriesVolume: null,
    addedOrder: 1,
  },
];

export function createEmptyPreviewFilters(): LibraryPreviewFilters {
  return {
    query: '',
    status: 'todos',
    genre: '',
    bookcaseCode: '',
    flag: 'todos',
  };
}

export function createInitialLibraryPreviewState(): LibraryPreviewState {
  return {
    scenario: 'populado',
    viewMode: 'capas',
    lastActiveViewMode: 'capas',
    items: INITIAL_PREVIEW_CATALOG_ITEMS.map((item) => ({ ...item })),
    filters: createEmptyPreviewFilters(),
    sortKey: 'recentes',
    selectedIds: [],
    selectionMode: false,
    expandedWorkIds: [],
    coverWidth: COVER_WIDTH_DEFAULT,
    scrollY: 0,
    quickRecordItemId: null,
    fullRecord: null,
    arcoByWorkId: {},
    provisional: null,
    lastTrashed: null,
  };
}

export function clampCoverWidth(width: number): number {
  if (Number.isNaN(width)) return COVER_WIDTH_DEFAULT;
  return Math.max(COVER_WIDTH_MIN, Math.min(COVER_WIDTH_MAX, Math.round(width)));
}

export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getWorkEditionCountMap(items: PreviewCatalogItem[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item.workId, (counts.get(item.workId) ?? 0) + 1);
  }
  return counts;
}

export function getSiblingEditions(
  items: PreviewCatalogItem[],
  workId: string
): PreviewCatalogItem[] {
  return items
    .filter((item) => item.workId === workId)
    .sort((a, b) => a.publicationYear - b.publicationYear || a.copyCode.localeCompare(b.copyCode));
}

export function getAvailablePreviewGenres(items: PreviewCatalogItem[]): string[] {
  return Array.from(new Set(items.map((item) => item.genre).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'pt-BR')
  );
}

export function filterAndSortPreviewItems(
  items: PreviewCatalogItem[],
  filters: LibraryPreviewFilters,
  sortKey: LibraryPreviewSortKey
): PreviewCatalogItem[] {
  const workCounts = getWorkEditionCountMap(items);
  const queryNorm = normalizeSearchText(filters.query);

  const filtered = items.filter((item) => {
    if (filters.status !== 'todos' && item.status !== filters.status) {
      return false;
    }
    if (filters.genre && item.genre !== filters.genre) {
      return false;
    }
    if (filters.bookcaseCode && item.bookcaseCode !== filters.bookcaseCode) {
      return false;
    }
    if (filters.authorId && !(item.authorIds ?? []).includes(filters.authorId)) {
      return false;
    }
    if (filters.seriesId && item.seriesId !== filters.seriesId) {
      return false;
    }
    if (filters.arcoCode) {
      if (filters.arcoCode === '__unclassified__') {
        if (item.arcoCode) return false;
      } else if (item.arcoCode !== filters.arcoCode) {
        return false;
      }
    }
    if (filters.flag === 'sem_capa' && item.hasCover) {
      return false;
    }
    if (filters.flag === 'sem_localizacao' && item.locationCode !== null) {
      return false;
    }
    if (filters.flag === 'sem_classificacao' && item.genre.trim() !== '') {
      return false;
    }
    if (filters.flag === 'duas_edicoes' && (workCounts.get(item.workId) ?? 0) < 2) {
      return false;
    }
    if (filters.flag === 'em_serie' && !item.seriesLabel) {
      return false;
    }
    if (filters.flag === 'revisao' && !item.awaitingReview) {
      return false;
    }
    if (queryNorm) {
      const haystack = normalizeSearchText(
        [
          item.title,
          item.author,
          item.publisher,
          item.locationCode ?? 'sem local',
          item.copyCode,
          item.isbn,
          item.genre,
          ...(item.themes ?? []),
          item.seriesName ?? '',
          item.arcoCode ?? '',
        ].join(' ')
      );
      if (!haystack.includes(queryNorm)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortKey === 'titulo') {
      return (
        a.title.localeCompare(b.title, 'pt-BR') || a.publicationYear - b.publicationYear
      );
    }
    if (sortKey === 'autor') {
      return (
        a.author.localeCompare(b.author, 'pt-BR') || a.title.localeCompare(b.title, 'pt-BR')
      );
    }
    if (sortKey === 'localizacao') {
      const locA = a.locationCode ?? 'ZZZ';
      const locB = b.locationCode ?? 'ZZZ';
      return locA.localeCompare(locB, 'pt-BR') || a.title.localeCompare(b.title, 'pt-BR');
    }
    if (sortKey === 'paginas') {
      return b.pages - a.pages || a.title.localeCompare(b.title, 'pt-BR');
    }
    return b.addedOrder - a.addedOrder;
  });
}

export function groupFilteredPreviewWorks(
  filteredItems: PreviewCatalogItem[],
  allItems: PreviewCatalogItem[],
  sortKey: LibraryPreviewSortKey
): PreviewWorkGroup[] {
  const totalCounts = getWorkEditionCountMap(allItems);
  const grouped = new Map<string, PreviewCatalogItem[]>();

  for (const item of filteredItems) {
    const existing = grouped.get(item.workId);
    if (existing) {
      existing.push(item);
    } else {
      grouped.set(item.workId, [item]);
    }
  }

  const groups: PreviewWorkGroup[] = [];

  for (const [workId, exemplarsRaw] of grouped.entries()) {
    // Keep editions in consistent chronological / copyCode order when expanded
    const exemplars = [...exemplarsRaw].sort(
      (a, b) => a.publicationYear - b.publicationYear || a.copyCode.localeCompare(b.copyCode)
    );

    // Prefer an exemplar with a photographic cover (or cover) as representative thumbnail
    const primaryItem =
      exemplars.find((e) => e.hasCover && e.coverUrl) ??
      exemplars.find((e) => e.hasCover) ??
      exemplars[0];

    const maxAddedOrder = Math.max(...exemplars.map((e) => e.addedOrder));
    const sortedLocations = exemplars
      .map((e) => e.locationCode ?? 'ZZZ')
      .sort((a, b) => a.localeCompare(b, 'pt-BR'));

    groups.push({
      workId,
      title: primaryItem.title,
      author: primaryItem.author,
      genre: primaryItem.genre,
      seriesLabel: exemplars.find((e) => e.seriesLabel)?.seriesLabel ?? null,
      primaryItem,
      exemplars,
      totalWorkCopies: totalCounts.get(workId) ?? exemplars.length,
      maxAddedOrder,
      sortLocation: sortedLocations[0] ?? 'ZZZ',
    });
  }

  return groups.sort((a, b) => {
    if (sortKey === 'titulo') {
      return a.title.localeCompare(b.title, 'pt-BR');
    }
    if (sortKey === 'autor') {
      return (
        a.author.localeCompare(b.author, 'pt-BR') || a.title.localeCompare(b.title, 'pt-BR')
      );
    }
    if (sortKey === 'localizacao') {
      return (
        a.sortLocation.localeCompare(b.sortLocation, 'pt-BR') ||
        a.title.localeCompare(b.title, 'pt-BR')
      );
    }
    if (sortKey === 'paginas') {
      const maxPagesA = Math.max(...a.exemplars.map((e) => e.pages));
      const maxPagesB = Math.max(...b.exemplars.map((e) => e.pages));
      return maxPagesB - maxPagesA || a.title.localeCompare(b.title, 'pt-BR');
    }
    return b.maxAddedOrder - a.maxAddedOrder || a.title.localeCompare(b.title, 'pt-BR');
  });
}

export function toggleExpandedWorkId(expandedWorkIds: string[], workId: string): string[] {
  return expandedWorkIds.includes(workId)
    ? expandedWorkIds.filter((id) => id !== workId)
    : [...expandedWorkIds, workId];
}

export function getActiveFilterChips(
  filters: LibraryPreviewFilters,
  meta?: {
    bookcases?: Array<{ code: string; name: string }>;
    authorsById?: Map<string, { name: string }>;
    seriesById?: Map<string, { name: string }>;
  }
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  const bookcaseCatalog = meta?.bookcases?.length
    ? meta.bookcases
    : OFFICIAL_BOOKCASES_CONFIG;

  if (filters.query.trim()) {
    chips.push({
      key: 'query',
      label: 'Busca',
      valueLabel: `“${filters.query.trim()}”`,
    });
  }
  if (filters.status !== 'todos') {
    chips.push({
      key: 'status',
      label: 'Status',
      valueLabel: READING_STATUS_SINGULAR[filters.status],
    });
  }
  if (filters.genre) {
    chips.push({
      key: 'genre',
      label: 'Gênero',
      valueLabel: filters.genre,
    });
  }
  if (filters.bookcaseCode) {
    const bc = bookcaseCatalog.find((b) => b.code === filters.bookcaseCode);
    chips.push({
      key: 'bookcaseCode',
      label: 'Estante',
      valueLabel: bc ? `${bc.code} · ${bc.name}` : filters.bookcaseCode,
    });
  }
  if (filters.authorId) {
    const authorName = meta?.authorsById?.get(filters.authorId)?.name;
    chips.push({
      key: 'authorId',
      label: 'Autor',
      valueLabel: authorName || filters.authorId,
    });
  }
  if (filters.seriesId) {
    const seriesName = meta?.seriesById?.get(filters.seriesId)?.name;
    chips.push({
      key: 'seriesId',
      label: 'Série',
      valueLabel: seriesName || filters.seriesId,
    });
  }
  if (filters.arcoCode) {
    chips.push({
      key: 'arcoCode',
      label: 'ARCO',
      valueLabel:
        filters.arcoCode === '__unclassified__' ? 'Sem ARCO' : filters.arcoCode,
    });
  }
  if (filters.flag !== 'todos') {
    chips.push({
      key: 'flag',
      label: 'Critério',
      valueLabel: SPECIAL_FLAG_LABELS[filters.flag],
    });
  }

  return chips;
}

export function removeFilterChip(
  filters: LibraryPreviewFilters,
  key: ActiveFilterChip['key']
): LibraryPreviewFilters {
  if (key === 'query') return { ...filters, query: '' };
  if (key === 'status') return { ...filters, status: 'todos' };
  if (key === 'genre') return { ...filters, genre: '' };
  if (key === 'bookcaseCode') return { ...filters, bookcaseCode: '' };
  if (key === 'authorId') return { ...filters, authorId: undefined };
  if (key === 'seriesId') return { ...filters, seriesId: undefined };
  if (key === 'arcoCode') return { ...filters, arcoCode: undefined };
  return { ...filters, flag: 'todos' };
}

export function hasActivePreviewFilters(filters: LibraryPreviewFilters): boolean {
  return getActiveFilterChips(filters).length > 0;
}

export function applyDashboardPresetToPreview(
  state: LibraryPreviewState,
  preset: LibraryFilterPreset
): LibraryPreviewState {
  const nextFilters = createEmptyPreviewFilters();

  if (preset.query) {
    nextFilters.query = preset.query;
  }
  if (preset.status && preset.status !== 'todos') {
    nextFilters.status = preset.status;
  }
  if (preset.genre) {
    nextFilters.genre = preset.genre;
  }
  if (preset.authorId) {
    nextFilters.authorId = preset.authorId;
  }
  if (preset.seriesId) {
    nextFilters.seriesId = preset.seriesId;
  }
  if (preset.arcoCode) {
    nextFilters.arcoCode = preset.arcoCode;
  }
  if (preset.bookcaseId) {
    const match = preset.bookcaseId.match(/(?:est-|e)0?(\d+)/i);
    if (match) {
      const code = `E${match[1].padStart(2, '0')}`;
      if (OFFICIAL_BOOKCASES_CONFIG.some((b) => b.code === code)) {
        nextFilters.bookcaseCode = code;
      }
    }
  }
  if (preset.flag) {
    if (preset.flag === 'sem_capa') nextFilters.flag = 'sem_capa';
    else if (preset.flag === 'sem_localizacao') nextFilters.flag = 'sem_localizacao';
    else if (preset.flag === 'sem_classificacao') nextFilters.flag = 'sem_classificacao';
    else if (preset.flag === 'duplicados') nextFilters.flag = 'duas_edicoes';
    else if (preset.flag === 'revisao') nextFilters.flag = 'revisao';
    else if (preset.flag === 'em_series') nextFilters.flag = 'em_serie';
  }

  return {
    ...state,
    scenario: 'populado',
    viewMode: state.lastActiveViewMode,
    filters: nextFilters,
    scrollY: 0,
    quickRecordItemId: null,
    fullRecord: null,
    provisional: null,
  };
}

export function togglePreviewSelection(selectedIds: string[], id: string): string[] {
  return selectedIds.includes(id)
    ? selectedIds.filter((item) => item !== id)
    : [...selectedIds, id];
}

export function simulateTrashPreviewItem(
  state: LibraryPreviewState,
  itemId: string
): LibraryPreviewState {
  const index = state.items.findIndex((item) => item.id === itemId);
  if (index === -1) return state;

  const target = state.items[index];
  const nextItems = state.items.filter((item) => item.id !== itemId);
  const nextSelected = state.selectedIds.filter((id) => id !== itemId);

  let nextQuickId = state.quickRecordItemId;
  if (state.quickRecordItemId === itemId) {
    const remainingSibling = nextItems.find((item) => item.workId === target.workId);
    nextQuickId = remainingSibling ? remainingSibling.id : null;
  }

  let nextFullRecord = state.fullRecord;
  if (state.fullRecord && state.fullRecord.itemId === itemId) {
    const remainingSibling = nextItems.find((item) => item.workId === target.workId);
    nextFullRecord = remainingSibling
      ? { ...state.fullRecord, itemId: remainingSibling.id }
      : null;
  }

  return {
    ...state,
    items: nextItems,
    selectedIds: nextSelected,
    quickRecordItemId: nextQuickId,
    fullRecord: nextFullRecord,
    lastTrashed: { item: target, index },
  };
}

export function undoSimulatedTrash(state: LibraryPreviewState): LibraryPreviewState {
  if (!state.lastTrashed) return state;
  const { item, index } = state.lastTrashed;
  if (state.items.some((existing) => existing.id === item.id)) {
    return { ...state, lastTrashed: null };
  }
  const nextItems = [...state.items];
  const insertAt = Math.max(0, Math.min(index, nextItems.length));
  nextItems.splice(insertAt, 0, item);
  return {
    ...state,
    items: nextItems,
    lastTrashed: null,
  };
}

export function getReadingProgressSummary(item: PreviewCatalogItem): ReadingProgressSummary {
  const totalPages = Math.max(1, item.pages);
  const clampedPage = Math.max(0, Math.min(totalPages, Math.round(item.currentPage)));
  const percent =
    item.status === 'lido'
      ? 100
      : item.status === 'nao_lido'
      ? 0
      : Math.round((clampedPage / totalPages) * 100);

  if (item.status === 'lido') {
    return {
      currentPage: totalPages,
      totalPages,
      percent: 100,
      headline: 'Leitura concluída',
      detail: `${totalPages} de ${totalPages} páginas · 100%`,
    };
  }
  if (item.status === 'nao_lido') {
    return {
      currentPage: 0,
      totalPages,
      percent: 0,
      headline: 'Ainda não iniciada',
      detail: `0 de ${totalPages} páginas`,
    };
  }
  if (item.status === 'pausado') {
    return {
      currentPage: clampedPage,
      totalPages,
      percent,
      headline: clampedPage > 0 ? `Pausada na página ${clampedPage}` : 'Leitura pausada',
      detail: `${clampedPage} de ${totalPages} páginas · ${percent}%`,
    };
  }
  if (item.status === 'abandonado') {
    return {
      currentPage: clampedPage,
      totalPages,
      percent,
      headline: clampedPage > 0 ? `Interrompida na página ${clampedPage}` : 'Leitura interrompida',
      detail: `${clampedPage} de ${totalPages} páginas · ${percent}%`,
    };
  }
  if (item.status === 'relendo') {
    return {
      currentPage: clampedPage,
      totalPages,
      percent,
      headline: clampedPage > 0 ? `Relendo · página ${clampedPage}` : 'Releitura iniciada',
      detail: `${clampedPage} de ${totalPages} páginas · ${percent}%`,
    };
  }
  return {
    currentPage: clampedPage,
    totalPages,
    percent,
    headline: clampedPage > 0 ? `Página ${clampedPage} de ${totalPages}` : 'Leitura em andamento',
    detail: `${percent}% lido`,
  };
}

export function getQuickRecordNeighbors(
  viewMode: LibraryPreviewViewMode,
  filteredItems: PreviewCatalogItem[],
  groupedWorks: PreviewWorkGroup[],
  currentItemId: string | null
): QuickRecordNeighbors {
  if (!currentItemId) {
    return { prevId: null, nextId: null, currentIndex: -1, totalCount: 0 };
  }

  if (viewMode === 'lista') {
    const workIndex = groupedWorks.findIndex((work) =>
      work.exemplars.some((e) => e.id === currentItemId)
    );
    if (workIndex === -1) {
      return { prevId: null, nextId: null, currentIndex: -1, totalCount: groupedWorks.length };
    }
    return {
      prevId: workIndex > 0 ? groupedWorks[workIndex - 1].primaryItem.id : null,
      nextId:
        workIndex < groupedWorks.length - 1
          ? groupedWorks[workIndex + 1].primaryItem.id
          : null,
      currentIndex: workIndex,
      totalCount: groupedWorks.length,
    };
  }

  const itemIndex = filteredItems.findIndex((item) => item.id === currentItemId);
  if (itemIndex === -1) {
    return { prevId: null, nextId: null, currentIndex: -1, totalCount: filteredItems.length };
  }

  return {
    prevId: itemIndex > 0 ? filteredItems[itemIndex - 1].id : null,
    nextId:
      itemIndex < filteredItems.length - 1 ? filteredItems[itemIndex + 1].id : null,
    currentIndex: itemIndex,
    totalCount: filteredItems.length,
  };
}

export function simulateStatusUpdate(
  state: LibraryPreviewState,
  itemId: string,
  status: ReadingStatus
): LibraryPreviewState {
  return {
    ...state,
    items: state.items.map((item) => {
      if (item.id !== itemId) return item;
      let nextPage = item.currentPage;
      if (status === 'lido') nextPage = item.pages;
      else if (status === 'nao_lido') nextPage = 0;
      else if ((status === 'lendo' || status === 'relendo') && (nextPage === 0 || nextPage >= item.pages)) {
        nextPage = Math.max(1, Math.round(item.pages * 0.15));
      }
      return { ...item, status, currentPage: nextPage };
    }),
  };
}

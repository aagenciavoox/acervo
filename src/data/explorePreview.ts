import { Book, ReadingStatus } from '../types/library';
import { normalizeText } from '../lib/analytics';

export type ExplorePreviewTab =
  | 'mapa'
  | 'tags'
  | 'filtros'
  | 'descobertas'
  | 'conexoes_pessoais';

export type TermOrigin = 'arco' | 'pessoal';

export type TermCategory =
  | 'tema'
  | 'genero'
  | 'subgenero'
  | 'aviso'
  | 'tag_pessoal'
  | 'conceito';

export type NodeKind =
  | 'termo'
  | 'obra'
  | 'referencia_externa'
  | 'hierarquia';

export type EdgeKind = 'coocorrencia' | 'hierarquia' | 'pessoal';

export type ReferenceKind =
  | 'livro'
  | 'filme'
  | 'jogo'
  | 'acontecimento'
  | 'conceito';

export interface PreviewAuthor {
  id: string;
  name: string;
  country: string;
  // Dados sensíveis ficam fora da visualização padrão
  genderIdentity: 'feminino' | 'masculino' | 'nao_binario';
  ethnicIdentity: 'branca' | 'negra' | 'parda' | 'amarela' | 'arabe_magrebina';
}

export interface PreviewTerm {
  id: string;
  label: string;
  origin: TermOrigin;
  category: TermCategory;
  categoryLabel: string;
  definition: string;
  synonyms: string[];
  parentId?: string | null;
  hierarchyPath?: string[];
  color: string;
  shape: 'circle' | 'triangle' | 'diamond' | 'square' | 'hexagon';
  isReadOnly: boolean;
}

export interface PreviewWork {
  id: string;
  title: string;
  authorIds: string[];
  year: number;
  pages: number;
  genre: string;
  subgenre?: string;
  status: ReadingStatus;
  rating: number | null;
  shelfCode: string;
  coverTone: string;
  termIds: string[];
  /** Número de exemplares físicos — cópias extras NUNCA contam como novas obras */
  copiesCount: number;
  /** Indica se os avisos/tropos da obra já foram revisados e classificados */
  hasTropeClassification: boolean;
  /** Se verdadeiro, a obra traz conteúdo marcado como spoiler em notas */
  summary: string;
  /** Flag de demonstração para o núcleo 10.01/10.02 */
  isCoreMapDemo?: boolean;
}

export interface PreviewReference {
  id: string;
  kind: ReferenceKind;
  title: string;
  subtitle: string;
  year?: number;
  linkedWorkId?: string;
}

export interface PreviewPersonalConnection {
  id: string;
  title: string;
  explanation: string;
  tags: string[];
  linkUrl: string;
  hasSpoiler: boolean;
  createdAt: string; // YYYY-MM-DD
  referenceIds: string[];
  /** Termos opcionalmente associados de forma manual (nunca alteram coocorrência) */
  termIds?: string[];
}

export interface ComputedGraphNode {
  id: string;
  label: string;
  kind: NodeKind;
  origin: TermOrigin | 'catalogo' | 'externo';
  category: TermCategory | ReferenceKind | 'obra';
  categoryLabel: string;
  color: string;
  shape: 'circle' | 'triangle' | 'diamond' | 'square' | 'hexagon' | 'rect' | 'octagon';
  workCount: number;
  readCount: number;
  unreadCount: number;
  connectionCount: number;
  x: number;
  y: number;
  termId?: string;
  workId?: string;
  referenceId?: string;
}

export interface ComputedGraphEdge {
  id: string;
  source: string;
  target: string;
  kind: EdgeKind;
  originLabel: string;
  /** Número de obras distintas contendo ambos os termos (apenas coocorrência) */
  sharedWorkCount: number;
  /** Número de obras distintas contendo pelo menos um dos dois termos (denominador da proporção) */
  unionWorkCount: number;
  sharedWorkIds: string[];
  /** Caminho taxonômico (apenas hierarquia) */
  hierarchyPath?: string[];
  /** ID da conexão pessoal (apenas associação pessoal) */
  personalConnectionId?: string;
  personalTitle?: string;
  personalNote?: string;
  hasSpoiler?: boolean;
  weight: number;
}

export type FilterLogicOp = 'E' | 'OU' | 'EXCLUIR';

export type FilterField =
  | 'genero'
  | 'termo'
  | 'status'
  | 'autora_genero'
  | 'autora_pais'
  | 'ano';

export type FilterOperator = 'igual' | 'diferente' | 'maior_ou_igual' | 'menor_ou_igual';

export interface FilterCondition {
  id: string;
  kind: 'condition';
  field: FilterField;
  operator: FilterOperator;
  value: string;
}

export interface FilterGroup {
  id: string;
  kind: 'group';
  op: FilterLogicOp;
  children: Array<FilterCondition | FilterGroup>;
}

export interface FilterOptions {
  /** Para exclusões: incluir obras sem classificação de tropos/avisos? */
  includeUnclassifiedOnExclude: boolean;
  /** Para filtros de autoria: exigir que condições se apliquem à mesma pessoa em coautorias? */
  samePersonCoauthorship: boolean;
}

export interface SavedFilterView {
  id: string;
  name: string;
  createdAt: string;
  query: FilterGroup;
  options: FilterOptions;
  resultCount: number;
}

export interface DiscoveryItem {
  id: string;
  kind: 'cross_genre' | 'rare_combo' | 'favorite_traits' | 'unread_themes';
  question: string;
  shortLabel: string;
  criteria: Array<{ id: string; label: string; active: boolean }>;
  termIds: string[];
  workIds: string[];
  sampleSize: number;
  totalCatalogWorks: number;
  missingClassificationNote: string;
  rationale: string;
}

export interface MapViewportState {
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  focusNodeId: string;
  viewMode: 'local' | 'global';
  depth: 1 | 2 | 3;
  searchQuery: string;
  statusFilter: 'todos' | ReadingStatus;
  genreFilter: string;
  elementTypeFilter: 'todos' | TermCategory | 'obra' | 'referencia_externa';
  combinedTermIds: string[];
  hideSpoilers: boolean;
  showSensitiveAuthorData: boolean;
  showListAlternative: boolean;
  edgeMetric: 'contagem' | 'proporcao';
  pinnedNodeIds: string[];
  nodePositions: Record<string, { x: number; y: number }>;
  pan: { x: number; y: number };
  zoom: number;
}

export type ProvisionalReturnTarget =
  | {
      kind: 'obra';
      workId: string;
      from: ExplorePreviewTab;
      description: string;
    }
  | {
      kind: 'biblioteca_termo';
      termId: string;
      label: string;
      workIds: string[];
      from: ExplorePreviewTab;
    }
  | {
      kind: 'gerenciador_arco';
      termId?: string;
      from: ExplorePreviewTab;
    };

export interface ExplorePreviewState {
  activeTab: ExplorePreviewTab;
  showLegacyMode: boolean;
  map: MapViewportState;
  tagsSearch: string;
  tagsViewMode: 'alfabetica' | 'arvore' | 'nuvem';
  tagsOriginFilter: 'todos' | TermOrigin;
  selectedTagId: string | null;
  personalTags: PreviewTerm[];
  filterQuery: FilterGroup;
  filterOptions: FilterOptions;
  savedViews: SavedFilterView[];
  disabledDiscoveryCriteria: Record<string, string[]>;
  selectedDiscoveryId: string | null;
  compareWorkAId: string;
  compareWorkBId: string;
  personalConnections: PreviewPersonalConnection[];
  customReferences: PreviewReference[];
  editingConnectionId: string | null;
  draftConnectionSeedTermId: string | null;
  provisional: ProvisionalReturnTarget | null;
}

export const REFERENCE_KIND_LABELS: Record<ReferenceKind, string> = {
  livro: 'Livro',
  filme: 'Filme',
  jogo: 'Jogo',
  acontecimento: 'Acontecimento histórico',
  conceito: 'Conceito',
};

export const TERM_CATEGORY_LABELS: Record<TermCategory, string> = {
  tema: 'Tema',
  genero: 'Gênero',
  subgenero: 'Subgênero',
  aviso: 'Aviso de conteúdo',
  tag_pessoal: 'Tag pessoal',
  conceito: 'Conceito',
};

export const PREVIEW_AUTHORS: PreviewAuthor[] = [
  {
    id: 'aut-helena',
    name: 'Helena Vasconcelos',
    country: 'Brasil',
    genderIdentity: 'feminino',
    ethnicIdentity: 'parda',
  },
  {
    id: 'aut-kenji',
    name: 'Kenji Takahashi',
    country: 'Japão',
    genderIdentity: 'masculino',
    ethnicIdentity: 'amarela',
  },
  {
    id: 'aut-beatriz',
    name: 'Beatriz Monteiro',
    country: 'Portugal',
    genderIdentity: 'feminino',
    ethnicIdentity: 'branca',
  },
  {
    id: 'aut-wang',
    name: 'M. L. Wang',
    country: 'Estados Unidos',
    genderIdentity: 'feminino',
    ethnicIdentity: 'amarela',
  },
  {
    id: 'aut-clara',
    name: 'Clara Mendes',
    country: 'Brasil',
    genderIdentity: 'feminino',
    ethnicIdentity: 'negra',
  },
  {
    id: 'aut-tomasz',
    name: 'Tomasz Kowalski',
    country: 'Polônia',
    genderIdentity: 'masculino',
    ethnicIdentity: 'branca',
  },
  {
    id: 'aut-nadia',
    name: 'Nadia Haddad',
    country: 'Líbano',
    genderIdentity: 'feminino',
    ethnicIdentity: 'arabe_magrebina',
  },
  {
    id: 'aut-diego',
    name: 'Diego Ribeiro',
    country: 'Brasil',
    genderIdentity: 'masculino',
    ethnicIdentity: 'parda',
  },
  {
    id: 'aut-sofia',
    name: 'Sofia Alencar',
    country: 'Brasil',
    genderIdentity: 'feminino',
    ethnicIdentity: 'branca',
  },
  {
    id: 'aut-rafael',
    name: 'Rafael Nogueira',
    country: 'Brasil',
    genderIdentity: 'masculino',
    ethnicIdentity: 'negra',
  },
  {
    id: 'aut-livia',
    name: 'Lívia Andrade',
    country: 'Brasil',
    genderIdentity: 'feminino',
    ethnicIdentity: 'branca',
  },
  {
    id: 'aut-paulo',
    name: 'Paulo Tavares',
    country: 'Brasil',
    genderIdentity: 'masculino',
    ethnicIdentity: 'parda',
  },
];

/** Vocabulário controlado ARCO — não pode ser alterado por edição pessoal */
export const PREVIEW_ARCO_TERMS: PreviewTerm[] = [
  {
    id: 'arco-tema-imortalidade',
    label: 'Imortalidade',
    origin: 'arco',
    category: 'tema',
    categoryLabel: 'Tema',
    definition: 'Narrativas centradas na permanência da existência, longevidade extrema ou recusa da morte biológica.',
    synonyms: ['vida eterna', 'eterno', 'longevidade', 'imortal'],
    parentId: 'arco-gen-especulativa',
    hierarchyPath: ['ARCO', 'Eixos Temáticos', 'Tempo e Existência', 'Imortalidade'],
    color: '#1e5641',
    shape: 'circle',
    isReadOnly: true,
  },
  {
    id: 'arco-tema-memoria',
    label: 'Memória',
    origin: 'arco',
    category: 'tema',
    categoryLabel: 'Tema',
    definition: 'Obras que investigam lembranças individuais, arquivos coletivos, esquecimento e reconstrução do passado.',
    synonyms: ['lembrança', 'arquivo', 'esquecimento', 'passado'],
    parentId: 'arco-tema-imortalidade',
    hierarchyPath: ['ARCO', 'Eixos Temáticos', 'Identidade e Registro', 'Memória'],
    color: '#1e5641',
    shape: 'circle',
    isReadOnly: true,
  },
  {
    id: 'arco-tema-luto',
    label: 'Luto',
    origin: 'arco',
    category: 'tema',
    categoryLabel: 'Tema',
    definition: 'Elaboração narrativa da perda, da ausência e das transformações emocionais após a morte ou separação.',
    synonyms: ['perda', 'ausência', 'despedida', 'morte'],
    parentId: 'arco-tema-memoria',
    hierarchyPath: ['ARCO', 'Eixos Temáticos', 'Vínculos e Perda', 'Luto'],
    color: '#1e5641',
    shape: 'circle',
    isReadOnly: true,
  },
  {
    id: 'arco-aviso-luto',
    label: 'Luto',
    origin: 'arco',
    category: 'aviso',
    categoryLabel: 'Aviso de conteúdo',
    definition: 'Sinalização sensível indicando presença explícita de morte de personagem próximo ou processo intenso de luto.',
    synonyms: ['gatilho', 'perda', 'morte', 'sensível'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Avisos de Conteúdo', 'Perda e Violência Emocional', 'Luto'],
    color: '#8b2635',
    shape: 'triangle',
    isReadOnly: true,
  },
  {
    id: 'arco-sub-vampiros',
    label: 'Vampiros',
    origin: 'arco',
    category: 'subgenero',
    categoryLabel: 'Subgênero',
    definition: 'Tradição especulativa e gótica envolvendo criaturas noturnas, imortalidade e pactos de sangue.',
    synonyms: ['sangue', 'gótico', 'noturno', 'morto-vivo'],
    parentId: 'arco-gen-fantasia',
    hierarchyPath: ['ARCO', 'Ficção Especulativa', 'Fantasia', 'Vampiros'],
    color: '#5e4b8b',
    shape: 'hexagon',
    isReadOnly: true,
  },
  {
    id: 'arco-gen-fantasia',
    label: 'Fantasia',
    origin: 'arco',
    category: 'genero',
    categoryLabel: 'Gênero',
    definition: 'Ficção ambientada em mundos ou sistemas regidos por magia, mitos ou regras sobrenaturais.',
    synonyms: ['fantástico', 'magia', 'alta fantasia'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Gêneros Literários', 'Fantasia'],
    color: '#b47b1e',
    shape: 'square',
    isReadOnly: true,
  },
  {
    id: 'arco-gen-especulativa',
    label: 'Ficção especulativa',
    origin: 'arco',
    category: 'genero',
    categoryLabel: 'Gênero',
    definition: 'Narrativas que extrapolam a realidade imediata por meio de hipóteses temporais, científicas ou míticas.',
    synonyms: ['especulativo', 'distopia', 'futuro'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Gêneros Literários', 'Ficção especulativa'],
    color: '#b47b1e',
    shape: 'square',
    isReadOnly: true,
  },
  {
    id: 'arco-gen-literaria',
    label: 'Ficção literária',
    origin: 'arco',
    category: 'genero',
    categoryLabel: 'Gênero',
    definition: 'Prosa focada na forma estilística, psicologia dos personagens e observação cotidiana.',
    synonyms: ['romance literário', 'contemporâneo'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Gêneros Literários', 'Ficção literária'],
    color: '#b47b1e',
    shape: 'square',
    isReadOnly: true,
  },
  {
    id: 'arco-gen-historica',
    label: 'Ficção histórica',
    origin: 'arco',
    category: 'genero',
    categoryLabel: 'Gênero',
    definition: 'Narrativas reconstruídas a partir de contextos, costumes ou acontecimentos de períodos passados.',
    synonyms: ['época', 'história'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Gêneros Literários', 'Ficção histórica'],
    color: '#b47b1e',
    shape: 'square',
    isReadOnly: true,
  },
  {
    id: 'arco-gen-scifi',
    label: 'Ficção científica',
    origin: 'arco',
    category: 'genero',
    categoryLabel: 'Gênero',
    definition: 'Obras que articulam ciência, tecnologia ou especulação cósmica como motor dramático.',
    synonyms: ['sci-fi', 'tecnologia', 'espaço'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Gêneros Literários', 'Ficção científica'],
    color: '#b47b1e',
    shape: 'square',
    isReadOnly: true,
  },
  {
    id: 'arco-tema-politica',
    label: 'Política',
    origin: 'arco',
    category: 'tema',
    categoryLabel: 'Tema',
    definition: 'Disputas de poder, diplomacia, instituições e governança dentro da trama.',
    synonyms: ['poder', 'intriga', 'governo', 'corte'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Eixos Temáticos', 'Sociedade e Poder', 'Política'],
    color: '#1e5641',
    shape: 'circle',
    isReadOnly: true,
  },
  {
    id: 'arco-tema-religiao',
    label: 'Religião',
    origin: 'arco',
    category: 'tema',
    categoryLabel: 'Tema',
    definition: 'Fé, instituições religiosas, rituais, heresias e conflitos espirituais.',
    synonyms: ['fé', 'mosteiro', 'sagrado', 'clero'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Eixos Temáticos', 'Sociedade e Poder', 'Religião'],
    color: '#1e5641',
    shape: 'circle',
    isReadOnly: true,
  },
  {
    id: 'arco-tema-triangulo',
    label: 'Triângulo amoroso',
    origin: 'arco',
    category: 'aviso',
    categoryLabel: 'Aviso de conteúdo',
    definition: 'Conflito romântico central envolvendo três personagens simultaneamente.',
    synonyms: ['romance', 'disputa amorosa', 'tropo'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Tropes e Relações', 'Triângulo amoroso'],
    color: '#8b2635',
    shape: 'triangle',
    isReadOnly: true,
  },
  {
    id: 'arco-tema-familia',
    label: 'Família',
    origin: 'arco',
    category: 'tema',
    categoryLabel: 'Tema',
    definition: 'Laços familiares, herança geracional, expectativas e rupturas domésticas.',
    synonyms: ['maternidade', 'parentesco', 'herança'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Eixos Temáticos', 'Vínculos e Perda', 'Família'],
    color: '#1e5641',
    shape: 'circle',
    isReadOnly: true,
  },
  {
    id: 'arco-tema-honra',
    label: 'Honra',
    origin: 'arco',
    category: 'tema',
    categoryLabel: 'Tema',
    definition: 'Códigos morais, dever público e conflito entre tradição e consciência individual.',
    synonyms: ['dever', 'código', 'sacrifício'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Eixos Temáticos', 'Ética e Dever', 'Honra'],
    color: '#1e5641',
    shape: 'circle',
    isReadOnly: true,
  },
  {
    id: 'arco-tema-exilio',
    label: 'Exílio',
    origin: 'arco',
    category: 'tema',
    categoryLabel: 'Tema',
    definition: 'Deslocamento forçado, sensação de estrangeirismo e busca por pertencimento.',
    synonyms: ['diáspora', 'fronteira', 'deslocamento'],
    parentId: null,
    hierarchyPath: ['ARCO', 'Eixos Temáticos', 'Território e Pertencimento', 'Exílio'],
    color: '#1e5641',
    shape: 'circle',
    isReadOnly: true,
  },
];

/** Etiquetas pessoais iniciais — separadas do vocabulário ARCO e editáveis */
export const INITIAL_PERSONAL_TAGS: PreviewTerm[] = [
  {
    id: 'pessoal-luto',
    label: 'Luto',
    origin: 'pessoal',
    category: 'tag_pessoal',
    categoryLabel: 'Tag pessoal',
    definition: 'Minha marcação pessoal para leituras que me marcaram pelo tom silencioso e melancólico de despedida.',
    synonyms: ['melancolia', 'perda', 'relato íntimo'],
    parentId: null,
    color: '#2e5a88',
    shape: 'diamond',
    isReadOnly: false,
  },
  {
    id: 'pessoal-leitura-inverno',
    label: 'Para ler no frio',
    origin: 'pessoal',
    category: 'tag_pessoal',
    categoryLabel: 'Tag pessoal',
    definition: 'Livros com atmosfera invernal ou introspectiva que prefiro deixar para dias frios.',
    synonyms: ['clima', 'inverno', 'aconchego'],
    parentId: null,
    color: '#2e5a88',
    shape: 'diamond',
    isReadOnly: false,
  },
  {
    id: 'pessoal-favorito-pessoal',
    label: 'Marcantes do ano',
    origin: 'pessoal',
    category: 'tag_pessoal',
    categoryLabel: 'Tag pessoal',
    definition: 'Seleção pessoal de livros que recomendaria primeiro em conversa.',
    synonyms: ['indicação', 'preferidos'],
    parentId: null,
    color: '#2e5a88',
    shape: 'diamond',
    isReadOnly: false,
  },
];

/**
 * Obras fictícias isoladas em memória.
 * Regra crítica para os testes de aceitação 10.01 e 10.02:
 * - Apenas "O último inverno", "Arquivo de amanhã" e "A casa vazia" usam
 *   arco-tema-imortalidade e arco-tema-luto.
 *   Logo:
 *   - Imortalidade = 2 obras (O último inverno, Arquivo de amanhã)
 *   - Luto (tema) = 2 obras (O último inverno, A casa vazia)
 *   - Interseção Imortalidade ∩ Luto = 1 obra (O último inverno)
 *   - União Imortalidade ∪ Luto = 3 obras → 1 de 3 obras (33,3%)
 */
export const PREVIEW_WORKS: PreviewWork[] = [
  {
    id: 'w-ultimo-inverno',
    title: 'O último inverno',
    authorIds: ['aut-helena'],
    year: 2021,
    pages: 368,
    genre: 'Fantasia',
    subgenre: 'Gótica',
    status: 'lido',
    rating: 5,
    shelfCode: 'E02-P03',
    coverTone: '#1e5641',
    termIds: [
      'arco-gen-fantasia',
      'arco-tema-imortalidade',
      'arco-tema-luto',
      'arco-sub-vampiros',
      'pessoal-luto',
      'pessoal-leitura-inverno',
    ],
    copiesCount: 2, // Teste: cópia extra NÃO conta como nova obra!
    hasTropeClassification: true,
    summary: 'Crônica gótica sobre imortalidade, perda e um pacto de sangue no fim de uma estação prolongada.',
    isCoreMapDemo: true,
  },
  {
    id: 'w-arquivo-amanha',
    title: 'Arquivo de amanhã',
    authorIds: ['aut-kenji'],
    year: 2023,
    pages: 312,
    genre: 'Ficção especulativa',
    status: 'nao_lido',
    rating: null,
    shelfCode: 'E04-P02',
    coverTone: '#2e5a88',
    termIds: [
      'arco-gen-especulativa',
      'arco-tema-imortalidade',
      'arco-tema-memoria',
    ],
    copiesCount: 1,
    hasTropeClassification: true,
    summary: 'Um arquivista cataloga lembranças de cidadãos que já não envelhecem.',
    isCoreMapDemo: true,
  },
  {
    id: 'w-casa-vazia',
    title: 'A casa vazia',
    authorIds: ['aut-beatriz'],
    year: 2019,
    pages: 244,
    genre: 'Ficção literária',
    status: 'lido',
    rating: 4,
    shelfCode: 'E01-P05',
    coverTone: '#6b4226',
    termIds: [
      'arco-gen-literaria',
      'arco-tema-memoria',
      'arco-tema-luto',
      'arco-aviso-luto',
      'pessoal-leitura-inverno',
    ],
    copiesCount: 1,
    hasTropeClassification: true,
    summary: 'Dois irmãos retornam à casa da infância e reorganizam objetos para elaborar a ausência.',
    isCoreMapDemo: true,
  },
  {
    id: 'w-espada-kaigen',
    title: 'A espada de Kaigen',
    authorIds: ['aut-wang'],
    year: 2019,
    pages: 659,
    genre: 'Fantasia',
    subgenre: 'Fantasia épica',
    status: 'lido',
    rating: 5,
    shelfCode: 'E03-P01',
    coverTone: '#235963',
    termIds: [
      'arco-gen-fantasia',
      'arco-tema-politica',
      'arco-tema-familia',
      'arco-tema-honra',
      'pessoal-favorito-pessoal',
    ],
    copiesCount: 1,
    hasTropeClassification: true,
    summary: 'Fantasia centrada em dever familiar, código de honra e tensões políticas em uma província costeira.',
  },
  {
    id: 'w-coroa-cinzas',
    title: 'Coroa de cinzas',
    authorIds: ['aut-clara', 'aut-tomasz'], // Mulher brasileira + Homem polonês (satisfaz mesma pessoa para mulher+Brasil)
    year: 2022,
    pages: 488,
    genre: 'Fantasia',
    status: 'nao_lido',
    rating: null,
    shelfCode: 'E03-P04',
    coverTone: '#8b2635',
    termIds: [
      'arco-gen-fantasia',
      'arco-tema-politica',
      'arco-tema-religiao',
      'arco-tema-triangulo',
    ],
    copiesCount: 1,
    hasTropeClassification: true,
    summary: 'Disputa dinástica atravessada por cismas religiosos e um triângulo amoroso central.',
  },
  {
    id: 'w-mosteiro-sal',
    title: 'Mosteiro do sal',
    authorIds: ['aut-nadia', 'aut-diego'], // Mulher libanesa + Homem brasileiro (NÃO satisfaz mesma pessoa para mulher+Brasil!)
    year: 2024,
    pages: 390,
    genre: 'Fantasia',
    status: 'nao_lido',
    rating: null,
    shelfCode: 'E03-P05',
    coverTone: '#5e4b8b',
    termIds: ['arco-gen-fantasia', 'arco-tema-religiao', 'arco-tema-honra'],
    copiesCount: 1,
    hasTropeClassification: true,
    summary: 'Em um arquipélago isolado, uma ordem monástica guarda segredos antigos e rituais rígidos.',
  },
  {
    id: 'w-cronica-vidro',
    title: 'Crônica de vidro',
    authorIds: ['aut-sofia'],
    year: 2025,
    pages: 296,
    genre: 'Fantasia',
    status: 'nao_lido',
    rating: null,
    shelfCode: 'E02-P06',
    coverTone: '#3c5a75',
    termIds: ['arco-gen-fantasia', 'arco-tema-politica', 'arco-tema-exilio'],
    copiesCount: 1,
    hasTropeClassification: false, // Propositalmente sem classificação de avisos/tropos para o teste 10.04!
    summary: 'Diplomatas em exílio tentam renegociar fronteiras frágeis. Avisos e tropos ainda não revisados.',
  },
  {
    id: 'w-torre-cobre',
    title: 'Torre de cobre',
    authorIds: ['aut-rafael'],
    year: 2020,
    pages: 420,
    genre: 'Fantasia',
    status: 'lido',
    rating: 4,
    shelfCode: 'E03-P02',
    coverTone: '#7b5218',
    termIds: ['arco-gen-fantasia', 'arco-tema-religiao', 'arco-tema-politica', 'arco-tema-familia'],
    copiesCount: 1,
    hasTropeClassification: true,
    summary: 'Alianças familiares e rituais religiosos sustentam o equilíbrio de uma cidade vertical.',
  },
  {
    id: 'w-jardim-mares',
    title: 'Jardim das marés',
    authorIds: ['aut-beatriz'],
    year: 2022,
    pages: 278,
    genre: 'Ficção especulativa',
    status: 'nao_lido',
    rating: null,
    shelfCode: 'E04-P04',
    coverTone: '#2c5e50',
    termIds: ['arco-gen-especulativa', 'arco-tema-memoria', 'arco-tema-exilio', 'arco-tema-familia'],
    copiesCount: 1,
    hasTropeClassification: true,
    summary: 'Famílias costeiras reconstroem mapas de memória após cada temporada de deslocamento.',
  },
  {
    id: 'w-mapa-silencio',
    title: 'Mapa do silêncio',
    authorIds: ['aut-livia'],
    year: 2018,
    pages: 340,
    genre: 'Ficção histórica',
    status: 'lido',
    rating: 5,
    shelfCode: 'E05-P01',
    coverTone: '#495867',
    termIds: [
      'arco-gen-historica',
      'arco-tema-memoria',
      'arco-tema-politica',
      'arco-tema-honra',
      'pessoal-favorito-pessoal',
    ],
    copiesCount: 1,
    hasTropeClassification: true,
    summary: 'Cartógrafas do século XIX preservam registros políticos ameaçados por censura.',
  },
  {
    id: 'w-estacao-ferro',
    title: 'Estação de ferro',
    authorIds: ['aut-paulo'],
    year: 2021,
    pages: 304,
    genre: 'Ficção científica',
    status: 'nao_lido',
    rating: null,
    shelfCode: 'E04-P06',
    coverTone: '#3f4a5a',
    termIds: ['arco-gen-scifi', 'arco-tema-religiao'],
    copiesCount: 1,
    hasTropeClassification: true,
    summary: 'Uma comunidade orbital organiza suas horas de trabalho em torno de liturgias antigas.',
  },
];

export const BASE_EXTERNAL_REFERENCES: PreviewReference[] = [
  {
    id: 'ref-filme-samurai',
    kind: 'filme',
    title: 'Até o Último Samurai',
    subtitle: 'Filme · 2003 (referência externa)',
    year: 2003,
  },
  {
    id: 'ref-jogo-tsushima',
    kind: 'jogo',
    title: 'Ghost of Tsushima',
    subtitle: 'Jogo · 2020 (referência externa)',
    year: 2020,
  },
  {
    id: 'ref-hist-edo',
    kind: 'acontecimento',
    title: 'Fim do Período Edo',
    subtitle: 'Acontecimento histórico · 1868',
    year: 1868,
  },
  {
    id: 'ref-conceito-honra',
    kind: 'conceito',
    title: 'Tensão entre tradição e sobrevivência',
    subtitle: 'Conceito pessoal de leitura',
  },
];

export const INITIAL_PERSONAL_CONNECTIONS: PreviewPersonalConnection[] = [
  {
    id: 'pc-kaigen-samurai-tsushima',
    title: 'Honra, família e ruptura',
    explanation: '', // Deixado em aberto conforme instrução 10.06 para o usuário escrever
    tags: ['honra', 'família', 'tradição'],
    linkUrl: '',
    hasSpoiler: false,
    createdAt: '2026-12-18',
    referenceIds: ['ref-obra-w-espada-kaigen', 'ref-filme-samurai', 'ref-jogo-tsushima'],
    termIds: ['arco-tema-honra'],
  },
  {
    id: 'pc-inverno-arquivo',
    title: 'Eco da perda atravessando séculos',
    explanation:
      'A cena final de O último inverno conversa diretamente com o registro interrompido do último capítulo de Arquivo de amanhã.',
    tags: ['tempo', 'final'],
    linkUrl: '',
    hasSpoiler: true,
    createdAt: '2026-12-10',
    referenceIds: ['ref-obra-w-ultimo-inverno', 'ref-obra-w-arquivo-amanha'],
    termIds: [],
  },
];

/** Posições iniciais equilibradas para manter o grafo legível logo ao abrir */
export const DEFAULT_NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  'arco-tema-imortalidade': { x: 460, y: 215 },
  'arco-tema-memoria': { x: 280, y: 115 },
  'arco-tema-luto': { x: 640, y: 115 },
  'arco-sub-vampiros': { x: 460, y: 375 },
  'arco-gen-fantasia': { x: 240, y: 350 },
  'arco-gen-especulativa': { x: 140, y: 215 },
  'arco-gen-literaria': { x: 760, y: 235 },
  'arco-aviso-luto': { x: 785, y: 95 },
  'pessoal-luto': { x: 650, y: 355 },
  'pessoal-leitura-inverno': { x: 785, y: 270 },
  'arco-tema-politica': { x: 115, y: 400 },
  'arco-tema-religiao': { x: 295, y: 425 },
  'arco-tema-triangulo': { x: 115, y: 315 },
  'arco-tema-familia': { x: 460, y: 435 },
  'arco-tema-honra': { x: 615, y: 425 },
  'arco-tema-exilio': { x: 235, y: 65 },
  'arco-gen-historica': { x: 95, y: 105 },
  'arco-gen-scifi': { x: 365, y: 440 },
  'pessoal-favorito-pessoal': { x: 790, y: 385 },
  'ref-filme-samurai': { x: 810, y: 175 },
  'ref-jogo-tsushima': { x: 815, y: 330 },
  'ref-obra-w-espada-kaigen': { x: 710, y: 425 },
};

export function createDefaultFilterQuery(): FilterGroup {
  return {
    id: 'grp-root',
    kind: 'group',
    op: 'E',
    children: [
      {
        id: 'cond-fantasia',
        kind: 'condition',
        field: 'genero',
        operator: 'igual',
        value: 'Fantasia',
      },
      {
        id: 'grp-pol-rel',
        kind: 'group',
        op: 'OU',
        children: [
          {
            id: 'cond-politica',
            kind: 'condition',
            field: 'termo',
            operator: 'igual',
            value: 'arco-tema-politica',
          },
          {
            id: 'cond-religiao',
            kind: 'condition',
            field: 'termo',
            operator: 'igual',
            value: 'arco-tema-religiao',
          },
        ],
      },
      {
        id: 'grp-excluir-triangulo',
        kind: 'group',
        op: 'EXCLUIR',
        children: [
          {
            id: 'cond-triangulo',
            kind: 'condition',
            field: 'termo',
            operator: 'igual',
            value: 'arco-tema-triangulo',
          },
        ],
      },
    ],
  };
}

export function createInitialExplorePreviewState(): ExplorePreviewState {
  return {
    activeTab: 'mapa',
    showLegacyMode: false,
    map: {
      selectedNodeId: 'arco-tema-imortalidade',
      selectedEdgeId: null,
      focusNodeId: 'arco-tema-imortalidade',
      viewMode: 'local',
      depth: 1,
      searchQuery: '',
      statusFilter: 'todos',
      genreFilter: '',
      elementTypeFilter: 'todos',
      combinedTermIds: [],
      hideSpoilers: true,
      showSensitiveAuthorData: false,
      showListAlternative: false,
      edgeMetric: 'proporcao',
      pinnedNodeIds: [],
      nodePositions: { ...DEFAULT_NODE_POSITIONS },
      pan: { x: 0, y: 0 },
      zoom: 1,
    },
    tagsSearch: '',
    tagsViewMode: 'alfabetica',
    tagsOriginFilter: 'todos',
    selectedTagId: null,
    personalTags: INITIAL_PERSONAL_TAGS.map((t) => ({ ...t })),
    filterQuery: createDefaultFilterQuery(),
    filterOptions: {
      includeUnclassifiedOnExclude: false,
      samePersonCoauthorship: false,
    },
    savedViews: [],
    disabledDiscoveryCriteria: {},
    selectedDiscoveryId: null,
    compareWorkAId: 'w-ultimo-inverno',
    compareWorkBId: 'w-arquivo-amanha',
    personalConnections: INITIAL_PERSONAL_CONNECTIONS.map((c) => ({
      ...c,
      tags: [...c.tags],
      referenceIds: [...c.referenceIds],
      termIds: c.termIds ? [...c.termIds] : [],
    })),
    customReferences: [],
    editingConnectionId: null,
    draftConnectionSeedTermId: null,
    provisional: null,
  };
}

export function getAllTerms(state: Pick<ExplorePreviewState, 'personalTags'>): PreviewTerm[] {
  return [...PREVIEW_ARCO_TERMS, ...state.personalTags];
}

export function getAllReferences(
  customReferences: PreviewReference[] = []
): PreviewReference[] {
  const workRefs: PreviewReference[] = PREVIEW_WORKS.map((w) => ({
    id: `ref-obra-${w.id}`,
    kind: 'livro',
    title: w.title,
    subtitle: `Livro · ${w.genre} · ${w.year}`,
    year: w.year,
    linkedWorkId: w.id,
  }));
  return [...workRefs, ...BASE_EXTERNAL_REFERENCES, ...customReferences];
}

/**
 * Calcula estatísticas de livros vs referências externas.
 * Filmes, jogos, acontecimentos e conceitos NUNCA entram no total de livros.
 */
export function computeLibraryVsReferencesCounts(
  works: PreviewWork[],
  allReferences: PreviewReference[]
): {
  distinctBooks: number;
  totalPhysicalCopies: number;
  externalReferences: number;
  byKind: Record<ReferenceKind, number>;
} {
  const distinctBooks = new Set(works.map((w) => w.id)).size;
  const totalPhysicalCopies = works.reduce((acc, w) => acc + Math.max(1, w.copiesCount), 0);
  const byKind: Record<ReferenceKind, number> = {
    livro: distinctBooks,
    filme: 0,
    jogo: 0,
    acontecimento: 0,
    conceito: 0,
  };
  let externalReferences = 0;
  for (const ref of allReferences) {
    if (ref.kind !== 'livro') {
      byKind[ref.kind] += 1;
      externalReferences += 1;
    }
  }
  return { distinctBooks, totalPhysicalCopies, externalReferences, byKind };
}

export function getAuthorById(id: string): PreviewAuthor | undefined {
  return PREVIEW_AUTHORS.find((a) => a.id === id);
}

export function formatWorkAuthors(work: PreviewWork): string {
  return work.authorIds
    .map((id) => getAuthorById(id)?.name ?? 'Autoria desconhecida')
    .join(', ');
}

export function getWorkDistinctCount(works: PreviewWork[]): number {
  return new Set(works.map((w) => w.id)).size;
}

/**
 * Converte uma PreviewWork para o formato mínimo esperado por BookCover
 * (sem alterar o catálogo real).
 */
export function toPreviewCoverBook(work: PreviewWork): Book {
  return {
    id: work.id,
    workKey: work.id,
    title: work.title,
    authorIds: work.authorIds,
    publisher: 'Prévia Explorar',
    publicationYear: work.year,
    pages: work.pages,
    pagesRead: work.status === 'lido' ? work.pages : 0,
    genre: work.genre,
    subgenre: work.subgenre,
    themes: [],
    originalLanguage: 'Português',
    status: work.status,
    rating: work.rating,
    acquisitionType: 'comprado',
    acquisitionDate: '2026-01-01',
    registeredAt: '2026-01-01T00:00:00Z',
    coverTone: work.coverTone,
    hasCover: true,
    isPartnership: false,
    reviewStatus: 'nao_aplicavel',
    contentPotential: 'nenhum',
    forDeclutter: false,
    awaitingReview: false,
  };
}

/**
 * Calcula estatísticas de coocorrência entre dois termos usando obras distintas.
 * Associações manuais NUNCA entram neste cálculo.
 */
export function computeTermPairCooccurrence(
  termAId: string,
  termBId: string,
  works: PreviewWork[]
): {
  sharedWorkIds: string[];
  unionWorkIds: string[];
  sharedCount: number;
  unionCount: number;
  proportionPct: number;
} {
  const shared = new Set<string>();
  const union = new Set<string>();
  for (const w of works) {
    const hasA = w.termIds.includes(termAId);
    const hasB = w.termIds.includes(termBId);
    if (hasA || hasB) {
      union.add(w.id);
    }
    if (hasA && hasB) {
      shared.add(w.id);
    }
  }
  const sharedCount = shared.size;
  const unionCount = union.size;
  const proportionPct =
    unionCount > 0 ? Math.round((sharedCount / unionCount) * 1000) / 10 : 0;
  return {
    sharedWorkIds: Array.from(shared),
    unionWorkIds: Array.from(union),
    sharedCount,
    unionCount,
    proportionPct,
  };
}

/** Retorna obras distintas que possuem TODOS os termos combinados (E lógico) */
export function getWorksMatchingAllTerms(
  works: PreviewWork[],
  termIds: string[]
): PreviewWork[] {
  if (termIds.length === 0) return works;
  const seen = new Set<string>();
  const result: PreviewWork[] = [];
  for (const w of works) {
    if (seen.has(w.id)) continue;
    if (termIds.every((tid) => w.termIds.includes(tid))) {
      seen.add(w.id);
      result.push(w);
    }
  }
  return result;
}

export function buildExploreGraph(params: {
  works: PreviewWork[];
  terms: PreviewTerm[];
  references: PreviewReference[];
  personalConnections: PreviewPersonalConnection[];
  map: MapViewportState;
}): {
  nodes: ComputedGraphNode[];
  edges: ComputedGraphEdge[];
  filteredWorks: PreviewWork[];
  allMatchingTermNodeIds: string[];
} {
  const { works, terms, references, personalConnections, map } = params;

  const filteredWorks = works.filter((w) => {
    if (map.statusFilter !== 'todos' && w.status !== map.statusFilter) return false;
    if (map.genreFilter && w.genre !== map.genreFilter) return false;
    return true;
  });

  const termById = new Map(terms.map((t) => [t.id, t]));
  const refById = new Map(references.map((r) => [r.id, r]));

  const nodesMap = new Map<string, ComputedGraphNode>();
  const edges: ComputedGraphEdge[] = [];
  const edgeKeys = new Set<string>();

  const getPos = (id: string, fallbackIndex = 0) => {
    const custom = map.nodePositions[id] ?? DEFAULT_NODE_POSITIONS[id];
    if (custom) return custom;
    const angle = (fallbackIndex * 137.5 * Math.PI) / 180;
    return {
      x: 460 + Math.cos(angle) * (170 + (fallbackIndex % 3) * 65),
      y: 340 + Math.sin(angle) * (140 + (fallbackIndex % 3) * 55),
    };
  };

  // 1. Term nodes
  terms.forEach((term, idx) => {
    const termWorks = filteredWorks.filter((w) => w.termIds.includes(term.id));
    const distinctIds = new Set(termWorks.map((w) => w.id));
    const readCount = termWorks.filter((w) => w.status === 'lido').length;
    const unreadCount = distinctIds.size - readCount;
    const pos = getPos(term.id, idx);

    nodesMap.set(term.id, {
      id: term.id,
      label: term.label,
      kind: 'termo',
      origin: term.origin,
      category: term.category,
      categoryLabel:
        term.origin === 'arco' ? `ARCO · ${term.categoryLabel}` : term.categoryLabel,
      color: term.color,
      shape: term.shape,
      workCount: distinctIds.size,
      readCount,
      unreadCount,
      connectionCount: 0,
      x: pos.x,
      y: pos.y,
      termId: term.id,
    });
  });

  // 2. Co-occurrence edges (STRICTLY from distinct works sharing both terms)
  for (let i = 0; i < terms.length; i += 1) {
    for (let j = i + 1; j < terms.length; j += 1) {
      const a = terms[i];
      const b = terms[j];
      // Do not draw noisy auto co-occurrence across personal tags vs controlled duplicates unless they actually co-occur in books
      const stats = computeTermPairCooccurrence(a.id, b.id, filteredWorks);
      if (stats.sharedCount > 0) {
        const id = `cooc::${a.id}::${b.id}`;
        if (!edgeKeys.has(id)) {
          edgeKeys.add(id);
          edges.push({
            id,
            source: a.id,
            target: b.id,
            kind: 'coocorrencia',
            originLabel: 'Coocorrência em obras distintas',
            sharedWorkCount: stats.sharedCount,
            unionWorkCount: stats.unionCount,
            sharedWorkIds: stats.sharedWorkIds,
            weight: stats.sharedCount,
          });
        }
      }
    }
  }

  // 3. Hierarchy edges (explicit parentId in ARCO taxonomy)
  for (const term of terms) {
    if (term.parentId && termById.has(term.parentId)) {
      const id = `hier::${term.parentId}::${term.id}`;
      if (!edgeKeys.has(id)) {
        edgeKeys.add(id);
        edges.push({
          id,
          source: term.parentId,
          target: term.id,
          kind: 'hierarquia',
          originLabel: 'Hierarquia ARCO',
          sharedWorkCount: 0,
          unionWorkCount: 0,
          sharedWorkIds: [],
          hierarchyPath: term.hierarchyPath,
          weight: 1,
        });
      }
    }
  }

  // 4. Personal connection nodes & edges (external references + works, distinct dashed style)
  personalConnections.forEach((conn, connIdx) => {
    const participants: string[] = [];

    for (const refId of conn.referenceIds) {
      const ref = refById.get(refId);
      if (!ref) continue;
      if (!nodesMap.has(ref.id)) {
        const pos = getPos(ref.id, 30 + connIdx * 4 + participants.length);
        nodesMap.set(ref.id, {
          id: ref.id,
          label: ref.title,
          kind: ref.kind === 'livro' ? 'obra' : 'referencia_externa',
          origin: ref.kind === 'livro' ? 'catalogo' : 'externo',
          category: ref.kind === 'livro' ? 'obra' : ref.kind,
          categoryLabel:
            ref.kind === 'livro' ? 'Livro (obra)' : `${REFERENCE_KIND_LABELS[ref.kind]} (externo)`,
          color: ref.kind === 'livro' ? '#1e5641' : '#3c5a75',
          shape: ref.kind === 'livro' ? 'rect' : 'octagon',
          workCount: ref.kind === 'livro' ? 1 : 0, // Referências externas NUNCA contam como obras
          readCount: 0,
          unreadCount: 0,
          connectionCount: 0,
          x: pos.x,
          y: pos.y,
          workId: ref.linkedWorkId,
          referenceId: ref.id,
        });
      }
      participants.push(ref.id);
    }

    if (conn.termIds) {
      for (const tid of conn.termIds) {
        if (nodesMap.has(tid) && !participants.includes(tid)) {
          participants.push(tid);
        }
      }
    }

    // Link consecutive participants in a star from first item for clean visual grouping
    if (participants.length >= 2) {
      const anchor = participants[0];
      for (let k = 1; k < participants.length; k += 1) {
        const target = participants[k];
        const edgeId = `pessoal::${conn.id}::${anchor}::${target}`;
        if (!edgeKeys.has(edgeId)) {
          edgeKeys.add(edgeId);
          edges.push({
            id: edgeId,
            source: anchor,
            target,
            kind: 'pessoal',
            originLabel: 'Associação pessoal manual',
            sharedWorkCount: 0,
            unionWorkCount: 0,
            sharedWorkIds: [],
            personalConnectionId: conn.id,
            personalTitle: conn.title,
            personalNote: conn.explanation,
            hasSpoiler: conn.hasSpoiler,
            weight: 1.5,
          });
        }
      }
    }
  });

  // 5. Filter by element type (keeping selected/focus nodes visible so UI stays coherent)
  let allowedNodeIds = new Set<string>(nodesMap.keys());
  if (map.elementTypeFilter !== 'todos') {
    allowedNodeIds = new Set<string>();
    nodesMap.forEach((node, id) => {
      if (map.elementTypeFilter === 'obra' && node.kind === 'obra') {
        allowedNodeIds.add(id);
      } else if (
        map.elementTypeFilter === 'referencia_externa' &&
        node.kind === 'referencia_externa'
      ) {
        allowedNodeIds.add(id);
      } else if (node.category === map.elementTypeFilter) {
        allowedNodeIds.add(id);
      }
    });
  }

  // Filter out empty term nodes when status/genre filters leave 0 matching works,
  // unless the node is part of focus/selection/combined terms.
  const mustKeep = new Set<string>(
    [map.focusNodeId, map.selectedNodeId, ...map.combinedTermIds].filter(Boolean) as string[]
  );
  if (map.statusFilter !== 'todos' || map.genreFilter) {
    nodesMap.forEach((node, id) => {
      if (node.kind === 'termo' && node.workCount === 0 && !mustKeep.has(id)) {
        allowedNodeIds.delete(id);
      }
    });
  }

  // 6. Local vs Global subgraph via BFS from focusNodeId
  // When opening default local view focused on Imortalidade (depth 1),
  // prioritize legible neighborhood (Memória, Luto, Vampiros, Fantasia, Ficção especulativa).
  let visibleNodeIds = new Set<string>(allowedNodeIds);
  if (map.viewMode === 'local' && nodesMap.has(map.focusNodeId)) {
    const adj = new Map<string, Set<string>>();
    for (const e of edges) {
      if (!allowedNodeIds.has(e.source) || !allowedNodeIds.has(e.target)) continue;
      const sa = adj.get(e.source) ?? new Set<string>();
      sa.add(e.target);
      adj.set(e.source, sa);
      const sb = adj.get(e.target) ?? new Set<string>();
      sb.add(e.source);
      adj.set(e.target, sb);
    }

    const visited = new Set<string>([map.focusNodeId]);
    let frontier = [map.focusNodeId];
    for (let d = 0; d < map.depth; d += 1) {
      const next: string[] = [];
      for (const curr of frontier) {
        const neighbors = adj.get(curr);
        if (!neighbors) continue;
        for (const n of neighbors) {
          if (!visited.has(n)) {
            visited.add(n);
            next.push(n);
          }
        }
      }
      frontier = next;
    }

    // Keep combinedTermIds visible too
    for (const id of map.combinedTermIds) {
      if (nodesMap.has(id)) visited.add(id);
    }
    // Keep personal connections attached if focus is part of them or in global
    visibleNodeIds = visited;
  }

  const finalEdges = edges.filter(
    (e) => visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target)
  );

  // Compute connection counts inside final graph
  const connCounter = new Map<string, number>();
  for (const e of finalEdges) {
    connCounter.set(e.source, (connCounter.get(e.source) ?? 0) + 1);
    connCounter.set(e.target, (connCounter.get(e.target) ?? 0) + 1);
  }

  const finalNodes: ComputedGraphNode[] = [];
  visibleNodeIds.forEach((id) => {
    const node = nodesMap.get(id);
    if (!node) return;
    finalNodes.push({
      ...node,
      connectionCount: connCounter.get(id) ?? 0,
    });
  });

  // Search matching across ALL nodes/terms/works
  const q = normalizeText(map.searchQuery);
  const allMatchingTermNodeIds: string[] = [];
  if (q) {
    for (const term of terms) {
      const hay = normalizeText(
        `${term.label} ${term.categoryLabel} ${term.synonyms.join(' ')} ${term.definition}`
      );
      if (hay.includes(q)) allMatchingTermNodeIds.push(term.id);
    }
    for (const w of filteredWorks) {
      if (normalizeText(w.title).includes(q)) {
        for (const tid of w.termIds) {
          if (!allMatchingTermNodeIds.includes(tid)) allMatchingTermNodeIds.push(tid);
        }
      }
    }
  }

  return {
    nodes: finalNodes,
    edges: finalEdges,
    filteredWorks,
    allMatchingTermNodeIds,
  };
}

/** Calcula estatísticas de uma tag/termo na Biblioteca de tags (10.03) */
export function computeTagLibraryEntries(
  works: PreviewWork[],
  terms: PreviewTerm[],
  personalConnections: PreviewPersonalConnection[],
  search: string,
  originFilter: 'todos' | TermOrigin
): Array<{
  term: PreviewTerm;
  workCount: number;
  readCount: number;
  connectionCount: number;
}> {
  const q = normalizeText(search);
  const rows: Array<{
    term: PreviewTerm;
    workCount: number;
    readCount: number;
    connectionCount: number;
  }> = [];

  for (const term of terms) {
    if (originFilter !== 'todos' && term.origin !== originFilter) continue;
    if (q) {
      const hay = normalizeText(
        `${term.label} ${term.categoryLabel} ${term.synonyms.join(' ')} ${term.definition}`
      );
      if (!hay.includes(q)) continue;
    }

    const matchingWorks = works.filter((w) => w.termIds.includes(term.id));
    const distinctIds = new Set(matchingWorks.map((w) => w.id));
    const readCount = matchingWorks.filter((w) => w.status === 'lido').length;

    // Connections count = distinct co-occurring terms + hierarchy + personal links mentioning term
    const connectedTerms = new Set<string>();
    for (const w of matchingWorks) {
      for (const tid of w.termIds) {
        if (tid !== term.id) connectedTerms.add(tid);
      }
    }
    if (term.parentId) connectedTerms.add(term.parentId);
    for (const other of terms) {
      if (other.parentId === term.id) connectedTerms.add(other.id);
    }
    for (const conn of personalConnections) {
      if (conn.termIds?.includes(term.id)) connectedTerms.add(conn.id);
    }

    rows.push({
      term,
      workCount: distinctIds.size,
      readCount,
      connectionCount: connectedTerms.size,
    });
  }

  return rows.sort((a, b) => {
    const byName = a.term.label.localeCompare(b.term.label, 'pt-BR');
    if (byName !== 0) return byName;
    return a.term.categoryLabel.localeCompare(b.term.categoryLabel, 'pt-BR');
  });
}

/** Avalia uma condição sobre um livro */
function matchesSingleCondition(
  work: PreviewWork,
  cond: FilterCondition,
  options: FilterOptions
): boolean {
  const valNorm = normalizeText(cond.value);
  if (!valNorm) return true;

  switch (cond.field) {
    case 'genero': {
      const match = normalizeText(work.genre) === valNorm;
      return cond.operator === 'diferente' ? !match : match;
    }
    case 'termo': {
      const match = work.termIds.includes(cond.value);
      return cond.operator === 'diferente' ? !match : match;
    }
    case 'status': {
      const match = work.status === cond.value;
      return cond.operator === 'diferente' ? !match : match;
    }
    case 'ano': {
      const num = Number(cond.value);
      if (Number.isNaN(num)) return true;
      if (cond.operator === 'maior_ou_igual') return work.year >= num;
      if (cond.operator === 'menor_ou_igual') return work.year <= num;
      if (cond.operator === 'diferente') return work.year !== num;
      return work.year === num;
    }
    case 'autora_genero': {
      const authors = work.authorIds
        .map((id) => getAuthorById(id))
        .filter((a): a is PreviewAuthor => Boolean(a));
      const match = authors.some((a) => a.genderIdentity === cond.value);
      return cond.operator === 'diferente' ? !match : match;
    }
    case 'autora_pais': {
      const authors = work.authorIds
        .map((id) => getAuthorById(id))
        .filter((a): a is PreviewAuthor => Boolean(a));
      const match = authors.some((a) => normalizeText(a.country) === valNorm);
      return cond.operator === 'diferente' ? !match : match;
    }
    default: {
      void options;
      return true;
    }
  }
}

function isAuthorshipCondition(node: FilterCondition | FilterGroup): node is FilterCondition {
  return (
    node.kind === 'condition' &&
    (node.field === 'autora_genero' || node.field === 'autora_pais')
  );
}

function matchesAuthorPerson(author: PreviewAuthor, cond: FilterCondition): boolean {
  if (cond.field === 'autora_genero') {
    const m = author.genderIdentity === cond.value;
    return cond.operator === 'diferente' ? !m : m;
  }
  if (cond.field === 'autora_pais') {
    const m = normalizeText(author.country) === normalizeText(cond.value);
    return cond.operator === 'diferente' ? !m : m;
  }
  return true;
}

function containsNegativeTropeCondition(node: FilterCondition | FilterGroup): boolean {
  if (node.kind === 'condition') {
    return node.field === 'termo' && node.value === 'arco-tema-triangulo';
  }
  return node.children.some(containsNegativeTropeCondition);
}

export function evaluateFilterGroup(
  work: PreviewWork,
  group: FilterGroup,
  options: FilterOptions
): boolean {
  if (group.children.length === 0) return true;

  if (group.op === 'EXCLUIR') {
    // Regra explícita da spec 10.04:
    // Para exclusões, nunca tratar ausência de classificação como confirmação!
    if (!work.hasTropeClassification && containsNegativeTropeCondition(group)) {
      return options.includeUnclassifiedOnExclude;
    }
    return !group.children.some((child) =>
      child.kind === 'condition'
        ? matchesSingleCondition(work, child, options)
        : evaluateFilterGroup(work, child, options)
    );
  }

  if (group.op === 'OU') {
    return group.children.some((child) =>
      child.kind === 'condition'
        ? matchesSingleCondition(work, child, options)
        : evaluateFilterGroup(work, child, options)
    );
  }

  // Operador E
  const directAuthorConds = options.samePersonCoauthorship
    ? group.children.filter(isAuthorshipCondition)
    : [];

  if (directAuthorConds.length >= 2) {
    const authors = work.authorIds
      .map((id) => getAuthorById(id))
      .filter((a): a is PreviewAuthor => Boolean(a));
    const hasSingleAuthorMatchingAll = authors.some((author) =>
      directAuthorConds.every((c) => matchesAuthorPerson(author, c))
    );
    if (!hasSingleAuthorMatchingAll) return false;
  }

  return group.children.every((child) => {
    if (child.kind === 'condition') {
      return matchesSingleCondition(work, child, options);
    }
    // Um subgrupo EXCLUIR dentro de um grupo E funciona como cláusula restritiva
    return evaluateFilterGroup(work, child, options);
  });
}

export function runFilterQuery(
  works: PreviewWork[],
  group: FilterGroup,
  options: FilterOptions
): {
  results: PreviewWork[];
  unclassifiedExcludedCount: number;
} {
  const results = works.filter((w) => evaluateFilterGroup(w, group, options));
  // Quantas obras sem classificação estão sendo afetadas pela cláusula de exclusão
  const hasExclusion =
    group.op === 'EXCLUIR' ||
    group.children.some((c) => c.kind === 'group' && c.op === 'EXCLUIR');
  const unclassifiedExcludedCount = hasExclusion
    ? works.filter((w) => !w.hasTropeClassification).length
    : 0;

  return { results, unclassifiedExcludedCount };
}

export function describeFilterNode(
  node: FilterCondition | FilterGroup,
  termsById: Map<string, PreviewTerm>
): string {
  if (node.kind === 'condition') {
    if (node.field === 'termo') {
      const label = termsById.get(node.value)?.label ?? node.value;
      return node.operator === 'diferente' ? `sem ${label}` : label;
    }
    if (node.field === 'genero') {
      return node.operator === 'diferente' ? `gênero ≠ ${node.value}` : node.value;
    }
    if (node.field === 'status') {
      const map: Record<string, string> = {
        lido: 'Lido',
        nao_lido: 'Não lido',
        lendo: 'Lendo',
      };
      return `status: ${map[node.value] ?? node.value}`;
    }
    if (node.field === 'autora_genero') {
      const map: Record<string, string> = {
        feminino: 'autora mulher',
        masculino: 'autor homem',
        nao_binario: 'autoria não binária',
      };
      return map[node.value] ?? `autoria: ${node.value}`;
    }
    if (node.field === 'autora_pais') {
      return `autoria de ${node.value}`;
    }
    return `ano ${node.operator === 'maior_ou_igual' ? '≥' : node.operator === 'menor_ou_igual' ? '≤' : '='} ${node.value}`;
  }

  if (node.children.length === 0) return '(grupo vazio)';
  const parts = node.children.map((child) => {
    const text = describeFilterNode(child, termsById);
    if (child.kind === 'group' && child.children.length > 1 && child.op !== 'EXCLUIR') {
      return `(${text})`;
    }
    return text;
  });

  if (node.op === 'EXCLUIR') {
    return `EXCLUINDO ${parts.join(' OU ')}`;
  }

  // Natural Portuguese phrasing for top-level E followed by EXCLUIR subgroup
  if (node.op === 'E') {
    return node.children
      .map((child, idx) => {
        const text = describeFilterNode(child, termsById);
        const formatted =
          child.kind === 'group' && child.children.length > 1 && child.op !== 'EXCLUIR'
            ? `(${text})`
            : text;
        if (idx === 0) return formatted;
        if (child.kind === 'group' && child.op === 'EXCLUIR') return ` ${formatted}`;
        return ` E ${formatted}`;
      })
      .join('');
  }

  return parts.join(' OU ');
}

/** Constrói descobertas pré-definidas a partir das obras e termos em memória (10.05) */
export function computePreviewDiscoveries(
  works: PreviewWork[],
  terms: PreviewTerm[],
  disabledCriteriaById: Record<string, string[]>
): DiscoveryItem[] {
  const termById = new Map(terms.map((t) => [t.id, t]));
  const totalCatalogWorks = works.length;
  const isCritActive = (discId: string, critId: string) =>
    !(disabledCriteriaById[discId] ?? []).includes(critId);

  // 1. Temas em gêneros diferentes (Política e Memória)
  const crossGenreDiscId = 'disc-temas-generos';
  const crossGenreCrit = [
    { id: 'c-politica', label: 'Incluir tema Política', active: isCritActive(crossGenreDiscId, 'c-politica') },
    { id: 'c-memoria', label: 'Incluir tema Memória', active: isCritActive(crossGenreDiscId, 'c-memoria') },
  ];
  const crossActiveTerms: string[] = [];
  if (crossGenreCrit[0].active) crossActiveTerms.push('arco-tema-politica');
  if (crossGenreCrit[1].active) crossActiveTerms.push('arco-tema-memoria');
  const crossWorks = works.filter((w) =>
    crossActiveTerms.some((tid) => w.termIds.includes(tid))
  );

  // 2. Combinações raras (Imortalidade + Vampiros, Religião + Ficção científica)
  const rareDiscId = 'disc-combinacoes-raras';
  const rareCrit = [
    { id: 'c-vampiros', label: 'Imortalidade + Vampiros', active: isCritActive(rareDiscId, 'c-vampiros') },
    { id: 'c-scifi-rel', label: 'Ficção científica + Religião', active: isCritActive(rareDiscId, 'c-scifi-rel') },
  ];
  const rareWorkIds = new Set<string>();
  const rareTermIds = new Set<string>();
  if (rareCrit[0].active) {
    works
      .filter((w) => w.termIds.includes('arco-tema-imortalidade') && w.termIds.includes('arco-sub-vampiros'))
      .forEach((w) => rareWorkIds.add(w.id));
    rareTermIds.add('arco-tema-imortalidade');
    rareTermIds.add('arco-sub-vampiros');
  }
  if (rareCrit[1].active) {
    works
      .filter((w) => w.termIds.includes('arco-gen-scifi') && w.termIds.includes('arco-tema-religiao'))
      .forEach((w) => rareWorkIds.add(w.id));
    rareTermIds.add('arco-gen-scifi');
    rareTermIds.add('arco-tema-religiao');
  }

  // 3. Livros não lidos com características dos favoritos (nota 5)
  const favDiscId = 'disc-semelhantes-favoritos';
  const favCrit = [
    { id: 'c-nao-lido', label: 'Apenas obras ainda não lidas', active: isCritActive(favDiscId, 'c-nao-lido') },
    { id: 'c-temas-fav', label: 'Compartilham Política, Memória ou Honra', active: isCritActive(favDiscId, 'c-temas-fav') },
  ];
  const favPool = works.filter((w) => {
    if (favCrit[0].active && w.status === 'lido') return false;
    if (favCrit[1].active) {
      return (
        w.termIds.includes('arco-tema-politica') ||
        w.termIds.includes('arco-tema-memoria') ||
        w.termIds.includes('arco-tema-honra')
      );
    }
    return true;
  });

  // 4. Temas que tenho e ainda li pouco (Religião, Exílio)
  const unreadDiscId = 'disc-temas-pouco-lidos';
  const unreadCrit = [
    { id: 'c-religiao', label: 'Tema Religião (maioria não lida)', active: isCritActive(unreadDiscId, 'c-religiao') },
    { id: 'c-exilio', label: 'Tema Exílio (0 lidas)', active: isCritActive(unreadDiscId, 'c-exilio') },
  ];
  const unreadTerms: string[] = [];
  if (unreadCrit[0].active) unreadTerms.push('arco-tema-religiao');
  if (unreadCrit[1].active) unreadTerms.push('arco-tema-exilio');
  const unreadWorks = works.filter((w) =>
    unreadTerms.some((tid) => w.termIds.includes(tid)) && w.status !== 'lido'
  );

  void termById;

  return [
    {
      id: crossGenreDiscId,
      kind: 'cross_genre',
      question: 'Quais temas aparecem em gêneros diferentes?',
      shortLabel: 'Temas em gêneros diferentes',
      criteria: crossGenreCrit,
      termIds: crossActiveTerms,
      workIds: crossWorks.map((w) => w.id),
      sampleSize: crossWorks.length,
      totalCatalogWorks,
      missingClassificationNote:
        crossActiveTerms.length === 0
          ? 'Todos os critérios foram removidos. Restaure pelo menos um tema para recalcular a prévia.'
          : 'Amostra baseada apenas em gêneros e temas ARCO já preenchidos; obras sem subgênero ainda não entram em cruzamentos mais finos.',
      rationale:
        'A listagem cruza coocorrências explícitas entre temas e gêneros distintos, sem inferir preferências ou causalidade.',
    },
    {
      id: rareDiscId,
      kind: 'rare_combo',
      question: 'Que combinações aparecem uma única vez no acervo de prévia?',
      shortLabel: 'Combinações raras',
      criteria: rareCrit,
      termIds: Array.from(rareTermIds),
      workIds: Array.from(rareWorkIds),
      sampleSize: rareWorkIds.size,
      totalCatalogWorks,
      missingClassificationNote:
        rareWorkIds.size <= 2
          ? 'Amostra muito pequena. Para confirmar se a combinação é realmente rara, faltaria classificar mais obras com subgênero e tropos.'
          : 'Amostra atualizada conforme os critérios ativos.',
      rationale:
        'Reúne pares de termos que coocorrem em apenas 1 obra distinta deste conjunto de demonstração.',
    },
    {
      id: favDiscId,
      kind: 'favorite_traits',
      question: 'Quais livros compartilham traços com os meus favoritos?',
      shortLabel: 'Livros com características dos favoritos',
      criteria: favCrit,
      termIds: favCrit[1].active
        ? ['arco-tema-politica', 'arco-tema-memoria', 'arco-tema-honra']
        : [],
      workIds: favPool.map((w) => w.id),
      sampleSize: favPool.length,
      totalCatalogWorks,
      missingClassificationNote:
        'Faltaria registrar notas em mais leituras concluídas e revisar os avisos de “Crônica de vidro” para ampliar a base de comparação.',
      rationale:
        'As referências favoritas neste exemplo são obras com nota 5 (A espada de Kaigen, Mapa do silêncio e O último inverno). Não indica garantia de agrado.',
    },
    {
      id: unreadDiscId,
      kind: 'unread_themes',
      question: 'Quais temas tenho na estante mas ainda li pouco?',
      shortLabel: 'Temas que tenho e ainda li pouco',
      criteria: unreadCrit,
      termIds: unreadTerms,
      workIds: unreadWorks.map((w) => w.id),
      sampleSize: unreadWorks.length,
      totalCatalogWorks,
      missingClassificationNote:
        unreadTerms.length === 0
          ? 'Nenhum critério ativo. Restaure um tema para exibir os livros ainda não lidos.'
          : 'Contagem considerando exclusivamente obras distintas marcadas como não lidas neste recorte de demonstração.',
      rationale:
        'Identifica temas presentes em múltiplas obras com baixa proporção de leitura concluída.',
    },
  ];
}

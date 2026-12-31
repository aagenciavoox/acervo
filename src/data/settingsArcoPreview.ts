export type SettingsSubsectionId =
  | 'preferencias'
  | 'aparencia'
  | 'tags'
  | 'arco'
  | 'dados';

export type LibraryInitialView = 'capas' | 'lista' | 'tabela' | 'colecoes';
export type InterfaceDensity = 'compacto' | 'confortavel';
export type CoverPreviewSize = 'pequena' | 'media' | 'grande';
export type PreviewThemeMode = 'claro' | 'escuro';
export type DuplicateBehavior = 'perguntar' | 'agrupar_edicao' | 'novo_exemplar';

export interface PreferencesDraft {
  interfaceLanguage: string;
  initialLibraryView: LibraryInitialView;
  density: InterfaceDensity;
  coverSize: CoverPreviewSize;
  theme: PreviewThemeMode;
  hideSpoilers: boolean;
  duplicateBehavior: DuplicateBehavior;
  defaultBookcase: string;
  defaultReadingStatus: 'quero_ler' | 'lendo' | 'lido';
  defaultEditionLanguage: string;
  defaultAcquisition: 'comprado' | 'presente' | 'emprestado' | 'parceria';
}

export type PersonalTagScope = 'obra' | 'leitura';

export interface PersonalTagUsageRef {
  id: string;
  title: string;
  subtitle: string;
  dateLabel?: string;
}

export interface PersonalTagRecord {
  id: string;
  name: string;
  scope: PersonalTagScope;
  category: string;
  color: string;
  workUsages: PersonalTagUsageRef[];
  readingUsages: PersonalTagUsageRef[];
}

export type ArcoDimensionCode = 'R' | 'V' | 'G' | 'T' | 'I' | 'X' | 'N' | 'L';
export type ArcoDimensionDomain = 'obra' | 'autoria' | 'edicao';

export interface ArcoDimensionMeta {
  code: ArcoDimensionCode;
  name: string;
  shortName: string;
  domain: ArcoDimensionDomain;
  description: string;
  experimental?: boolean;
  vocabularyOnly?: boolean;
}

export type ArcoTermStatus =
  | 'rascunho'
  | 'em_teste'
  | 'em_revisao'
  | 'validado'
  | 'descontinuado';

export interface ArcoTermRecord {
  id: string;
  dimension: ArcoDimensionCode;
  parentId: string | null;
  code: string;
  name: string;
  englishName: string;
  synonyms: string[];
  inclusionCriteria: string;
  exclusionCriteria: string;
  examples: string[];
  counterexamples: string[];
  relatedTermIds: string[];
  version: string;
  status: ArcoTermStatus;
  usageCount: number;
  notes: string;
  replacedByTermId?: string | null;
  updatedAt: string;
}

export type ArcoSuggestionStatus =
  | 'pendente'
  | 'em_revisao'
  | 'rascunho_criado'
  | 'vinculada';

export interface ArcoSuggestionRecord {
  id: string;
  proposedName: string;
  dimension: ArcoDimensionCode;
  suggestedParentCode?: string;
  context: string;
  originBookId: string;
  originBookTitle: string;
  originBookAuthor: string;
  originLocation: string;
  originContextLabel: string;
  createdAt: string;
  status: ArcoSuggestionStatus;
  linkedTermId?: string | null;
  createdDraftTermId?: string | null;
  fromLibraryRecord?: boolean;
}

export interface ArcoVersionFieldDiff {
  field: 'nome' | 'codigo' | 'definicao' | 'relacoes' | 'situacao';
  label: string;
  before: string;
  after: string;
}

export interface ArcoVersionHistoryEntry {
  id: string;
  termId: string;
  termCode: string;
  termName: string;
  dimension: ArcoDimensionCode;
  versionFrom: string;
  versionTo: string;
  date: string;
  summary: string;
  affectedUses: number;
  diffs: ArcoVersionFieldDiff[];
}

export type ImportRecordBucket = 'novo' | 'repetido' | 'incompativel' | 'pendente';

export interface SimulatedImportItem {
  id: string;
  bucket: ImportRecordBucket;
  recordType: 'Obra' | 'Exemplar' | 'Tag pessoal' | 'Termo ARCO';
  title: string;
  identifier: string;
  sourceLabel: string;
  reason: string;
  actionSummary: string;
  details: Array<{ label: string; value: string }>;
}

export interface OriginBookDraft {
  bookId: string;
  title: string;
  author: string;
  publisher: string;
  shelfCode: string;
  personalNotes: string;
  summaryNote: string;
  readingProgress: string;
}

export type ArcoSubView = 'tabela' | 'arvore' | 'sugestoes' | 'versoes';

export interface ArcoManagerFilters {
  dimension: ArcoDimensionCode;
  query: string;
  status: ArcoTermStatus | 'todas';
  subView: ArcoSubView;
  selectedTermId: string | null;
  expandedIds: string[];
}

export interface SettingsArcoPreviewState {
  showLegacySettings: boolean;
  activeSubsection: SettingsSubsectionId;
  preferences: PreferencesDraft;
  tags: PersonalTagRecord[];
  tagSearch: string;
  tagScopeFilter: 'todas' | PersonalTagScope;
  tagCategoryFilter: string;
  arcoTerms: ArcoTermRecord[];
  arcoFilters: ArcoManagerFilters;
  suggestions: ArcoSuggestionRecord[];
  versionHistory: ArcoVersionHistoryEntry[];
  importSampleItems: SimulatedImportItem[];
  originBookDraft: OriginBookDraft;
  lastOriginReturnNotice: string | null;
}

export const SETTINGS_SUBSECTIONS: Array<{
  id: SettingsSubsectionId;
  label: string;
  description: string;
}> = [
  {
    id: 'preferencias',
    label: 'Preferências',
    description: 'Idioma, visualização inicial, duplicados e padrões do cadastro.',
  },
  {
    id: 'aparencia',
    label: 'Aparência',
    description: 'Tema, densidade, tamanho de capa, contraste e spoilers.',
  },
  {
    id: 'tags',
    label: 'Tags pessoais',
    description: 'Etiquetas livres da obra e impressões de leitura.',
  },
  {
    id: 'arco',
    label: 'Gerenciador do ARCO',
    description: 'Vocabulário controlado, hierarquia, sugestões e versões.',
  },
  {
    id: 'dados',
    label: 'Dados',
    description: 'Backups em JSON/CSV, tabelas ARCO e simulação de importação.',
  },
];

export const ARCO_DIMENSIONS: ArcoDimensionMeta[] = [
  {
    code: 'R',
    name: 'Tropes e dinâmicas narrativas',
    shortName: 'Tropes',
    domain: 'obra',
    description: 'Situações, vínculos recorrentes e escolhas de estrutura narrativa.',
  },
  {
    code: 'V',
    name: 'Vibe e atmosfera',
    shortName: 'Vibe',
    domain: 'obra',
    description: 'Clima emocional, ritmo sensorial e sensação predominante da leitura.',
  },
  {
    code: 'G',
    name: 'Gatilhos de conteúdo',
    shortName: 'Gatilhos',
    domain: 'obra',
    description: 'Avisos descritivos de temas sensíveis para escolha informada de leitura.',
  },
  {
    code: 'T',
    name: 'Temáticas e conceitos',
    shortName: 'Temáticas',
    domain: 'obra',
    description: 'Eixos conceituais explorados pela obra. Dimensão experimental em validação.',
    experimental: true,
  },
  {
    code: 'I',
    name: 'Identidade racial e étnica',
    shortName: 'Id. racial e étnica',
    domain: 'autoria',
    description: 'Gestão do vocabulário controlado aplicado ao perfil de autoria.',
    vocabularyOnly: true,
  },
  {
    code: 'X',
    name: 'Identidade de gênero',
    shortName: 'Id. de gênero',
    domain: 'autoria',
    description: 'Gestão do vocabulário controlado aplicado ao perfil de autoria.',
    vocabularyOnly: true,
  },
  {
    code: 'N',
    name: 'Nacionalidade',
    shortName: 'Nacionalidade',
    domain: 'autoria',
    description: 'Gestão do vocabulário controlado de origem geográfica da autoria.',
    vocabularyOnly: true,
  },
  {
    code: 'L',
    name: 'Idioma',
    shortName: 'Idioma',
    domain: 'edicao',
    description: 'Vocabulário de idiomas e variantes regionais vinculado à edição publicada.',
  },
];

export const ARCO_DOMAIN_LABELS: Record<ArcoDimensionDomain, string> = {
  obra: 'Na obra',
  autoria: 'Perfil de autoria',
  edicao: 'Na edição',
};

export const ARCO_STATUS_LABELS: Record<ArcoTermStatus, string> = {
  rascunho: 'Rascunho',
  em_teste: 'Em teste',
  em_revisao: 'Em revisão',
  validado: 'Validado',
  descontinuado: 'Descontinuado',
};

export const ARCO_STATUS_ORDER: ArcoTermStatus[] = [
  'rascunho',
  'em_teste',
  'em_revisao',
  'validado',
  'descontinuado',
];

export const ARCO_SUGGESTION_STATUS_LABELS: Record<ArcoSuggestionStatus, string> = {
  pendente: 'Pendente',
  em_revisao: 'Em revisão',
  rascunho_criado: 'Rascunho criado',
  vinculada: 'Vinculada a termo',
};

export const DISCRETE_TAG_COLORS = [
  { label: 'Verde-estante', value: '#1e5641' },
  { label: 'Musgo suave', value: '#4a6b5d' },
  { label: 'Ardósia', value: '#4e5968' },
  { label: 'Azul-petróleo', value: '#2e5e7a' },
  { label: 'Ameixa fosca', value: '#5c4d6e' },
  { label: 'Âmbar escuro', value: '#8c5e28' },
  { label: 'Borgonha seco', value: '#8b2635' },
  { label: 'Sépia', value: '#6b5b45' },
];

export function normalizeArcoText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function getDimensionMeta(code: ArcoDimensionCode): ArcoDimensionMeta {
  return ARCO_DIMENSIONS.find((d) => d.code === code) ?? ARCO_DIMENSIONS[0];
}

export function createInitialPreferencesDraft(): PreferencesDraft {
  return {
    interfaceLanguage: 'pt-BR',
    initialLibraryView: 'capas',
    density: 'confortavel',
    coverSize: 'media',
    theme: 'claro',
    hideSpoilers: true,
    duplicateBehavior: 'perguntar',
    defaultBookcase: 'E01 — Estante principal',
    defaultReadingStatus: 'quero_ler',
    defaultEditionLanguage: 'Português (Brasil)',
    defaultAcquisition: 'comprado',
  };
}

export function createInitialPersonalTags(): PersonalTagRecord[] {
  return [
    {
      id: 'tag-familia-escolhida',
      name: 'Família escolhida',
      scope: 'obra',
      category: 'Dinâmicas favoritas',
      color: '#1e5641',
      workUsages: [
        { id: 'w-1', title: 'Caderno de Maré Baixa', subtitle: 'Ficção literária · Estante E02' },
        { id: 'w-2', title: 'A Casa das Sete Chaves', subtitle: 'Mistério · Estante E04' },
        { id: 'w-3', title: 'Cartas para o Inverno', subtitle: 'Romance · Estante E01' },
      ],
      readingUsages: [
        { id: 'r-1', title: 'Caderno de Maré Baixa', subtitle: '1ª leitura concluída', dateLabel: 'Mar 2026' },
        { id: 'r-2', title: 'A Casa das Sete Chaves', subtitle: 'Releitura em andamento', dateLabel: 'Dez 2026' },
      ],
    },
    {
      id: 'tag-familia-sem-acento',
      name: 'Familia escolhida',
      scope: 'obra',
      category: 'Dinâmicas favoritas',
      color: '#4a6b5d',
      workUsages: [
        { id: 'w-3', title: 'Cartas para o Inverno', subtitle: 'Romance · Estante E01' },
        { id: 'w-4', title: 'Oficina de Estações', subtitle: 'Contos · Estante E03' },
      ],
      readingUsages: [
        { id: 'r-3', title: 'Oficina de Estações', subtitle: '1ª leitura concluída', dateLabel: 'Jan 2026' },
      ],
    },
    {
      id: 'tag-luto',
      name: 'Luto',
      scope: 'obra',
      category: 'Temas marcantes',
      color: '#5c4d6e',
      workUsages: [
        { id: 'w-5', title: 'Jardim de Cinza e Chuva', subtitle: 'Drama familiar · Estante E02' },
        { id: 'w-6', title: 'O Relógio da Varanda', subtitle: 'Ficção literária · Estante E05' },
      ],
      readingUsages: [
        { id: 'r-4', title: 'Jardim de Cinza e Chuva', subtitle: 'Leitura anotada', dateLabel: 'Jun 2026' },
      ],
    },
    {
      id: 'tag-otimo-clube',
      name: 'Ótimo para clube',
      scope: 'obra',
      category: 'Indicações',
      color: '#2e5e7a',
      workUsages: [
        { id: 'w-1', title: 'Caderno de Maré Baixa', subtitle: 'Ficção literária · Estante E02' },
        { id: 'w-7', title: 'Fronteira de Sal', subtitle: 'Ficção especulativa · Estante E06' },
        { id: 'w-8', title: 'Arquivo do Cais', subtitle: 'Histórico · Estante E07' },
        { id: 'w-9', title: 'Retrato em Dois Tempos', subtitle: 'Romance · Estante E01' },
      ],
      readingUsages: [
        { id: 'r-5', title: 'Fronteira de Sal', subtitle: 'Discussão em grupo', dateLabel: 'Ago 2026' },
      ],
    },
    {
      id: 'tag-edicao-comentada',
      name: 'Edição comentada',
      scope: 'obra',
      category: 'Curadoria física',
      color: '#6b5b45',
      workUsages: [
        { id: 'w-10', title: 'O Mapa das Águas Claras', subtitle: 'Ensaio · Estante E08' },
        { id: 'w-11', title: 'Poemas do Pátio Interno', subtitle: 'Poesia · Estante E09' },
      ],
      readingUsages: [],
    },
    {
      id: 'tag-quero-reler',
      name: 'Quero reler',
      scope: 'leitura',
      category: 'Impressões',
      color: '#8c5e28',
      workUsages: [],
      readingUsages: [
        { id: 'r-10', title: 'Caderno de Maré Baixa', subtitle: '1ª leitura', dateLabel: 'Mar 2026' },
        { id: 'r-11', title: 'Retrato em Dois Tempos', subtitle: '1ª leitura', dateLabel: 'Abr 2026' },
        { id: 'r-12', title: 'Fronteira de Sal', subtitle: '1ª leitura', dateLabel: 'Ago 2026' },
        { id: 'r-13', title: 'O Mapa das Águas Claras', subtitle: 'Leitura de verão', dateLabel: 'Set 2026' },
        { id: 'r-14', title: 'Cartas para o Inverno', subtitle: '1ª leitura', dateLabel: 'Nov 2026' },
      ],
    },
    {
      id: 'tag-me-fez-chorar',
      name: 'Me fez chorar',
      scope: 'leitura',
      category: 'Impressões',
      color: '#8b2635',
      workUsages: [],
      readingUsages: [
        { id: 'r-20', title: 'Jardim de Cinza e Chuva', subtitle: 'Leitura anotada', dateLabel: 'Jun 2026' },
        { id: 'r-21', title: 'O Relógio da Varanda', subtitle: '1ª leitura', dateLabel: 'Jul 2026' },
        { id: 'r-22', title: 'Cartas para o Inverno', subtitle: '1ª leitura', dateLabel: 'Nov 2026' },
      ],
    },
    {
      id: 'tag-fim-de-semana',
      name: 'Leitura de fim de semana',
      scope: 'leitura',
      category: 'Ritmo pessoal',
      color: '#4e5968',
      workUsages: [],
      readingUsages: [
        { id: 'r-30', title: 'Oficina de Estações', subtitle: '1ª leitura', dateLabel: 'Jan 2026' },
        { id: 'r-31', title: 'A Casa das Sete Chaves', subtitle: 'Releitura', dateLabel: 'Dez 2026' },
      ],
    },
  ];
}

export function createInitialArcoTerms(): ArcoTermRecord[] {
  return [
    // R — Tropes e dinâmicas narrativas
    {
      id: 'arco-r1',
      dimension: 'R',
      parentId: null,
      code: 'R1',
      name: 'Aproximação e tensão',
      englishName: 'Proximity & Tension',
      synonyms: ['tensao romantica', 'aproximacao forcada', 'quimica narrativa'],
      inclusionCriteria:
        'Dinâmicas em que o conflito ou a circunstância mantém personagens próximas até transformar o vínculo.',
      exclusionCriteria:
        'Não usar para meras rivalidades profissionais sem desenvolvimento interpessoal.',
      examples: ['Parceiras de investigação obrigadas a dividir um abrigo isolado.'],
      counterexamples: ['Conhecidos que apenas trocam recados ao longo da história.'],
      relatedTermIds: ['arco-r2', 'arco-r3-1'],
      version: '0.4',
      status: 'em_revisao',
      usageCount: 28,
      notes: 'Exemplo provisório para validar hierarquia de subníveis em R.',
      updatedAt: '2026-12-18',
    },
    {
      id: 'arco-r1-1',
      dimension: 'R',
      parentId: 'arco-r1',
      code: 'R1.1',
      name: 'Convivência forçada',
      englishName: 'Forced Proximity',
      synonyms: ['morar junto por necessidade', 'confinamento compartilhado'],
      inclusionCriteria:
        'Personagens compartilham espaço ou rotina por motivo externo à vontade inicial.',
      exclusionCriteria: 'Coabitação escolhida de forma espontânea desde o início.',
      examples: ['Viagem de trem interrompida por tempestade com duas hóspedes no mesmo vagão.'],
      counterexamples: ['Colegas de apartamento que já são amigas de longa data.'],
      relatedTermIds: ['arco-r1-1a'],
      version: '0.3',
      status: 'em_teste',
      usageCount: 16,
      notes: 'Preserva ponto no código textual.',
      updatedAt: '2026-12-12',
    },
    {
      id: 'arco-r1-1a',
      dimension: 'R',
      parentId: 'arco-r1-1',
      code: 'R1.1-a',
      name: 'Só uma cama',
      englishName: 'Only One Bed',
      synonyms: ['apenas uma cama', 'quarto compartilhado'],
      inclusionCriteria: 'Situação específica de escassez de leitos dentro de convivência forçada.',
      exclusionCriteria: 'Qualquer hospedagem compartilhada com camas separadas.',
      examples: ['Estalagem lotada durante congresso no interior.'],
      counterexamples: ['Duas personagens dividem a mesma casa em quartos distintos.'],
      relatedTermIds: ['arco-r1-1'],
      version: '0.2',
      status: 'rascunho',
      usageCount: 7,
      notes: 'Exemplo que preserva ponto e hífen no código textual.',
      updatedAt: '2026-12-10',
    },
    {
      id: 'arco-r1-2',
      dimension: 'R',
      parentId: 'arco-r1',
      code: 'R1.2',
      name: 'De inimigos a amantes',
      englishName: 'Enemies to Lovers',
      synonyms: ['rivais a amantes', 'hostilidade inicial'],
      inclusionCriteria: 'Antagonismo declarado que evolui gradualmente para vínculo afetivo.',
      exclusionCriteria: 'Apenas desentendimento breve resolvido no primeiro capítulo.',
      examples: ['Advogadas de escritórios opostos ao longo de um processo longo.'],
      counterexamples: ['Amigas de infância que brigam no terço final.'],
      relatedTermIds: ['arco-r2-2'],
      version: '0.4',
      status: 'validado',
      usageCount: 21,
      notes: 'Exemplo provisório validado na rodada de demonstração.',
      updatedAt: '2026-12-15',
    },
    {
      id: 'arco-r2',
      dimension: 'R',
      parentId: null,
      code: 'R2',
      name: 'Poder e identidade',
      englishName: 'Power & Identity',
      synonyms: ['hierarquia', 'mascaras sociais'],
      inclusionCriteria: 'Conflitos centrados em posição social, segredos de origem ou disputas de autoridade.',
      exclusionCriteria: 'Diferenças de opinião sem assimetria ou crise de identidade.',
      examples: ['Herdeira que assume identidade fictícia para investigar uma guilda.'],
      counterexamples: ['Discussão política pontual sem efeito sobre as personagens.'],
      relatedTermIds: ['arco-r1'],
      version: '0.3',
      status: 'em_revisao',
      usageCount: 19,
      notes: 'Agrupador provisório da dimensão R.',
      updatedAt: '2026-12-08',
    },
    {
      id: 'arco-r2-1',
      dimension: 'R',
      parentId: 'arco-r2',
      code: 'R2.1',
      name: 'Identidade secreta',
      englishName: 'Secret Identity',
      synonyms: ['vida dupla', 'pseudonimo'],
      inclusionCriteria: 'Personagem oculta deliberadamente quem é de pessoas centrais à trama.',
      exclusionCriteria: 'Mistério apenas sobre o passado distante sem ocultação ativa.',
      examples: ['Cronista que publica sob pseudônimo enquanto cobre a própria família.'],
      counterexamples: ['Narrador não confiável sem identidade oculta.'],
      relatedTermIds: ['arco-r2-2'],
      version: '0.3',
      status: 'em_teste',
      usageCount: 11,
      notes: '',
      updatedAt: '2026-12-05',
    },
    {
      id: 'arco-r2-2',
      dimension: 'R',
      parentId: 'arco-r2',
      code: 'R2.2',
      name: 'Rivalidade institucional',
      englishName: 'Institutional Rivalry',
      synonyms: ['disputa de academias', 'rivais de profissao'],
      inclusionCriteria: 'Competição estruturada entre membros de escolas, redações, cortes ou guildas.',
      exclusionCriteria: 'Competição meramente esportiva sem contexto institucional.',
      examples: ['Pesquisadoras disputando o arquivo principal de uma biblioteca antiga.'],
      counterexamples: ['Discussão ocasional entre vizinhos.'],
      relatedTermIds: ['arco-r1-2'],
      version: '0.2',
      status: 'rascunho',
      usageCount: 8,
      notes: '',
      updatedAt: '2026-11-29',
    },
    {
      id: 'arco-r3',
      dimension: 'R',
      parentId: null,
      code: 'R3',
      name: 'Situações e contextos',
      englishName: 'Situations & Settings',
      synonyms: ['cenarios recorrentes', 'contexto narrativo'],
      inclusionCriteria: 'Marcos de ambiente ou rede afetiva que condicionam o desenvolvimento do enredo.',
      exclusionCriteria: 'Descrições breves de paisagem sem peso sobre a história.',
      examples: ['Toda a ação acontece em um vilarejo costeiro fora de temporada.'],
      counterexamples: ['Passagem rápida por uma estrada rural.'],
      relatedTermIds: ['arco-r4'],
      version: '0.3',
      status: 'em_revisao',
      usageCount: 23,
      notes: 'Grupo provisório de contextos recorrentes.',
      updatedAt: '2026-12-02',
    },
    {
      id: 'arco-r3-1',
      dimension: 'R',
      parentId: 'arco-r3',
      code: 'R3.1',
      name: 'Cidade pequena',
      englishName: 'Small Town',
      synonyms: ['vilarejo', 'interior'],
      inclusionCriteria: 'Comunidade reduzida onde vínculos antigos e vizinhança moldam o conflito.',
      exclusionCriteria: 'Metrópole descrita apenas em um bairro residencial.',
      examples: ['Reabertura de livraria em cidade onde todos se conhecem pelo nome.'],
      counterexamples: ['Férias curtas de um fim de semana em pousada isolada.'],
      relatedTermIds: ['arco-r3-2'],
      version: '0.3',
      status: 'validado',
      usageCount: 14,
      notes: '',
      updatedAt: '2026-12-01',
    },
    {
      id: 'arco-r3-2',
      dimension: 'R',
      parentId: 'arco-r3',
      code: 'R3.2',
      name: 'Retorno ao lar',
      englishName: 'Return Home',
      synonyms: ['volta para casa', 'reencontro com origens'],
      inclusionCriteria: 'Protagonista retorna após longa ausência e confronta o que mudou.',
      exclusionCriteria: 'Visita rotineira sem tensão de pertencimento.',
      examples: ['Retorno para inventariar a biblioteca deixada por uma tia.'],
      counterexamples: ['Mudança definitiva para um país desconhecido.'],
      relatedTermIds: ['arco-r3-1', 'arco-t1'],
      version: '0.2',
      status: 'em_teste',
      usageCount: 10,
      notes: '',
      updatedAt: '2026-11-26',
    },
    {
      id: 'arco-r3-3',
      dimension: 'R',
      parentId: 'arco-r3',
      code: 'R3.3',
      name: 'Família escolhida',
      englishName: 'Found Family',
      synonyms: ['familia por afinidade', 'lacos escolhidos'],
      inclusionCriteria: 'Grupo de pessoas sem parentesco biológico constrói rede estável de cuidado mútuo.',
      exclusionCriteria: 'Equipe temporária formada apenas para uma tarefa pontual.',
      examples: ['Trabalhadores de um café noturno que passam a celebrar datas juntos.'],
      counterexamples: ['Colegas de trabalho que se despedem após o projeto.'],
      relatedTermIds: ['arco-r1-1'],
      version: '0.5',
      status: 'validado',
      usageCount: 24,
      notes: 'Termo controlado — independente de tag pessoal homônima.',
      updatedAt: '2026-12-20',
    },
    {
      id: 'arco-r4',
      dimension: 'R',
      parentId: null,
      code: 'R4',
      name: 'Estrutura narrativa',
      englishName: 'Narrative Structure',
      synonyms: ['forma do relato', 'arquitetura narrativa'],
      inclusionCriteria: 'Recursos formais que organizam tempo, voz e documentos dentro da obra.',
      exclusionCriteria: 'Apenas gênero editorial (como conto ou ensaio).',
      examples: ['Capítulos intercalados por cartas, relatórios e recortes de jornal.'],
      counterexamples: ['Narrativa linear convencional em terceira pessoa.'],
      relatedTermIds: ['arco-r3'],
      version: '0.4',
      status: 'em_revisao',
      usageCount: 15,
      notes: '',
      updatedAt: '2026-12-11',
    },
    {
      id: 'arco-r4-1',
      dimension: 'R',
      parentId: 'arco-r4',
      code: 'R4.1',
      name: 'Narrativa epistolar',
      englishName: 'Epistolary',
      synonyms: ['cartas e diarios', 'troca de correspondencias'],
      inclusionCriteria: 'A história progride majoritariamente por cartas, bilhetes, diários ou e-mails.',
      exclusionCriteria: 'Citação isolada de uma única carta no enredo.',
      examples: ['Livro estruturado em correspondências trocadas ao longo de dez anos.'],
      counterexamples: ['Prólogo em formato de diário seguido de narrativa comum.'],
      relatedTermIds: ['arco-r4-2'],
      version: '0.3',
      status: 'validado',
      usageCount: 9,
      notes: '',
      updatedAt: '2026-12-03',
    },
    {
      id: 'arco-r4-2',
      dimension: 'R',
      parentId: 'arco-r4',
      code: 'R4.2',
      name: 'Linhas do tempo paralelas',
      englishName: 'Dual Timeline',
      synonyms: ['dupla linha temporal', 'passado e presente'],
      inclusionCriteria: 'Dois ou mais momentos históricos se alternam de forma estrutural.',
      exclusionCriteria: 'Flashbacks breves inseridos em narrativa linear.',
      examples: ['Capítulos alternados entre 1954 e 2024 investigando o mesmo arquivo.'],
      counterexamples: ['Uma única lembrança de infância no meio do livro.'],
      relatedTermIds: ['arco-r4-1'],
      version: '0.2',
      status: 'em_teste',
      usageCount: 12,
      notes: '',
      updatedAt: '2026-12-04',
    },

    // V — Vibe e atmosfera
    {
      id: 'arco-v1',
      dimension: 'V',
      parentId: null,
      code: 'V-01',
      name: 'Aconchegante e calorosa',
      englishName: 'Cozy & Warm',
      synonyms: ['conforto', 'acolhedora'],
      inclusionCriteria: 'Sensação predominante de refúgio, cuidado cotidiano e baixo risco prolongado.',
      exclusionCriteria: 'Obras centradas em tensão psicológica contínua.',
      examples: ['Histórias ambientadas em pequenas livrarias ou confeitarias.'],
      counterexamples: ['Suspense doméstico em clima de ameaça constante.'],
      relatedTermIds: ['arco-v1-1'],
      version: '0.3',
      status: 'validado',
      usageCount: 18,
      notes: '',
      updatedAt: '2026-12-06',
    },
    {
      id: 'arco-v1-1',
      dimension: 'V',
      parentId: 'arco-v1',
      code: 'V-01.1',
      name: 'Outonal e introspectiva',
      englishName: 'Autumnal & Reflective',
      synonyms: ['melancolia suave', 'chuva e silencio'],
      inclusionCriteria: 'Clima sereno de reflexão marcado por passagem das estações.',
      exclusionCriteria: 'Luto pesado ou desespero sem espaço de respiro.',
      examples: ['Diário de caminhadas pela neblina de fim de tarde.'],
      counterexamples: ['Aventura acelerada de verão.'],
      relatedTermIds: ['arco-v1'],
      version: '0.2',
      status: 'em_teste',
      usageCount: 9,
      notes: '',
      updatedAt: '2026-12-07',
    },
    {
      id: 'arco-v2',
      dimension: 'V',
      parentId: null,
      code: 'V-02',
      name: 'Tensa e claustrofóbica',
      englishName: 'Tense & Claustrophobic',
      synonyms: ['sufocante', 'oppressiva'],
      inclusionCriteria: 'Atmosfera de vigilância, espaço fechado ou urgência emocional persistente.',
      exclusionCriteria: 'Apenas uma cena breve de perseguição.',
      examples: ['Expedição presa em estação meteorológica durante o inverno.'],
      counterexamples: ['Mistério leve com tom bem-humorado.'],
      relatedTermIds: ['arco-r1-1'],
      version: '0.2',
      status: 'em_revisao',
      usageCount: 11,
      notes: '',
      updatedAt: '2026-12-01',
    },
    {
      id: 'arco-v3',
      dimension: 'V',
      parentId: null,
      code: 'V-03',
      name: 'Lírica e contemplativa',
      englishName: 'Lyrical & Contemplative',
      synonyms: ['poetica', 'cadencia lenta'],
      inclusionCriteria: 'Ênfase em imagem, ritmo da frase e percepção sensorial.',
      exclusionCriteria: 'Prosa estritamente documental ou acelerada.',
      examples: ['Narrativa construída sobre memórias de um jardim costeiro.'],
      counterexamples: ['Thriller policial de ritmo frenético.'],
      relatedTermIds: ['arco-t1'],
      version: '0.3',
      status: 'em_teste',
      usageCount: 13,
      notes: '',
      updatedAt: '2026-12-09',
    },

    // G — Gatilhos de conteúdo
    {
      id: 'arco-g1',
      dimension: 'G',
      parentId: null,
      code: 'G-01',
      name: 'Perdas e luto',
      englishName: 'Loss & Grief',
      synonyms: ['falecimento', 'morte recente'],
      inclusionCriteria: 'Presença explícita de perda significativa e processo de luto.',
      exclusionCriteria: 'Menção histórica distante sem impacto emocional direto.',
      examples: ['Elaboração da morte de um irmão ao longo de um ano.'],
      counterexamples: ['Biografia histórica que apenas cita datas de falecimento.'],
      relatedTermIds: ['arco-g1-1', 'arco-t1-1'],
      version: '0.4',
      status: 'validado',
      usageCount: 17,
      notes: 'Separado das temáticas para permitir ocultação opcional de spoilers.',
      updatedAt: '2026-12-14',
    },
    {
      id: 'arco-g1-1',
      dimension: 'G',
      parentId: 'arco-g1',
      code: 'G-01.1',
      name: 'Morte de familiar',
      englishName: 'Death of a Family Member',
      synonyms: ['perda de parente', 'falecimento na familia'],
      inclusionCriteria: 'Ocorrência ou relato direto de falecimento de membro da família.',
      exclusionCriteria: 'Metáfora de rompimento familiar sem morte.',
      examples: ['Testamento aberto logo após o velório do avô.'],
      counterexamples: ['Distanciamento entre irmãos que continuam vivos.'],
      relatedTermIds: ['arco-g1'],
      version: '0.2',
      status: 'em_teste',
      usageCount: 10,
      notes: '',
      updatedAt: '2026-12-14',
    },
    {
      id: 'arco-g2',
      dimension: 'G',
      parentId: null,
      code: 'G-02',
      name: 'Violência explícita',
      englishName: 'Graphic Violence',
      synonyms: ['agressao grafica', 'violencia fisica intensa'],
      inclusionCriteria: 'Descrição detalhada de agressões físicas ou ferimentos.',
      exclusionCriteria: 'Conflito narrado fora de cena sem detalhamento gráfico.',
      examples: ['Cena de combate detalhada no desfecho.'],
      counterexamples: ['Ameaça verbal sem ato violento descrito.'],
      relatedTermIds: [],
      version: '0.3',
      status: 'em_revisao',
      usageCount: 6,
      notes: '',
      updatedAt: '2026-12-03',
    },
    {
      id: 'arco-g3',
      dimension: 'G',
      parentId: null,
      code: 'G-03',
      name: 'Relações abusivas',
      englishName: 'Abusive Relationships',
      synonyms: ['controle emocional', 'abuso psicologico'],
      inclusionCriteria: 'Dinâmicas continuadas de coerção, manipulação ou violência relacional.',
      exclusionCriteria: 'Discussão acalorada isolada com reparação mútua.',
      examples: ['Isolamento imposto por parceiro ao longo de capítulos.'],
      counterexamples: ['Rivalidade esportiva saudável.'],
      relatedTermIds: [],
      version: '0.2',
      status: 'rascunho',
      usageCount: 4,
      notes: '',
      updatedAt: '2026-11-30',
    },

    // T — Temáticas e conceitos (experimental)
    {
      id: 'arco-t1',
      dimension: 'T',
      parentId: null,
      code: 'T-01',
      name: 'Memória e pertencimento',
      englishName: 'Memory & Belonging',
      synonyms: ['identidade coletiva', 'raiz', 'lembranca'],
      inclusionCriteria: 'Investigação conceitual sobre como recordações moldam identidade e lugar.',
      exclusionCriteria: 'Simples nostalgia estética sem desenvolvimento temático.',
      examples: ['Reconstrução da história de um bairro a partir de arquivos orais.'],
      counterexamples: ['Citação rápida a uma foto antiga.'],
      relatedTermIds: ['arco-t1-1', 'arco-r3-2'],
      version: '0.2',
      status: 'em_teste',
      usageCount: 22,
      notes: 'Dimensão T marcada como experimental durante o desenvolvimento do ARCO.',
      updatedAt: '2026-12-19',
    },
    {
      id: 'arco-t1-1',
      dimension: 'T',
      parentId: 'arco-t1',
      code: 'T-01.1',
      name: 'Luto',
      englishName: 'Grief (Theme)',
      synonyms: ['elaboracao da perda', 'ausencia'],
      inclusionCriteria: 'Reflexão estética, filosófica ou psicológica sobre a ausência.',
      exclusionCriteria: 'Usar apenas o aviso G-01 quando se tratar de alerta de leitura.',
      examples: ['Ensaios sobre objetos guardados após uma despedida.'],
      counterexamples: ['Aviso objetivo de cena sensível sem reflexão temática.'],
      relatedTermIds: ['arco-g1'],
      version: '0.3',
      status: 'em_revisao',
      usageCount: 15,
      notes: 'Termo controlado — preservado separadamente da tag pessoal homônima “Luto”.',
      updatedAt: '2026-12-19',
    },
    {
      id: 'arco-t2',
      dimension: 'T',
      parentId: null,
      code: 'T-02',
      name: 'Trabalho e classe',
      englishName: 'Labor & Class',
      synonyms: ['mundo do trabalho', 'mobilidade social'],
      inclusionCriteria: 'Tensões materiais, ofícios, precarização ou pertencimento de classe.',
      exclusionCriteria: 'Profissão mencionada apenas como dado biográfico neutro.',
      examples: ['Rotina de oficina tipográfica durante mudança tecnológica.'],
      counterexamples: ['Protagonista citada como arquiteta sem relação com a trama.'],
      relatedTermIds: ['arco-r2-2'],
      version: '0.1',
      status: 'rascunho',
      usageCount: 8,
      notes: 'Experimental.',
      updatedAt: '2026-12-08',
    },
    {
      id: 'arco-t3',
      dimension: 'T',
      parentId: null,
      code: 'T-03',
      name: 'Ecologia e território',
      englishName: 'Ecology & Territory',
      synonyms: ['meio ambiente', 'paisagem e disputa'],
      inclusionCriteria: 'Relação política, afetiva ou econômica entre comunidades e meio ambiente.',
      exclusionCriteria: 'Cenário natural decorativo sem impacto no tema.',
      examples: ['Conflito pela preservação de um estuário urbano.'],
      counterexamples: ['Passeio no parque sem reflexão ambiental.'],
      relatedTermIds: ['arco-t1'],
      version: '0.1',
      status: 'rascunho',
      usageCount: 5,
      notes: 'Experimental.',
      updatedAt: '2026-12-06',
    },

    // I — Identidade racial e étnica (vocabulário apenas — sem pessoas)
    {
      id: 'arco-i1',
      dimension: 'I',
      parentId: null,
      code: 'I-01',
      name: 'Termo amplo (exemplo provisório)',
      englishName: 'Broad Category (Draft)',
      synonyms: ['grupo de referencia'],
      inclusionCriteria: 'Categoria de vocabulário usada apenas na estrutura do perfil de autoria.',
      exclusionCriteria: 'Não atribuir sem fonte declarada e jamais inferir automaticamente.',
      examples: ['Exemplo estrutural sem vinculação a pessoas reais nesta prévia.'],
      counterexamples: ['Classificar obras apenas pelo país de publicação.'],
      relatedTermIds: [],
      version: '0.1',
      status: 'rascunho',
      usageCount: 0,
      notes: 'Apenas vocabulário de demonstração — nenhuma pessoa exposta.',
      updatedAt: '2026-12-01',
    },
    {
      id: 'arco-i2',
      dimension: 'I',
      parentId: 'arco-i1',
      code: 'I-01.1',
      name: 'Subcategoria em revisão (exemplo)',
      englishName: 'Subcategory Under Review',
      synonyms: ['classificacao em aberto'],
      inclusionCriteria: 'Espaço reservado para validação terminológica futura.',
      exclusionCriteria: 'Uso definitivo antes de revisão de critérios.',
      examples: ['Validação de rótulos neutros em português.'],
      counterexamples: ['Exposição de fichas individuais nesta tela.'],
      relatedTermIds: [],
      version: '0.1',
      status: 'em_revisao',
      usageCount: 0,
      notes: 'Sem contagem de pessoas na demonstração.',
      updatedAt: '2026-12-03',
    },

    // X — Identidade de gênero (vocabulário apenas — sem pessoas)
    {
      id: 'arco-x1',
      dimension: 'X',
      parentId: null,
      code: 'X-01',
      name: 'Categoria de gênero (exemplo provisório)',
      englishName: 'Gender Category (Draft)',
      synonyms: ['identidade autodeclarada'],
      inclusionCriteria: 'Vocabulário controlado para registro opcional e respeitoso no perfil de autoria.',
      exclusionCriteria: 'Não inferir identidade a partir de nomes ou pseudônimos.',
      examples: ['Registro baseado exclusivamente em autodeclaração pública.'],
      counterexamples: ['Dedução automática por catálogo externo.'],
      relatedTermIds: [],
      version: '0.1',
      status: 'rascunho',
      usageCount: 0,
      notes: 'Apenas gestão do vocabulário — nenhuma pessoa exposta.',
      updatedAt: '2026-12-01',
    },
    {
      id: 'arco-x2',
      dimension: 'X',
      parentId: null,
      code: 'X-02',
      name: 'Não informado / não aplicável',
      englishName: 'Undisclosed / Not Applicable',
      synonyms: ['nao declarado', 'coletivo'],
      inclusionCriteria: 'Quando a informação não é pública ou se trata de obra coletiva.',
      exclusionCriteria: 'Não confundir com categoria em revisão.',
      examples: ['Antologias organizadas por múltiplos coletivos editoriais.'],
      counterexamples: ['Uso como valor padrão para ocultar revisão.'],
      relatedTermIds: [],
      version: '0.2',
      status: 'em_teste',
      usageCount: 0,
      notes: 'Sem pessoas expostas na prévia.',
      updatedAt: '2026-12-02',
    },

    // N — Nacionalidade (vocabulário apenas — sem pessoas)
    {
      id: 'arco-n1',
      dimension: 'N',
      parentId: null,
      code: 'N-01',
      name: 'América do Sul (agrupador)',
      englishName: 'South America',
      synonyms: ['sul-americana'],
      inclusionCriteria: 'Agrupador geográfico do vocabulário de nacionalidade para autoria.',
      exclusionCriteria: 'Não confundir com idioma da edição.',
      examples: ['Estruturação de subníveis por país ou território.'],
      counterexamples: ['Traduzir automaticamente o local de impressão como nacionalidade.'],
      relatedTermIds: ['arco-n1-1'],
      version: '0.2',
      status: 'em_revisao',
      usageCount: 0,
      notes: 'Somente vocabulário de referência — nenhuma pessoa exibida.',
      updatedAt: '2026-12-02',
    },
    {
      id: 'arco-n1-1',
      dimension: 'N',
      parentId: 'arco-n1',
      code: 'N-01.1',
      name: 'Brasil',
      englishName: 'Brazil',
      synonyms: ['brasileira', 'brasileiro'],
      inclusionCriteria: 'Referência terminológica de nacionalidade brasileira.',
      exclusionCriteria: 'Local da editora brasileira não implica nacionalidade da autoria.',
      examples: ['Vocabulário estável para filtros futuros.'],
      counterexamples: ['Aplicar a traduções de obras estrangeiras.'],
      relatedTermIds: ['arco-l1-br'],
      version: '0.3',
      status: 'validado',
      usageCount: 0,
      notes: 'Sem exibição de fichas pessoais nesta demonstração.',
      updatedAt: '2026-12-10',
    },

    // L — Idioma (na edição)
    {
      id: 'arco-l1',
      dimension: 'L',
      parentId: null,
      code: 'L-01',
      name: 'Português',
      englishName: 'Portuguese',
      synonyms: ['lingua portuguesa', 'pt'],
      inclusionCriteria: 'Idioma principal da edição publicada ou traduzida.',
      exclusionCriteria: 'Não substitui o idioma original da obra quando houver tradução.',
      examples: ['Edição impressa em língua portuguesa.'],
      counterexamples: ['Prefácio em português em livro inteiramente em inglês.'],
      relatedTermIds: ['arco-l1-br'],
      version: '0.3',
      status: 'validado',
      usageCount: 84,
      notes: 'Vinculado ao nível de Edição.',
      updatedAt: '2026-12-10',
    },
    {
      id: 'arco-l1-br',
      dimension: 'L',
      parentId: 'arco-l1',
      code: 'L-01.BR',
      name: 'Português do Brasil',
      englishName: 'Brazilian Portuguese',
      synonyms: ['pt-br', 'portugues brasileiro'],
      inclusionCriteria: 'Variante ortográfica e lexical adotada em edições brasileiras.',
      exclusionCriteria: 'Edições europeias sem adaptação para o Brasil.',
      examples: ['Tradução publicada por editora brasileira com norma PT-BR.'],
      counterexamples: ['Edição original de Lisboa importada sem adaptação.'],
      relatedTermIds: ['arco-l1'],
      version: '0.3',
      status: 'validado',
      usageCount: 79,
      notes: 'Exemplo com ponto no código textual.',
      updatedAt: '2026-12-10',
    },
    {
      id: 'arco-l2',
      dimension: 'L',
      parentId: null,
      code: 'L-02',
      name: 'Inglês',
      englishName: 'English',
      synonyms: ['en', 'lingua inglesa'],
      inclusionCriteria: 'Edições impressas ou digitais integralmente em língua inglesa.',
      exclusionCriteria: 'Edições bilíngues devem ser marcadas separadamente quando suportado.',
      examples: ['Exemplar importado em capa brochura original.'],
      counterexamples: ['Livro traduzido do inglês para português.'],
      relatedTermIds: [],
      version: '0.2',
      status: 'validado',
      usageCount: 14,
      notes: '',
      updatedAt: '2026-12-08',
    },
    {
      id: 'arco-l3',
      dimension: 'L',
      parentId: null,
      code: 'L-03',
      name: 'Espanhol',
      englishName: 'Spanish',
      synonyms: ['es', 'castelhano'],
      inclusionCriteria: 'Edições publicadas em espanhol/castelhano.',
      exclusionCriteria: 'Edições traduzidas para português.',
      examples: ['Coletânea de contos publicada em Buenos Aires.'],
      counterexamples: ['Livro de autor hispanófono em tradução brasileira.'],
      relatedTermIds: [],
      version: '0.2',
      status: 'em_teste',
      usageCount: 5,
      notes: '',
      updatedAt: '2026-12-04',
    },
    {
      id: 'arco-l4',
      dimension: 'L',
      parentId: null,
      code: 'L-04',
      name: 'Japonês',
      englishName: 'Japanese',
      synonyms: ['ja', 'nihongo'],
      inclusionCriteria: 'Edições publicadas em língua japonesa.',
      exclusionCriteria: 'Edições brasileiras de literatura japonesa.',
      examples: ['Edição em formato bunko importada.'],
      counterexamples: ['Tradução em português com notas de glossário japonês.'],
      relatedTermIds: [],
      version: '0.1',
      status: 'descontinuado',
      usageCount: 2,
      notes: 'Exemplo de termo descontinuado em prévia aguardando revisão de subvariantes.',
      replacedByTermId: 'arco-l2',
      updatedAt: '2026-11-22',
    },
  ];
}

export function createInitialSuggestions(): ArcoSuggestionRecord[] {
  return [
    {
      id: 'sug-1',
      proposedName: 'Arquivo e memória oral',
      dimension: 'T',
      suggestedParentCode: 'T-01',
      context:
        'A obra gira em torno de fitas gravadas encontradas em um porão e da disputa sobre quem tem direito à memória do bairro.',
      originBookId: 'prev-book-1',
      originBookTitle: 'Caderno de Maré Baixa',
      originBookAuthor: 'Marina Alencar (fictícia)',
      originLocation: 'E02-P03',
      originContextLabel: 'Ficha do livro · Aba Classificação',
      createdAt: '2026-12-28',
      status: 'pendente',
    },
    {
      id: 'sug-2',
      proposedName: 'Trégua temporária',
      dimension: 'R',
      suggestedParentCode: 'R1',
      context:
        'Rivais precisam suspender a disputa durante uma semana inteira de chuva para salvar o acervo da cooperativa.',
      originBookId: 'prev-book-2',
      originBookTitle: 'A Casa das Sete Chaves',
      originBookAuthor: 'Caio Mendonça (fictício)',
      originLocation: 'E04-P01',
      originContextLabel: 'Ficha do livro · Aba Classificação',
      createdAt: '2026-12-26',
      status: 'em_revisao',
    },
    {
      id: 'sug-3',
      proposedName: 'Nostalgia urbana',
      dimension: 'V',
      suggestedParentCode: 'V-01',
      context:
        'Clima de cidade que muda rápido, entre cafeterias antigas e linhas de ônibus extintas.',
      originBookId: 'prev-book-3',
      originBookTitle: 'Cartas para o Inverno',
      originBookAuthor: 'Helena Barros (fictícia)',
      originLocation: 'E01-P05',
      originContextLabel: 'Ficha do livro · Aba Classificação',
      createdAt: '2026-12-24',
      status: 'pendente',
    },
  ];
}

export function createInitialVersionHistory(): ArcoVersionHistoryEntry[] {
  return [
    {
      id: 'vh-1',
      termId: 'arco-r1',
      termCode: 'R1',
      termName: 'Aproximação e tensão',
      dimension: 'R',
      versionFrom: '0.3',
      versionTo: '0.4',
      date: '2026-12-18',
      summary: 'Refinamento dos critérios de exclusão e vínculo com R3.1.',
      affectedUses: 28,
      diffs: [
        {
          field: 'definicao',
          label: 'Critérios de exclusão',
          before: 'Evitar usar em qualquer encontro entre desconhecidos.',
          after: 'Não usar para meras rivalidades profissionais sem desenvolvimento interpessoal.',
        },
        {
          field: 'relacoes',
          label: 'Termos relacionados',
          before: 'R2',
          after: 'R2, R3.1 (Cidade pequena)',
        },
        {
          field: 'situacao',
          label: 'Situação',
          before: 'Em teste',
          after: 'Em revisão',
        },
      ],
    },
    {
      id: 'vh-2',
      termId: 'arco-r3-3',
      termCode: 'R3.3',
      termName: 'Família escolhida',
      dimension: 'R',
      versionFrom: '0.4',
      versionTo: '0.5',
      date: '2026-12-20',
      summary: 'Ajuste de nome canônico e nota de separação das tags pessoais.',
      affectedUses: 24,
      diffs: [
        {
          field: 'nome',
          label: 'Nome',
          before: 'Família encontrada',
          after: 'Família escolhida',
        },
        {
          field: 'definicao',
          label: 'Critérios de inclusão',
          before: 'Grupo de amigos próximos.',
          after: 'Grupo de pessoas sem parentesco biológico constrói rede estável de cuidado mútuo.',
        },
      ],
    },
    {
      id: 'vh-3',
      termId: 'arco-l1-br',
      termCode: 'L-01.BR',
      termName: 'Português do Brasil',
      dimension: 'L',
      versionFrom: '0.2',
      versionTo: '0.3',
      date: '2026-12-10',
      summary: 'Padronização do código textual com ponto e variante regional.',
      affectedUses: 79,
      diffs: [
        {
          field: 'codigo',
          label: 'Código textual',
          before: 'L01BR',
          after: 'L-01.BR',
        },
        {
          field: 'relacoes',
          label: 'Categoria superior',
          before: 'Nenhuma',
          after: 'L-01 (Português)',
        },
      ],
    },
    {
      id: 'vh-4',
      termId: 'arco-t1-1',
      termCode: 'T-01.1',
      termName: 'Luto',
      dimension: 'T',
      versionFrom: '0.2',
      versionTo: '0.3',
      date: '2026-12-19',
      summary: 'Esclarecimento entre temática conceitual (T) e gatilho de conteúdo (G).',
      affectedUses: 15,
      diffs: [
        {
          field: 'definicao',
          label: 'Critérios de exclusão',
          before: 'Sem critério definido.',
          after: 'Usar apenas o aviso G-01 quando se tratar de alerta de leitura.',
        },
        {
          field: 'relacoes',
          label: 'Termos relacionados',
          before: 'Nenhum',
          after: 'G-01 (Perdas e luto)',
        },
      ],
    },
  ];
}

export function createInitialSampleImportItems(): SimulatedImportItem[] {
  return [
    {
      id: 'imp-1',
      bucket: 'novo',
      recordType: 'Obra',
      title: 'Manual do Vento Norte',
      identifier: 'ISBN 978-65-0001-204-8',
      sourceLabel: 'pacote-exemplo-acervo.json',
      reason: 'Nenhum ISBN ou título correspondente encontrado na base simulada.',
      actionSummary: 'Seria criado como novo registro em Obras + Edição.',
      details: [
        { label: 'Autoria (fictícia)', value: 'Clara Nogueira' },
        { label: 'Editora', value: 'Oficina da Serra' },
        { label: 'Idioma da edição', value: 'Português do Brasil (L-01.BR)' },
        { label: 'Estante sugerida', value: 'E02-P04' },
      ],
    },
    {
      id: 'imp-2',
      bucket: 'novo',
      recordType: 'Tag pessoal',
      title: 'Para ler no inverno',
      identifier: 'tag:para-ler-no-inverno',
      sourceLabel: 'tags-pessoais.csv',
      reason: 'Etiqueta livre inédita sem conflito com termos do ARCO.',
      actionSummary: 'Seria criada como impressão de leitura.',
      details: [
        { label: 'Escopo', value: 'Impressões de leitura' },
        { label: 'Categoria', value: 'Ritmo pessoal' },
        { label: 'Ocorrências no arquivo', value: '3 leituras' },
      ],
    },
    {
      id: 'imp-3',
      bucket: 'repetido',
      recordType: 'Exemplar',
      title: 'Caderno de Maré Baixa (2ª edição)',
      identifier: 'ISBN 978-65-0001-102-7',
      sourceLabel: 'pacote-exemplo-acervo.json',
      reason: 'O mesmo ISBN já existe na estante E02-P03.',
      actionSummary: 'Aguarda escolha: pular, atualizar campos vazios ou criar exemplar.',
      details: [
        { label: 'Conflito detectado', value: 'Estante E02-P03 já possui 1 exemplar' },
        { label: 'Páginas (atual / arquivo)', value: '312 / 312' },
        { label: 'Regra atual', value: 'Perguntar sempre' },
      ],
    },
    {
      id: 'imp-4',
      bucket: 'repetido',
      recordType: 'Termo ARCO',
      title: 'Família escolhida',
      identifier: 'R3.3',
      sourceLabel: 'arco-referencia.csv',
      reason: 'Código R3.3 já cadastrado na versão 0.5.',
      actionSummary: 'Mantido como está; nenhuma sobrescrita automática.',
      details: [
        { label: 'Versão local', value: '0.5 (Validado)' },
        { label: 'Versão no pacote', value: '0.4 (Em revisão)' },
        { label: 'Recomendação', value: 'Preservar versão mais recente' },
      ],
    },
    {
      id: 'imp-5',
      bucket: 'incompativel',
      recordType: 'Termo ARCO',
      title: 'Ritmo acelerado',
      identifier: 'V99',
      sourceLabel: 'arco-referencia.csv',
      reason: 'Categoria superior “V90” inexistente na dimensão V.',
      actionSummary: 'Ignorado até correção do código pai no arquivo.',
      details: [
        { label: 'Erro estrutural', value: 'Referência órfã para parent_code = V90' },
        { label: 'Dimensão', value: 'V — Vibe e atmosfera' },
        { label: 'Impacto', value: '0 registros alterados' },
      ],
    },
    {
      id: 'imp-6',
      bucket: 'pendente',
      recordType: 'Obra',
      title: 'Caderno de Estudos Sem Capa',
      identifier: 'Sem ISBN',
      sourceLabel: 'catalogo-exemplares.csv',
      reason: 'Registro sem ISBN e sem estante informada.',
      actionSummary: 'Entraria na fila de revisão manual antes de catalogar.',
      details: [
        { label: 'Campos faltando', value: 'ISBN, localização física, idioma da edição' },
        { label: 'Observação do arquivo', value: 'Recebido em evento literário' },
      ],
    },
  ];
}

export function createInitialOriginBookDraft(): OriginBookDraft {
  return {
    bookId: 'prev-book-1',
    title: 'Caderno de Maré Baixa',
    author: 'Marina Alencar (fictícia)',
    publisher: 'Editora Cais',
    shelfCode: 'E02-P03',
    readingProgress: 'Lido em março de 2026',
    summaryNote: 'Protagonista organiza fitas e cadernos da avó após enchente costeira.',
    personalNotes: 'Trecho da página 142 conversa bem com o debate sobre memória urbana.',
  };
}

export function createInitialSettingsArcoPreviewState(): SettingsArcoPreviewState {
  return {
    showLegacySettings: false,
    activeSubsection: 'preferencias',
    preferences: createInitialPreferencesDraft(),
    tags: createInitialPersonalTags(),
    tagSearch: '',
    tagScopeFilter: 'todas',
    tagCategoryFilter: 'todas',
    arcoTerms: createInitialArcoTerms(),
    arcoFilters: {
      dimension: 'R',
      query: '',
      status: 'todas',
      subView: 'tabela',
      selectedTermId: 'arco-r1',
      expandedIds: ['arco-r1'],
    },
    suggestions: createInitialSuggestions(),
    versionHistory: createInitialVersionHistory(),
    importSampleItems: createInitialSampleImportItems(),
    originBookDraft: createInitialOriginBookDraft(),
    lastOriginReturnNotice: null,
  };
}

// ============================================================
// Pure validation, matching & transformation helpers (tested)
// ============================================================

export function findArcoHomonymForTag(
  tagName: string,
  arcoTerms: ArcoTermRecord[]
): ArcoTermRecord | null {
  const norm = normalizeArcoText(tagName);
  if (!norm) return null;
  return (
    arcoTerms.find((t) => normalizeArcoText(t.name) === norm) ??
    arcoTerms.find((t) => t.synonyms.some((s) => normalizeArcoText(s) === norm)) ??
    null
  );
}

export function simulateMergePreview(
  tags: PersonalTagRecord[],
  selectedIds: string[],
  targetName: string
): {
  sourceTags: PersonalTagRecord[];
  uniqueWorks: PersonalTagUsageRef[];
  uniqueReadings: PersonalTagUsageRef[];
  targetName: string;
} {
  const sourceTags = tags.filter((t) => selectedIds.includes(t.id));
  const worksMap = new Map<string, PersonalTagUsageRef>();
  const readingsMap = new Map<string, PersonalTagUsageRef>();
  for (const tag of sourceTags) {
    for (const w of tag.workUsages) {
      worksMap.set(w.id, w);
    }
    for (const r of tag.readingUsages) {
      readingsMap.set(r.id, r);
    }
  }
  return {
    sourceTags,
    uniqueWorks: Array.from(worksMap.values()),
    uniqueReadings: Array.from(readingsMap.values()),
    targetName: targetName.trim(),
  };
}

export function mergePersonalTags(
  tags: PersonalTagRecord[],
  selectedIds: string[],
  survivingTagId: string,
  finalName: string,
  finalCategory: string,
  finalColor: string
): PersonalTagRecord[] {
  if (selectedIds.length < 2) return tags;
  const preview = simulateMergePreview(tags, selectedIds, finalName);
  const survivor = tags.find((t) => t.id === survivingTagId) ?? preview.sourceTags[0];
  if (!survivor) return tags;
  const merged: PersonalTagRecord = {
    ...survivor,
    name: finalName.trim() || survivor.name,
    category: finalCategory.trim() || survivor.category,
    color: finalColor || survivor.color,
    workUsages: preview.uniqueWorks,
    readingUsages: preview.uniqueReadings,
  };
  return tags
    .filter((t) => !selectedIds.includes(t.id) || t.id === survivor.id)
    .map((t) => (t.id === survivor.id ? merged : t));
}

export function getDescendantIds(
  termId: string,
  terms: ArcoTermRecord[]
): string[] {
  const result: string[] = [];
  const queue = [termId];
  const visited = new Set<string>([termId]);
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const term of terms) {
      if (term.parentId === current && !visited.has(term.id)) {
        visited.add(term.id);
        result.push(term.id);
        queue.push(term.id);
      }
    }
  }
  return result;
}

export function validateArcoTermDraft(
  draft: {
    id?: string | null;
    dimension: ArcoDimensionCode;
    parentId: string | null;
    code: string;
    name: string;
    synonyms: string[];
  },
  allTerms: ArcoTermRecord[]
): {
  codeError: string | null;
  nameError: string | null;
  hierarchyError: string | null;
  synonymWarning: string | null;
  hasBlockingErrors: boolean;
} {
  const trimmedCode = draft.code.trim();
  const trimmedName = draft.name.trim();
  const normCode = trimmedCode.toLowerCase();
  const normName = normalizeArcoText(trimmedName);

  let codeError: string | null = null;
  if (!trimmedCode) {
    codeError = 'Informe um código textual provisório (ex.: R1.3 ou V-04).';
  } else {
    const duplicate = allTerms.find(
      (t) => t.id !== draft.id && t.code.trim().toLowerCase() === normCode
    );
    if (duplicate) {
      codeError = `Código repetido: “${duplicate.code}” já está em uso por “${duplicate.name}” (${duplicate.dimension}).`;
    }
  }

  let nameError: string | null = null;
  if (!trimmedName) {
    nameError = 'Informe o nome do termo.';
  }

  let hierarchyError: string | null = null;
  if (draft.parentId) {
    if (draft.id && draft.parentId === draft.id) {
      hierarchyError = 'Hierarquia circular: uma categoria não pode ser subordinada a si mesma.';
    } else if (draft.id) {
      const descendants = getDescendantIds(draft.id, allTerms);
      if (descendants.includes(draft.parentId)) {
        const parent = allTerms.find((t) => t.id === draft.parentId);
        hierarchyError = `Hierarquia circular: “${parent?.name ?? 'subtermo'}” já é descendente deste termo.`;
      }
    }
  }

  let synonymWarning: string | null = null;
  if (normName) {
    const matched = allTerms.find(
      (t) =>
        t.id !== draft.id &&
        (normalizeArcoText(t.name) === normName ||
          t.synonyms.some((s) => normalizeArcoText(s) === normName))
    );
    if (matched) {
      synonymWarning = `Possível sinônimo ou homônimo: “${matched.name}” (${matched.code}) já existe na dimensão ${matched.dimension}.`;
    } else {
      const draftNormSyns = draft.synonyms.map(normalizeArcoText).filter(Boolean);
      const synMatch = allTerms.find(
        (t) =>
          t.id !== draft.id &&
          draftNormSyns.some(
            (ds) =>
              normalizeArcoText(t.name) === ds ||
              t.synonyms.some((s) => normalizeArcoText(s) === ds)
          )
      );
      if (synMatch) {
        synonymWarning = `Um dos sinônimos coincide com “${synMatch.name}” (${synMatch.code}).`;
      }
    }
  }

  return {
    codeError,
    nameError,
    hierarchyError,
    synonymWarning,
    hasBlockingErrors: Boolean(codeError || nameError || hierarchyError),
  };
}

export function buildHierarchyPath(
  termId: string | null,
  parentIdOverride: string | null | undefined,
  currentNameOverride: string | undefined,
  currentCodeOverride: string | undefined,
  allTerms: ArcoTermRecord[]
): Array<{ id: string; code: string; name: string }> {
  const path: Array<{ id: string; code: string; name: string }> = [];
  const visited = new Set<string>();

  if (currentNameOverride !== undefined) {
    path.unshift({
      id: termId ?? 'novo',
      code: currentCodeOverride?.trim() || '—',
      name: currentNameOverride.trim() || 'Novo termo',
    });
    if (termId) visited.add(termId);
  }

  let pointerId =
    parentIdOverride !== undefined
      ? parentIdOverride
      : termId
        ? allTerms.find((t) => t.id === termId)?.parentId ?? null
        : null;

  if (parentIdOverride === undefined && termId) {
    const self = allTerms.find((t) => t.id === termId);
    if (self) {
      path.unshift({ id: self.id, code: self.code, name: self.name });
      visited.add(self.id);
    }
  }

  while (pointerId && !visited.has(pointerId)) {
    visited.add(pointerId);
    const parent = allTerms.find((t) => t.id === pointerId);
    if (!parent) break;
    path.unshift({ id: parent.id, code: parent.code, name: parent.name });
    pointerId = parent.parentId;
  }

  return path;
}

export function filterArcoTerms(
  terms: ArcoTermRecord[],
  dimension: ArcoDimensionCode,
  query: string,
  status: ArcoTermStatus | 'todas'
): ArcoTermRecord[] {
  const normQuery = normalizeArcoText(query);
  const rawCodeQuery = query.trim().toLowerCase();
  return terms.filter((t) => {
    if (t.dimension !== dimension) return false;
    if (status !== 'todas' && t.status !== status) return false;
    if (!normQuery && !rawCodeQuery) return true;
    const codeMatch = t.code.toLowerCase().includes(rawCodeQuery);
    const nameMatch = normalizeArcoText(t.name).includes(normQuery);
    const engMatch = normalizeArcoText(t.englishName).includes(normQuery);
    const synMatch = t.synonyms.some((s) => normalizeArcoText(s).includes(normQuery));
    return codeMatch || nameMatch || engMatch || synMatch;
  });
}

export interface ArcoTreeRow {
  term: ArcoTermRecord;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
  isContextParent: boolean;
}

export function buildArcoTreeRows(
  allTerms: ArcoTermRecord[],
  dimension: ArcoDimensionCode,
  query: string,
  status: ArcoTermStatus | 'todas',
  expandedIds: string[]
): ArcoTreeRow[] {
  const dimTerms = allTerms.filter((t) => t.dimension === dimension);
  const matched = filterArcoTerms(allTerms, dimension, query, status);
  const hasFilter = Boolean(query.trim()) || status !== 'todas';

  const visibleIds = new Set<string>(matched.map((t) => t.id));
  const contextIds = new Set<string>();

  if (hasFilter) {
    for (const m of matched) {
      let pid = m.parentId;
      const guard = new Set<string>();
      while (pid && !guard.has(pid)) {
        guard.add(pid);
        if (!visibleIds.has(pid)) {
          contextIds.add(pid);
          visibleIds.add(pid);
        }
        pid = dimTerms.find((t) => t.id === pid)?.parentId ?? null;
      }
    }
  }

  const childrenMap = new Map<string | null, ArcoTermRecord[]>();
  for (const term of dimTerms) {
    if (hasFilter && !visibleIds.has(term.id)) continue;
    const key = term.parentId && dimTerms.some((d) => d.id === term.parentId) ? term.parentId : null;
    const list = childrenMap.get(key) ?? [];
    list.push(term);
    childrenMap.set(key, list);
  }

  for (const [, list] of childrenMap) {
    list.sort((a, b) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true }));
  }

  const rows: ArcoTreeRow[] = [];
  const visit = (parentId: string | null, depth: number) => {
    const list = childrenMap.get(parentId) ?? [];
    for (const term of list) {
      const childList = childrenMap.get(term.id) ?? [];
      const hasChildren = childList.length > 0;
      const isExpanded = hasFilter ? true : expandedIds.includes(term.id);
      rows.push({
        term,
        depth,
        hasChildren,
        isExpanded,
        isContextParent: contextIds.has(term.id),
      });
      if (hasChildren && isExpanded) {
        visit(term.id, depth + 1);
      }
    }
  };

  visit(null, 0);
  return rows;
}

export function findSimilarTermsForSuggestion(
  proposedName: string,
  dimension: ArcoDimensionCode,
  allTerms: ArcoTermRecord[]
): ArcoTermRecord[] {
  const norm = normalizeArcoText(proposedName);
  if (!norm) return [];
  const tokens = norm.split(' ').filter((w) => w.length >= 3);
  return allTerms
    .filter((t) => t.dimension === dimension || tokens.length > 0)
    .map((t) => {
      const haystack = normalizeArcoText(`${t.name} ${t.englishName} ${t.synonyms.join(' ')} ${t.inclusionCriteria}`);
      let score = 0;
      if (normalizeArcoText(t.name).includes(norm)) score += 4;
      if (t.dimension === dimension) score += 1;
      for (const tok of tokens) {
        if (haystack.includes(tok)) score += 2;
      }
      return { term: t, score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.term);
}

export function buildArcoExportPreviewText(
  terms: ArcoTermRecord[],
  dimensionFilter: ArcoDimensionCode | 'todas'
): string {
  const rows = dimensionFilter === 'todas' ? terms : terms.filter((t) => t.dimension === dimensionFilter);
  const header = 'dimensao;codigo;nome;categoria_superior;versao;situacao;usos_simulados';
  const lines = rows.map((t) => {
    const parent = t.parentId ? terms.find((p) => p.id === t.parentId)?.code ?? '' : '';
    return [
      t.dimension,
      t.code,
      `"${t.name.replace(/"/g, '""')}"`,
      parent,
      t.version,
      ARCO_STATUS_LABELS[t.status],
      String(t.usageCount),
    ].join(';');
  });
  return [header, ...lines].join('\n');
}

export function mapLibraryArcoGroupToDimension(groupId: string): ArcoDimensionCode {
  switch (groupId) {
    case 'tropes':
      return 'R';
    case 'atmosfera':
      return 'V';
    case 'alertas':
      return 'G';
    case 'tematicas':
      return 'T';
    case 'representacao':
      return 'T';
    default:
      return 'T';
  }
}

export function formatImportBucketLabel(bucket: ImportRecordBucket): string {
  switch (bucket) {
    case 'novo':
      return 'Novos';
    case 'repetido':
      return 'Repetidos';
    case 'incompativel':
      return 'Incompatíveis';
    case 'pendente':
      return 'Pendentes';
  }
}

export type PendingGroupId = 'organizacao' | 'catalogo' | 'classificacao';

export type PendingReasonId =
  | 'sem_local'
  | 'medidas_pendentes'
  | 'capa_ausente'
  | 'isbn_conferir'
  | 'duplicidade_possivel'
  | 'serie_incompleta'
  | 'info_bibliografica'
  | 'sem_classificacao'
  | 'termo_sugerido'
  | 'conflito_classificacao';

export type PendingStatus = 'aberta' | 'adiada' | 'ignorada' | 'resolvida';

export type DuplicateDecision =
  | 'exemplares_diferentes'
  | 'edicoes_diferentes'
  | 'mesclar'
  | 'decidir_depois';

export type TrashRecordType = 'exemplar' | 'edicao' | 'obra' | 'serie';

export type MergeFieldKey =
  | 'title'
  | 'author'
  | 'isbn'
  | 'publisher'
  | 'edition'
  | 'language'
  | 'location'
  | 'history';

export interface DuplicateCandidateSnapshot {
  id: string;
  copyCode: string;
  coverLabel: string | null;
  coverTone: string;
  title: string;
  author: string;
  isbn: string;
  publisher: string;
  edition: string;
  language: string;
  location: string;
  history: string;
  readingCount: number;
  notesCount: number;
  acquiredAt: string;
  seriesName?: string;
}

export interface PendingItem {
  id: string;
  /** Identifies the underlying physical copy or work so unique-item counts deduplicate multi-reason records. */
  entityId: string;
  entityKind: 'exemplar' | 'obra';
  copyCode?: string;
  title: string;
  author: string;
  group: PendingGroupId;
  reason: PendingReasonId;
  reasonLabel: string;
  /** Optional items (covers, measurements) are labeled cleanly without blocking the catalog. */
  optional: boolean;
  /** Origin of the record or detection (e.g., Importação em lote, Revisão manual, Leitor USB). */
  origin: string;
  context: string;
  shelfCode: string | null;
  bookcaseLabel: string;
  batchCode: string;
  status: PendingStatus;
  suggestedValue?: string;
  conflictValues?: [string, string];
  currentValue?: string;
  editableFieldLabel?: string;
  duplicatePair?: [DuplicateCandidateSnapshot, DuplicateCandidateSnapshot];
  duplicateDecision?: DuplicateDecision;
  resolutionSummary?: string;
  resolvedAt?: string;
}

export interface ActiveCopyPreview {
  copyId: string;
  copyCode: string;
  workId: string;
  title: string;
  author: string;
  isbn: string;
  edition: string;
  location: string | null;
  note: string;
  originTag?: 'distinta' | 'edicao_distinta' | 'mesclada' | 'restaurada' | 'ativa';
}

export interface TrashImpactSummary {
  workEffect: string;
  editionsEffect: string;
  otherCopiesEffect: string;
  readingsEffect: string;
}

export interface TrashLinkedItem {
  label: string;
  value: string;
}

export interface TrashPreviewItem {
  id: string;
  recordType: TrashRecordType;
  recordTypeLabel: string;
  name: string;
  subtitle: string;
  copyCode?: string;
  workId?: string;
  deletedAt: string;
  previousLocation: string | null;
  previousLocationLabel: string;
  reasonRemoved: string;
  links: TrashLinkedItem[];
  impacts: TrashImpactSummary;
  /** For acceptance verification: identifies another active copy referencing the same work. */
  siblingCopyCode?: string;
  siblingLocation?: string;
}

export interface PendingFilterState {
  group: 'todas' | PendingGroupId;
  reason: 'todos' | PendingReasonId;
  shelf: string;
  batch: string;
  status: 'ativas' | PendingStatus | 'todas';
  query: string;
}

export interface PendingTrashNotice {
  tone: 'success' | 'info' | 'warning';
  message: string;
  detail?: string;
}

export interface PendingTrashPreviewState {
  showLegacyPending: boolean;
  showLegacyTrash: boolean;
  items: PendingItem[];
  activeCopies: ActiveCopyPreview[];
  trashItems: TrashPreviewItem[];
  filters: PendingFilterState;
  activeReviewItemId: string | null;
  reviewMode: 'padrao' | 'mesclar';
  lastReviewedId: string | null;
  notice: PendingTrashNotice | null;
  trashNotice: PendingTrashNotice | null;
  distinctPairsKept: Array<{
    itemId: string;
    title: string;
    isbn: string;
    decision: 'exemplares_diferentes' | 'edicoes_diferentes';
    copies: Array<{ copyCode: string; location: string }>;
  }>;
  simulatedDeleteLog: Array<{
    id: string;
    name: string;
    recordTypeLabel: string;
    at: string;
  }>;
  /** Keeps the selected trash preview card expanded across tab switches. */
  expandedTrashId: string | null;
  /** Keeps scroll position hint / last interacted item id for returning smoothly. */
  lastAnchorItemId: string | null;
}

export const PENDING_GROUP_META: Array<{
  id: PendingGroupId;
  label: string;
  description: string;
}> = [
  {
    id: 'organizacao',
    label: 'Organização',
    description: 'Livros sem local definido e medidas físicas pendentes (opcionais).',
  },
  {
    id: 'catalogo',
    label: 'Catálogo',
    description: 'Capas opcionais, ISBNs a conferir, duplicidades possíveis, séries e ficha bibliográfica.',
  },
  {
    id: 'classificacao',
    label: 'Classificação',
    description: 'Obras sem classificação, termos sugeridos e conflitos para revisar.',
  },
];

export const PENDING_REASON_META: Record<
  PendingReasonId,
  { label: string; group: PendingGroupId; shortAction: string }
> = {
  sem_local: { label: 'Sem local', group: 'organizacao', shortAction: 'Definir local' },
  medidas_pendentes: { label: 'Medidas pendentes', group: 'organizacao', shortAction: 'Informar medidas' },
  capa_ausente: { label: 'Capa ausente', group: 'catalogo', shortAction: 'Registrar capa' },
  isbn_conferir: { label: 'ISBN a conferir', group: 'catalogo', shortAction: 'Conferir ISBN' },
  duplicidade_possivel: { label: 'Duplicidade possível', group: 'catalogo', shortAction: 'Comparar' },
  serie_incompleta: { label: 'Série incompleta', group: 'catalogo', shortAction: 'Vincular volume' },
  info_bibliografica: {
    label: 'Informação bibliográfica',
    group: 'catalogo',
    shortAction: 'Completar ficha',
  },
  sem_classificacao: {
    label: 'Obra a classificar',
    group: 'classificacao',
    shortAction: 'Classificar',
  },
  termo_sugerido: {
    label: 'Termo sugerido',
    group: 'classificacao',
    shortAction: 'Revisar termo',
  },
  conflito_classificacao: {
    label: 'Conflito de classificação',
    group: 'classificacao',
    shortAction: 'Resolver conflito',
  },
};

export const AVAILABLE_SHELF_SLOTS: Array<{ code: string; label: string; freeSpaceHint: string }> = [
  { code: 'E01-P03', label: 'Estante 01 · Prateleira 3', freeSpaceHint: '14 cm livres (medida completa)' },
  { code: 'E02-P01', label: 'Estante 02 · Prateleira 1', freeSpaceHint: '9 cm livres (medida completa)' },
  { code: 'E03-P02', label: 'Estante 03 · Prateleira 2', freeSpaceHint: '22 cm livres (medida parcial)' },
  { code: 'E04-P03', label: 'Estante 04 · Prateleira 3', freeSpaceHint: '18 cm livres (medida completa)' },
  { code: 'E05-P01', label: 'Estante 05 · Prateleira 1', freeSpaceHint: 'Sem medição registrada' },
  { code: 'E06-P02', label: 'Estante 06 · Prateleira 2', freeSpaceHint: '11 cm livres (estimativa)' },
];

export const MERGE_FIELD_LABELS: Record<MergeFieldKey, string> = {
  title: 'Título',
  author: 'Autoria',
  isbn: 'ISBN',
  publisher: 'Editora',
  edition: 'Edição',
  language: 'Idioma',
  location: 'Endereço',
  history: 'Histórico',
};

export const EXCLUDED_SENSITIVE_COUNT = 3;

function buildInitialPendingItems(): PendingItem[] {
  return [
    // Acceptance pair (12.01): same entity "Caderno de cinzas" (EX-014) has BOTH sem_local and capa_ausente
    {
      id: 'pend-01',
      entityId: 'ent-caderno-cinzas',
      entityKind: 'exemplar',
      copyCode: 'EX-014',
      title: 'Caderno de cinzas',
      author: 'Mateus Oliveira',
      group: 'organizacao',
      reason: 'sem_local',
      reasonLabel: 'Sem local',
      optional: false,
      origin: 'Entrada em lote',
      context:
        'Exemplar incluído na caixa de março sem endereço físico definido. Este mesmo item também está sem capa registrada (opcional).',
      shelfCode: null,
      bookcaseLabel: 'Sem estante',
      batchCode: 'LOTE-2026-03',
      status: 'aberta',
      editableFieldLabel: 'Endereço na estante',
      currentValue: '',
      suggestedValue: 'E03-P02',
    },
    {
      id: 'pend-02',
      entityId: 'ent-caderno-cinzas',
      entityKind: 'exemplar',
      copyCode: 'EX-014',
      title: 'Caderno de cinzas',
      author: 'Mateus Oliveira',
      group: 'catalogo',
      reason: 'capa_ausente',
      reasonLabel: 'Capa ausente',
      optional: true,
      origin: 'Revisão de catálogo',
      context:
        'Nenhuma imagem de capa associada a EX-014. A capa é opcional e não impede a consulta ou leitura do livro.',
      shelfCode: null,
      bookcaseLabel: 'Sem estante',
      batchCode: 'LOTE-2026-03',
      status: 'aberta',
      editableFieldLabel: 'Capa do exemplar (opcional)',
      currentValue: 'Sem imagem',
      suggestedValue: 'Capa tipográfica padrão',
    },
    // Organização - medidas pendentes (opcional)
    {
      id: 'pend-03',
      entityId: 'ent-mares-sal',
      entityKind: 'exemplar',
      copyCode: 'EX-008',
      title: 'Marés de sal',
      author: 'Clara Mendonça',
      group: 'organizacao',
      reason: 'medidas_pendentes',
      reasonLabel: 'Medidas pendentes',
      optional: true,
      origin: 'Conferência da estante',
      context:
        'Largura de lombada ausente na prateleira E02-P03. As medidas são opcionais; enquanto ausentes, o cálculo de espaço fica marcado como parcial.',
      shelfCode: 'E02-P03',
      bookcaseLabel: 'Estante 02',
      batchCode: 'LOTE-2026-01',
      status: 'aberta',
      editableFieldLabel: 'Lombada / altura (cm)',
      currentValue: 'Não medido',
      suggestedValue: '2,6 cm × 21,0 cm',
    },
    {
      id: 'pend-04',
      entityId: 'ent-atlas-aguas',
      entityKind: 'exemplar',
      copyCode: 'EX-031',
      title: 'Atlas das águas mansas',
      author: 'Helena Vasconcelos',
      group: 'organizacao',
      reason: 'sem_local',
      reasonLabel: 'Sem local',
      optional: false,
      origin: 'Leitor USB',
      context:
        'Recebido via leitura de código de barras na triagem de fevereiro, aguardando alocação física.',
      shelfCode: null,
      bookcaseLabel: 'Sem estante',
      batchCode: 'LOTE-2026-02',
      status: 'aberta',
      editableFieldLabel: 'Endereço na estante',
      currentValue: '',
      suggestedValue: 'E01-P03',
    },
    // Catálogo - ISBN a conferir
    {
      id: 'pend-05',
      entityId: 'ent-relicario',
      entityKind: 'exemplar',
      copyCode: 'EX-017',
      title: 'Relicário de cinzas',
      author: 'S. M. Duarte',
      group: 'catalogo',
      reason: 'isbn_conferir',
      reasonLabel: 'ISBN a conferir',
      optional: false,
      origin: 'Entrada manual',
      context:
        'Dígito verificador diverge da etiqueta registrada na ficha. Confirme o ISBN impresso na folha de rosto.',
      shelfCode: 'E04-P03',
      bookcaseLabel: 'Estante 04',
      batchCode: 'LOTE-2026-02',
      status: 'aberta',
      editableFieldLabel: 'ISBN-13',
      currentValue: '978-65-8001-099-1',
      suggestedValue: '978-65-8001-099-8',
    },
    // Acceptance pair (12.02): same ISBN in different locations
    {
      id: 'pend-06',
      entityId: 'ent-ultimo-inverno-dup',
      entityKind: 'exemplar',
      copyCode: 'EX-012 / EX-019',
      title: 'O último inverno',
      author: 'Helena Vasconcelos',
      group: 'catalogo',
      reason: 'duplicidade_possivel',
      reasonLabel: 'Duplicidade possível',
      optional: false,
      origin: 'Conferência automática da prévia',
      context:
        'Dois registros compartilham o mesmo ISBN (978-65-8001-012-4) em endereços diferentes. O Acervo nunca decide automaticamente por título igual.',
      shelfCode: 'E01-P02',
      bookcaseLabel: 'Estante 01',
      batchCode: 'LOTE-2026-01',
      status: 'aberta',
      duplicatePair: [
        {
          id: 'dup-a',
          copyCode: 'EX-012',
          coverLabel: 'Capa dura · 1ª ed.',
          coverTone: 'bg-[#1e5641]',
          title: 'O último inverno',
          author: 'Helena Vasconcelos',
          isbn: '978-65-8001-012-4',
          publisher: 'Editora Porto Sul',
          edition: '1ª edição (2024)',
          language: 'Português',
          location: 'E01-P02',
          history: 'Lido em 2025 · 1 releitura · 3 notas',
          readingCount: 2,
          notesCount: 3,
          acquiredAt: '12/01/2025',
          seriesName: 'Ciclo do Norte · Vol. 1',
        },
        {
          id: 'dup-b',
          copyCode: 'EX-019',
          coverLabel: 'Capa dura · 1ª ed.',
          coverTone: 'bg-[#1e5641]',
          title: 'O último inverno',
          author: 'Helena Vasconcelos',
          isbn: '978-65-8001-012-4',
          publisher: 'Editora Porto Sul',
          edition: '1ª edição (2024)',
          language: 'Português',
          location: 'E04-P01',
          history: 'Não lido · exemplar de presente · 0 notas',
          readingCount: 0,
          notesCount: 0,
          acquiredAt: '18/02/2026',
          seriesName: 'Ciclo do Norte · Vol. 1',
        },
      ],
    },
    // Second duplicate pair: same title, different ISBN / edition (never merge by title!)
    {
      id: 'pend-07',
      entityId: 'ent-jardim-cinzas-dup',
      entityKind: 'obra',
      copyCode: 'EX-022 / EX-029',
      title: 'O jardim das cinzas',
      author: 'Inês Ferreira',
      group: 'catalogo',
      reason: 'duplicidade_possivel',
      reasonLabel: 'Duplicidade possível',
      optional: false,
      origin: 'Entrada em lote',
      context:
        'Títulos idênticos, mas ISBN, editora e idioma divergem. Título igual nunca é critério de exclusão ou mesclagem automática.',
      shelfCode: 'E03-P02',
      bookcaseLabel: 'Estante 03',
      batchCode: 'LOTE-2026-03',
      status: 'aberta',
      duplicatePair: [
        {
          id: 'dup-c',
          copyCode: 'EX-022',
          coverLabel: 'Brochura · PT',
          coverTone: 'bg-[#35526c]',
          title: 'O jardim das cinzas',
          author: 'Inês Ferreira',
          isbn: '978-65-5510-210-1',
          publisher: 'Casa da Névoa',
          edition: '2ª edição revisada (2023)',
          language: 'Português',
          location: 'E03-P02',
          history: 'Lido em 2024 · avaliação 4,5',
          readingCount: 1,
          notesCount: 2,
          acquiredAt: '05/04/2024',
        },
        {
          id: 'dup-d',
          copyCode: 'EX-029',
          coverLabel: 'Bolso · ES',
          coverTone: 'bg-[#6f4a2e]',
          title: 'O jardim das cinzas',
          author: 'Inês Ferreira',
          isbn: '978-84-9901-884-7',
          publisher: 'Editorial Maré',
          edition: 'Edição comemorativa (2025)',
          language: 'Espanhol',
          location: 'E05-P01',
          history: 'Não lido · adquirido em viagem',
          readingCount: 0,
          notesCount: 0,
          acquiredAt: '10/01/2026',
        },
      ],
    },
    // Catálogo - série incompleta
    {
      id: 'pend-08',
      entityId: 'ent-estuario-v2',
      entityKind: 'obra',
      title: 'Maré baixa no estuário',
      author: 'Rafael Nogueira',
      group: 'catalogo',
      reason: 'serie_incompleta',
      reasonLabel: 'Série incompleta',
      optional: false,
      origin: 'Revisão de séries',
      context:
        'Consta na série Crônicas do Estuário sem número de ordem vinculado. Definir o volume organiza a ordem de leitura.',
      shelfCode: 'E02-P01',
      bookcaseLabel: 'Estante 02',
      batchCode: 'LOTE-2026-01',
      status: 'aberta',
      editableFieldLabel: 'Série e volume',
      currentValue: 'Crônicas do Estuário · sem ordem',
      suggestedValue: 'Crônicas do Estuário · Vol. 2',
    },
    // Catálogo - informação bibliográfica
    {
      id: 'pend-09',
      entityId: 'ent-casa-ventos',
      entityKind: 'exemplar',
      copyCode: 'EX-009',
      title: 'A casa dos ventos frios',
      author: 'Beatriz Salgado',
      group: 'catalogo',
      reason: 'info_bibliografica',
      reasonLabel: 'Informação bibliográfica',
      optional: false,
      origin: 'Importação de lista',
      context:
        'Ano de publicação e número de páginas estão em branco. Completar esses campos melhora os cálculos de páginas lidas.',
      shelfCode: 'E01-P03',
      bookcaseLabel: 'Estante 01',
      batchCode: 'LOTE-2026-02',
      status: 'aberta',
      editableFieldLabel: 'Ano e páginas',
      currentValue: 'Ano ausente · páginas ausentes',
      suggestedValue: '2021 · 288 páginas',
    },
    // Classificação - obra a classificar
    {
      id: 'pend-10',
      entityId: 'ent-cartas-nevoa',
      entityKind: 'obra',
      title: 'Cartas sob a névoa',
      author: 'Lúcia Andrade',
      group: 'classificacao',
      reason: 'sem_classificacao',
      reasonLabel: 'Obra a classificar',
      optional: false,
      origin: 'Entrada em lote',
      context:
        'Obra sem gênero principal nem temáticas registradas. Classificar é opcional para o estoque, mas ajuda na exploração.',
      shelfCode: 'E03-P02',
      bookcaseLabel: 'Estante 03',
      batchCode: 'LOTE-2026-03',
      status: 'aberta',
      editableFieldLabel: 'Gênero principal',
      currentValue: 'Não definido',
      suggestedValue: 'Ficção literária · Epistolar',
    },
    // Classificação - termo sugerido
    {
      id: 'pend-11',
      entityId: 'ent-ultimo-inverno-tema',
      entityKind: 'obra',
      title: 'O último inverno',
      author: 'Helena Vasconcelos',
      group: 'classificacao',
      reason: 'termo_sugerido',
      reasonLabel: 'Termo sugerido',
      optional: true,
      origin: 'Vocabulário do acervo',
      context:
        'Sugestão de alinhamento terminológico registrada na ficha: trocar o termo livre “perda familiar” por “Luto” para unificar com Explorar.',
      shelfCode: 'E01-P02',
      bookcaseLabel: 'Estante 01',
      batchCode: 'LOTE-2026-01',
      status: 'aberta',
      editableFieldLabel: 'Termo temático sugerido',
      currentValue: 'perda familiar',
      suggestedValue: 'Luto',
    },
    // Classificação - conflito
    {
      id: 'pend-12',
      entityId: 'ent-estuario-v1',
      entityKind: 'obra',
      title: 'As comportas de sal',
      author: 'Rafael Nogueira',
      group: 'classificacao',
      reason: 'conflito_classificacao',
      reasonLabel: 'Conflito de classificação',
      optional: false,
      origin: 'Revisão de edição',
      context:
        'Duas entradas atribuem gêneros principais diferentes à mesma obra. Escolha qual deve prevalecer (o outro pode seguir como subgênero).',
      shelfCode: 'E02-P01',
      bookcaseLabel: 'Estante 02',
      batchCode: 'LOTE-2026-01',
      status: 'aberta',
      conflictValues: ['Fantasia sombria', 'Ficção especulativa'],
      editableFieldLabel: 'Classificação principal',
      currentValue: 'Fantasia sombria / Ficção especulativa',
      suggestedValue: 'Fantasia sombria',
    },
    // Pre-existing snoozed item so filter "Adiada" has meaningful content right away
    {
      id: 'pend-13',
      entityId: 'ent-caderno-noite',
      entityKind: 'exemplar',
      copyCode: 'EX-037',
      title: 'Caderno da noite',
      author: 'Tiago Campos',
      group: 'organizacao',
      reason: 'medidas_pendentes',
      reasonLabel: 'Medidas pendentes',
      optional: true,
      origin: 'Conferência da estante',
      context: 'Aguardando medição com régua após retorno de empréstimo.',
      shelfCode: 'E04-P03',
      bookcaseLabel: 'Estante 04',
      batchCode: 'LOTE-2026-02',
      status: 'adiada',
      editableFieldLabel: 'Lombada / altura (cm)',
      currentValue: 'Não medido',
      suggestedValue: '1,9 cm × 20,5 cm',
    },
  ];
}

function buildInitialActiveCopies(): ActiveCopyPreview[] {
  return [
    {
      copyId: 'dup-a',
      copyCode: 'EX-012',
      workId: 'work-ultimo-inverno',
      title: 'O último inverno',
      author: 'Helena Vasconcelos',
      isbn: '978-65-8001-012-4',
      edition: '1ª edição (2024)',
      location: 'E01-P02',
      note: 'Exemplar lido (2 conclusões registradas)',
      originTag: 'ativa',
    },
    {
      copyId: 'dup-b',
      copyCode: 'EX-019',
      workId: 'work-ultimo-inverno',
      title: 'O último inverno',
      author: 'Helena Vasconcelos',
      isbn: '978-65-8001-012-4',
      edition: '1ª edição (2024)',
      location: 'E04-P01',
      note: 'Exemplar de presente ainda não lido',
      originTag: 'ativa',
    },
    // Active copy occupying E02-P02 to trigger conflict on Trash acceptance test (12.03)
    {
      copyId: 'copy-ponte-025',
      copyCode: 'EX-025',
      workId: 'work-ponte-vidro',
      title: 'A ponte de vidro',
      author: 'Helena Vasconcelos',
      isbn: '978-65-8001-025-4',
      edition: '2ª edição (2025)',
      location: 'E02-P02',
      note: 'Segunda cópia ativa ocupando atualmente a posição E02-P02.',
      originTag: 'ativa',
    },
  ];
}

function buildInitialTrashItems(): TrashPreviewItem[] {
  return [
    // Acceptance test (12.03): copy 1 of 2 of "A ponte de vidro"; original location E02-P02 is occupied by EX-025
    {
      id: 'trash-01',
      recordType: 'exemplar',
      recordTypeLabel: 'Exemplar',
      name: 'A ponte de vidro',
      subtitle: 'Helena Vasconcelos · 1ª edição (2023) · Capa dura',
      copyCode: 'EX-024',
      workId: 'work-ponte-vidro',
      deletedAt: '2026-03-28T16:40:00Z',
      previousLocation: 'E02-P02',
      previousLocationLabel: 'E02-P02 (Estante 02 · Prateleira 2)',
      reasonRemoved: 'Removido na simulação após troca de edição.',
      siblingCopyCode: 'EX-025',
      siblingLocation: 'E02-P02',
      links: [
        { label: 'Obra vinculada', value: 'A ponte de vidro (preservada)' },
        { label: 'Edição', value: '1ª edição · Editora Porto Sul · 2023' },
        { label: 'Outro exemplar ativo', value: 'EX-025 em E02-P02' },
        { label: 'Leituras e notas', value: '1 conclusão (jan/2025) · 4 notas pessoais' },
        { label: 'Série', value: 'Ciclo do Norte · Vol. 2' },
      ],
      impacts: {
        workEffect: 'A obra “A ponte de vidro” permanece intacta no acervo.',
        editionsEffect: 'A 1ª edição (2023) ficará sem exemplares físicos vinculados.',
        otherCopiesEffect: 'A segunda cópia (EX-025, em E02-P02) não será alterada.',
        readingsEffect: 'A leitura concluída e as 4 notas ligadas a EX-024 seriam desvinculadas.',
      },
    },
    {
      id: 'trash-02',
      recordType: 'exemplar',
      recordTypeLabel: 'Exemplar',
      name: 'Vento de outubro',
      subtitle: 'Marina Tavares · Brochura · 2022',
      copyCode: 'EX-041',
      workId: 'work-vento-outubro',
      deletedAt: '2026-03-24T10:15:00Z',
      previousLocation: 'E03-P02',
      previousLocationLabel: 'E03-P02 (Estante 03 · Prateleira 2)',
      reasonRemoved: 'Exemplar doado na prévia.',
      links: [
        { label: 'Obra vinculada', value: 'Vento de outubro (única cópia física)' },
        { label: 'Edição', value: '1ª edição · Casa da Névoa · 2022' },
        { label: 'Outro exemplar ativo', value: 'Nenhum' },
        { label: 'Leituras e notas', value: 'Sem leituras registradas' },
      ],
      impacts: {
        workEffect: 'A obra ficaria sem cópias físicas, preservando apenas o registro histórico se desejado.',
        editionsEffect: 'A única edição cadastrada ficaria sem exemplar associado.',
        otherCopiesEffect: 'Não há outros exemplares desta obra.',
        readingsEffect: 'Nenhuma leitura seria afetada.',
      },
    },
    {
      id: 'trash-03',
      recordType: 'edicao',
      recordTypeLabel: 'Edição',
      name: 'Relicário de cinzas (edição de bolso)',
      subtitle: 'S. M. Duarte · ISBN 978-65-8001-098-4 · 2020',
      workId: 'work-relicario',
      deletedAt: '2026-03-19T19:05:00Z',
      previousLocation: null,
      previousLocationLabel: 'Sem endereço (registro de edição)',
      reasonRemoved: 'Edição cadastrada em duplicidade durante teste.',
      links: [
        { label: 'Obra vinculada', value: 'Relicário de cinzas (mantém edição de 2024)' },
        { label: 'Exemplares nesta edição', value: '0 exemplares vinculados' },
        { label: 'Leituras e notas', value: '0 leituras associadas' },
      ],
      impacts: {
        workEffect: 'A obra continua visível pela edição principal de 2024.',
        editionsEffect: 'Apenas o registro desta edição de bolso seria removido da prévia.',
        otherCopiesEffect: 'O exemplar EX-017 da edição principal permanece intacto.',
        readingsEffect: 'Nenhuma leitura seria perdida.',
      },
    },
    {
      id: 'trash-04',
      recordType: 'serie',
      recordTypeLabel: 'Série',
      name: 'Contos da travessia (rascunho)',
      subtitle: 'Agrupamento editorial sem volumes confirmados',
      deletedAt: '2026-03-12T08:50:00Z',
      previousLocation: null,
      previousLocationLabel: 'Sem endereço (agrupamento)',
      reasonRemoved: 'Série criada por engano na organização de testes.',
      links: [
        { label: 'Volumes vinculados', value: '0 livros obrigatórios · 0 extras' },
        { label: 'Obras afetadas', value: 'Nenhuma' },
      ],
      impacts: {
        workEffect: 'Nenhuma obra seria excluída.',
        editionsEffect: 'Nenhuma edição seria alterada.',
        otherCopiesEffect: 'Nenhum exemplar físico seria afetado.',
        readingsEffect: 'Histórico de leitura permanece preservado.',
      },
    },
  ];
}

export function createInitialPendingTrashPreviewState(): PendingTrashPreviewState {
  return {
    showLegacyPending: false,
    showLegacyTrash: false,
    items: buildInitialPendingItems(),
    activeCopies: buildInitialActiveCopies(),
    trashItems: buildInitialTrashItems(),
    filters: {
      group: 'todas',
      reason: 'todos',
      shelf: 'todas',
      batch: 'todos',
      status: 'ativas',
      query: '',
    },
    activeReviewItemId: null,
    reviewMode: 'padrao',
    lastReviewedId: null,
    notice: null,
    trashNotice: null,
    distinctPairsKept: [],
    simulatedDeleteLog: [],
    expandedTrashId: 'trash-01',
    lastAnchorItemId: null,
  };
}

export interface PendingSummary {
  totalOpenReasons: number;
  uniqueOpenItems: number;
  byGroup: Record<PendingGroupId, { reasons: number; uniqueItems: number }>;
  byReason: Array<{
    reason: PendingReasonId;
    label: string;
    group: PendingGroupId;
    count: number;
    optional: boolean;
  }>;
  shelves: string[];
  batches: string[];
  filteredItems: PendingItem[];
  queueItems: PendingItem[];
}

export function matchesPendingFilters(item: PendingItem, filters: PendingFilterState): boolean {
  if (filters.group !== 'todas' && item.group !== filters.group) return false;
  if (filters.reason !== 'todos' && item.reason !== filters.reason) return false;
  if (filters.shelf !== 'todas') {
    if (filters.shelf === 'sem_local' && item.shelfCode !== null) return false;
    if (filters.shelf !== 'sem_local' && item.bookcaseLabel !== filters.shelf) return false;
  }
  if (filters.batch !== 'todos' && item.batchCode !== filters.batch) return false;

  if (filters.status === 'ativas') {
    if (item.status !== 'aberta') return false;
  } else if (filters.status !== 'todas') {
    if (item.status !== filters.status) return false;
  }

  const q = filters.query.trim().toLowerCase();
  if (q) {
    const haystack = [
      item.title,
      item.author,
      item.copyCode ?? '',
      item.reasonLabel,
      item.batchCode,
      item.shelfCode ?? 'sem local',
    ]
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  return true;
}

export function computePendingSummary(
  items: PendingItem[],
  filters: PendingFilterState
): PendingSummary {
  const openItems = items.filter((i) => i.status === 'aberta');
  const uniqueOpenSet = new Set(openItems.map((i) => i.entityId));

  const byGroup: Record<PendingGroupId, { reasons: number; uniqueItems: number }> = {
    organizacao: { reasons: 0, uniqueItems: 0 },
    catalogo: { reasons: 0, uniqueItems: 0 },
    classificacao: { reasons: 0, uniqueItems: 0 },
  };

  for (const g of ['organizacao', 'catalogo', 'classificacao'] as PendingGroupId[]) {
    const subset = openItems.filter((i) => i.group === g);
    byGroup[g] = {
      reasons: subset.length,
      uniqueItems: new Set(subset.map((i) => i.entityId)).size,
    };
  }

  const reasonCounts = new Map<PendingReasonId, { count: number; optional: boolean }>();
  for (const item of openItems) {
    const prev = reasonCounts.get(item.reason);
    reasonCounts.set(item.reason, {
      count: (prev?.count ?? 0) + 1,
      optional: prev ? prev.optional && item.optional : item.optional,
    });
  }

  const byReason = (Object.keys(PENDING_REASON_META) as PendingReasonId[])
    .map((reason) => ({
      reason,
      label: PENDING_REASON_META[reason].label,
      group: PENDING_REASON_META[reason].group,
      count: reasonCounts.get(reason)?.count ?? 0,
      optional: reasonCounts.get(reason)?.optional ?? false,
    }))
    .filter((entry) => entry.count > 0);

  const shelves = Array.from(new Set(items.map((i) => i.bookcaseLabel))).sort((a, b) =>
    a.localeCompare(b, 'pt-BR')
  );
  const batches = Array.from(new Set(items.map((i) => i.batchCode))).sort((a, b) =>
    a.localeCompare(b, 'pt-BR')
  );

  const filteredItems = items.filter((item) => matchesPendingFilters(item, filters));
  const queueItems = filteredItems.filter((item) => item.status === 'aberta');

  return {
    totalOpenReasons: openItems.length,
    uniqueOpenItems: uniqueOpenSet.size,
    byGroup,
    byReason,
    shelves,
    batches,
    filteredItems,
    queueItems,
  };
}

export function getNextOpenItemId(
  items: PendingItem[],
  filters: PendingFilterState,
  currentItemId: string
): string | null {
  const queue = items.filter((item) => item.status === 'aberta' && matchesPendingFilters(item, filters));
  if (queue.length === 0) return null;
  const idx = queue.findIndex((i) => i.id === currentItemId);
  if (idx === -1) return queue[0].id;
  if (idx + 1 < queue.length) return queue[idx + 1].id;
  return null;
}

export function applyPendingFieldResolution(
  state: PendingTrashPreviewState,
  itemId: string,
  value: string,
  advanceToNext: boolean
): PendingTrashPreviewState {
  const target = state.items.find((i) => i.id === itemId);
  if (!target) return state;

  const trimmed = value.trim() || target.suggestedValue || 'Atualizado na prévia';
  const prevOpenReasons = state.items.filter((i) => i.status === 'aberta').length;
  const prevUnique = new Set(
    state.items.filter((i) => i.status === 'aberta').map((i) => i.entityId)
  ).size;

  const nextItems = state.items.map((item) => {
    if (item.id === itemId) {
      return {
        ...item,
        status: 'resolvida' as const,
        currentValue: trimmed,
        shelfCode: item.reason === 'sem_local' ? trimmed : item.shelfCode,
        bookcaseLabel:
          item.reason === 'sem_local'
            ? `Estante ${trimmed.slice(1, 3)}`
            : item.bookcaseLabel,
        resolutionSummary:
          item.reason === 'sem_local'
            ? `Local atribuído (simulação): ${trimmed}`
            : `Atualizado para “${trimmed}” (simulação)`,
        resolvedAt: 'agora',
      };
    }
    // Keep sibling pending items for the same entity, only sync shelf info if location was just assigned
    if (target.reason === 'sem_local' && item.entityId === target.entityId && item.status === 'aberta') {
      return {
        ...item,
        shelfCode: trimmed,
        bookcaseLabel: `Estante ${trimmed.slice(1, 3)}`,
      };
    }
    return item;
  });

  const remainingOpenForEntity = nextItems.filter(
    (i) => i.entityId === target.entityId && i.status === 'aberta'
  );
  const nextOpenReasons = nextItems.filter((i) => i.status === 'aberta').length;
  const nextUnique = new Set(
    nextItems.filter((i) => i.status === 'aberta').map((i) => i.entityId)
  ).size;

  const siblingNote =
    remainingOpenForEntity.length > 0
      ? `Resta ${remainingOpenForEntity.length} pendência neste item (${remainingOpenForEntity
          .map((r) => `${r.reasonLabel.toLowerCase()}${r.optional ? ', opcional' : ''}`)
          .join(', ')}).`
      : 'Nenhuma outra pendência aberta para este item.';

  const nextReviewId = advanceToNext
    ? getNextOpenItemId(nextItems, state.filters, itemId)
    : null;

  return {
    ...state,
    items: nextItems,
    activeReviewItemId: nextReviewId,
    reviewMode: 'padrao',
    lastReviewedId: itemId,
    lastAnchorItemId: nextReviewId ?? itemId,
    notice: {
      tone: 'success',
      message:
        target.reason === 'sem_local'
          ? `Localização ${trimmed} simulada para “${target.title}”.`
          : `Pendência “${target.reasonLabel}” resolvida na prévia para “${target.title}”.`,
      detail: `${siblingNote} Total aberto: de ${prevOpenReasons} para ${nextOpenReasons} pendência(s) em ${nextUnique} item(ns) único(s) (antes: ${prevUnique}).`,
    },
  };
}

export function updatePendingItemStatus(
  state: PendingTrashPreviewState,
  itemId: string,
  nextStatus: PendingStatus,
  advanceToNext = false
): PendingTrashPreviewState {
  const target = state.items.find((i) => i.id === itemId);
  if (!target) return state;

  const nextItems = state.items.map((item) =>
    item.id === itemId ? { ...item, status: nextStatus } : item
  );

  const labelByStatus: Record<PendingStatus, string> = {
    aberta: 'reaberta na fila',
    adiada: 'adiada na prévia',
    ignorada: 'ignorada na prévia',
    resolvida: 'marcada como resolvida na prévia',
  };

  const nextReviewId = advanceToNext
    ? getNextOpenItemId(nextItems, state.filters, itemId)
    : state.activeReviewItemId === itemId && nextStatus !== 'aberta'
      ? null
      : state.activeReviewItemId;

  return {
    ...state,
    items: nextItems,
    activeReviewItemId: nextReviewId,
    lastAnchorItemId: itemId,
    notice: {
      tone: 'info',
      message: `“${target.title}” (${target.reasonLabel}) ${labelByStatus[nextStatus]}.`,
    },
  };
}

export function resolveDuplicateItem(
  state: PendingTrashPreviewState,
  itemId: string,
  decision: DuplicateDecision,
  mergeChoices?: Partial<Record<MergeFieldKey, 'a' | 'b'>>
): PendingTrashPreviewState {
  const target = state.items.find((i) => i.id === itemId);
  if (!target || !target.duplicatePair) return state;

  if (decision === 'decidir_depois') {
    return updatePendingItemStatus(state, itemId, 'adiada', false);
  }

  const [a, b] = target.duplicatePair;

  const nextActiveCopies = [...state.activeCopies];
  const nextDistinct = [...state.distinctPairsKept];

  let message = '';
  let detail = '';

  if (decision === 'exemplares_diferentes' || decision === 'edicoes_diferentes') {
    const tag = decision === 'exemplares_diferentes' ? 'distinta' : 'edicao_distinta';
    for (const snap of [a, b]) {
      const idx = nextActiveCopies.findIndex((c) => c.copyId === snap.id);
      const entry: ActiveCopyPreview = {
        copyId: snap.id,
        copyCode: snap.copyCode,
        workId: target.entityId,
        title: snap.title,
        author: snap.author,
        isbn: snap.isbn,
        edition: snap.edition,
        location: snap.location,
        note:
          decision === 'exemplares_diferentes'
            ? 'Mantido como cópia distinta após revisão'
            : 'Mantido como edição distinta após revisão',
        originTag: tag,
      };
      if (idx >= 0) nextActiveCopies[idx] = entry;
      else nextActiveCopies.push(entry);
    }

    if (!nextDistinct.some((p) => p.itemId === itemId)) {
      nextDistinct.push({
        itemId,
        title: target.title,
        isbn: a.isbn === b.isbn ? a.isbn : `${a.isbn} / ${b.isbn}`,
        decision,
        copies: [
          { copyCode: a.copyCode, location: a.location },
          { copyCode: b.copyCode, location: b.location },
        ],
      });
    }

    message =
      decision === 'exemplares_diferentes'
        ? `“${target.title}” mantido como dois exemplares diferentes (${a.copyCode} e ${b.copyCode}).`
        : `“${target.title}” mantido como duas edições diferentes (${a.edition} e ${b.edition}).`;
    detail = `Ambos os registros permanecem visíveis em ${a.location} e ${b.location}. Nenhuma cópia foi excluída.`;
  } else {
    // Mesclar (simulação)
    const chosenTitle = (mergeChoices?.title ?? 'a') === 'a' ? a.title : b.title;
    const chosenLocation = (mergeChoices?.location ?? 'a') === 'a' ? a.location : b.location;
    const totalReadings = a.readingCount + b.readingCount;
    const totalNotes = a.notesCount + b.notesCount;

    const mergedIdx = nextActiveCopies.findIndex((c) => c.copyId === a.id);
    const mergedEntry: ActiveCopyPreview = {
      copyId: a.id,
      copyCode: a.copyCode,
      workId: target.entityId,
      title: chosenTitle,
      author: (mergeChoices?.author ?? 'a') === 'a' ? a.author : b.author,
      isbn: (mergeChoices?.isbn ?? 'a') === 'a' ? a.isbn : b.isbn,
      edition: (mergeChoices?.edition ?? 'a') === 'a' ? a.edition : b.edition,
      location: chosenLocation,
      note: `Prévia mesclada: ${totalReadings} leitura(s) e ${totalNotes} nota(s) reunidas.`,
      originTag: 'mesclada',
    };
    if (mergedIdx >= 0) nextActiveCopies[mergedIdx] = mergedEntry;
    else nextActiveCopies.push(mergedEntry);

    message = `Mesclagem simulada para “${chosenTitle}”.`;
    detail = `Destino dos vínculos: endereço ${chosenLocation}, ${totalReadings} leitura(s) e ${totalNotes} nota(s) concentradas em ${a.copyCode}. Nenhum dado real foi alterado.`;
  }

  const nextItems = state.items.map((item) =>
    item.id === itemId
      ? {
          ...item,
          status: 'resolvida' as const,
          duplicateDecision: decision,
          resolutionSummary: message,
          resolvedAt: 'agora',
        }
      : item
  );

  return {
    ...state,
    items: nextItems,
    activeCopies: nextActiveCopies,
    distinctPairsKept: nextDistinct,
    activeReviewItemId: null,
    reviewMode: 'padrao',
    lastReviewedId: itemId,
    lastAnchorItemId: itemId,
    notice: {
      tone: 'success',
      message,
      detail,
    },
  };
}

export function getDuplicateDifferences(
  pair: [DuplicateCandidateSnapshot, DuplicateCandidateSnapshot]
): Record<MergeFieldKey, boolean> {
  const [a, b] = pair;
  return {
    title: a.title !== b.title,
    author: a.author !== b.author,
    isbn: a.isbn !== b.isbn,
    publisher: a.publisher !== b.publisher,
    edition: a.edition !== b.edition,
    language: a.language !== b.language,
    location: a.location !== b.location,
    history: a.history !== b.history,
  };
}

export function getTrashPositionConflict(
  state: PendingTrashPreviewState,
  trashId: string
): ActiveCopyPreview | null {
  const item = state.trashItems.find((t) => t.id === trashId);
  if (!item || !item.previousLocation) return null;
  return (
    state.activeCopies.find((copy) => copy.location === item.previousLocation) ?? null
  );
}

export function restoreTrashItem(
  state: PendingTrashPreviewState,
  trashId: string,
  mode: 'original' | 'reposicionar' | 'sem_local',
  newLocation?: string
): { state: PendingTrashPreviewState; conflict: ActiveCopyPreview | null } {
  const item = state.trashItems.find((t) => t.id === trashId);
  if (!item) return { state, conflict: null };

  const conflict = getTrashPositionConflict(state, trashId);
  if (mode === 'original' && conflict) {
    return { state, conflict };
  }

  const finalLocation =
    mode === 'original'
      ? item.previousLocation
      : mode === 'reposicionar'
        ? (newLocation?.trim() || null)
        : null;

  const nextTrash = state.trashItems.filter((t) => t.id !== trashId);
  const nextActiveCopies = [...state.activeCopies];

  if (item.recordType === 'exemplar' && item.copyCode) {
    nextActiveCopies.push({
      copyId: `restored-${item.id}`,
      copyCode: item.copyCode,
      workId: item.workId ?? item.id,
      title: item.name,
      author: item.subtitle.split('·')[0]?.trim() || 'Autoria preservada',
      isbn: 'Preservado',
      edition: item.subtitle,
      location: finalLocation,
      note: 'Restaurado na prévia com todos os vínculos preservados.',
      originTag: 'restaurada',
    });
  }

  return {
    conflict: null,
    state: {
      ...state,
      trashItems: nextTrash,
      activeCopies: nextActiveCopies,
      expandedTrashId: nextTrash[0]?.id ?? null,
      trashNotice: {
        tone: 'success',
        message: `“${item.name}”${item.copyCode ? ` (${item.copyCode})` : ''} restaurado na prévia.`,
        detail:
          finalLocation === null
            ? 'Registro devolvido sem endereço físico; vínculos de obra, edição e leituras preservados.'
            : `Posição definida: ${finalLocation}. Outras cópias existentes permaneceram intactas.`,
      },
    },
  };
}

export function simulatePermanentDeleteTrashItem(
  state: PendingTrashPreviewState,
  trashId: string
): PendingTrashPreviewState {
  const item = state.trashItems.find((t) => t.id === trashId);
  if (!item) return state;

  const nextTrash = state.trashItems.filter((t) => t.id !== trashId);

  return {
    ...state,
    trashItems: nextTrash,
    expandedTrashId: nextTrash[0]?.id ?? null,
    simulatedDeleteLog: [
      {
        id: item.id,
        name: item.name,
        recordTypeLabel: item.recordTypeLabel,
        at: 'agora',
      },
      ...state.simulatedDeleteLog,
    ],
    trashNotice: {
      tone: 'warning',
      message: `Exclusão definitiva simulada para “${item.name}” (${item.recordTypeLabel}).`,
      detail: 'Nenhum registro real do catálogo, backup ou banco foi atingido nesta prévia.',
    },
  };
}

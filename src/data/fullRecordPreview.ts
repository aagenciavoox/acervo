import { ReadingStatus } from '../types/library';
import type { PreviewCatalogItem } from './libraryPreview';

export type FullRecordTab =
  | 'resumo'
  | 'edicoes'
  | 'classificacao'
  | 'leituras'
  | 'conexoes';

export const FULL_RECORD_TABS: Array<{ id: FullRecordTab; label: string }> = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'edicoes', label: 'Edições e exemplares' },
  { id: 'classificacao', label: 'Classificação' },
  { id: 'leituras', label: 'Leituras' },
  { id: 'conexoes', label: 'Conexões' },
];

export const FULL_RECORD_TAB_LABELS: Record<FullRecordTab, string> = {
  resumo: 'Resumo',
  edicoes: 'Edições e exemplares',
  classificacao: 'Classificação',
  leituras: 'Leituras',
  conexoes: 'Conexões',
};

export interface CopyConditionInfo {
  conditionLabel: string;
  conditionDetail: string;
  acquiredDate: string;
  extras?: string;
}

export interface PreviewReadingCycle {
  id: string;
  kind: 'primeira' | 'releitura';
  cycleNumber: number; // 1 for primeira; 1, 2... for releituras
  label: string;
  status: ReadingStatus;
  startDate: string | null;
  endDate: string | null;
  editionSummary: string;
  copyCode: string;
  pagesRead: number;
  totalPages: number;
  rating: string | null;
  reflection: string | null;
  spoilerNote?: {
    id: string;
    label: string;
    content: string;
  } | null;
}

export interface PreviewBookConnection {
  id: string;
  targetKind: 'obra' | 'referencia_externa';
  title: string;
  authorOrSource: string;
  targetWorkId?: string | null;
  referenceType?: string;
  reason: string;
  spoilerNote?: {
    id: string;
    label: string;
    content: string;
  } | null;
}

export interface WorkFullRecordDetail {
  workId: string;
  originalTitle: string | null;
  originalLanguage: string;
  firstPublishedYear: number;
  synopsis: string | null;
  genres: string[];
  themes: string[];
  audienceLabel: string;
  readingPaceLabel: string;
  personalNotes: string | null;
  shelfSuggestion: string | null;
  catalogingNote: string | null;
  readingCycles: PreviewReadingCycle[];
  connections: PreviewBookConnection[];
}

export interface FullRecordEditionCopy {
  item: PreviewCatalogItem;
  condition: CopyConditionInfo;
}

export interface FullRecordEditionGroup {
  editionId: string;
  editionIndex: number;
  publisher: string;
  publicationYear: number;
  binding: string;
  editionLabel: string;
  pages: number;
  isbn: string;
  copies: FullRecordEditionCopy[];
}

const WORK_FULL_DETAILS: Record<string, WorkFullRecordDetail> = {
  'prev-work-mares': {
    workId: 'prev-work-mares',
    originalTitle: null,
    originalLanguage: 'Português',
    firstPublishedYear: 2021,
    synopsis:
      'Ao voltar à casa de madeira onde passou a infância, uma arquivista encontra um caderno de marés escrito pelo avô faroleiro ao longo de trinta anos. Entre tabelas de cheia, recortes de jornal e bilhetes guardados em envelopes úmidos, ela reconstrói as transformações de uma vila costeira — e percebe que o silêncio da família escondia uma partida muito mais recente do que imaginava.',
    genres: ['Romance', 'Ficção brasileira', 'Drama familiar'],
    themes: ['Memória familiar', 'Vida costeira', 'Herança e silêncio', 'Tempo'],
    audienceLabel: 'Adulto · ficção literária',
    readingPaceLabel: 'Contemplativo',
    personalNotes:
      'Leitura muito envolvente para fins de semana chuvosos. As descrições da casa e do cheiro de sal nas cartas do avô funcionam quase como personagens próprios. Marquei a passagem da página 112 para reler depois.',
    shelfSuggestion: 'E01 — Literatura Brasileira (Prosa costeira)',
    catalogingNote:
      'Abre a trilogia informal Ciclo do Litoral. Vale manter as duas edições identificadas separadamente porque a segunda inclui posfácio inédito.',
    readingCycles: [
      {
        id: 'rc-mares-1',
        kind: 'primeira',
        cycleNumber: 1,
        label: 'Primeira leitura',
        status: 'lido',
        startDate: '12/01/2023',
        endDate: '29/01/2023',
        editionSummary: 'Editora Marítima (2021) · Capa dura',
        copyCode: 'EX-001',
        pagesRead: 288,
        totalPages: 288,
        rating: '4,5 de 5',
        reflection:
          'A construção lenta dos primeiros capítulos recompensa muito na segunda metade. O final deixa espaço para reflexão sem perder firmeza.',
        spoilerNote: {
          id: 'sp-mares-1',
          label: 'Comentário sobre o desfecho da primeira leitura',
          content:
            'Quando ela descobre que as últimas datas do caderno foram escritas pela tia depois da morte do avô, todas as lacunas do início ganham um tom mais afetivo e menos amargo.',
        },
      },
      {
        id: 'rc-mares-2',
        kind: 'releitura',
        cycleNumber: 1,
        label: 'Releitura 1',
        status: 'lendo',
        startDate: '18/12/2026',
        endDate: null,
        editionSummary: 'Editora Marítima (2021) · Capa dura',
        copyCode: 'EX-001',
        pagesRead: 164,
        totalPages: 288,
        rating: null,
        reflection:
          'Relendo com mais calma para observar como os avisos sobre as tempestades preparam as conversas familiares do terço final.',
        spoilerNote: null,
      },
    ],
    connections: [
      {
        id: 'cn-mares-1',
        targetKind: 'obra',
        title: 'Pequeno Atlas da Memória',
        authorOrSource: 'Sofia Alencar',
        targetWorkId: 'prev-work-atlas',
        reason:
          'Compartilha a mesma investigação sobre como objetos do cotidiano guardam memórias familiares.',
      },
      {
        id: 'cn-mares-2',
        targetKind: 'obra',
        title: 'Cartas do Planalto',
        authorOrSource: 'Lúcia Mendonça',
        targetWorkId: 'prev-work-planalto',
        reason:
          'Ambas constroem a narrativa por meio de documentos íntimos — caderno de marés e correspondências.',
        spoilerNote: {
          id: 'sp-cn-mares-2',
          label: 'Paralelo no final das duas obras',
          content:
            'Tanto em O Caderno das Marés quanto na última carta de Cartas do Planalto, o destinatário real não é quem aparece no envelope.',
        },
      },
      {
        id: 'cn-mares-3',
        targetKind: 'referencia_externa',
        title: 'Conversa no Clube do Litoral (episódio 42)',
        authorOrSource: 'Arquivo pessoal de podcasts · prévia',
        referenceType: 'Áudio / debate',
        reason:
          'Debate sobre a geografia do farol e a pesquisa histórica que inspirou o romance.',
      },
      {
        id: 'cn-mares-4',
        targetKind: 'referencia_externa',
        title: 'Tábua de marés do sul catarinense (1970–1998)',
        authorOrSource: 'Caderno de recortes · prévia',
        referenceType: 'Referência documental',
        reason:
          'Ajuda a visualizar os períodos de ressaca citados nos capítulos centrais.',
      },
    ],
  },
  'prev-work-planalto': {
    workId: 'prev-work-planalto',
    originalTitle: null,
    originalLanguage: 'Português',
    firstPublishedYear: 2019,
    synopsis:
      'Conjunto de onze narrativas curtas ligadas por cartas trocadas entre duas primas separadas pela mudança para o interior do país. Cada conto revela uma estação do cerrado, pequenas invenções domésticas e as diferenças entre o que se escreve no papel e o que se conta ao vivo.',
    genres: ['Contos', 'Literatura brasileira'],
    themes: ['Cerrado e território', 'Correspondência', 'Laços familiares', 'Infância'],
    audienceLabel: 'Adulto · narrativa curta',
    readingPaceLabel: 'Ágil',
    personalNotes:
      'Excelente livro para ler aos poucos entre romances maiores. Os contos da estação seca são os meus favoritos.',
    shelfSuggestion: 'E01 — Literatura Brasileira (Cerrado e sertão)',
    catalogingNote:
      'A edição comemorativa (2025) traz quatro cartas inéditas e caderno de notas ao final.',
    readingCycles: [
      {
        id: 'rc-planalto-1',
        kind: 'primeira',
        cycleNumber: 1,
        label: 'Primeira leitura',
        status: 'lido',
        startDate: '04/06/2021',
        endDate: '12/06/2021',
        editionSummary: 'Vereda (2019) · Brochura',
        copyCode: 'EX-003',
        pagesRead: 224,
        totalPages: 224,
        rating: '4,5 de 5',
        reflection:
          'Contos curtos com imagens muito precisas. Mesmo lido fora de ordem, o livro mantém uma unidade forte.',
      },
      {
        id: 'rc-planalto-2',
        kind: 'releitura',
        cycleNumber: 1,
        label: 'Releitura 1',
        status: 'lido',
        startDate: '10/02/2024',
        endDate: '19/02/2024',
        editionSummary: 'Vereda (2019) · Brochura',
        copyCode: 'EX-003',
        pagesRead: 224,
        totalPages: 224,
        rating: '5 de 5',
        reflection:
          'Na segunda leitura notei várias pequenas referências entre o primeiro conto e o último.',
      },
      {
        id: 'rc-planalto-3',
        kind: 'releitura',
        cycleNumber: 2,
        label: 'Releitura 2',
        status: 'relendo',
        startDate: '20/12/2026',
        endDate: null,
        editionSummary: 'Vereda (2025) · Capa dura comemorativa',
        copyCode: 'EX-014',
        pagesRead: 84,
        totalPages: 260,
        rating: null,
        reflection: 'Comparando as cartas inéditas da edição comemorativa com a primeira tiragem.',
        spoilerNote: {
          id: 'sp-planalto-3',
          label: 'Detalhe sobre as cartas inéditas da edição de 2025',
          content:
            'A terceira carta inédita revela que a mudança da prima mais velha foi adiada por um ano inteiro em segredo.',
        },
      },
    ],
    connections: [
      {
        id: 'cn-planalto-1',
        targetKind: 'obra',
        title: 'O Caderno das Marés',
        authorOrSource: 'Beatriz Nogueira',
        targetWorkId: 'prev-work-mares',
        reason:
          'Diálogo direto entre paisagens afetivas distintas (litoral e planalto central).',
      },
      {
        id: 'cn-planalto-2',
        targetKind: 'referencia_externa',
        title: 'Caderno de viagem — Chapada dos Veadeiros',
        authorOrSource: 'Notas pessoais · prévia',
        referenceType: 'Ensaio fotográfico',
        reason: 'Registro das vegetações e cores citadas no conto de abertura.',
      },
    ],
  },
  'prev-work-observatorio': {
    workId: 'prev-work-observatorio',
    originalTitle: null,
    originalLanguage: 'Português',
    firstPublishedYear: 2023,
    synopsis:
      'Segundo volume da série Cartografias Celestes. Em uma estação de observação no topo de uma serra, dois engenheiros e uma astrônoma registram sinais recorrentes vindos de uma órbita antiga. A rotina metódica de anotar estrelas dá lugar a dilemas éticos sobre quem deve decidir o que publicar.',
    genres: ['Ficção científica', 'Mistério especulativo'],
    themes: ['Ciência e dúvida', 'Isolamento', 'Mapas celestes', 'Ética'],
    audienceLabel: 'Jovem adulto e adulto',
    readingPaceLabel: 'Envolvente',
    personalNotes:
      'Os mapas dobráveis no miolo ajudam muito a acompanhar a localização das torres do observatório.',
    shelfSuggestion: 'E04 — Fantasia e Ficção Científica',
    catalogingNote: 'Sequência direta de Cartografia do Silêncio (Vol. 1).',
    readingCycles: [
      {
        id: 'rc-obs-1',
        kind: 'primeira',
        cycleNumber: 1,
        label: 'Primeira leitura',
        status: 'lendo',
        startDate: '15/12/2026',
        endDate: null,
        editionSummary: 'Meridiano (2023) · Capa dura ilustrada',
        copyCode: 'EX-004',
        pagesRead: 92,
        totalPages: 340,
        rating: null,
        reflection: 'Começo calmo e cheio de atmosfera. Excelente equilíbrio entre ciência e humanidade.',
      },
    ],
    connections: [
      {
        id: 'cn-obs-1',
        targetKind: 'obra',
        title: 'Cartografia do Silêncio',
        authorOrSource: 'Henrique Valadares',
        targetWorkId: 'prev-work-silencio',
        reason: 'Primeiro volume da mesma série (Cartografias Celestes).',
      },
    ],
  },
  'prev-work-relojoeiro': {
    workId: 'prev-work-relojoeiro',
    originalTitle: 'Hodinář z Prahy',
    originalLanguage: 'Tcheco',
    firstPublishedYear: 2019,
    synopsis:
      'Um aprendiz de relojoaria herda uma oficina estreita em Praga e encontra, dentro de um relógio de parede parado há décadas, uma lista de datas riscadas em vermelho. Investigar os antigos donos das peças o leva por cafés, arquivos municipais e memórias da cidade.',
    genres: ['Mistério', 'Romance histórico'],
    themes: ['Tempo e ofício', 'Segredos urbanos', 'Europa Central'],
    audienceLabel: 'Adulto · mistério literário',
    readingPaceLabel: 'Moderado',
    personalNotes:
      'Pausei na metade de um capítulo muito bom para ler uma leitura de clube; pretendo retomar em janeiro.',
    shelfSuggestion: 'E05 — Mistério e Thriller',
    catalogingNote: 'Primeiro volume da série Arquivos de Praga.',
    readingCycles: [
      {
        id: 'rc-rel-1',
        kind: 'primeira',
        cycleNumber: 1,
        label: 'Primeira leitura',
        status: 'pausado',
        startDate: '02/11/2026',
        endDate: null,
        editionSummary: 'Norte Editorial (2021) · Brochura',
        copyCode: 'EX-011',
        pagesRead: 112,
        totalPages: 318,
        rating: null,
        reflection: 'Ambientação muito cuidadosa e ritmo constante.',
      },
    ],
    connections: [
      {
        id: 'cn-rel-1',
        targetKind: 'referencia_externa',
        title: 'Guia visual de relógios astronômicos antigos',
        authorOrSource: 'Referência de catálogo · prévia',
        referenceType: 'Artigo ilustrado',
        reason: 'Explica o mecanismo citado durante o conserto da peça principal.',
      },
    ],
  },
  'prev-work-subsolo': {
    workId: 'prev-work-subsolo',
    originalTitle: 'Записки из подполья (Zapiski iz podpolya)',
    originalLanguage: 'Russo',
    firstPublishedYear: 1864,
    synopsis:
      'Monólogo incisivo de um ex-funcionário público que reflete sobre liberdade, contradição e orgulho antes de relatar episódios marcantes de sua juventude em São Petersburgo.',
    genres: ['Romance', 'Clássicos universais'],
    themes: ['Consciência e contradição', 'Solidão urbana', 'Livre-arbítrio'],
    audienceLabel: 'Adulto · clássico',
    readingPaceLabel: 'Denso',
    personalNotes: 'Primeira parte pede leitura mais pausada; a segunda flui rapidamente.',
    shelfSuggestion: 'E02 — Clássicos Universais (Rússia e França)',
    catalogingNote: 'Edição bilíngue com notas de rodapé sobre expressões da época.',
    readingCycles: [
      {
        id: 'rc-sub-1',
        kind: 'primeira',
        cycleNumber: 1,
        label: 'Primeira leitura',
        status: 'lido',
        startDate: '08/08/2024',
        endDate: '21/08/2024',
        editionSummary: 'Editora 34 (2017) · Brochura bilíngue',
        copyCode: 'EX-018',
        pagesRead: 176,
        totalPages: 176,
        rating: '5 de 5',
        reflection: 'Impressionante atualidade do monólogo inicial.',
      },
    ],
    connections: [
      {
        id: 'cn-sub-1',
        targetKind: 'obra',
        title: 'Contos de Petersburgo',
        authorOrSource: 'Nikolai Gógol',
        targetWorkId: 'prev-work-petersburgo',
        reason: 'Mesma tradição literária russa do século XIX e mesma cidade como cenário.',
      },
    ],
  },
  'prev-work-petersburgo': {
    workId: 'prev-work-petersburgo',
    originalTitle: 'Петербургские повести (Peterburgskie povesti)',
    originalLanguage: 'Russo',
    firstPublishedYear: 1842,
    synopsis:
      'Reunião de contos que retratam o cotidiano, a burocracia e os absurdos de São Petersburgo com humor cortante e imaginação singular.',
    genres: ['Contos', 'Clássicos universais'],
    themes: ['Burocracia', 'Ironia', 'Vida urbana'],
    audienceLabel: 'Adulto · clássico',
    readingPaceLabel: 'Ágil',
    personalNotes: 'O Capote e O Nariz continuam surpreendentes a cada leitura.',
    shelfSuggestion: 'E02 — Clássicos Universais (Rússia e França)',
    catalogingNote: 'Parte da prateleira em conferência E02-P03.',
    readingCycles: [
      {
        id: 'rc-pet-1',
        kind: 'primeira',
        cycleNumber: 1,
        label: 'Primeira leitura',
        status: 'lido',
        startDate: '11/05/2024',
        endDate: '27/05/2024',
        editionSummary: 'Editora 34 (2018) · Capa dura comentada',
        copyCode: 'EX-008',
        pagesRead: 264,
        totalPages: 264,
        rating: '4,5 de 5',
        reflection: 'Edição comentada enriquece bastante o contexto histórico.',
      },
    ],
    connections: [
      {
        id: 'cn-pet-1',
        targetKind: 'obra',
        title: 'Cadernos do Subsolo',
        authorOrSource: 'Fiódor Dostoiévski',
        targetWorkId: 'prev-work-subsolo',
        reason: 'Diálogo histórico direto entre autores que moldaram a narrativa de Petersburgo.',
      },
    ],
  },
  'prev-work-oficina': {
    workId: 'prev-work-oficina',
    originalTitle: null,
    originalLanguage: 'Português',
    firstPublishedYear: 2023,
    synopsis: null,
    genres: ['Ensaios'],
    themes: [],
    audienceLabel: 'Não definido',
    readingPaceLabel: 'Não definido',
    personalNotes: null,
    shelfSuggestion: null,
    catalogingNote: 'Ficha aguardando revisão de sinopse, capa e estante definitiva.',
    readingCycles: [],
    connections: [],
  },
};

const COPY_CONDITION_BY_CODE: Record<string, CopyConditionInfo> = {
  'EX-001': {
    conditionLabel: 'Ótimo estado',
    conditionDetail:
      'Capa dura preservada, lombada firme e marcações leves a lápis nos capítulos iniciais.',
    acquiredDate: '14/10/2022',
    extras: 'Sobrecapa original e fitilho de cetim verde',
  },
  'EX-007': {
    conditionLabel: 'Estado de novo',
    conditionDetail:
      'Brochura sem marcas de leitura, miolo limpo e lombada intacta.',
    acquiredDate: '03/09/2025',
    extras: 'Posfácio inédito e marcador da editora',
  },
  'EX-003': {
    conditionLabel: 'Bom estado',
    conditionDetail:
      'Pequeno desgaste nos cantos da capa e leve amarelado natural nas bordas.',
    acquiredDate: '22/04/2021',
  },
  'EX-014': {
    conditionLabel: 'Estado de novo',
    conditionDetail:
      'Edição comemorativa em capa dura com corte reto e caderno de notas intacto.',
    acquiredDate: '19/11/2025',
    extras: 'Quatro cartas inéditas encartadas',
  },
  'EX-002': {
    conditionLabel: 'Bom estado',
    conditionDetail:
      'Tiragem artesanal numerada; capa ainda sem foto registrada no catálogo.',
    acquiredDate: '18/07/2024',
  },
  'EX-005': {
    conditionLabel: 'Aguardando conferência',
    conditionDetail:
      'Exemplar recebido recentemente; estado físico e prateleira ainda em revisão.',
    acquiredDate: '24/12/2026',
  },
  'EX-015': {
    conditionLabel: 'Marcas leves de uso',
    conditionDetail:
      'Tiragem de prova com pequeno vinco na capa traseira e sem imagem registrada.',
    acquiredDate: '09/03/2024',
  },
};

export function getCopyConditionInfo(item: PreviewCatalogItem): CopyConditionInfo {
  const custom = COPY_CONDITION_BY_CODE[item.copyCode];
  if (custom) return custom;

  if (item.awaitingReview) {
    return {
      conditionLabel: 'Aguardando conferência',
      conditionDetail: 'Estado físico ainda não conferido nesta prévia.',
      acquiredDate: 'Data não registrada',
    };
  }
  return {
    conditionLabel: item.binding === 'Capa dura' ? 'Ótimo estado' : 'Bom estado',
    conditionDetail:
      item.status === 'nao_lido'
        ? 'Miolo limpo e lombada firme, aguardando primeira leitura.'
        : 'Exemplar bem conservado, sem avarias relevantes.',
    acquiredDate: 'Registro em prévia',
  };
}

export function getWorkFullRecordDetail(item: PreviewCatalogItem): WorkFullRecordDetail {
  const custom = WORK_FULL_DETAILS[item.workId];
  if (custom) return custom;

  const isUnread = item.status === 'nao_lido';
  return {
    workId: item.workId,
    originalTitle: null,
    originalLanguage: 'Português',
    firstPublishedYear: item.publicationYear,
    synopsis:
      item.notes ??
      `Registro fictício em prévia para “${item.title}”, de ${item.author}. A sinopse detalhada ainda pode ser preenchida fora desta demonstração.`,
    genres: [item.genre],
    themes: item.seriesName ? [item.seriesName, item.genre] : [item.genre],
    audienceLabel: 'Acervo pessoal',
    readingPaceLabel: item.pages > 300 ? 'Mais longo' : 'Leitura média',
    personalNotes: item.notes ?? null,
    shelfSuggestion: item.shelfTheme,
    catalogingNote: item.awaitingReview
      ? 'Cadastro rápido aguardando revisão de dados.'
      : null,
    readingCycles: isUnread
      ? []
      : [
          {
            id: `rc-auto-${item.id}`,
            kind: 'primeira',
            cycleNumber: 1,
            label: 'Primeira leitura',
            status: item.status,
            startDate: 'Registro em prévia',
            endDate: item.status === 'lido' ? 'Concluída' : null,
            editionSummary: `${item.publisher} (${item.publicationYear}) · ${item.binding}`,
            copyCode: item.copyCode,
            pagesRead: item.currentPage,
            totalPages: item.pages,
            rating: item.status === 'lido' ? '4 de 5' : null,
            reflection: null,
          },
        ],
    connections: [],
  };
}

export function groupEditionsForFullRecord(
  siblings: PreviewCatalogItem[]
): FullRecordEditionGroup[] {
  const map = new Map<string, PreviewCatalogItem[]>();
  for (const item of siblings) {
    const key = [
      item.publisher,
      item.publicationYear,
      item.binding,
      item.editionLabel,
    ].join('|');
    const existing = map.get(key);
    if (existing) existing.push(item);
    else map.set(key, [item]);
  }

  return Array.from(map.entries()).map(([key, items], idx) => {
    const first = items[0];
    return {
      editionId: `ed-${first.workId}-${idx + 1}-${key.length}`,
      editionIndex: idx + 1,
      publisher: first.publisher,
      publicationYear: first.publicationYear,
      binding: first.binding,
      editionLabel: first.editionLabel,
      pages: first.pages,
      isbn: first.isbn,
      copies: items.map((item) => ({
        item,
        condition: getCopyConditionInfo(item),
      })),
    };
  });
}

export function getReadingCyclesSplit(cycles: PreviewReadingCycle[]): {
  firstReading: PreviewReadingCycle | null;
  rereadings: PreviewReadingCycle[];
} {
  const firstReading = cycles.find((c) => c.kind === 'primeira') ?? null;
  const rereadings = cycles
    .filter((c) => c.kind === 'releitura')
    .sort((a, b) => a.cycleNumber - b.cycleNumber);
  return { firstReading, rereadings };
}

export function getConnectionsSplit(connections: PreviewBookConnection[]): {
  works: PreviewBookConnection[];
  externalRefs: PreviewBookConnection[];
} {
  return {
    works: connections.filter((c) => c.targetKind === 'obra'),
    externalRefs: connections.filter((c) => c.targetKind === 'referencia_externa'),
  };
}

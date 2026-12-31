import type { PreviewCatalogItem } from './libraryPreview';
import { normalizeSearchText } from './libraryPreview';

export type ArcoGroupId =
  | 'generos'
  | 'representacao'
  | 'tropes'
  | 'atmosfera'
  | 'tematicas'
  | 'alertas';

export interface ArcoGroupMeta {
  id: ArcoGroupId;
  label: string;
  shortLabel: string;
  description: string;
  supportsDetailConcealment: boolean;
  defaultOpen: boolean;
}

export interface ArcoTermNode {
  id: string;
  groupId: ArcoGroupId;
  name: string;
  code: string;
  description: string;
  synonyms: string[];
  parentId: string | null;
  experimental?: boolean;
  spoilerNote?: string;
  sensitiveDetail?: boolean;
}

export interface ArcoTermSuggestion {
  id: string;
  groupId: ArcoGroupId;
  name: string;
  description: string;
  synonyms: string[];
  parentId: string | null;
  createdAtLabel: string;
}

export type ArcoSelectionsMap = Record<ArcoGroupId, string[]>;

export interface WorkArcoSeed {
  selections: ArcoSelectionsMap;
  personalTags: string[];
}

export interface WorkArcoSessionState {
  selections: ArcoSelectionsMap;
  personalTags: string[];
  suggestions: ArcoTermSuggestion[];
  revealedAlertDetails: boolean;
  revealedSpoilerTermIds: string[];
  selectedEditionId: string | null;
}

export interface FilteredArcoBranch {
  term: ArcoTermNode;
  depth: number;
  isContextParent: boolean;
}

export const ARCO_GROUP_ORDER: ArcoGroupId[] = [
  'generos',
  'representacao',
  'tropes',
  'atmosfera',
  'tematicas',
  'alertas',
];

export const ARCO_GROUPS: ArcoGroupMeta[] = [
  {
    id: 'generos',
    label: 'Gêneros e subgêneros',
    shortLabel: 'Gêneros',
    description:
      'Como a história se encaixa na tradição literária — do gênero amplo às suas vertentes.',
    supportsDetailConcealment: false,
    defaultOpen: true,
  },
  {
    id: 'representacao',
    label: 'Representação na história',
    shortLabel: 'Representação',
    description:
      'Vivências, vínculos e perspectivas presentes nas personagens e no enredo. Nacionalidade e identidades do autor ficam apenas no perfil do autor.',
    supportsDetailConcealment: false,
    defaultOpen: false,
  },
  {
    id: 'tropes',
    label: 'Tropes',
    shortLabel: 'Tropes',
    description:
      'Situações, dinâmicas e estruturas narrativas recorrentes usadas pelo enredo.',
    supportsDetailConcealment: true,
    defaultOpen: false,
  },
  {
    id: 'atmosfera',
    label: 'Atmosfera',
    shortLabel: 'Atmosfera',
    description:
      'Clima emocional, textura sensorial e sensação predominante durante a leitura.',
    supportsDetailConcealment: false,
    defaultOpen: false,
  },
  {
    id: 'tematicas',
    label: 'Temáticas',
    shortLabel: 'Temáticas',
    description:
      'Ideias e questões humanas que o livro explora com profundidade. Independente dos alertas de conteúdo.',
    supportsDetailConcealment: true,
    defaultOpen: true,
  },
  {
    id: 'alertas',
    label: 'Alertas de conteúdo',
    shortLabel: 'Alertas',
    description:
      'Avisos para leitura confortável sobre temas sensíveis. Os detalhes ficam ocultos até ação explícita.',
    supportsDetailConcealment: true,
    defaultOpen: true,
  },
];

export const ARCO_GROUP_META_BY_ID: Record<ArcoGroupId, ArcoGroupMeta> = ARCO_GROUPS.reduce(
  (acc, group) => {
    acc[group.id] = group;
    return acc;
  },
  {} as Record<ArcoGroupId, ArcoGroupMeta>
);

export const ARCO_TERMS: ArcoTermNode[] = [
  // GÊNEROS E SUBGÊNEROS
  {
    id: 'gen-ficcao',
    groupId: 'generos',
    name: 'Ficção literária',
    code: 'GEN-001',
    description: 'Narrativas centradas na linguagem, na interioridade e nas relações humanas.',
    synonyms: ['romance literario', 'prosa contemporanea', 'literatura'],
    parentId: null,
  },
  {
    id: 'gen-romance',
    groupId: 'generos',
    name: 'Romance',
    code: 'GEN-010',
    description: 'Narrativa longa com arco de desenvolvimento de personagens e conflitos.',
    synonyms: ['novela longa', 'livro de romance'],
    parentId: 'gen-ficcao',
  },
  {
    id: 'gen-drama-familiar',
    groupId: 'generos',
    name: 'Drama familiar',
    code: 'GEN-014',
    description: 'Ficção voltada a segredos, heranças e vínculos entre gerações.',
    synonyms: ['saga familiar', 'familia', 'conflito familiar'],
    parentId: 'gen-romance',
  },
  {
    id: 'gen-contos',
    groupId: 'generos',
    name: 'Contos e narrativas curtas',
    code: 'GEN-020',
    description: 'Histórias breves ou coletâneas unidas por tema, espaço ou voz.',
    synonyms: ['conto', 'narrativa curta', 'antologia'],
    parentId: 'gen-ficcao',
  },
  {
    id: 'gen-especulativa',
    groupId: 'generos',
    name: 'Ficção especulativa',
    code: 'GEN-030',
    description: 'Histórias que imaginam tecnologias, mundos ou leis alternativas.',
    synonyms: ['sci-fi', 'fantasia', 'especulacao'],
    parentId: null,
  },
  {
    id: 'gen-fc',
    groupId: 'generos',
    name: 'Ficção científica',
    code: 'GEN-031',
    description: 'Exploração de ciência, espaço, futuro ou dilemas tecnológicos.',
    synonyms: ['sci fi', 'espacial', 'astronomia'],
    parentId: 'gen-especulativa',
  },
  {
    id: 'gen-misterio',
    groupId: 'generos',
    name: 'Mistério e investigação',
    code: 'GEN-040',
    description: 'Enredo guiado por enigmas, pistas, arquivos ou desaparecimentos.',
    synonyms: ['policial', 'suspense', 'investigativo'],
    parentId: null,
  },
  {
    id: 'gen-historico',
    groupId: 'generos',
    name: 'Romance histórico',
    code: 'GEN-044',
    description: 'Ficção ambientada em época anterior, apoiada em contexto histórico.',
    synonyms: ['ficcao historica', 'de epoca'],
    parentId: 'gen-ficcao',
  },
  {
    id: 'gen-nao-ficcao',
    groupId: 'generos',
    name: 'Não ficção e ensaio',
    code: 'GEN-050',
    description: 'Textos reflexivos, memórias, crítica cultural e ensaios pessoais.',
    synonyms: ['ensaio', 'diario', 'nao-ficcao'],
    parentId: null,
  },
  {
    id: 'gen-poesia',
    groupId: 'generos',
    name: 'Poesia',
    code: 'GEN-060',
    description: 'Obras em verso, prosa poética e cadernos líricos.',
    synonyms: ['poema', 'lirico', 'versos'],
    parentId: null,
  },
  {
    id: 'gen-arquivo-afetivo',
    groupId: 'generos',
    name: 'Ficção de arquivo afetivo',
    code: 'GEN-079',
    description:
      'Narrativa híbrida construída em torno de cartas, cadernos e objetos domésticos.',
    synonyms: ['epistolar hibrido', 'ficcao documental'],
    parentId: 'gen-ficcao',
    experimental: true,
  },

  // REPRESENTAÇÃO NA HISTÓRIA (sem dados do autor!)
  {
    id: 'rep-geracoes',
    groupId: 'representacao',
    name: 'Relações entre gerações',
    code: 'REP-001',
    description: 'Convivência e escuta entre diferentes faixas etárias no enredo.',
    synonyms: ['intergeracional', 'avos e netos', 'envelhecimento'],
    parentId: null,
  },
  {
    id: 'rep-idosos',
    groupId: 'representacao',
    name: 'Personagem idosa protagonista',
    code: 'REP-004',
    description: 'Pessoas mais velhas com agência central e perspectiva própria na trama.',
    synonyms: ['terceira idade', 'protagonista idoso', 'velhice'],
    parentId: 'rep-geracoes',
  },
  {
    id: 'rep-territorios',
    groupId: 'representacao',
    name: 'Territórios e deslocamentos',
    code: 'REP-010',
    description: 'Comunidades fora dos grandes centros ou vivências marcadas por mudança.',
    synonyms: ['interior', 'rural', 'costeiro', 'migracao'],
    parentId: null,
  },
  {
    id: 'rep-comunidade-costeira',
    groupId: 'representacao',
    name: 'Comunidade costeira',
    code: 'REP-013',
    description: 'Cotidiano e ofícios de vilas pesqueiras ou regiões litorâneas.',
    synonyms: ['litoral', 'vila de pescadores', 'praia', 'faroleiro'],
    parentId: 'rep-territorios',
  },
  {
    id: 'rep-mulheres-ciencia',
    groupId: 'representacao',
    name: 'Mulheres na ciência e pesquisa',
    code: 'REP-022',
    description: 'Protagonistas atuando em arquivos, observatórios ou pesquisa técnica.',
    synonyms: ['cientista', 'arquivista', 'astronoma', 'pesquisadora'],
    parentId: null,
  },
  {
    id: 'rep-neuro',
    groupId: 'representacao',
    name: 'Neurodivergência na narrativa',
    code: 'REP-035',
    description: 'Personagens com percepções sensoriais ou cognitivas neurodivergentes.',
    synonyms: ['neurodivergente', 'autismo', 'tdah', 'sensorial'],
    parentId: null,
    experimental: true,
  },

  // TROPES
  {
    id: 'trp-retorno',
    groupId: 'tropes',
    name: 'Retorno à cidade natal',
    code: 'TRP-001',
    description: 'Volta a um lugar marcante da infância após anos de afastamento.',
    synonyms: ['volta para casa', 'reencontro com o passado'],
    parentId: null,
  },
  {
    id: 'trp-documentos',
    groupId: 'tropes',
    name: 'Documentos encontrados',
    code: 'TRP-010',
    description: 'A trama se move por cartas, diários, cadernos ou mapas descobertos.',
    synonyms: ['epistolar', 'diario encontrado', 'cartas antigas', 'caderno'],
    parentId: null,
  },
  {
    id: 'trp-segredo-familia',
    groupId: 'tropes',
    name: 'Segredo de família',
    code: 'TRP-014',
    description: 'Lacuna na história familiar que altera o sentido de fatos antigos.',
    synonyms: ['misterio familiar', 'silencio familiar', 'heranca secreta'],
    parentId: 'trp-documentos',
    spoilerNote:
      'A revelação principal deste trope neste livro envolve a autoria das últimas anotações do caderno.',
  },
  {
    id: 'trp-isolamento',
    groupId: 'tropes',
    name: 'Ambiente isolado',
    code: 'TRP-021',
    description: 'Personagens em espaço remoto como serra, farol, ilha ou estação.',
    synonyms: ['estacao remota', 'farol', 'ilha', 'serra isolada'],
    parentId: null,
  },
  {
    id: 'trp-oficio',
    groupId: 'tropes',
    name: 'Ofício em extinção',
    code: 'TRP-028',
    description: 'Trabalho artesanal ou técnico raro que estrutura o ritmo da narrativa.',
    synonyms: ['relojoeiro', 'faroleiro', 'artesao', 'oficina'],
    parentId: null,
  },
  {
    id: 'trp-narrador-nao-confiavel',
    groupId: 'tropes',
    name: 'Memória fragmentada',
    code: 'TRP-041',
    description: 'Relato parcial em que o leitor recompõe os fatos junto à personagem.',
    synonyms: ['narrador parcial', 'lacunas', 'reconstrucao'],
    parentId: null,
    experimental: true,
  },

  // ATMOSFERA
  {
    id: 'atm-contemplativa',
    groupId: 'atmosfera',
    name: 'Contemplativa',
    code: 'ATM-001',
    description: 'Ritmo calmo, atento a silêncios, paisagens e pequenos gestos.',
    synonyms: ['calma', 'pausada', 'reflexiva', 'slow burn'],
    parentId: null,
  },
  {
    id: 'atm-maritima',
    groupId: 'atmosfera',
    name: 'Marítima e úmida',
    code: 'ATM-005',
    description: 'Presença constante de sal, chuva, vento, névoa ou marés.',
    synonyms: ['salitre', 'neblina', 'chuva', 'costa', 'mares'],
    parentId: 'atm-contemplativa',
  },
  {
    id: 'atm-melancolica',
    groupId: 'atmosfera',
    name: 'Melancólica',
    code: 'ATM-010',
    description: 'Tom agridoce de saudade e passagem do tempo, sem ser necessariamente sombrio.',
    synonyms: ['saudosa', 'agridoce', 'nostalgica'],
    parentId: null,
  },
  {
    id: 'atm-intimista',
    groupId: 'atmosfera',
    name: 'Intimista',
    code: 'ATM-014',
    description: 'Aproximação delicada de casas, quartos, cartas e conversas reservadas.',
    synonyms: ['domestica', 'aconchegante', 'pessoal'],
    parentId: null,
  },
  {
    id: 'atm-misteriosa',
    groupId: 'atmosfera',
    name: 'Enigmática',
    code: 'ATM-022',
    description: 'Sensação sutil de suspense e curiosidade sobre o que ficou por dizer.',
    synonyms: ['misteriosa', 'suspense leve', 'nevoa'],
    parentId: null,
  },
  {
    id: 'atm-sensorial',
    groupId: 'atmosfera',
    name: 'Sensorial de estação',
    code: 'ATM-038',
    description: 'Cheiros, temperaturas e texturas que guiam a passagem dos capítulos.',
    synonyms: ['clima', 'estacoes', 'sensorialidade'],
    parentId: 'atm-intimista',
    experimental: true,
  },

  // TEMÁTICAS (Luto existe aqui como TEM-024, independente de ALE-012!)
  {
    id: 'tem-memoria',
    groupId: 'tematicas',
    name: 'Memória',
    code: 'TEM-001',
    description: 'Como lembramos, esquecemos e reinterpretamos o passado.',
    synonyms: ['lembranca', 'passado', 'recordacao'],
    parentId: null,
  },
  {
    id: 'tem-memoria-familiar',
    groupId: 'tematicas',
    name: 'Memória familiar',
    code: 'TEM-004',
    description: 'Histórias transmitidas, silenciadas ou reescritas dentro da família.',
    synonyms: ['heranca afetiva', 'historia de familia', 'genealogia'],
    parentId: 'tem-memoria',
  },
  {
    id: 'tem-perda',
    groupId: 'tematicas',
    name: 'Perdas e transições',
    code: 'TEM-020',
    description: 'Eixo temático sobre despedidas, mudanças de ciclo e reconstrução.',
    synonyms: ['despedida', 'ausencia', 'recomeço'],
    parentId: null,
  },
  {
    id: 'tem-luto',
    groupId: 'tematicas',
    name: 'Luto',
    code: 'TEM-024',
    description:
      'Elaboração afetiva e simbólica da perda como eixo de reflexão da história.',
    synonyms: ['saudade', 'elaboracao da perda', 'ausencia', 'perda', 'morte'],
    parentId: 'tem-perda',
  },
  {
    id: 'tem-tempo',
    groupId: 'tematicas',
    name: 'Tempo e permanência',
    code: 'TEM-031',
    description: 'Passagem das estações, marcas do tempo em objetos e lugares.',
    synonyms: ['duracao', 'envelhecimento', 'estacoes'],
    parentId: null,
  },
  {
    id: 'tem-ciencia-etica',
    groupId: 'tematicas',
    name: 'Ciência e ética',
    code: 'TEM-042',
    description: 'Responsabilidade na divulgação de descobertas e decisões coletivas.',
    synonyms: ['etica cientifica', 'conhecimento', 'duvida'],
    parentId: null,
  },
  {
    id: 'tem-territorio',
    groupId: 'tematicas',
    name: 'Pertencimento e território',
    code: 'TEM-051',
    description: 'Vínculo entre paisagem, comunidade e identidade cotidiana.',
    synonyms: ['paisagem', 'raizes', 'lugar', 'cerrado', 'litoral'],
    parentId: null,
  },
  {
    id: 'tem-silencio-intergeracional',
    groupId: 'tematicas',
    name: 'Silêncio intergeracional',
    code: 'TEM-068',
    description: 'Coisas não ditas entre gerações que moldam escolhas presentes.',
    synonyms: ['nao dito', 'silencio familiar'],
    parentId: 'tem-memoria-familiar',
    experimental: true,
    spoilerNote:
      'No terço final do livro, fica claro que o silêncio era uma tentativa de proteger a sobrinha.',
  },

  // ALERTAS DE CONTEÚDO (Luto existe aqui como ALE-012, totalmente independente de TEM-024!)
  {
    id: 'ale-perdas',
    groupId: 'alertas',
    name: 'Perdas e saúde',
    code: 'ALE-001',
    description: 'Avisos sobre enfermidades, partidas ou processos de despedida.',
    synonyms: ['doenca', 'falecimento', 'hospital'],
    parentId: null,
    sensitiveDetail: true,
  },
  {
    id: 'ale-luto',
    groupId: 'alertas',
    name: 'Luto',
    code: 'ALE-012',
    description:
      'Cenas recorrentes de perda familiar, velório ou saudade intensa que podem sensibilizar.',
    synonyms: ['morte', 'falecimento', 'perda familiar', 'saudade intensa', 'funeral'],
    parentId: 'ale-perdas',
    sensitiveDetail: true,
    spoilerNote:
      'A morte do avô ocorre antes do início da narrativa, mas há cartas sobre os últimos dias.',
  },
  {
    id: 'ale-doenca-cronica',
    groupId: 'alertas',
    name: 'Doença prolongada',
    code: 'ALE-015',
    description: 'Menções a cuidado contínuo ou declínio físico de personagem secundária.',
    synonyms: ['enfermidade', 'cuidados paliativos', 'saude fragil'],
    parentId: 'ale-perdas',
    sensitiveDetail: true,
  },
  {
    id: 'ale-relacoes',
    groupId: 'alertas',
    name: 'Conflitos familiares',
    code: 'ALE-020',
    description: 'Discussões, rupturas ou distanciamento prolongado entre parentes.',
    synonyms: ['briga familiar', 'afastamento', 'tensao'],
    parentId: null,
    sensitiveDetail: true,
  },
  {
    id: 'ale-ruptura',
    groupId: 'alertas',
    name: 'Ruptura ou abandono',
    code: 'ALE-023',
    description: 'Relato de partida repentina sem explicação imediata à família.',
    synonyms: ['abandono', 'partida sem aviso', 'sumico'],
    parentId: 'ale-relacoes',
    sensitiveDetail: true,
  },
  {
    id: 'ale-angustia-ambiental',
    groupId: 'alertas',
    name: 'Claustrofobia e isolamento severo',
    code: 'ALE-034',
    description: 'Passagens de confinamento ou tempestades intensas em local isolado.',
    synonyms: ['isolamento', 'tempestade', 'aperto'],
    parentId: null,
    sensitiveDetail: true,
    experimental: true,
  },
];

export function createEmptyArcoSelections(): ArcoSelectionsMap {
  return {
    generos: [],
    representacao: [],
    tropes: [],
    atmosfera: [],
    tematicas: [],
    alertas: [],
  };
}

const WORK_ARCO_SEEDS: Record<string, WorkArcoSeed> = {
  'prev-work-mares': {
    selections: {
      generos: ['gen-romance', 'gen-drama-familiar', 'gen-arquivo-afetivo'],
      representacao: ['rep-idosos', 'rep-comunidade-costeira', 'rep-mulheres-ciencia'],
      tropes: ['trp-retorno', 'trp-documentos', 'trp-segredo-familia'],
      atmosfera: ['atm-contemplativa', 'atm-maritima', 'atm-melancolica', 'atm-sensorial'],
      tematicas: ['tem-memoria-familiar', 'tem-luto', 'tem-tempo', 'tem-silencio-intergeracional'],
      alertas: ['ale-luto', 'ale-ruptura'],
    },
    personalTags: ['Favorito do ano', 'Relendo em 2026', 'Dias chuvosos'],
  },
  'prev-work-planalto': {
    selections: {
      generos: ['gen-contos'],
      representacao: ['rep-geracoes', 'rep-territorios'],
      tropes: ['trp-documentos'],
      atmosfera: ['atm-intimista', 'atm-melancolica'],
      tematicas: ['tem-memoria-familiar', 'tem-territorio'],
      alertas: ['ale-relacoes'],
    },
    personalTags: ['Para ler aos poucos', 'Edição comemorativa'],
  },
  'prev-work-observatorio': {
    selections: {
      generos: ['gen-fc', 'gen-misterio'],
      representacao: ['rep-mulheres-ciencia'],
      tropes: ['trp-isolamento'],
      atmosfera: ['atm-misteriosa', 'atm-contemplativa'],
      tematicas: ['tem-ciencia-etica', 'tem-tempo'],
      alertas: ['ale-angustia-ambiental'],
    },
    personalTags: ['Série em andamento', 'Mapas incríveis'],
  },
  'prev-work-relojoeiro': {
    selections: {
      generos: ['gen-misterio', 'gen-historico'],
      representacao: ['rep-geracoes'],
      tropes: ['trp-oficio', 'trp-documentos'],
      atmosfera: ['atm-misteriosa', 'atm-melancolica'],
      tematicas: ['tem-tempo', 'tem-memoria'],
      alertas: [],
    },
    personalTags: ['Retomar em janeiro'],
  },
  'prev-work-subsolo': {
    selections: {
      generos: ['gen-romance'],
      representacao: [],
      tropes: ['trp-narrador-nao-confiavel'],
      atmosfera: ['atm-melancolica'],
      tematicas: ['tem-memoria'],
      alertas: ['ale-relacoes'],
    },
    personalTags: ['Clássico russo', 'Edição bilíngue'],
  },
  'prev-work-petersburgo': {
    selections: {
      generos: ['gen-contos'],
      representacao: [],
      tropes: [],
      atmosfera: ['atm-misteriosa'],
      tematicas: ['tem-territorio'],
      alertas: [],
    },
    personalTags: ['Reler O Capote'],
  },
  'prev-work-oficina': {
    selections: createEmptyArcoSelections(),
    personalTags: [],
  },
};

export function createInitialWorkArcoState(
  item: PreviewCatalogItem
): WorkArcoSessionState {
  const seed = WORK_ARCO_SEEDS[item.workId];
  if (seed) {
    return {
      selections: {
        generos: [...seed.selections.generos],
        representacao: [...seed.selections.representacao],
        tropes: [...seed.selections.tropes],
        atmosfera: [...seed.selections.atmosfera],
        tematicas: [...seed.selections.tematicas],
        alertas: [...seed.selections.alertas],
      },
      personalTags: [...seed.personalTags],
      suggestions: [],
      revealedAlertDetails: false,
      revealedSpoilerTermIds: [],
      selectedEditionId: null,
    };
  }

  const autoGeneros: string[] = [];
  const genreNorm = normalizeSearchText(item.genre);
  if (genreNorm.includes('romance')) autoGeneros.push('gen-romance');
  else if (genreNorm.includes('conto')) autoGeneros.push('gen-contos');
  else if (genreNorm.includes('ficcao cientifica')) autoGeneros.push('gen-fc');
  else if (genreNorm.includes('misterio')) autoGeneros.push('gen-misterio');
  else if (genreNorm.includes('poesia')) autoGeneros.push('gen-poesia');
  else if (genreNorm.includes('ensaio') || genreNorm.includes('nao ficcao')) {
    autoGeneros.push('gen-nao-ficcao');
  }

  return {
    selections: {
      generos: autoGeneros,
      representacao: [],
      tropes: [],
      atmosfera: [],
      tematicas: [],
      alertas: [],
    },
    personalTags: [],
    suggestions: [],
    revealedAlertDetails: false,
    revealedSpoilerTermIds: [],
    selectedEditionId: null,
  };
}

export function getEditionLanguageLabel(item: PreviewCatalogItem): string {
  if (item.editionLabel.toLowerCase().includes('bilíngue')) {
    return 'Bilíngue (Russo e Português)';
  }
  if (item.editionLabel.toLowerCase().includes('portuguesa')) {
    return 'Português (Portugal)';
  }
  if (item.workId === 'prev-work-mares' && item.copyCode === 'EX-007') {
    return 'Português (Brasil) · edição revisada';
  }
  if (item.workId === 'prev-work-planalto' && item.copyCode === 'EX-014') {
    return 'Português (Brasil) · com posfácio ampliado';
  }
  return 'Português (Brasil)';
}

export function getArcoTermsForGroup(
  groupId: ArcoGroupId,
  customSuggestions: ArcoTermSuggestion[] = []
): ArcoTermNode[] {
  const base = ARCO_TERMS.filter((t) => t.groupId === groupId);
  const extras: ArcoTermNode[] = customSuggestions
    .filter((s) => s.groupId === groupId)
    .map((s) => ({
      id: s.id,
      groupId: s.groupId,
      name: s.name,
      code: 'SUG',
      description: s.description || 'Sugestão registrada apenas nesta prévia em memória.',
      synonyms: s.synonyms,
      parentId: s.parentId,
      experimental: true,
    }));
  return [...base, ...extras];
}

export function toggleArcoTermSelection(
  selections: ArcoSelectionsMap,
  groupId: ArcoGroupId,
  termId: string
): ArcoSelectionsMap {
  const current = selections[groupId] ?? [];
  const exists = current.includes(termId);
  const nextGroupList = exists
    ? current.filter((id) => id !== termId)
    : [...current, termId];
  return {
    ...selections,
    [groupId]: nextGroupList,
  };
}

export function removeArcoTermSelection(
  selections: ArcoSelectionsMap,
  groupId: ArcoGroupId,
  termId: string
): ArcoSelectionsMap {
  const current = selections[groupId] ?? [];
  if (!current.includes(termId)) return selections;
  return {
    ...selections,
    [groupId]: current.filter((id) => id !== termId),
  };
}

export function getVisibleArcoTreeRows(
  terms: ArcoTermNode[],
  query: string,
  expandedParentIds: string[]
): FilteredArcoBranch[] {
  const byId = new Map<string, ArcoTermNode>();
  const childrenByParent = new Map<string | null, ArcoTermNode[]>();

  for (const term of terms) {
    byId.set(term.id, term);
    const parentKey = term.parentId && terms.some((t) => t.id === term.parentId) ? term.parentId : null;
    const list = childrenByParent.get(parentKey) ?? [];
    list.push(term);
    childrenByParent.set(parentKey, list);
  }

  const normalizedQuery = normalizeSearchText(query);

  if (normalizedQuery) {
    const matchedIds = new Set<string>();
    const contextParentIds = new Set<string>();

    for (const term of terms) {
      const haystack = normalizeSearchText(
        [term.name, term.code, ...term.synonyms].join(' ')
      );
      if (haystack.includes(normalizedQuery)) {
        matchedIds.add(term.id);
        let cursor = term.parentId;
        while (cursor) {
          contextParentIds.add(cursor);
          cursor = byId.get(cursor)?.parentId ?? null;
        }
      }
    }

    const rows: FilteredArcoBranch[] = [];
    const visit = (parentId: string | null, depth: number) => {
      const list = childrenByParent.get(parentId) ?? [];
      for (const term of list) {
        const isMatch = matchedIds.has(term.id);
        const isContext = !isMatch && contextParentIds.has(term.id);
        if (isMatch || isContext) {
          rows.push({
            term,
            depth,
            isContextParent: isContext,
          });
          visit(term.id, depth + 1);
        }
      }
    };
    visit(null, 0);
    return rows;
  }

  const rows: FilteredArcoBranch[] = [];
  const visit = (parentId: string | null, depth: number) => {
    const list = childrenByParent.get(parentId) ?? [];
    for (const term of list) {
      rows.push({ term, depth, isContextParent: false });
      const hasChildren = (childrenByParent.get(term.id)?.length ?? 0) > 0;
      if (hasChildren && expandedParentIds.includes(term.id)) {
        visit(term.id, depth + 1);
      }
    }
  };
  visit(null, 0);
  return rows;
}

export function getChildCountMap(terms: ArcoTermNode[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const term of terms) {
    if (term.parentId) {
      counts.set(term.parentId, (counts.get(term.parentId) ?? 0) + 1);
    }
  }
  return counts;
}

export function addPersonalTag(tags: string[], rawTag: string): string[] {
  const clean = rawTag.trim();
  if (!clean) return tags;
  const norm = normalizeSearchText(clean);
  if (tags.some((t) => normalizeSearchText(t) === norm)) return tags;
  return [...tags, clean];
}

export function removePersonalTag(tags: string[], tagToRemove: string): string[] {
  return tags.filter((t) => t !== tagToRemove);
}

export function createArcoSuggestion(
  groupId: ArcoGroupId,
  input: {
    name: string;
    description: string;
    synonymsText: string;
    parentId: string | null;
  },
  existingCount: number
): ArcoTermSuggestion | null {
  const cleanName = input.name.trim();
  if (!cleanName) return null;

  const synonyms = input.synonymsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    id: `sug-${groupId}-${existingCount + 1}`,
    groupId,
    name: cleanName,
    description: input.description.trim(),
    synonyms,
    parentId: input.parentId || null,
    createdAtLabel: 'agora na prévia',
  };
}

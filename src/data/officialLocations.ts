export type OfficialLocationType = 'estante' | 'prateleira';

export interface OfficialLocationEntry {
  tipo: OfficialLocationType;
  estante: string;
  prateleira: string | null;
  temaImpresso: string;
}

export interface OfficialLocationsRegistry {
  versao: number;
  simbologia: 'CODE_128';
  totalEstantes: number;
  totalPrateleiras: number;
  porCodigo: Record<string, OfficialLocationEntry>;
}

export interface OfficialShelfConfig {
  code: string; // Ex.: "P01"
  fullCode: string; // Ex.: "E01-P01"
  number: number; // Ex.: 1
  temaImpresso: string;
  defaultCapacity: number;
}

export interface OfficialBookcaseConfig {
  id: string; // Ex.: "est-1"
  code: string; // Ex.: "E01"
  name: string; // Tema inicial (alterável sem mudar o código físico)
  room: string;
  shelfCount: number;
  shelves: OfficialShelfConfig[];
}

/**
 * Referência oficial dos 81 códigos CODE_128 das etiquetas físicas do Acervo
 * (10 estantes + 71 prateleiras), espelhando exatamente:
 * public/assets/aistudio/Acervo-81-enderecos_c43cf059.json
 *
 * Os códigos físicos são permanentes e independentes da classificação temática.
 */
export const OFFICIAL_LOCATIONS_REGISTRY: OfficialLocationsRegistry = {
  versao: 1,
  simbologia: 'CODE_128',
  totalEstantes: 10,
  totalPrateleiras: 71,
  porCodigo: {
    E01: { tipo: 'estante', estante: 'E01', prateleira: null, temaImpresso: 'Ficção científica e distopia' },
    'E01-P01': { tipo: 'prateleira', estante: 'E01', prateleira: 'P01', temaImpresso: 'Ficção científica e distopia' },
    'E01-P02': { tipo: 'prateleira', estante: 'E01', prateleira: 'P02', temaImpresso: 'Ficção científica e distopia' },
    'E01-P03': { tipo: 'prateleira', estante: 'E01', prateleira: 'P03', temaImpresso: 'Ficção científica e distopia' },
    'E01-P04': { tipo: 'prateleira', estante: 'E01', prateleira: 'P04', temaImpresso: 'Ficção científica e distopia' },
    'E01-P05': { tipo: 'prateleira', estante: 'E01', prateleira: 'P05', temaImpresso: 'Ficção científica e distopia' },
    'E01-P06': { tipo: 'prateleira', estante: 'E01', prateleira: 'P06', temaImpresso: 'Ficção científica e distopia' },
    'E01-P07': { tipo: 'prateleira', estante: 'E01', prateleira: 'P07', temaImpresso: 'Ficção científica e distopia' },
    'E01-P08': { tipo: 'prateleira', estante: 'E01', prateleira: 'P08', temaImpresso: 'Ficção científica e distopia' },

    E02: { tipo: 'estante', estante: 'E02', prateleira: null, temaImpresso: 'Espadas, fantasia medieval e histórica' },
    'E02-P01': { tipo: 'prateleira', estante: 'E02', prateleira: 'P01', temaImpresso: 'Espadas, fantasia medieval e histórica' },
    'E02-P02': { tipo: 'prateleira', estante: 'E02', prateleira: 'P02', temaImpresso: 'Espadas, fantasia medieval e histórica' },
    'E02-P03': { tipo: 'prateleira', estante: 'E02', prateleira: 'P03', temaImpresso: 'Espadas, fantasia medieval e histórica' },
    'E02-P04': { tipo: 'prateleira', estante: 'E02', prateleira: 'P04', temaImpresso: 'Espadas, fantasia medieval e histórica' },
    'E02-P05': { tipo: 'prateleira', estante: 'E02', prateleira: 'P05', temaImpresso: 'Espadas, fantasia medieval e histórica' },
    'E02-P06': { tipo: 'prateleira', estante: 'E02', prateleira: 'P06', temaImpresso: 'Espadas, fantasia medieval e histórica' },
    'E02-P07': { tipo: 'prateleira', estante: 'E02', prateleira: 'P07', temaImpresso: 'Espadas, fantasia medieval e histórica' },
    'E02-P08': { tipo: 'prateleira', estante: 'E02', prateleira: 'P08', temaImpresso: 'Espadas, fantasia medieval e histórica' },

    E03: { tipo: 'estante', estante: 'E03', prateleira: null, temaImpresso: 'Romantasia' },
    'E03-P01': { tipo: 'prateleira', estante: 'E03', prateleira: 'P01', temaImpresso: 'Romantasia' },
    'E03-P02': { tipo: 'prateleira', estante: 'E03', prateleira: 'P02', temaImpresso: 'Romantasia' },
    'E03-P03': { tipo: 'prateleira', estante: 'E03', prateleira: 'P03', temaImpresso: 'Romantasia' },
    'E03-P04': { tipo: 'prateleira', estante: 'E03', prateleira: 'P04', temaImpresso: 'Romantasia' },
    'E03-P05': { tipo: 'prateleira', estante: 'E03', prateleira: 'P05', temaImpresso: 'Romantasia' },
    'E03-P06': { tipo: 'prateleira', estante: 'E03', prateleira: 'P06', temaImpresso: 'Romantasia' },
    'E03-P07': { tipo: 'prateleira', estante: 'E03', prateleira: 'P07', temaImpresso: 'Romantasia' },
    'E03-P08': { tipo: 'prateleira', estante: 'E03', prateleira: 'P08', temaImpresso: 'Romantasia' },

    E04: { tipo: 'estante', estante: 'E04', prateleira: null, temaImpresso: 'Vampiros e dark academia' },
    'E04-P01': { tipo: 'prateleira', estante: 'E04', prateleira: 'P01', temaImpresso: 'Vampiros e dark academia' },
    'E04-P02': { tipo: 'prateleira', estante: 'E04', prateleira: 'P02', temaImpresso: 'Vampiros e dark academia' },
    'E04-P03': { tipo: 'prateleira', estante: 'E04', prateleira: 'P03', temaImpresso: 'Vampiros e dark academia' },
    'E04-P04': { tipo: 'prateleira', estante: 'E04', prateleira: 'P04', temaImpresso: 'Vampiros e dark academia' },
    'E04-P05': { tipo: 'prateleira', estante: 'E04', prateleira: 'P05', temaImpresso: 'Vampiros e dark academia' },
    'E04-P06': { tipo: 'prateleira', estante: 'E04', prateleira: 'P06', temaImpresso: 'Vampiros e dark academia' },
    'E04-P07': { tipo: 'prateleira', estante: 'E04', prateleira: 'P07', temaImpresso: 'Vampiros e dark academia' },
    'E04-P08': { tipo: 'prateleira', estante: 'E04', prateleira: 'P08', temaImpresso: 'Vampiros e dark academia' },

    E05: { tipo: 'estante', estante: 'E05', prateleira: null, temaImpresso: 'Romances' },
    'E05-P01': { tipo: 'prateleira', estante: 'E05', prateleira: 'P01', temaImpresso: 'Romances' },
    'E05-P02': { tipo: 'prateleira', estante: 'E05', prateleira: 'P02', temaImpresso: 'Romances' },
    'E05-P03': { tipo: 'prateleira', estante: 'E05', prateleira: 'P03', temaImpresso: 'Romances' },
    'E05-P04': { tipo: 'prateleira', estante: 'E05', prateleira: 'P04', temaImpresso: 'Romances' },
    'E05-P05': { tipo: 'prateleira', estante: 'E05', prateleira: 'P05', temaImpresso: 'Romances' },
    'E05-P06': { tipo: 'prateleira', estante: 'E05', prateleira: 'P06', temaImpresso: 'Romances' },
    'E05-P07': { tipo: 'prateleira', estante: 'E05', prateleira: 'P07', temaImpresso: 'Romances' },
    'E05-P08': { tipo: 'prateleira', estante: 'E05', prateleira: 'P08', temaImpresso: 'Romances' },

    E06: { tipo: 'estante', estante: 'E06', prateleira: null, temaImpresso: 'Terror, suspense e mistério' },
    'E06-P01': { tipo: 'prateleira', estante: 'E06', prateleira: 'P01', temaImpresso: 'Terror, suspense e mistério' },
    'E06-P02': { tipo: 'prateleira', estante: 'E06', prateleira: 'P02', temaImpresso: 'Terror, suspense e mistério' },
    'E06-P03': { tipo: 'prateleira', estante: 'E06', prateleira: 'P03', temaImpresso: 'Terror, suspense e mistério' },
    'E06-P04': { tipo: 'prateleira', estante: 'E06', prateleira: 'P04', temaImpresso: 'Terror, suspense e mistério' },
    'E06-P05': { tipo: 'prateleira', estante: 'E06', prateleira: 'P05', temaImpresso: 'Terror, suspense e mistério' },
    'E06-P06': { tipo: 'prateleira', estante: 'E06', prateleira: 'P06', temaImpresso: 'Terror, suspense e mistério' },
    'E06-P07': { tipo: 'prateleira', estante: 'E06', prateleira: 'P07', temaImpresso: 'Terror, suspense e mistério' },
    'E06-P08': { tipo: 'prateleira', estante: 'E06', prateleira: 'P08', temaImpresso: 'Terror, suspense e mistério' },

    E07: { tipo: 'estante', estante: 'E07', prateleira: null, temaImpresso: 'Clássicos e biografias' },
    'E07-P01': { tipo: 'prateleira', estante: 'E07', prateleira: 'P01', temaImpresso: 'Clássicos e biografias' },
    'E07-P02': { tipo: 'prateleira', estante: 'E07', prateleira: 'P02', temaImpresso: 'Clássicos e biografias' },
    'E07-P03': { tipo: 'prateleira', estante: 'E07', prateleira: 'P03', temaImpresso: 'Clássicos e biografias' },
    'E07-P04': { tipo: 'prateleira', estante: 'E07', prateleira: 'P04', temaImpresso: 'Clássicos e biografias' },
    'E07-P05': { tipo: 'prateleira', estante: 'E07', prateleira: 'P05', temaImpresso: 'Clássicos e biografias' },

    E08: { tipo: 'estante', estante: 'E08', prateleira: null, temaImpresso: 'Clássicos e biografias' },
    'E08-P01': { tipo: 'prateleira', estante: 'E08', prateleira: 'P01', temaImpresso: 'Clássicos e biografias' },
    'E08-P02': { tipo: 'prateleira', estante: 'E08', prateleira: 'P02', temaImpresso: 'Clássicos e biografias' },
    'E08-P03': { tipo: 'prateleira', estante: 'E08', prateleira: 'P03', temaImpresso: 'Clássicos e biografias' },
    'E08-P04': { tipo: 'prateleira', estante: 'E08', prateleira: 'P04', temaImpresso: 'Clássicos e biografias' },
    'E08-P05': { tipo: 'prateleira', estante: 'E08', prateleira: 'P05', temaImpresso: 'Clássicos e biografias' },

    E09: { tipo: 'estante', estante: 'E09', prateleira: null, temaImpresso: 'Clássicos e biografias' },
    'E09-P01': { tipo: 'prateleira', estante: 'E09', prateleira: 'P01', temaImpresso: 'Clássicos e biografias' },
    'E09-P02': { tipo: 'prateleira', estante: 'E09', prateleira: 'P02', temaImpresso: 'Clássicos e biografias' },
    'E09-P03': { tipo: 'prateleira', estante: 'E09', prateleira: 'P03', temaImpresso: 'Clássicos e biografias' },
    'E09-P04': { tipo: 'prateleira', estante: 'E09', prateleira: 'P04', temaImpresso: 'Clássicos e biografias' },
    'E09-P05': { tipo: 'prateleira', estante: 'E09', prateleira: 'P05', temaImpresso: 'Clássicos e biografias' },

    E10: { tipo: 'estante', estante: 'E10', prateleira: null, temaImpresso: 'Gibis e livros pra pensar' },
    'E10-P01': { tipo: 'prateleira', estante: 'E10', prateleira: 'P01', temaImpresso: 'Gibis da Turma da Mônica' },
    'E10-P02': { tipo: 'prateleira', estante: 'E10', prateleira: 'P02', temaImpresso: 'Livros pra pensar' },
    'E10-P03': { tipo: 'prateleira', estante: 'E10', prateleira: 'P03', temaImpresso: 'Livros pra pensar' },
    'E10-P04': { tipo: 'prateleira', estante: 'E10', prateleira: 'P04', temaImpresso: 'Livros pra pensar' },
    'E10-P05': { tipo: 'prateleira', estante: 'E10', prateleira: 'P05', temaImpresso: 'Livros pra pensar' },
    'E10-P06': { tipo: 'prateleira', estante: 'E10', prateleira: 'P06', temaImpresso: 'Livros pra pensar' },
    'E10-P07': { tipo: 'prateleira', estante: 'E10', prateleira: 'P07', temaImpresso: 'Livros pra pensar' },
    'E10-P08': { tipo: 'prateleira', estante: 'E10', prateleira: 'P08', temaImpresso: 'Livros pra pensar' },
  },
};

const BOOKCASE_ROOMS: Record<string, string> = {
  E01: 'Sala de leitura',
  E02: 'Sala de leitura',
  E03: 'Sala de leitura',
  E04: 'Escritório',
  E05: 'Escritório',
  E06: 'Escritório',
  E07: 'Corredor',
  E08: 'Corredor',
  E09: 'Corredor',
  E10: 'Estúdio',
};

const DEFAULT_CAPACITIES: Record<string, number> = {
  E01: 16,
  E02: 16,
  E03: 15,
  E04: 15,
  E05: 16,
  E06: 16,
  E07: 18,
  E08: 18,
  E09: 18,
  E10: 14,
};

export const OFFICIAL_BOOKCASES_CONFIG: OfficialBookcaseConfig[] = Object.entries(
  OFFICIAL_LOCATIONS_REGISTRY.porCodigo
)
  .filter(([, entry]) => entry.tipo === 'estante')
  .map(([bookcaseCode, bookcaseEntry]) => {
    const num = Number.parseInt(bookcaseCode.replace(/^E/, ''), 10);
    const shelves: OfficialShelfConfig[] = Object.entries(
      OFFICIAL_LOCATIONS_REGISTRY.porCodigo
    )
      .filter(([, entry]) => entry.tipo === 'prateleira' && entry.estante === bookcaseCode)
      .map(([fullCode, shelfEntry]) => {
        const shelfNumber = Number.parseInt(
          (shelfEntry.prateleira ?? 'P0').replace(/^P/, ''),
          10
        );
        return {
          code: shelfEntry.prateleira ?? `P${String(shelfNumber).padStart(2, '0')}`,
          fullCode,
          number: shelfNumber,
          temaImpresso: shelfEntry.temaImpresso,
          defaultCapacity: DEFAULT_CAPACITIES[bookcaseCode] ?? 16,
        };
      })
      .sort((a, b) => a.number - b.number);

    return {
      id: `est-${num}`,
      code: bookcaseCode,
      name: bookcaseEntry.temaImpresso,
      room: BOOKCASE_ROOMS[bookcaseCode] ?? 'Acervo',
      shelfCount: shelves.length,
      shelves,
    };
  })
  .sort((a, b) => a.code.localeCompare(b.code, 'en'));

export const OFFICIAL_LOCATION_CODES: string[] = Object.keys(
  OFFICIAL_LOCATIONS_REGISTRY.porCodigo
);

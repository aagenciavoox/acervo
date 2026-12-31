import { Bookcase } from '../types/library';
import {
  OFFICIAL_LOCATIONS_REGISTRY,
  OfficialLocationEntry,
} from '../data/officialLocations';
import {
  NonBookBarcodeKind,
  detectNonBookProductBarcode,
  isStrictIsbn10,
  isStrictIsbn13,
  isbn10To13,
  isbn13To10,
  isBrazilianIsbn,
} from './bibliographic/isbn';

export type ScanClassification =
  | {
      kind: 'estante';
      raw: string;
      code: string; // Ex.: "E01"
      bookcaseCode: string; // Ex.: "E01"
      temaImpresso: string;
      entry: OfficialLocationEntry;
    }
  | {
      kind: 'prateleira';
      raw: string;
      code: string; // Ex.: "E01-P01"
      bookcaseCode: string; // Ex.: "E01"
      shelfCode: string; // Ex.: "P01"
      shelfNumber: number; // Ex.: 1
      temaImpresso: string;
      entry: OfficialLocationEntry;
    }
  | {
      kind: 'endereco_invalido';
      raw: string;
      normalizedCode: string;
      reason: string;
    }
  | {
      kind: 'ean_nao_bibliografico';
      raw: string;
      code: string;
      barcodeKind: NonBookBarcodeKind;
      checksumValid: boolean;
      reason: string;
    }
  | {
      kind: 'isbn';
      raw: string;
      isbn: string; // Preservando zeros à esquerda
      isbn13: string | null;
      isbn10: string | null;
      format: 'isbn13' | 'isbn10';
      checksumValid: boolean;
      isBrazilian: boolean;
    }
  | {
      kind: 'invalido';
      raw: string;
      normalizedCode: string;
      reason: string;
    };

/**
 * Preserva caracteres alfanuméricos, hífens e zeros à esquerda para etiquetas CODE_128.
 * Remove apenas espaços nas pontas e quebras de linha enviadas pelo leitor USB.
 */
export function sanitizeRawScan(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, '').trim();
}

/**
 * Normaliza uma possível etiqueta de localização preservando zeros à esquerda e hífen.
 * Apenas converte para maiúsculas e remove espaços internos em torno do hífen.
 */
export function normalizeLocationCode(raw: string): string {
  return sanitizeRawScan(raw)
    .toUpperCase()
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, '');
}

/**
 * Normaliza um ISBN preservando zeros à esquerda (remove apenas espaços e hífens).
 */
export function normalizeIsbnPreservingZeros(raw: string): string {
  return sanitizeRawScan(raw)
    .replace(/[\s-]+/g, '')
    .toUpperCase();
}

/**
 * Detecta se uma string tem aparência de etiqueta de endereço físico (E01, E01-P01, E99-P12, etc.),
 * impedindo que seja tratada como ISBN ou cadastrada como livro mesmo se for inválida.
 */
export function looksLikeLocationLabel(raw: string): boolean {
  const candidate = normalizeLocationCode(raw);
  if (!candidate) return false;
  return (
    /^E\d{1,3}$/.test(candidate) ||
    /^E\d{1,3}-P\d{1,3}$/.test(candidate) ||
    /^E\d{1,3}P\d{1,3}$/.test(candidate) ||
    /^E\d{1,3}-/.test(candidate)
  );
}

/**
 * Valida dígito verificador EAN-13 / ISBN-13 (módulo 10).
 */
export function isValidIsbn13Checksum(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = code.charCodeAt(i) - 48;
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === code.charCodeAt(12) - 48;
}

/**
 * Valida dígito verificador ISBN-10 (módulo 11, aceita X no final).
 */
export function isValidIsbn10Checksum(code: string): boolean {
  if (!/^\d{9}[\dX]$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = code[i];
    const value = i === 9 && ch === 'X' ? 10 : code.charCodeAt(i) - 48;
    sum += value * (10 - i);
  }
  return sum % 11 === 0;
}

/**
 * Classificação inteligente prioritária:
 * 1. Verifica etiquetas oficiais de localização (81 códigos CODE_128 exatos).
 * 2. Rejeita códigos que parecem etiquetas mas não existem no JSON oficial.
 * 3. Só então valida formato de ISBN-13 ou ISBN-10 (preservando zeros à esquerda).
 * Nunca retorna 'isbn' para uma etiqueta de localização.
 */
export function classifyScanInput(raw: string): ScanClassification {
  const sanitized = sanitizeRawScan(raw);
  if (!sanitized) {
    return {
      kind: 'invalido',
      raw,
      normalizedCode: '',
      reason: 'Código vazio.',
    };
  }

  // Prioridade 1: reconhecimento exato dos 81 códigos CODE_128 preservando zeros à esquerda e hífen
  const locationCandidate = normalizeLocationCode(sanitized);
  const officialEntry = OFFICIAL_LOCATIONS_REGISTRY.porCodigo[locationCandidate];

  if (officialEntry) {
    if (officialEntry.tipo === 'estante') {
      return {
        kind: 'estante',
        raw,
        code: locationCandidate,
        bookcaseCode: officialEntry.estante,
        temaImpresso: officialEntry.temaImpresso,
        entry: officialEntry,
      };
    }

    const shelfCode = officialEntry.prateleira ?? '';
    const shelfNumber = Number.parseInt(shelfCode.replace(/^P/, ''), 10);
    return {
      kind: 'prateleira',
      raw,
      code: locationCandidate,
      bookcaseCode: officialEntry.estante,
      shelfCode,
      shelfNumber,
      temaImpresso: officialEntry.temaImpresso,
      entry: officialEntry,
    };
  }

  // Prioridade 2: parece etiqueta física, mas não existe nos 81 códigos oficiais
  if (looksLikeLocationLabel(sanitized)) {
    const compactShelfHint = /^E\d{1,3}P\d{1,3}$/.test(locationCandidate)
      ? 'Use o formato com hífen e zeros à esquerda (ex.: E01-P01).'
      : /^E\d{1,3}$/.test(locationCandidate)
        ? `Estante "${locationCandidate}" não existe no cadastro oficial (válidas: E01 a E10).`
        : `Endereço "${locationCandidate}" não existe no arquivo oficial de 81 etiquetas.`;
    return {
      kind: 'endereco_invalido',
      raw,
      normalizedCode: locationCandidate,
      reason: compactShelfHint,
    };
  }

  // Prioridade 3: reconhecer EAN/UPC de produtos não bibliográficos (789..., 977..., 00..., UPC-A, EAN-8) ANTES de consultar livros
  const nonBook = detectNonBookProductBarcode(sanitized);
  if (nonBook) {
    return {
      kind: 'ean_nao_bibliografico',
      raw,
      code: nonBook.code,
      barcodeKind: nonBook.barcodeKind,
      checksumValid: nonBook.checksumValid,
      reason: nonBook.reason,
    };
  }

  // Prioridade 4: validação estrita de ISBN-13 (978/979) e ISBN-10 pelo dígito verificador
  const isbnCandidate = normalizeIsbnPreservingZeros(sanitized);

  if (/^(978|979)\d{10}$/.test(isbnCandidate)) {
    const checksumValid = isStrictIsbn13(isbnCandidate);
    return {
      kind: 'isbn',
      raw,
      isbn: isbnCandidate,
      isbn13: isbnCandidate,
      isbn10: checksumValid ? isbn13To10(isbnCandidate) : null,
      format: 'isbn13',
      checksumValid,
      isBrazilian: isBrazilianIsbn(isbnCandidate),
    };
  }

  if (/^\d{9}[\dX]$/.test(isbnCandidate)) {
    const checksumValid = isStrictIsbn10(isbnCandidate);
    const isbn13 = checksumValid ? isbn10To13(isbnCandidate) : null;
    return {
      kind: 'isbn',
      raw,
      isbn: isbnCandidate,
      isbn13,
      isbn10: isbnCandidate,
      format: 'isbn10',
      checksumValid,
      isBrazilian: isBrazilianIsbn(isbn13 ?? isbnCandidate),
    };
  }

  return {
    kind: 'invalido',
    raw,
    normalizedCode: locationCandidate,
    reason: `Código não reconhecido como etiqueta oficial (E01 / E01-P01), EAN comercial nem ISBN válido (${isbnCandidate.length} caractere${isbnCandidate.length === 1 ? '' : 's'}).`,
  };
}

/**
 * Localiza o ID real de estante e prateleira a partir de um código físico CODE_128,
 * independentemente do tema configurado atualmente pelo usuário.
 */
export function resolveBookcaseAndShelfIds(
  bookcases: Bookcase[],
  bookcaseCode: string,
  shelfNumber: number | null
): { bookcaseId: string | null; shelfId: string | null } {
  const bc = bookcases.find((item) => item.code.toUpperCase() === bookcaseCode.toUpperCase());
  if (!bc) return { bookcaseId: null, shelfId: null };
  if (shelfNumber == null) return { bookcaseId: bc.id, shelfId: null };
  const sh = bc.shelves.find((item) => item.number === shelfNumber);
  return { bookcaseId: bc.id, shelfId: sh?.id ?? null };
}

/**
 * Calcula o tema exibido atualmente para um endereço físico (prioriza o nome editável
 * da estante no catálogo real; caso não exista, usa o tema impresso da etiqueta).
 */
export function getOfficialShelfPrintedTheme(
  bookcaseCode: string,
  shelfNumber: number | null
): string {
  const code =
    shelfNumber == null
      ? bookcaseCode.toUpperCase()
      : `${bookcaseCode.toUpperCase()}-P${String(shelfNumber).padStart(2, '0')}`;
  return (
    OFFICIAL_LOCATIONS_REGISTRY.porCodigo[code]?.temaImpresso ??
    OFFICIAL_LOCATIONS_REGISTRY.porCodigo[bookcaseCode.toUpperCase()]?.temaImpresso ??
    'Acervo'
  );
}

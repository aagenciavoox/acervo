/**
 * ISBN-10, ISBN-13, and non-bibliographic EAN/UPC barcode validation and conversion utilities.
 * Note: a mathematically valid ISBN check digit guarantees structural validity only —
 * it does NOT guarantee the work is registered in any external bibliographic API.
 */

export interface NormalizedIsbnInfo {
  raw: string;
  normalized: string;
  format: 'isbn13' | 'isbn10';
  isbn13: string | null;
  isbn10: string | null;
  checksumValid: boolean;
  isBrazilian: boolean;
}

export type NonBookBarcodeKind = 'ean13_comercial' | 'issn_977' | 'ean8' | 'upc_a';

export interface NonBookBarcodeMatch {
  code: string;
  barcodeKind: NonBookBarcodeKind;
  checksumValid: boolean;
  reason: string;
}

export function normalizeIsbnClean(raw: string): string {
  return raw
    .replace(/^isbn[-:\s]*/i, '')
    .replace(/[\s-]+/g, '')
    .toUpperCase();
}

export function isValidEan13Checksum(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = code.charCodeAt(i) - 48;
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === code.charCodeAt(12) - 48;
}

export function isValidEan8Checksum(code: string): boolean {
  if (!/^\d{8}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    const digit = code.charCodeAt(i) - 48;
    sum += i % 2 === 0 ? digit * 3 : digit;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === code.charCodeAt(7) - 48;
}

export function isValidUpcAChecksum(code: string): boolean {
  if (!/^\d{12}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const digit = code.charCodeAt(i) - 48;
    sum += i % 2 === 0 ? digit * 3 : digit;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === code.charCodeAt(11) - 48;
}

/**
 * Validates ISBN-13 strictly: must be 13 digits, start with GS1 Bookland prefix 978 or 979,
 * and pass EAN-13 modulo-10 check digit validation.
 */
export function isStrictIsbn13(code: string): boolean {
  const clean = normalizeIsbnClean(code);
  if (!/^(978|979)\d{10}$/.test(clean)) return false;
  return isValidEan13Checksum(clean);
}

/**
 * Validates ISBN-10 modulo-11 check digit (accepts trailing X).
 */
export function isStrictIsbn10(code: string): boolean {
  const clean = normalizeIsbnClean(code);
  if (!/^\d{9}[\dX]$/.test(clean)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = clean[i];
    const value = i === 9 && ch === 'X' ? 10 : clean.charCodeAt(i) - 48;
    sum += value * (10 - i);
  }
  return sum % 11 === 0;
}

export function isbn10To13(rawIsbn10: string): string | null {
  const clean = normalizeIsbnClean(rawIsbn10);
  if (!isStrictIsbn10(clean)) return null;
  const body = `978${clean.slice(0, 9)}`;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = body.charCodeAt(i) - 48;
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return `${body}${check}`;
}

export function isbn13To10(rawIsbn13: string): string | null {
  const clean = normalizeIsbnClean(rawIsbn13);
  if (!clean.startsWith('978') || !isStrictIsbn13(clean)) return null;
  const body = clean.slice(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += (body.charCodeAt(i) - 48) * (10 - i);
  }
  const rem = 11 - (sum % 11);
  const check = rem === 10 ? 'X' : rem === 11 ? '0' : String(rem);
  return `${body}${check}`;
}

/**
 * Brazilian ISBN registration group prefixes:
 * - 978-85-... and 978-65-... (ISBN-13)
 * - 85-... and 65-... (ISBN-10)
 */
export function isBrazilianIsbn(raw: string): boolean {
  const clean = normalizeIsbnClean(raw);
  if (clean.length === 13) {
    return clean.startsWith('97885') || clean.startsWith('97865');
  }
  if (clean.length === 10) {
    return clean.startsWith('85') || clean.startsWith('65');
  }
  return false;
}

export function parseAndNormalizeIsbn(raw: string): NormalizedIsbnInfo | null {
  const clean = normalizeIsbnClean(raw);
  if (/^(978|979)\d{10}$/.test(clean)) {
    const checksumValid = isValidEan13Checksum(clean);
    return {
      raw,
      normalized: clean,
      format: 'isbn13',
      isbn13: clean,
      isbn10: checksumValid ? isbn13To10(clean) : null,
      checksumValid,
      isBrazilian: isBrazilianIsbn(clean),
    };
  }
  if (/^\d{9}[\dX]$/.test(clean)) {
    const checksumValid = isStrictIsbn10(clean);
    const isbn13 = checksumValid ? isbn10To13(clean) : null;
    return {
      raw,
      normalized: clean,
      format: 'isbn10',
      isbn13,
      isbn10: clean,
      checksumValid,
      isBrazilian: isBrazilianIsbn(isbn13 ?? clean),
    };
  }
  return null;
}

export function getEquivalentIsbnSet(raw: string): Set<string> {
  const set = new Set<string>();
  const info = parseAndNormalizeIsbn(raw);
  if (!info) {
    const clean = normalizeIsbnClean(raw);
    if (clean) set.add(clean);
    return set;
  }
  set.add(info.normalized);
  if (info.isbn13) set.add(info.isbn13);
  if (info.isbn10) set.add(info.isbn10);
  return set;
}

/**
 * Recognizes non-bibliographic product EAN/UPC barcodes BEFORE calling book APIs:
 * - 977... (ISSN periodicals / magazines)
 * - 789... / 790... (Brazilian GS1 retail products) and any other 13-digit EAN not starting with 978/979
 * - 12-digit UPC-A retail barcodes with valid check digit
 * - 8-digit EAN-8 retail barcodes with valid check digit
 */
export function detectNonBookProductBarcode(raw: string): NonBookBarcodeMatch | null {
  const clean = normalizeIsbnClean(raw);
  if (/^\d{13}$/.test(clean) && !clean.startsWith('978') && !clean.startsWith('979')) {
    const checksumValid = isValidEan13Checksum(clean);
    if (clean.startsWith('977')) {
      return {
        code: clean,
        barcodeKind: 'issn_977',
        checksumValid,
        reason:
          'Código ISSN/periódico (prefixo 977) — não é ISBN de livro. Ignorado antes da consulta bibliográfica.',
      };
    }
    const brHint =
      clean.startsWith('789') || clean.startsWith('790')
        ? 'EAN comercial brasileiro (789/790)'
        : 'EAN-13 comercial não bibliográfico';
    return {
      code: clean,
      barcodeKind: 'ean13_comercial',
      checksumValid,
      reason: `${brHint} — livros usam ISBN-13 com prefixo 978 ou 979. Consulta bibliográfica bloqueada.`,
    };
  }

  if (/^\d{12}$/.test(clean) && isValidUpcAChecksum(clean)) {
    return {
      code: clean,
      barcodeKind: 'upc_a',
      checksumValid: true,
      reason:
        'Código de barras comercial UPC-A (12 dígitos) — não é ISBN. Consulta bibliográfica bloqueada.',
    };
  }

  if (/^\d{8}$/.test(clean) && isValidEan8Checksum(clean)) {
    return {
      code: clean,
      barcodeKind: 'ean8',
      checksumValid: true,
      reason:
        'Código de barras comercial EAN-8 (8 dígitos) — não é ISBN. Consulta bibliográfica bloqueada.',
    };
  }

  return null;
}

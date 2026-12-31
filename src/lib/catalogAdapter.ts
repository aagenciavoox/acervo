import {
  Author,
  Book,
  Bookcase,
  Copy,
  Edition,
  Series,
} from '../types/library';
import { getAuthorNames, getShelfLocationLabel } from './analytics';
import { PreviewCatalogItem } from '../data/libraryPreview';

export interface CatalogAdapterContext {
  books: Book[];
  bookcases: Bookcase[];
  authorsById: Map<string, Author>;
  seriesById: Map<string, Series>;
  editions?: Edition[];
  copies?: Copy[];
}

function buildCopyCode(index: number): string {
  return `EX-${String(index + 1).padStart(3, '0')}`;
}

function formatBindingLabel(edition: Edition | null): string {
  if (!edition) return 'Brochura';
  switch (edition.bindingType) {
    case 'capa_dura':
      return 'Capa dura';
    case 'brochura':
      return 'Brochura';
    case 'espiral':
      return 'Espiral';
    case 'grampeado':
      return 'Grampeado';
    case 'couro':
      return 'Couro';
    case 'digital':
      return 'Digital';
    default:
      break;
  }
  switch (edition.format) {
    case 'ebook':
      return 'Digital';
    case 'audiolivro':
      return 'Audiolivro';
    case 'pocket':
      return 'Pocket';
    case 'especial':
      return 'Edição especial';
    default:
      return 'Impresso';
  }
}

export function mapRealBookToCatalogItem(
  book: Book,
  ctx: CatalogAdapterContext,
  index: number,
  editionById: Map<string, Edition>,
  copyById: Map<string, Copy>
): PreviewCatalogItem {
  const authorNames = getAuthorNames(book, ctx.authorsById);
  const location = getShelfLocationLabel(book, ctx.bookcases);
  const hasLocation = location !== 'Sem localização';
  const bc = book.bookcaseId
    ? ctx.bookcases.find((b) => b.id === book.bookcaseId) ?? null
    : null;
  const sh = bc && book.shelfId
    ? bc.shelves.find((s) => s.id === book.shelfId) ?? null
    : null;
  const series = book.seriesId ? ctx.seriesById.get(book.seriesId) ?? null : null;
  const edition = book.editionId ? editionById.get(book.editionId) ?? null : null;
  const copy = copyById.get(book.id) ?? null;
  const binding = formatBindingLabel(edition);

  const editionParts = [
    edition?.editionNumber?.trim()
      ? `${edition.editionNumber.trim()} edição`
      : book.publicationYear
        ? `Edição ${book.publicationYear}`
        : 'Edição',
    binding,
  ];
  const shelfPosSuffix =
    typeof copy?.shelfPosition === 'number' && copy.shelfPosition > 0
      ? ` · Pos. ${String(copy.shelfPosition).padStart(2, '0')}`
      : '';

  const officialLocationCode =
    bc && sh ? `${bc.code}-P${String(sh.number).padStart(2, '0')}` : null;

  const addedOrder = book.registeredAt
    ? Date.parse(book.registeredAt) || index + 1
    : index + 1;

  return {
    id: book.id,
    workId: book.workId || book.id,
    copyCode: buildCopyCode(index),
    editionLabel: `${editionParts.join(' · ')}${shelfPosSuffix}`,
    title: book.title,
    author: authorNames || 'Autor não informado',
    authorIds: book.authorIds,
    publisher: book.publisher || 'Não informada',
    publicationYear: book.publicationYear ?? new Date().getFullYear(),
    binding,
    pages: book.pages || 0,
    currentPage: book.pagesRead || 0,
    isbn: book.isbn || '',
    genre: book.genre || '',
    themes: book.themes,
    status: book.status,
    acquisitionType: book.acquisitionType,
    locationCode: officialLocationCode ?? (hasLocation ? location : null),
    bookcaseCode: bc?.code ?? null,
    shelfTheme: sh?.label || bc?.name || null,
    hasCover: Boolean(book.hasCover),
    coverUrl: book.coverUrl ?? null,
    coverTone: book.coverTone || '#1e5641',
    seriesId: book.seriesId ?? null,
    seriesName: series?.name ?? null,
    seriesVolume: book.seriesVolume ?? null,
    seriesLabel: series
      ? `${series.name}${book.seriesVolume ? ` · Vol. ${book.seriesVolume}` : ''}`
      : null,
    arcoCode: book.arcoCode ?? null,
    awaitingReview: Boolean(book.awaitingReview),
    addedOrder,
    notes: book.notes,
  };
}

export function mapRealBooksToCatalogItems(
  ctx: CatalogAdapterContext
): PreviewCatalogItem[] {
  const editionById = new Map<string, Edition>();
  for (const ed of ctx.editions ?? []) {
    editionById.set(ed.id, ed);
  }
  const copyById = new Map<string, Copy>();
  for (const cp of ctx.copies ?? []) {
    copyById.set(cp.id, cp);
  }
  return ctx.books.map((book, idx) =>
    mapRealBookToCatalogItem(book, ctx, idx, editionById, copyById)
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArcoCategory,
  Author,
  BindingType,
  Book,
  Bookcase,
  Copy,
  CopyCondition,
  Edition,
  EditionFormat,
  LibraryFilterPreset,
  LibrarySettings,
  LibraryState,
  ReadingRecord,
  ReadingStatus,
  Series,
  Work,
} from '../types/library';
import { libraryRepository } from '../data/repository';
import { DEFAULT_ARCO_CATEGORIES } from '../data/seed';
import { buildWorkKey, computeAnalytics, normalizeText } from '../lib/analytics';
import {
  findEditionByIsbn,
  getEntityCounts,
  getTrashedBooks,
  materializeBooksFromEntities,
  normalizeAuthor,
  splitIsbn,
} from '../lib/dataModel';
import { computeArcoOverview, getLegacyContentsSummary } from '../lib/explore';
import {
  StorageDiagnostics,
  clearIsbnCache,
  getStorageDiagnostics,
} from '../lib/localDb';
import { hydrateLibraryFromIndexedDb } from '../data/repository';
import {
  getNextPositionForShelfId,
  moveCopyPositionOnShelf,
  resolveAssignedShelfPosition,
} from '../lib/shelfPositioning';

export type SaveStatus = 'saved_local' | 'saving' | 'error';

export interface RelationalBookPayload
  extends Omit<Book, 'id' | 'workKey' | 'registeredAt' | 'authorIds'> {
  id?: string;
  authorIds?: string[];
  newAuthorName?: string;
  registeredAt?: string;
  // Relational links / extras
  linkToWorkId?: string | null;
  linkToEditionId?: string | null;
  originalTitle?: string;
  synopsis?: string;
  literaryUniverse?: string;
  bibliographicClassifications?: string[];
  narrativeRepresentations?: string[];
  arcoCodes?: string[];
  isbn10?: string;
  isbn13?: string;
  imprint?: string;
  editionNumber?: string;
  translators?: string[];
  illustrators?: string[];
  editionLanguage?: string;
  format?: EditionFormat;
  bindingType?: BindingType;
  dimensions?: string;
  barcode?: string;
  shelfPosition?: number | null;
  spineThicknessMm?: number | null;
  condition?: CopyCondition;
  pricePaid?: number | null;
  autographed?: boolean;
  dedication?: string;
  loaned?: boolean;
  loanedTo?: string;
  physicalNotes?: string;
  startedAt?: string | null;
  abandonmentReason?: string;
  personalExperience?: string;
  experienceTags?: string[];
  fieldProvenance?: Record<string, { source: string; sourceLabel: string; fetchedAt: string }>;
}

function makeId(prefix: string): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function appendRealNotification(
  prev: LibraryState,
  entry: {
    title: string;
    context: string;
    action: Record<string, unknown>;
  }
): unknown[] {
  const existing = Array.isArray(prev.notifications) ? prev.notifications : [];
  const item = {
    id: makeId('notif'),
    period: 'hoje',
    title: entry.title,
    context: entry.context,
    timeLabel: nowTimeLabel(),
    read: false,
    action: entry.action,
  };
  return [item, ...existing].slice(0, 50);
}

function uniqueStrings(values: Array<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const val of values) {
    const t = val?.trim();
    if (!t) continue;
    const key = t.toLocaleLowerCase('pt-BR');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

function syncBooks(state: LibraryState): LibraryState {
  return {
    ...state,
    books: materializeBooksFromEntities({
      works: state.works,
      editions: state.editions,
      copies: state.copies,
      readingRecords: state.readingRecords,
    }),
  };
}

export function useLibrary() {
  const [state, setState] = useState<LibraryState>(() => libraryRepository.load());
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved_local');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [storageDiagnostics, setStorageDiagnostics] = useState<StorageDiagnostics | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string; tone?: 'info' | 'error' } | null>(null);

  const showToast = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3200);
  }, []);

  // Hydrate richer IndexedDB state or migrate existing localStorage records into IndexedDB safely
  useEffect(() => {
    let active = true;
    hydrateLibraryFromIndexedDb(state)
      .then((hydrated) => {
        if (!active || !hydrated) return;
        setState(hydrated);
      })
      .catch(() => {
        // Keep synchronous localStorage state safely
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshStorageDiagnostics = useCallback(() => {
    getStorageDiagnostics(state)
      .then((diag) => setStorageDiagnostics(diag))
      .catch(() => {});
  }, [state]);

  const clearLookupCache = useCallback(async () => {
    await clearIsbnCache();
    const diag = await getStorageDiagnostics(state);
    setStorageDiagnostics(diag);
    showToast('Cache de consultas ISBN limpo. Nenhum livro foi alterado.');
  }, [showToast, state]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  const commitState = useCallback(
    (updater: (prev: LibraryState) => LibraryState, toastMessage?: string) => {
      setSaveStatus('saving');
      setState((prev) => {
        const next = updater(prev);
        const result = libraryRepository.save(next);
        if (result.ok) {
          setSaveStatus('saved_local');
          setSaveError(result.warning ?? null);
          if (toastMessage) showToast(toastMessage);
          return { ...next, revision: result.revision, updatedAt: result.updatedAt };
        }
        setSaveStatus('error');
        setSaveError(result.error ?? 'Erro ao salvar localmente.');
        showToast(result.error ?? 'Erro ao salvar localmente.', 'error');
        return next;
      });
    },
    [showToast]
  );

  const analytics = useMemo(
    () =>
      computeAnalytics(state.books, state.authors, state.series, state.bookcases, state.copies),
    [state.books, state.authors, state.series, state.bookcases, state.copies]
  );

  const entityCounts = useMemo(() => getEntityCounts(state), [state]);

  const trashedBooks = useMemo(() => getTrashedBooks(state), [state]);

  const arcoCategories = useMemo(
    () => state.arcoCategories ?? [],
    [state.arcoCategories]
  );

  const legacyContentsSummary = useMemo(
    () => getLegacyContentsSummary(state),
    [state]
  );

  const authorsById = useMemo(
    () => new Map(state.authors.map((a) => [a.id, a])),
    [state.authors]
  );

  const seriesById = useMemo(
    () => new Map(state.series.map((s) => [s.id, s])),
    [state.series]
  );

  const arcoOverview = useMemo(
    () => computeArcoOverview(state.books, authorsById, arcoCategories),
    [state.books, authorsById, arcoCategories]
  );

  const addOrFindAuthor = useCallback(
    (authors: Author[], name: string): { author: Author; list: Author[] } => {
      const trimmed = name.trim() || 'Autor não informado';
      const norm = normalizeText(trimmed);
      const existing = authors.find((a) => normalizeText(a.name) === norm);
      if (existing) return { author: existing, list: authors };
      const created = normalizeAuthor({
        id: makeId('aut'),
        name: trimmed,
        gender: 'desconhecido',
        ethnicIdentity: 'desconhecido',
        nationality: 'Desconhecido',
        continent: 'Desconhecido',
        originalLanguage: 'Desconhecido',
      });
      return { author: created, list: [...authors, created] };
    },
    []
  );

  const upsertBook = useCallback(
    (payload: RelationalBookPayload) => {
      commitState((prev) => {
        let nextAuthors = prev.authors;
        let finalAuthorIds = [...(payload.authorIds ?? [])];

        if (payload.newAuthorName && payload.newAuthorName.trim()) {
          const { author, list } = addOrFindAuthor(nextAuthors, payload.newAuthorName);
          nextAuthors = list;
          if (!finalAuthorIds.includes(author.id)) {
            finalAuthorIds.push(author.id);
          }
        }
        finalAuthorIds = uniqueStrings(finalAuthorIds);

        const firstAuthorName =
          nextAuthors.find((a) => a.id === finalAuthorIds[0])?.name ?? '';
        const workKey = buildWorkKey(payload.title, firstAuthorName);

        const isbnPair = splitIsbn(payload.isbn);
        const isbn10 = payload.isbn10?.trim() || isbnPair.isbn10;
        const isbn13 = payload.isbn13?.trim() || isbnPair.isbn13;
        const pages = Math.max(0, payload.pages || 0);
        const pagesRead =
          payload.status === 'lido'
            ? pages
            : Math.min(Math.max(0, payload.pagesRead || 0), pages);
        const finishedAt =
          payload.status === 'lido'
            ? payload.finishedAt || new Date().toISOString().slice(0, 10)
            : payload.finishedAt ?? null;
        const today = new Date().toISOString().slice(0, 10);
        const arcoList = uniqueStrings([
          ...(payload.arcoCodes ?? []),
          payload.arcoCode ?? undefined,
        ]);

        // Editing an existing copy (book.id === copy.id)
        if (payload.id) {
          const existingCopy = prev.copies.find((c) => c.id === payload.id);
          if (existingCopy) {
            const existingEdition = prev.editions.find((e) => e.id === existingCopy.editionId);
            const existingWork = existingEdition
              ? prev.works.find((w) => w.id === existingEdition.workId)
              : undefined;
            const existingReading = prev.readingRecords.find((r) => r.copyId === existingCopy.id);

            const nextWorks = prev.works.map((w) => {
              if (!existingWork || w.id !== existingWork.id) return w;
              return {
                ...w,
                workKey,
                title: payload.title.trim(),
                originalTitle: payload.originalTitle !== undefined ? payload.originalTitle.trim() || undefined : w.originalTitle,
                authorIds: finalAuthorIds.length > 0 ? finalAuthorIds : w.authorIds,
                originalPublicationYear: payload.publicationYear ?? w.originalPublicationYear,
                originalLanguage: payload.originalLanguage || w.originalLanguage,
                synopsis: payload.synopsis !== undefined ? payload.synopsis.trim() || undefined : w.synopsis,
                genres: uniqueStrings([payload.genre, ...w.genres.slice(1)]),
                subgenres: uniqueStrings([payload.subgenre, ...w.subgenres.slice(1)]),
                seriesId: payload.seriesId ?? null,
                seriesVolume: payload.seriesVolume ?? null,
                literaryUniverse: payload.literaryUniverse !== undefined ? payload.literaryUniverse.trim() || undefined : w.literaryUniverse,
                arcoCodes: arcoList,
                bibliographicClassifications:
                  payload.bibliographicClassifications !== undefined
                    ? uniqueStrings(payload.bibliographicClassifications)
                    : w.bibliographicClassifications,
                personalTags: uniqueStrings(payload.themes),
                narrativeRepresentations:
                  payload.narrativeRepresentations !== undefined
                    ? uniqueStrings(payload.narrativeRepresentations)
                    : w.narrativeRepresentations,
                contentPotential: payload.contentPotential,
              };
            });

            const nextEditions = prev.editions.map((e) => {
              if (!existingEdition || e.id !== existingEdition.id) return e;
              return {
                ...e,
                isbn10: isbn10 || undefined,
                isbn13: isbn13 || undefined,
                publisher: payload.publisher.trim() || 'Não informada',
                imprint: payload.imprint !== undefined ? payload.imprint.trim() || undefined : e.imprint,
                publicationYear: payload.publicationYear,
                editionNumber: payload.editionNumber !== undefined ? payload.editionNumber.trim() || undefined : e.editionNumber,
                translators: payload.translators !== undefined ? uniqueStrings(payload.translators) : e.translators,
                illustrators: payload.illustrators !== undefined ? uniqueStrings(payload.illustrators) : e.illustrators,
                language: payload.editionLanguage?.trim() || payload.originalLanguage || e.language,
                pages,
                format: payload.format ?? e.format,
                bindingType: payload.bindingType ?? e.bindingType,
                dimensions: payload.dimensions !== undefined ? payload.dimensions.trim() || undefined : e.dimensions,
                coverUrl: payload.hasCover ? payload.coverUrl ?? null : null,
                coverTone: payload.coverTone || e.coverTone,
                hasCover: payload.hasCover,
                barcode: payload.barcode?.trim() || isbn13 || isbn10 || e.barcode,
              };
            });

            const nextCopies = prev.copies.map((c) => {
              if (c.id !== existingCopy.id) return c;
              const nextShelfId = payload.shelfId ?? null;
              const shelfChanged = nextShelfId !== c.shelfId;
              const nextPosition = !nextShelfId
                ? null
                : payload.shelfPosition !== undefined && payload.shelfPosition !== null
                ? payload.shelfPosition
                : shelfChanged
                ? resolveAssignedShelfPosition(
                    prev.copies.filter((other) => other.id !== c.id),
                    nextShelfId,
                    null
                  )
                : c.shelfPosition ??
                  resolveAssignedShelfPosition(
                    prev.copies.filter((other) => other.id !== c.id),
                    nextShelfId,
                    null
                  );
              return {
                ...c,
                bookcaseId: payload.bookcaseId ?? null,
                shelfId: nextShelfId,
                shelfPosition: nextPosition,
                spineThicknessMm: payload.spineThicknessMm !== undefined ? payload.spineThicknessMm : c.spineThicknessMm,
                condition: payload.condition ?? c.condition,
                acquisitionDate: payload.acquisitionDate || c.acquisitionDate,
                acquisitionType: payload.acquisitionType,
                pricePaid: payload.pricePaid !== undefined ? payload.pricePaid : c.pricePaid,
                autographed: payload.autographed !== undefined ? payload.autographed : c.autographed,
                dedication: payload.dedication !== undefined ? payload.dedication.trim() || undefined : c.dedication,
                loaned: payload.loaned !== undefined ? payload.loaned : c.loaned,
                loanedTo: payload.loanedTo !== undefined ? payload.loanedTo.trim() || undefined : c.loanedTo,
                physicalNotes: payload.physicalNotes !== undefined ? payload.physicalNotes.trim() || undefined : c.physicalNotes,
                isPartnership: payload.isPartnership,
                reviewStatus: payload.reviewStatus,
                reviewUrl: payload.reviewUrl?.trim() || undefined,
                forDeclutter: payload.forDeclutter,
                awaitingReview: payload.awaitingReview,
              };
            });

            let nextReadings = prev.readingRecords;
            if (existingReading) {
              nextReadings = prev.readingRecords.map((r) => {
                if (r.id !== existingReading.id) return r;
                const progressHistory =
                  pagesRead !== r.currentPage && pagesRead > 0
                    ? [...r.progressHistory, { date: today, page: pagesRead }]
                    : r.progressHistory;
                return {
                  ...r,
                  status: payload.status,
                  startedAt: payload.startedAt !== undefined ? payload.startedAt : r.startedAt,
                  finishedAt,
                  currentPage: pagesRead,
                  progressHistory,
                  rating: payload.rating ?? null,
                  abandonmentReason:
                    payload.abandonmentReason !== undefined
                      ? payload.abandonmentReason.trim() || undefined
                      : r.abandonmentReason,
                  notes: payload.notes?.trim() || undefined,
                  personalExperience:
                    payload.personalExperience !== undefined
                      ? payload.personalExperience.trim() || undefined
                      : r.personalExperience,
                  experienceTags:
                    payload.experienceTags !== undefined
                      ? uniqueStrings(payload.experienceTags)
                      : r.experienceTags,
                };
              });
            }

            return syncBooks({
              ...prev,
              authors: nextAuthors,
              works: nextWorks,
              editions: nextEditions,
              copies: nextCopies,
              readingRecords: nextReadings,
            });
          }
        }

        // Creating a new Copy — reuse existing Edition/Work when explicitly requested or matched by ISBN
        let targetEdition: Edition | undefined = payload.linkToEditionId
          ? prev.editions.find((e) => e.id === payload.linkToEditionId)
          : undefined;

        if (!targetEdition && (isbn13 || isbn10)) {
          targetEdition = findEditionByIsbn(prev.editions, isbn13 || isbn10);
        }

        let targetWork: Work | undefined = targetEdition
          ? prev.works.find((w) => w.id === targetEdition!.workId)
          : payload.linkToWorkId
          ? prev.works.find((w) => w.id === payload.linkToWorkId)
          : undefined;

        let nextWorks = prev.works;
        if (!targetWork) {
          targetWork = {
            id: makeId('wrk'),
            workKey,
            title: payload.title.trim(),
            originalTitle: payload.originalTitle?.trim() || undefined,
            authorIds: finalAuthorIds,
            originalPublicationYear: payload.publicationYear,
            originalLanguage: payload.originalLanguage || 'Português',
            synopsis: payload.synopsis?.trim() || undefined,
            genres: uniqueStrings([payload.genre]),
            subgenres: uniqueStrings([payload.subgenre]),
            seriesId: payload.seriesId ?? null,
            seriesVolume: payload.seriesVolume ?? null,
            literaryUniverse: payload.literaryUniverse?.trim() || undefined,
            arcoCodes: arcoList,
            bibliographicClassifications: uniqueStrings(payload.bibliographicClassifications ?? []),
            personalTags: uniqueStrings(payload.themes),
            narrativeRepresentations: uniqueStrings(payload.narrativeRepresentations ?? []),
            contentPotential: payload.contentPotential,
          };
          nextWorks = [targetWork, ...nextWorks];
        } else {
          // Optionally enrich existing work without erasing fields
          nextWorks = nextWorks.map((w) =>
            w.id === targetWork!.id
              ? {
                  ...w,
                  authorIds: uniqueStrings([...w.authorIds, ...finalAuthorIds]),
                  arcoCodes: uniqueStrings([...w.arcoCodes, ...arcoList]),
                  personalTags: uniqueStrings([...w.personalTags, ...payload.themes]),
                }
              : w
          );
        }

        let nextEditions = prev.editions;
        if (!targetEdition) {
          targetEdition = {
            id: makeId('ed'),
            workId: targetWork.id,
            isbn10: isbn10 || undefined,
            isbn13: isbn13 || undefined,
            publisher: payload.publisher.trim() || 'Não informada',
            imprint: payload.imprint?.trim() || undefined,
            publicationYear: payload.publicationYear,
            editionNumber: payload.editionNumber?.trim() || undefined,
            translators: uniqueStrings(payload.translators ?? []),
            illustrators: uniqueStrings(payload.illustrators ?? []),
            language: payload.editionLanguage?.trim() || payload.originalLanguage || 'Português',
            pages,
            format: payload.format ?? 'impresso',
            bindingType: payload.bindingType ?? 'nao_informado',
            dimensions: payload.dimensions?.trim() || undefined,
            coverUrl: payload.hasCover ? payload.coverUrl ?? null : null,
            coverTone: payload.coverTone || '#2c4a3e',
            hasCover: payload.hasCover,
            barcode: payload.barcode?.trim() || isbn13 || isbn10 || undefined,
            fieldProvenance: payload.fieldProvenance,
          };
          nextEditions = [targetEdition, ...nextEditions];
        }

        const newCopyId = makeId('bk');
        const assignedPosition = resolveAssignedShelfPosition(
          prev.copies,
          payload.shelfId,
          payload.shelfPosition
        );
        const newCopy: Copy = {
          id: newCopyId,
          editionId: targetEdition.id,
          bookcaseId: payload.bookcaseId ?? null,
          shelfId: payload.shelfId ?? null,
          shelfPosition: assignedPosition,
          spineThicknessMm: payload.spineThicknessMm ?? null,
          condition: payload.condition ?? 'novo',
          acquisitionDate: payload.acquisitionDate || today,
          acquisitionType: payload.acquisitionType,
          pricePaid: payload.pricePaid ?? null,
          autographed: Boolean(payload.autographed),
          dedication: payload.dedication?.trim() || undefined,
          loaned: Boolean(payload.loaned),
          loanedTo: payload.loanedTo?.trim() || undefined,
          physicalNotes: payload.physicalNotes?.trim() || undefined,
          registeredAt: new Date().toISOString(),
          isPartnership: payload.isPartnership,
          reviewStatus: payload.reviewStatus,
          reviewUrl: payload.reviewUrl?.trim() || undefined,
          forDeclutter: payload.forDeclutter,
          awaitingReview: payload.awaitingReview,
        };

        const existingWorkReads = prev.readingRecords.filter((r) => r.workId === targetWork!.id);
        const readingNumber = existingWorkReads.length + 1;
        const newReading: ReadingRecord = {
          id: makeId('read'),
          workId: targetWork.id,
          editionId: targetEdition.id,
          copyId: newCopyId,
          status: payload.status,
          startedAt:
            payload.startedAt ??
            (payload.status === 'lendo' || payload.status === 'relendo' ? today : null),
          finishedAt,
          currentPage: pagesRead,
          progressHistory: pagesRead > 0 ? [{ date: today, page: pagesRead }] : [],
          rating: payload.rating ?? null,
          readingNumber,
          abandonmentReason: payload.abandonmentReason?.trim() || undefined,
          notes: payload.notes?.trim() || undefined,
          personalExperience: payload.personalExperience?.trim() || undefined,
          experienceTags: uniqueStrings(payload.experienceTags ?? []),
        };

        const targetBc = newCopy.bookcaseId
          ? prev.bookcases.find((bc) => bc.id === newCopy.bookcaseId)
          : undefined;
        const targetSh = targetBc?.shelves.find((s) => s.id === newCopy.shelfId);
        const locLabel = targetBc && targetSh
          ? `${targetBc.code}-P${String(targetSh.number).padStart(2, '0')}`
          : 'Sem local';

        return syncBooks({
          ...prev,
          authors: nextAuthors,
          works: nextWorks,
          editions: nextEditions,
          copies: [newCopy, ...prev.copies],
          readingRecords: [newReading, ...prev.readingRecords],
          notifications: appendRealNotification(prev, {
            title: payload.linkToEditionId ? 'Exemplar adicional cadastrado' : 'Livro cadastrado',
            context: `${payload.title.trim()} · ${locLabel}${assignedPosition ? ` · #${String(assignedPosition).padStart(2, '0')}` : ''}${payload.awaitingReview ? ' (aguardando revisão)' : ''}`,
            action: targetBc && targetSh
              ? {
                  kind: 'ver_prateleira',
                  label: 'Ver prateleira',
                  bookcaseCode: targetBc.code,
                  shelfNumber: targetSh.number,
                }
              : payload.awaitingReview
              ? { kind: 'ver_pendencias', label: 'Ver pendências' }
              : { kind: 'abrir_biblioteca', label: 'Ver biblioteca', preset: { query: payload.title.trim() } },
          }),
        });
      }, payload.id ? 'Livro atualizado.' : payload.linkToEditionId ? 'Exemplar adicional cadastrado.' : 'Livro cadastrado no acervo.');
    },
    [addOrFindAuthor, commitState]
  );

  const addAdditionalCopy = useCallback(
    (
      editionId: string,
      options?: {
        bookcaseId?: string | null;
        shelfId?: string | null;
        shelfPosition?: number | null;
        condition?: CopyCondition;
        acquisitionType?: Copy['acquisitionType'];
        acquisitionDate?: string;
        pricePaid?: number | null;
        autographed?: boolean;
        physicalNotes?: string;
      }
    ) => {
      commitState((prev) => {
        const edition = prev.editions.find((e) => e.id === editionId);
        if (!edition) return prev;
        const work = prev.works.find((w) => w.id === edition.workId);
        const today = new Date().toISOString().slice(0, 10);
        const copyId = makeId('cp');
        const targetBc = options?.bookcaseId
          ? prev.bookcases.find((bc) => bc.id === options.bookcaseId)
          : undefined;
        const targetSh = targetBc?.shelves.find((s) => s.id === options?.shelfId);
        const locLabel =
          targetBc && targetSh
            ? `${targetBc.code}-P${String(targetSh.number).padStart(2, '0')}`
            : 'Sem local';
        const assignedPosition = resolveAssignedShelfPosition(
          prev.copies,
          options?.shelfId,
          options?.shelfPosition
        );
        const newCopy: Copy = {
          id: copyId,
          editionId: edition.id,
          bookcaseId: options?.bookcaseId ?? null,
          shelfId: options?.shelfId ?? null,
          shelfPosition: assignedPosition,
          spineThicknessMm: null,
          condition: options?.condition ?? 'bom',
          acquisitionDate: options?.acquisitionDate || today,
          acquisitionType: options?.acquisitionType ?? 'comprado',
          pricePaid: options?.pricePaid ?? null,
          autographed: Boolean(options?.autographed),
          loaned: false,
          physicalNotes: options?.physicalNotes?.trim() || undefined,
          registeredAt: new Date().toISOString(),
          isPartnership: options?.acquisitionType === 'recebido',
          reviewStatus: 'nao_aplicavel',
          forDeclutter: false,
          awaitingReview: false,
        };
        return syncBooks({
          ...prev,
          copies: [newCopy, ...prev.copies],
          notifications: appendRealNotification(prev, {
            title: 'Exemplar adicional cadastrado',
            context: `${work?.title ?? 'Obra'} · ${locLabel}`,
            action:
              targetBc && targetSh
                ? {
                    kind: 'ver_prateleira',
                    label: 'Ver prateleira',
                    bookcaseCode: targetBc.code,
                    shelfNumber: targetSh.number,
                  }
                : { kind: 'abrir_biblioteca', label: 'Ver biblioteca' },
          }),
        });
      }, 'Exemplar adicional vinculado à edição.');
    },
    [commitState]
  );

  const deleteBook = useCallback(
    (bookId: string) => {
      commitState((prev) => {
        const targetCopy = prev.copies.find((c) => c.id === bookId);
        if (!targetCopy) {
          return { ...prev, books: prev.books.filter((b) => b.id !== bookId) };
        }
        const now = new Date().toISOString();
        const nextCopies = prev.copies.map((c) =>
          c.id === bookId ? { ...c, deletedAt: now } : c
        );
        const targetBook = prev.books.find((b) => b.id === bookId);
        return syncBooks({
          ...prev,
          copies: nextCopies,
          notifications: appendRealNotification(prev, {
            title: 'Exemplar movido para a lixeira',
            context: targetBook ? `${targetBook.title} pode ser restaurado na Lixeira.` : 'Item movido para a Lixeira.',
            action: { kind: 'abrir_biblioteca', label: 'Abrir biblioteca' },
          }),
        });
      }, 'Exemplar movido para a Lixeira.');
    },
    [commitState]
  );

  const restoreBook = useCallback(
    (bookId: string) => {
      commitState((prev) => {
        const nextCopies = prev.copies.map((c) =>
          c.id === bookId ? { ...c, deletedAt: null } : c
        );
        const restoredCopy = prev.copies.find((c) => c.id === bookId);
        const restoredEd = restoredCopy ? prev.editions.find((e) => e.id === restoredCopy.editionId) : undefined;
        const restoredWork = restoredEd ? prev.works.find((w) => w.id === restoredEd.workId) : undefined;
        return syncBooks({
          ...prev,
          copies: nextCopies,
          notifications: appendRealNotification(prev, {
            title: 'Exemplar restaurado',
            context: restoredWork ? `${restoredWork.title} retornou ao acervo ativo.` : 'Exemplar retornou ao acervo ativo.',
            action: { kind: 'abrir_biblioteca', label: 'Abrir biblioteca' },
          }),
        });
      }, 'Exemplar restaurado ao acervo.');
    },
    [commitState]
  );

  const permanentlyDeleteBook = useCallback(
    (bookId: string) => {
      commitState((prev) => {
        const targetCopy = prev.copies.find((c) => c.id === bookId);
        if (!targetCopy) return prev;
        const remainingCopies = prev.copies.filter((c) => c.id !== bookId);
        const remainingReadings = prev.readingRecords.filter((r) => r.copyId !== bookId);

        const editionStillUsed = remainingCopies.some((c) => c.editionId === targetCopy.editionId);
        const edition = prev.editions.find((e) => e.id === targetCopy.editionId);
        const nextEditions = editionStillUsed
          ? prev.editions
          : prev.editions.filter((e) => e.id !== targetCopy.editionId);

        const workStillUsed =
          edition &&
          (nextEditions.some((e) => e.workId === edition.workId) ||
            remainingReadings.some((r) => r.workId === edition.workId));
        const nextWorks =
          edition && !workStillUsed
            ? prev.works.filter((w) => w.id !== edition.workId)
            : prev.works;

        return syncBooks({
          ...prev,
          works: nextWorks,
          editions: nextEditions,
          copies: remainingCopies,
          readingRecords: remainingReadings,
        });
      }, 'Exemplar excluído permanentemente.');
    },
    [commitState]
  );

  const emptyTrash = useCallback(() => {
    commitState((prev) => {
      const trashedIds = new Set(prev.copies.filter((c) => Boolean(c.deletedAt)).map((c) => c.id));
      if (trashedIds.size === 0) return prev;

      const remainingCopies = prev.copies.filter((c) => !trashedIds.has(c.id));
      const remainingReadings = prev.readingRecords.filter(
        (r) => !r.copyId || !trashedIds.has(r.copyId)
      );
      const usedEditionIds = new Set([
        ...remainingCopies.map((c) => c.editionId),
        ...remainingReadings.map((r) => r.editionId),
      ]);
      const nextEditions = prev.editions.filter((e) => usedEditionIds.has(e.id));
      const usedWorkIds = new Set([
        ...nextEditions.map((e) => e.workId),
        ...remainingReadings.map((r) => r.workId),
      ]);
      const nextWorks = prev.works.filter((w) => usedWorkIds.has(w.id));

      return syncBooks({
        ...prev,
        works: nextWorks,
        editions: nextEditions,
        copies: remainingCopies,
        readingRecords: remainingReadings,
      });
    }, 'Lixeira esvaziada.');
  }, [commitState]);

  const updateBookStatus = useCallback(
    (bookId: string, status: ReadingStatus, pagesRead?: number) => {
      commitState((prev) => {
        const copy = prev.copies.find((c) => c.id === bookId);
        const edition = copy ? prev.editions.find((e) => e.id === copy.editionId) : undefined;
        const maxPages = edition?.pages ?? 0;
        const today = new Date().toISOString().slice(0, 10);

        const existingReading = prev.readingRecords.find((r) => r.copyId === bookId);
        let nextReadings: ReadingRecord[];

        if (existingReading) {
          nextReadings = prev.readingRecords.map((r) => {
            if (r.id !== existingReading.id) return r;
            const nextPage =
              status === 'lido'
                ? maxPages
                : pagesRead !== undefined
                ? Math.min(Math.max(0, pagesRead), Math.max(0, maxPages))
                : r.currentPage;
            const nextHistory =
              nextPage !== r.currentPage && nextPage > 0
                ? [...r.progressHistory, { date: today, page: nextPage }]
                : r.progressHistory;
            return {
              ...r,
              status,
              currentPage: nextPage,
              progressHistory: nextHistory,
              startedAt:
                r.startedAt || (status === 'lendo' || status === 'relendo' ? today : null),
              finishedAt: status === 'lido' ? r.finishedAt || today : r.finishedAt,
            };
          });
        } else if (copy && edition) {
          const nextPage =
            status === 'lido'
              ? maxPages
              : pagesRead !== undefined
              ? Math.min(Math.max(0, pagesRead), Math.max(0, maxPages))
              : 0;
          const workCount = prev.readingRecords.filter((r) => r.workId === edition.workId).length;
          nextReadings = [
            {
              id: makeId('read'),
              workId: edition.workId,
              editionId: edition.id,
              copyId: copy.id,
              status,
              startedAt: status === 'lendo' || status === 'relendo' ? today : null,
              finishedAt: status === 'lido' ? today : null,
              currentPage: nextPage,
              progressHistory: nextPage > 0 ? [{ date: today, page: nextPage }] : [],
              rating: null,
              readingNumber: workCount + 1,
              experienceTags: [],
            },
            ...prev.readingRecords,
          ];
        } else {
          nextReadings = prev.readingRecords;
        }

        return syncBooks({
          ...prev,
          readingRecords: nextReadings,
        });
      }, 'Progresso de leitura atualizado.');
    },
    [commitState]
  );

  const upsertReadingRecord = useCallback(
    (record: ReadingRecord) => {
      commitState((prev) => {
        const exists = prev.readingRecords.some((r) => r.id === record.id);
        const nextReadings = exists
          ? prev.readingRecords.map((r) => (r.id === record.id ? record : r))
          : [record, ...prev.readingRecords];
        return syncBooks({ ...prev, readingRecords: nextReadings });
      }, 'Registro de leitura salvo.');
    },
    [commitState]
  );

  const deleteReadingRecord = useCallback(
    (recordId: string) => {
      commitState((prev) =>
        syncBooks({
          ...prev,
          readingRecords: prev.readingRecords.filter((r) => r.id !== recordId),
        })
      , 'Registro de leitura removido.');
    },
    [commitState]
  );

  const addProgressEntry = useCallback(
    (readingRecordId: string, page: number, note?: string) => {
      commitState((prev) => {
        const today = new Date().toISOString().slice(0, 10);
        const nextReadings = prev.readingRecords.map((r) => {
          if (r.id !== readingRecordId) return r;
          const ed = prev.editions.find((e) => e.id === r.editionId);
          const bounded = Math.min(Math.max(0, page), ed?.pages || page);
          const completed = Boolean(ed && ed.pages > 0 && bounded >= ed.pages);
          return {
            ...r,
            currentPage: bounded,
            status: completed ? ('lido' as ReadingStatus) : r.status === 'nao_lido' ? 'lendo' : r.status,
            startedAt: r.startedAt || today,
            finishedAt: completed ? r.finishedAt || today : r.finishedAt,
            progressHistory: [
              ...r.progressHistory,
              { date: today, page: bounded, note: note?.trim() || undefined },
            ],
          };
        });
        return syncBooks({ ...prev, readingRecords: nextReadings });
      }, 'Progresso registrado.');
    },
    [commitState]
  );

  const patchBook = useCallback(
    (bookId: string, partial: Partial<Book>, message?: string) => {
      commitState((prev) => {
        const copy = prev.copies.find((c) => c.id === bookId);
        if (!copy) {
          return {
            ...prev,
            books: prev.books.map((b) => (b.id === bookId ? { ...b, ...partial } : b)),
          };
        }
        const edition = prev.editions.find((e) => e.id === copy.editionId);
        const work = edition ? prev.works.find((w) => w.id === edition.workId) : undefined;

        const nextCopies = prev.copies.map((c) => {
          if (c.id !== copy.id) return c;
          return {
            ...c,
            bookcaseId: partial.bookcaseId !== undefined ? partial.bookcaseId : c.bookcaseId,
            shelfId: partial.shelfId !== undefined ? partial.shelfId : c.shelfId,
            isPartnership: partial.isPartnership !== undefined ? partial.isPartnership : c.isPartnership,
            reviewStatus: partial.reviewStatus !== undefined ? partial.reviewStatus : c.reviewStatus,
            reviewUrl: partial.reviewUrl !== undefined ? partial.reviewUrl : c.reviewUrl,
            forDeclutter: partial.forDeclutter !== undefined ? partial.forDeclutter : c.forDeclutter,
            awaitingReview: partial.awaitingReview !== undefined ? partial.awaitingReview : c.awaitingReview,
          };
        });

        const nextEditions =
          edition && (partial.coverUrl !== undefined || partial.hasCover !== undefined || partial.coverTone !== undefined)
            ? prev.editions.map((e) =>
                e.id === edition.id
                  ? {
                      ...e,
                      coverUrl: partial.coverUrl !== undefined ? partial.coverUrl : e.coverUrl,
                      hasCover: partial.hasCover !== undefined ? partial.hasCover : e.hasCover,
                      coverTone: partial.coverTone !== undefined ? partial.coverTone : e.coverTone,
                    }
                  : e
              )
            : prev.editions;

        const nextWorks =
          work &&
          (partial.arcoCode !== undefined ||
            partial.genre !== undefined ||
            partial.subgenre !== undefined ||
            partial.themes !== undefined ||
            partial.contentPotential !== undefined)
            ? prev.works.map((w) => {
                if (w.id !== work.id) return w;
                return {
                  ...w,
                  arcoCodes:
                    partial.arcoCode !== undefined
                      ? partial.arcoCode
                        ? uniqueStrings([partial.arcoCode])
                        : []
                      : w.arcoCodes,
                  genres: partial.genre !== undefined ? uniqueStrings([partial.genre]) : w.genres,
                  subgenres:
                    partial.subgenre !== undefined ? uniqueStrings([partial.subgenre]) : w.subgenres,
                  personalTags: partial.themes !== undefined ? uniqueStrings(partial.themes) : w.personalTags,
                  contentPotential:
                    partial.contentPotential !== undefined ? partial.contentPotential : w.contentPotential,
                };
              })
            : prev.works;

        const nextReadings =
          partial.status !== undefined || partial.pagesRead !== undefined || partial.rating !== undefined
            ? prev.readingRecords.map((r) => {
                if (r.copyId !== copy.id) return r;
                return {
                  ...r,
                  status: partial.status ?? r.status,
                  currentPage: partial.pagesRead ?? r.currentPage,
                  rating: partial.rating !== undefined ? partial.rating : r.rating,
                };
              })
            : prev.readingRecords;

        return syncBooks({
          ...prev,
          works: nextWorks,
          editions: nextEditions,
          copies: nextCopies,
          readingRecords: nextReadings,
        });
      }, message);
    },
    [commitState]
  );

  const relocateBooks = useCallback(
    (bookIds: string[], bookcaseId: string | null, shelfId: string | null) => {
      if (!bookIds.length) return;
      const idSet = new Set(bookIds);
      commitState(
        (prev) => {
          const bc = bookcaseId ? prev.bookcases.find((item) => item.id === bookcaseId) : undefined;
          const sh = bc?.shelves.find((item) => item.id === shelfId);
          const locLabel = bc && sh
            ? `${bc.code}-P${String(sh.number).padStart(2, '0')}`
            : 'Sem local';

          let nextPos = 0;
          if (bookcaseId && shelfId) {
            const baseNext = getNextPositionForShelfId(
              prev.copies.filter((c) => !idSet.has(c.id)),
              shelfId
            );
            nextPos = (baseNext ?? 1) - 1;
          }

          return syncBooks({
            ...prev,
            copies: prev.copies.map((c) => {
              if (!idSet.has(c.id)) return c;
              if (!bookcaseId || !shelfId) {
                return { ...c, bookcaseId: null, shelfId: null, shelfPosition: null };
              }
              if (c.bookcaseId === bookcaseId && c.shelfId === shelfId) {
                return c;
              }
              nextPos += 1;
              return { ...c, bookcaseId, shelfId, shelfPosition: nextPos };
            }),
            notifications: appendRealNotification(prev, {
              title: bookIds.length === 1 ? 'Livro realocado' : `${bookIds.length} livros realocados`,
              context: `Destino: ${locLabel}`,
              action: bc && sh
                ? {
                    kind: 'ver_prateleira',
                    label: 'Ver prateleira',
                    bookcaseCode: bc.code,
                    shelfNumber: sh.number,
                  }
                : { kind: 'ver_pendencias', label: 'Ver pendências' },
            }),
          });
        },
        bookIds.length === 1
          ? 'Livro realocado.'
          : `${bookIds.length} livros realocados.`
      );
    },
    [commitState]
  );

  const reorderShelfBook = useCallback(
    (shelfId: string, copyId: string, target: 'up' | 'down' | number) => {
      commitState((prev) => {
        const nextCopies = moveCopyPositionOnShelf(prev.copies, shelfId, copyId, target);
        return syncBooks({
          ...prev,
          copies: nextCopies,
        });
      }, 'Ordem física da prateleira atualizada.');
    },
    [commitState]
  );

  const bulkAddBooks = useCallback(
    (
      rows: Array<{
        title: string;
        authorName: string;
        isbn?: string;
        publisher: string;
        publicationYear: number | null;
        pages: number;
        genre: string;
        status: ReadingStatus;
        acquisitionType: 'comprado' | 'recebido' | 'presente';
      }>
    ) => {
      const palette = ['#2c4a3e', '#243447', '#5e3d4f', '#6b4720', '#235963', '#49503d'];
      commitState((prev) => {
        let nextAuthors = [...prev.authors];
        let nextWorks = [...prev.works];
        let nextEditions = [...prev.editions];
        const createdCopies: Copy[] = [];
        const createdReadings: ReadingRecord[] = [];
        const now = new Date();
        const today = now.toISOString().slice(0, 10);

        rows.forEach((row, idx) => {
          const { author, list } = addOrFindAuthor(nextAuthors, row.authorName);
          nextAuthors = list;
          const workKey = buildWorkKey(row.title, author.name);
          const isbnPair = splitIsbn(row.isbn);

          let work = nextWorks.find((w) => w.workKey === workKey);
          if (!work) {
            work = {
              id: `wrk-bulk-${now.getTime()}-${idx}`,
              workKey,
              title: row.title.trim(),
              authorIds: [author.id],
              originalPublicationYear: row.publicationYear,
              originalLanguage: author.originalLanguage || 'Português',
              genres: uniqueStrings([row.genre]),
              subgenres: [],
              seriesId: null,
              seriesVolume: null,
              arcoCodes: [],
              bibliographicClassifications: [],
              personalTags: [],
              narrativeRepresentations: [],
              contentPotential: 'nenhum',
            };
            nextWorks = [work, ...nextWorks];
          }

          let edition =
            isbnPair.isbn13 || isbnPair.isbn10
              ? findEditionByIsbn(nextEditions, isbnPair.isbn13 || isbnPair.isbn10)
              : undefined;
          if (!edition) {
            edition = {
              id: `ed-bulk-${now.getTime()}-${idx}`,
              workId: work.id,
              isbn10: isbnPair.isbn10,
              isbn13: isbnPair.isbn13,
              publisher: row.publisher || 'Não informada',
              publicationYear: row.publicationYear,
              translators: [],
              illustrators: [],
              language: author.originalLanguage || 'Português',
              pages: row.pages || 0,
              format: 'impresso',
              bindingType: 'nao_informado',
              coverUrl: null,
              coverTone: palette[idx % palette.length],
              hasCover: true,
              barcode: isbnPair.isbn13 || isbnPair.isbn10 || undefined,
            };
            nextEditions = [edition, ...nextEditions];
          }

          const copyId = `bk-bulk-${now.getTime()}-${idx}`;
          createdCopies.push({
            id: copyId,
            editionId: edition.id,
            bookcaseId: null,
            shelfId: null,
            shelfPosition: null,
            spineThicknessMm: null,
            condition: 'bom',
            acquisitionDate: today,
            acquisitionType: row.acquisitionType,
            pricePaid: null,
            autographed: false,
            loaned: false,
            registeredAt: new Date(now.getTime() + idx * 10).toISOString(),
            isPartnership: row.acquisitionType === 'recebido',
            reviewStatus: row.acquisitionType === 'recebido' ? 'pendente' : 'nao_aplicavel',
            forDeclutter: false,
            awaitingReview: true,
          });

          createdReadings.push({
            id: `read-bulk-${now.getTime()}-${idx}`,
            workId: work.id,
            editionId: edition.id,
            copyId,
            status: row.status,
            startedAt: row.status === 'lendo' ? today : null,
            finishedAt: row.status === 'lido' ? today : null,
            currentPage: row.status === 'lido' ? row.pages || 0 : 0,
            progressHistory: row.status === 'lido' && row.pages > 0 ? [{ date: today, page: row.pages }] : [],
            rating: null,
            readingNumber: 1,
            experienceTags: [],
          });
        });

        return syncBooks({
          ...prev,
          authors: nextAuthors,
          works: nextWorks,
          editions: nextEditions,
          copies: [...createdCopies, ...prev.copies],
          readingRecords: [...createdReadings, ...prev.readingRecords],
        });
      }, `${rows.length} livro(s) importado(s) em massa.`);
    },
    [addOrFindAuthor, commitState]
  );

  const upsertAuthor = useCallback(
    (author: Author) => {
      const normalized = normalizeAuthor(author);
      commitState((prev) => {
        const exists = prev.authors.some((a) => a.id === normalized.id);
        return {
          ...prev,
          authors: exists
            ? prev.authors.map((a) => (a.id === normalized.id ? normalized : a))
            : [...prev.authors, normalized],
        };
      }, 'Dados do autor atualizados.');
    },
    [commitState]
  );

  const upsertSeries = useCallback(
    (series: Series) => {
      commitState((prev) => {
        const exists = prev.series.some((s) => s.id === series.id);
        return {
          ...prev,
          series: exists
            ? prev.series.map((s) => (s.id === series.id ? series : s))
            : [...prev.series, series],
        };
      }, 'Série atualizada.');
    },
    [commitState]
  );

  const updateBookcase = useCallback(
    (bookcase: Bookcase) => {
      commitState(
        (prev) => ({
          ...prev,
          bookcases: prev.bookcases.map((bc) => (bc.id === bookcase.id ? bookcase : bc)),
        }),
        `Estante ${bookcase.code} atualizada.`
      );
    },
    [commitState]
  );

  const upsertArcoCategory = useCallback(
    (category: ArcoCategory) => {
      commitState((prev) => {
        const list = prev.arcoCategories ?? [];
        const exists = list.some((c) => c.id === category.id);
        return {
          ...prev,
          arcoCategories: exists
            ? list.map((c) => (c.id === category.id ? category : c))
            : [...list, category],
        };
      }, `Categoria ARCO ${category.code} salva.`);
    },
    [commitState]
  );

  const deleteArcoCategory = useCallback(
    (categoryId: string) => {
      commitState((prev) => {
        const list = prev.arcoCategories ?? [];
        const target = list.find((c) => c.id === categoryId);
        const nextWorks = target
          ? prev.works.map((w) => ({
              ...w,
              arcoCodes: w.arcoCodes.filter((code) => code !== target.code),
            }))
          : prev.works;
        return syncBooks({
          ...prev,
          arcoCategories: list.filter((c) => c.id !== categoryId),
          works: nextWorks,
        });
      }, 'Categoria ARCO removida.');
    },
    [commitState]
  );

  const loadDefaultArcoCategories = useCallback(() => {
    commitState(
      (prev) => ({
        ...prev,
        arcoCategories: DEFAULT_ARCO_CATEGORIES,
      }),
      'Modelos experimentais ARCO restaurados.'
    );
  }, [commitState]);

  const updateSettings = useCallback(
    (partial: Partial<LibrarySettings>) => {
      commitState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }));
    },
    [commitState]
  );

  const toggleTheme = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, [commitState]);

  const toggleSidebarCollapsed = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        sidebarCollapsed: !prev.settings.sidebarCollapsed,
      },
    }));
  }, [commitState]);

  const resetToSeed = useCallback(() => {
    const seed = libraryRepository.resetToSeed();
    setState(seed);
    setSaveStatus('saved_local');
    showToast('Acervo restaurado para os dados de demonstração.');
  }, [showToast]);

  const clearAllBooks = useCallback(() => {
    setState((prev) => {
      const next = libraryRepository.clearAll(prev);
      setSaveStatus('saved_local');
      return next;
    });
    showToast('Livros e séries removidos deste aparelho.');
  }, [showToast]);

  const importJsonBackup = useCallback(
    (raw: string): boolean => {
      const res = libraryRepository.importJson(raw);
      if (res.state) {
        setState(res.state);
        setSaveStatus('saved_local');
        showToast('Backup importado com sucesso.');
        return true;
      }
      showToast(res.error ?? 'Erro ao importar backup.', 'error');
      return false;
    },
    [showToast]
  );

  const saveFavorites = useCallback(
    (updater: (prev: unknown[]) => unknown[]) => {
      commitState((prev) => ({
        ...prev,
        favorites: updater(Array.isArray(prev.favorites) ? prev.favorites : []),
      }));
    },
    [commitState]
  );

  const markAllNotificationsRead = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      notifications: (Array.isArray(prev.notifications) ? prev.notifications : []).map((item) =>
        item && typeof item === 'object' ? { ...(item as Record<string, unknown>), read: true } : item
      ),
    }));
  }, [commitState]);

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      commitState((prev) => ({
        ...prev,
        notifications: (Array.isArray(prev.notifications) ? prev.notifications : []).map((item) => {
          if (item && typeof item === 'object' && (item as { id?: string }).id === notificationId) {
            return { ...(item as Record<string, unknown>), read: true };
          }
          return item;
        }),
      }));
    },
    [commitState]
  );

  const pushAppNotification = useCallback(
    (entry: { title: string; context: string; action: Record<string, unknown> }) => {
      commitState((prev) => ({
        ...prev,
        notifications: appendRealNotification(prev, entry),
      }));
    },
    [commitState]
  );

  const saveRecentSearches = useCallback(
    (updater: (prev: unknown[]) => unknown[]) => {
      commitState((prev) => ({
        ...prev,
        recentSearches: updater(Array.isArray(prev.recentSearches) ? prev.recentSearches : []),
      }));
    },
    [commitState]
  );

  const saveDashboardLayout = useCallback(
    (layout: NonNullable<LibraryState['dashboardLayout']>) => {
      commitState((prev) => ({
        ...prev,
        dashboardLayout: layout,
      }));
    },
    [commitState]
  );

  const saveIntakeSnapshot = useCallback(
    (intake: NonNullable<LibraryState['intake']>) => {
      commitState((prev) => ({
        ...prev,
        intake,
      }));
    },
    [commitState]
  );

  const availableGenres = useMemo(() => {
    const set = new Set<string>([
      'Romance',
      'Contos',
      'Poesia',
      'Fantasia',
      'Ficção Científica',
      'Mistério',
      'Horror',
      'Não Ficção',
      'Biografia',
      'Quadrinhos',
    ]);
    state.books.forEach((b) => {
      if (b.genre?.trim()) set.add(b.genre.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [state.books]);

  const applyFilterToBooks = useCallback(
    (books: Book[], preset: LibraryFilterPreset): Book[] => {
      const duplicateKeys = new Set(
        analytics.acquisitions.duplicateGroups.map((g) => g.workKey)
      );

      return books.filter((b) => {
        if (preset.status && preset.status !== 'todos' && b.status !== preset.status) {
          return false;
        }
        if (preset.genre && b.genre !== preset.genre) {
          return false;
        }
        if (
          preset.acquisitionType &&
          preset.acquisitionType !== 'todos' &&
          b.acquisitionType !== preset.acquisitionType
        ) {
          return false;
        }
        if (preset.bookcaseId && b.bookcaseId !== preset.bookcaseId) {
          return false;
        }
        if (preset.shelfId && b.shelfId !== preset.shelfId) {
          return false;
        }
        if (preset.authorId && !b.authorIds.includes(preset.authorId)) {
          return false;
        }
        if (preset.seriesId && b.seriesId !== preset.seriesId) {
          return false;
        }
        if (preset.arcoCode) {
          if (preset.arcoCode === '__unclassified__') {
            if (arcoOverview.classifiedBookIds.has(b.id)) return false;
          } else {
            const match = arcoOverview.results.find((r) => r.category.code === preset.arcoCode);
            if (!match || !match.allBooks.some((item) => item.id === b.id)) return false;
          }
        }
        if (preset.flag && preset.flag !== 'none') {
          if (preset.flag === 'sem_capa' && b.hasCover) return false;
          if (preset.flag === 'sem_classificacao' && b.genre.trim()) return false;
          if (preset.flag === 'sem_localizacao' && b.shelfId) return false;
          if (preset.flag === 'duplicados' && !duplicateKeys.has(b.workKey)) return false;
          if (preset.flag === 'desapego' && !b.forDeclutter) return false;
          if (preset.flag === 'revisao' && !b.awaitingReview) return false;
          if (preset.flag === 'parceria' && !b.isPartnership && b.acquisitionType !== 'recebido')
            return false;
          if (
            preset.flag === 'resenha_pendente' &&
            b.reviewStatus !== 'pendente' &&
            b.reviewStatus !== 'rascunho'
          )
            return false;
          if (preset.flag === 'resenhado' && b.reviewStatus !== 'publicada') return false;
          if (preset.flag === 'potencial_conteudo' && b.contentPotential === 'nenhum')
            return false;
          if (preset.flag === 'unicos' && b.seriesId) return false;
          if (preset.flag === 'em_series' && !b.seriesId) return false;
        }
        if (preset.query && preset.query.trim()) {
          const q = normalizeText(preset.query);
          const authorText = b.authorIds
            .map((id) => authorsById.get(id)?.name ?? '')
            .join(' ');
          const seriesText = b.seriesId ? seriesById.get(b.seriesId)?.name ?? '' : '';
          const haystack = normalizeText(
            `${b.title} ${b.subtitle ?? ''} ${authorText} ${b.publisher} ${b.isbn ?? ''} ${b.genre} ${b.subgenre ?? ''} ${b.themes.join(' ')} ${seriesText}`
          );
          if (!haystack.includes(q)) return false;
        }
        return true;
      });
    },
    [analytics.acquisitions.duplicateGroups, arcoOverview, authorsById, seriesById]
  );

  return {
    state,
    analytics,
    entityCounts,
    trashedBooks,
    arcoCategories,
    arcoOverview,
    legacyContentsSummary,
    authorsById,
    seriesById,
    availableGenres,
    saveStatus,
    saveError,
    storageDiagnostics,
    refreshStorageDiagnostics,
    clearLookupCache,
    toast,
    showToast,
    upsertBook,
    addAdditionalCopy,
    deleteBook,
    restoreBook,
    permanentlyDeleteBook,
    emptyTrash,
    updateBookStatus,
    upsertReadingRecord,
    deleteReadingRecord,
    addProgressEntry,
    patchBook,
    relocateBooks,
    reorderShelfBook,
    bulkAddBooks,
    upsertAuthor,
    upsertSeries,
    updateBookcase,
    upsertArcoCategory,
    deleteArcoCategory,
    loadDefaultArcoCategories,
    updateSettings,
    toggleTheme,
    toggleSidebarCollapsed,
    resetToSeed,
    clearAllBooks,
    importJsonBackup,
    saveFavorites,
    markAllNotificationsRead,
    markNotificationRead,
    pushAppNotification,
    saveRecentSearches,
    saveDashboardLayout,
    saveIntakeSnapshot,
    applyFilterToBooks,
    exportJson: () => libraryRepository.exportJson(state),
    exportCsv: () => libraryRepository.exportCsv(state),
    getPreMigrationBackup: (key: string) => libraryRepository.getPreMigrationBackup(key),
  };
}

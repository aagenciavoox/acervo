import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  ArrowUpDown,
  BookOpen,
  CheckSquare,
  Minus,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  Author,
  Book,
  Bookcase,
  Copy,
  Edition,
  READING_STATUS_LABELS,
  READING_STATUS_SINGULAR,
  ReadingStatus,
  Series,
} from '../../types/library';
import { formatNumberBR } from '../../lib/analytics';
import { mapRealBooksToCatalogItems } from '../../lib/catalogAdapter';
import {
  COVER_WIDTH_MAX,
  COVER_WIDTH_MIN,
  LibraryPreviewSortKey,
  LibraryPreviewState,
  LibraryPreviewSpecialFlag,
  LibraryPreviewViewMode,
  PreviewCatalogItem,
  SORT_KEY_LABELS,
  SPECIAL_FLAG_LABELS,
  VIEW_MODE_LABELS,
  clampCoverWidth,
  createEmptyPreviewFilters,
  filterAndSortPreviewItems,
  getActiveFilterChips,
  getAvailablePreviewGenres,
  getQuickRecordNeighbors,
  getSiblingEditions,
  getWorkEditionCountMap,
  groupFilteredPreviewWorks,
  removeFilterChip,
  toggleExpandedWorkId,
  togglePreviewSelection,
} from '../../data/libraryPreview';
import { CoverGalleryCard } from '../library/CoverGalleryCard';
import { CompactListView } from '../library/CompactListView';
import { LibraryQuickRecordDrawer } from '../library/LibraryQuickRecordDrawer';
import { TrashConfirmDialog } from '../library/TrashConfirmDialog';

interface LibraryViewProps {
  books: Book[];
  bookcases: Bookcase[];
  editions: Edition[];
  copies?: Copy[];
  authorsById: Map<string, Author>;
  seriesById: Map<string, Series>;
  previewState: LibraryPreviewState;
  onChangePreviewState: (
    updater: (prev: LibraryPreviewState) => LibraryPreviewState
  ) => void;
  onOpenBookDetail: (bookId: string) => void;
  onEditBook: (bookId: string) => void;
  onUpdateStatus: (bookId: string, status: ReadingStatus) => void;
  onDeleteBook: (bookId: string) => void;
  onRestoreBook: (bookId: string) => void;
  onRelocateBooks: (bookIds: string[]) => void;
  onOpenNewBook: () => void;
  onOpenReader: () => void;
  onOpenAuthors: () => void;
  onInspectBookcaseLocation: (locationCode: string | null) => void;
}

const VIEW_MODES: LibraryPreviewViewMode[] = ['capas', 'lista', 'tabela', 'colecoes'];

const SORT_OPTIONS: LibraryPreviewSortKey[] = [
  'recentes',
  'titulo',
  'autor',
  'localizacao',
  'paginas',
];

const SPECIAL_FLAGS: LibraryPreviewSpecialFlag[] = [
  'todos',
  'sem_capa',
  'sem_localizacao',
  'sem_classificacao',
  'duas_edicoes',
  'em_serie',
  'revisao',
];

export function LibraryView({
  books,
  bookcases,
  editions,
  copies,
  authorsById,
  seriesById,
  previewState,
  onChangePreviewState,
  onOpenBookDetail,
  onEditBook,
  onUpdateStatus,
  onDeleteBook,
  onRestoreBook,
  onRelocateBooks,
  onOpenNewBook,
  onOpenReader,
  onOpenAuthors,
  onInspectBookcaseLocation,
}: LibraryViewProps) {
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [trashTarget, setTrashTarget] = useState<PreviewCatalogItem | null>(null);
  const [lastTrashedReal, setLastTrashedReal] = useState<PreviewCatalogItem | null>(null);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const lastTriggerElRef = useRef<HTMLElement | null>(null);
  const hasRestoredMountScrollRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktopViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const activeItems = useMemo(
    () =>
      mapRealBooksToCatalogItems({
        books,
        bookcases,
        authorsById,
        seriesById,
        editions,
        copies,
      }),
    [authorsById, bookcases, books, copies, editions, seriesById]
  );

  const isEmptyCollection = activeItems.length === 0;

  const availableGenres = useMemo(
    () => getAvailablePreviewGenres(activeItems),
    [activeItems]
  );

  const workEditionCounts = useMemo(
    () => getWorkEditionCountMap(activeItems),
    [activeItems]
  );

  const filteredItems = useMemo(
    () =>
      filterAndSortPreviewItems(activeItems, previewState.filters, previewState.sortKey),
    [activeItems, previewState.filters, previewState.sortKey]
  );

  const groupedWorks = useMemo(
    () => groupFilteredPreviewWorks(filteredItems, activeItems, previewState.sortKey),
    [filteredItems, activeItems, previewState.sortKey]
  );

  const totalWorksCount = useMemo(
    () => new Set(activeItems.map((i) => i.workId)).size,
    [activeItems]
  );

  const activeChips = useMemo(
    () =>
      getActiveFilterChips(previewState.filters, {
        bookcases,
        authorsById,
        seriesById,
      }),
    [authorsById, bookcases, previewState.filters, seriesById]
  );

  const isImplementedView =
    !previewState.provisional &&
    !previewState.fullRecord &&
    (previewState.viewMode === 'capas' || previewState.viewMode === 'lista');

  // Restore saved scroll position when returning to Capas or Lista
  useEffect(() => {
    if (!isImplementedView) return;
    const savedTop = previewState.scrollY;
    if (savedTop <= 0 && !hasRestoredMountScrollRef.current) {
      hasRestoredMountScrollRef.current = true;
      return;
    }
    hasRestoredMountScrollRef.current = true;
    const frameId = requestAnimationFrame(() => {
      window.scrollTo({ top: savedTop, behavior: 'instant' as ScrollBehavior });
    });
    return () => cancelAnimationFrame(frameId);
  }, [isImplementedView, previewState.viewMode]);

  // Persist live scrollY in memory whenever the user scrolls Capas or Lista
  useEffect(() => {
    if (!isImplementedView) return;
    const isModalSheetOpen = Boolean(previewState.quickRecordItemId) && !isDesktopViewport;
    if (isModalSheetOpen) return;

    const onScroll = () => {
      const y = window.scrollY;
      onChangePreviewState((prev) =>
        Math.abs(prev.scrollY - y) < 4 ? prev : { ...prev, scrollY: y }
      );
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [
    isImplementedView,
    previewState.quickRecordItemId,
    isDesktopViewport,
    onChangePreviewState,
  ]);

  const quickRecordItem = useMemo(() => {
    if (!previewState.quickRecordItemId) return null;
    return activeItems.find((item) => item.id === previewState.quickRecordItemId) ?? null;
  }, [activeItems, previewState.quickRecordItemId]);

  const quickRecordSiblings = useMemo(() => {
    if (!quickRecordItem) return [];
    return getSiblingEditions(activeItems, quickRecordItem.workId);
  }, [activeItems, quickRecordItem]);

  const quickRecordNeighbors = useMemo(
    () =>
      getQuickRecordNeighbors(
        previewState.viewMode,
        filteredItems,
        groupedWorks,
        quickRecordItem?.id ?? null
      ),
    [previewState.viewMode, filteredItems, groupedWorks, quickRecordItem?.id]
  );

  const useDockedQuickRecord =
    (previewState.viewMode === 'capas' || previewState.viewMode === 'lista') &&
    isDesktopViewport &&
    Boolean(quickRecordItem);

  const editionIndexById = useMemo(() => {
    const indexMap = new Map<string, number>();
    const grouped = new Map<string, PreviewCatalogItem[]>();
    for (const item of activeItems) {
      const list = grouped.get(item.workId) ?? [];
      list.push(item);
      grouped.set(item.workId, list);
    }
    for (const [, list] of grouped) {
      const sorted = [...list].sort(
        (a, b) => a.publicationYear - b.publicationYear || a.copyCode.localeCompare(b.copyCode)
      );
      sorted.forEach((item, idx) => indexMap.set(item.id, idx + 1));
    }
    return indexMap;
  }, [activeItems]);

  const handleSelectViewMode = (mode: LibraryPreviewViewMode) => {
    const currentY = isImplementedView ? window.scrollY : previewState.scrollY;
    onChangePreviewState((prev) => ({
      ...prev,
      viewMode: mode,
      lastActiveViewMode:
        mode === 'capas' || mode === 'lista' ? mode : prev.lastActiveViewMode,
      fullRecord: null,
      provisional: null,
      quickRecordItemId: null,
      scrollY: currentY,
    }));
  };

  const handleOpenFullRecordPage = useCallback(
    (item: PreviewCatalogItem) => {
      onOpenBookDetail(item.id);
    },
    [onOpenBookDetail]
  );

  const handleOpenQuickRecord = (item: PreviewCatalogItem, triggerEl: HTMLElement | null) => {
    lastTriggerElRef.current = triggerEl;
    const currentY = window.scrollY;
    onChangePreviewState((prev) => ({
      ...prev,
      scrollY: currentY,
      quickRecordItemId: item.id,
    }));
  };

  const handleToggleExpandWork = (workId: string) => {
    onChangePreviewState((prev) => ({
      ...prev,
      expandedWorkIds: toggleExpandedWorkId(prev.expandedWorkIds, workId),
    }));
  };

  const handleToggleSelectIds = (ids: string[]) => {
    onChangePreviewState((prev) => {
      const allSelected = ids.every((id) => prev.selectedIds.includes(id));
      const nextSelected = allSelected
        ? prev.selectedIds.filter((id) => !ids.includes(id))
        : Array.from(new Set([...prev.selectedIds, ...ids]));
      return {
        ...prev,
        selectedIds: nextSelected,
      };
    });
  };

  const handleCloseQuickRecord = useCallback(() => {
    const closedItemId = quickRecordItem?.id ?? null;
    const closedWorkId = quickRecordItem?.workId ?? null;

    onChangePreviewState((prev) => ({
      ...prev,
      quickRecordItemId: null,
    }));

    requestAnimationFrame(() => {
      let targetEl: HTMLElement | null = null;
      if (closedItemId) {
        targetEl = document.querySelector<HTMLElement>(
          `[data-quick-focus-id="${closedItemId}"]`
        );
      }
      if (!targetEl && closedWorkId) {
        targetEl = document.querySelector<HTMLElement>(
          `[data-work-focus-id="${closedWorkId}"]`
        );
      }
      if (!targetEl) {
        targetEl = lastTriggerElRef.current;
      }
      targetEl?.focus({ preventScroll: true });
    });
  }, [onChangePreviewState, quickRecordItem?.id, quickRecordItem?.workId]);

  const handleNavigateQuickRecord = (targetId: string | null) => {
    if (!targetId) return;
    onChangePreviewState((prev) => ({
      ...prev,
      quickRecordItemId: targetId,
    }));
  };

  const handleSelectQuickRecordEdition = (itemId: string) => {
    onChangePreviewState((prev) => {
      const target = activeItems.find((i) => i.id === itemId);
      const nextExpanded =
        prev.viewMode === 'lista' &&
        target &&
        !prev.expandedWorkIds.includes(target.workId)
          ? [...prev.expandedWorkIds, target.workId]
          : prev.expandedWorkIds;
      return {
        ...prev,
        quickRecordItemId: itemId,
        expandedWorkIds: nextExpanded,
      };
    });
  };

  const handleClickAuthor = () => {
    onOpenAuthors();
  };

  const handleToggleSelectionMode = () => {
    onChangePreviewState((prev) => ({
      ...prev,
      selectionMode: !prev.selectionMode,
    }));
  };

  const handleToggleSelectItem = (id: string) => {
    onChangePreviewState((prev) => ({
      ...prev,
      selectedIds: togglePreviewSelection(prev.selectedIds, id),
    }));
  };

  const handleSelectAllVisible = () => {
    const visibleIds = filteredItems.map((i) => i.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => previewState.selectedIds.includes(id));

    onChangePreviewState((prev) => ({
      ...prev,
      selectedIds: allSelected
        ? prev.selectedIds.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...prev.selectedIds, ...visibleIds])),
    }));
  };

  const handleClearSelection = () => {
    onChangePreviewState((prev) => ({
      ...prev,
      selectedIds: [],
      selectionMode: false,
    }));
  };

  const handleStatusUpdate = (itemId: string, status: ReadingStatus) => {
    const target = activeItems.find((i) => i.id === itemId);
    onUpdateStatus(itemId, status);
    if (target) {
      setInlineNotice(
        `Status de “${target.title}” (${target.copyCode}) alterado para ${READING_STATUS_SINGULAR[status]}.`
      );
    }
  };

  const handleConfirmTrash = (itemId: string) => {
    const target = activeItems.find((i) => i.id === itemId) ?? null;
    setTrashTarget(null);
    onDeleteBook(itemId);
    onChangePreviewState((prev) => ({
      ...prev,
      selectedIds: prev.selectedIds.filter((id) => id !== itemId),
      quickRecordItemId: prev.quickRecordItemId === itemId ? null : prev.quickRecordItemId,
    }));
    if (target) {
      setLastTrashedReal(target);
      setInlineNotice(
        `Exemplar ${target.copyCode} — “${target.title}” movido para a lixeira.`
      );
    }
  };

  const handleUndoTrash = () => {
    if (!lastTrashedReal) return;
    const restoredItem = lastTrashedReal;
    onRestoreBook(restoredItem.id);
    setLastTrashedReal(null);
    setInlineNotice(
      `Exemplar ${restoredItem.copyCode} — “${restoredItem.title}” restaurado no acervo.`
    );
  };

  const selectedItems = useMemo(
    () => activeItems.filter((item) => previewState.selectedIds.includes(item.id)),
    [activeItems, previewState.selectedIds]
  );

  const visibleSelectedCount = useMemo(
    () =>
      filteredItems.filter((item) => previewState.selectedIds.includes(item.id)).length,
    [filteredItems, previewState.selectedIds]
  );

  const filteredSummaryText = isEmptyCollection
    ? previewState.viewMode === 'lista'
      ? '0 obras'
      : '0 exemplares'
    : previewState.viewMode === 'lista'
    ? activeChips.length > 0
      ? `Exibindo ${formatNumberBR(groupedWorks.length)} de ${formatNumberBR(totalWorksCount)} obras (${formatNumberBR(filteredItems.length)} exemplares)`
      : `${formatNumberBR(totalWorksCount)} obras · ${formatNumberBR(activeItems.length)} exemplares`
    : activeChips.length > 0
    ? `Exibindo ${formatNumberBR(filteredItems.length)} de ${formatNumberBR(activeItems.length)} exemplares`
    : `${formatNumberBR(activeItems.length)} exemplares`;

  const trashEditionTotal = trashTarget
    ? workEditionCounts.get(trashTarget.workId) ?? 1
    : 1;
  const trashEditionIndex = trashTarget
    ? editionIndexById.get(trashTarget.id) ?? 1
    : 1;

  const nonFilterQueryActiveCount = activeChips.filter((c) => c.key !== 'query').length;

  return (
    <div className="space-y-4 pb-10">
      {/* Page Header: Title, filtered total, discreet preview label, scenario toggle */}
      <section
        aria-label="Cabeçalho da Biblioteca"
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-3"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-display text-[clamp(1.5rem,2.1vw,1.85rem)] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-[1.15]">
              Biblioteca
            </h2>
            <span
              data-testid="filtered-total"
              className="text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] tabular-nums"
            >
              {filteredSummaryText}
            </span>
          </div>
          <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
            Acervo local · alterações salvas automaticamente neste aparelho
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenReader}
            className="min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap"
          >
            Leitor USB
          </button>
          <button
            type="button"
            onClick={onOpenNewBook}
            className="min-h-[36px] px-3 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12.5px] font-medium transition-colors whitespace-nowrap"
          >
            Cadastrar livro
          </button>
        </div>
      </section>

      {/* Sticky Toolbar: stays visible during scroll, compact on desktop & mobile */}
      <div
        data-testid="library-sticky-toolbar"
        className="sticky top-14 z-10 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-2 bg-[#f7f8f9]/95 dark:bg-[#0e1217]/95 backdrop-blur-sm border-y border-[#e3e6ea] dark:border-[#26303d] space-y-2"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          {/* Ordered primary controls: Capas | Lista | Tabela | Coleções, then Filtrar, Ordenar, Selecionar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 min-w-0">
            <div
              role="tablist"
              aria-label="Visualizações da Biblioteca"
              className="grid grid-cols-4 sm:inline-flex items-center p-0.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] shrink-0"
            >
              {VIEW_MODES.map((mode) => {
                const active = !previewState.provisional && previewState.viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectViewMode(mode)}
                    className={`min-h-[34px] px-2 sm:px-3 rounded-[4px] text-[12px] sm:text-[12.5px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                      active
                        ? 'bg-[#1e5641] dark:bg-[#2b7a5b] text-white'
                        : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                    }`}
                  >
                    {VIEW_MODE_LABELS[mode]}
                  </button>
                );
              })}
            </div>

            <span
              className="hidden sm:block h-5 w-px bg-[#e3e6ea] dark:bg-[#26303d] shrink-0"
              aria-hidden="true"
            />

            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              {/* Filtrar */}
              <button
                type="button"
                onClick={() => setFilterPanelOpen((prev) => !prev)}
                aria-expanded={filterPanelOpen}
                aria-controls="biblioteca-painel-filtros"
                className={`min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-[5px] border text-[12px] sm:text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                  filterPanelOpen || nonFilterQueryActiveCount > 0
                    ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                    : 'border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>Filtrar</span>
                {nonFilterQueryActiveCount > 0 && (
                  <span className="font-mono-num text-[11px] font-semibold">
                    ({nonFilterQueryActiveCount})
                  </span>
                )}
              </button>

              {/* Ordenar */}
              <div className="relative inline-flex items-center min-w-0 flex-1 sm:flex-initial">
                <ArrowUpDown
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-[#6e7887] dark:text-[#8b98a8] absolute left-2.5 pointer-events-none"
                />
                <label htmlFor="biblioteca-ordenar" className="sr-only">
                  Ordenar exemplares
                </label>
                <select
                  id="biblioteca-ordenar"
                  aria-label="Ordenar"
                  value={previewState.sortKey}
                  onChange={(e) =>
                    onChangePreviewState((prev) => ({
                      ...prev,
                      sortKey: e.target.value as LibraryPreviewSortKey,
                    }))
                  }
                  className="w-full sm:w-auto min-h-[34px] sm:min-h-[36px] pl-8 pr-5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[12px] sm:text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  {SORT_OPTIONS.map((key) => (
                    <option key={key} value={key}>
                      {SORT_KEY_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Selecionar */}
              <button
                type="button"
                onClick={handleToggleSelectionMode}
                aria-pressed={previewState.selectionMode}
                className={`min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-[5px] border text-[12px] sm:text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                  previewState.selectionMode || previewState.selectedIds.length > 0
                    ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                    : 'border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                <span>Selecionar</span>
                {previewState.selectedIds.length > 0 && (
                  <span className="font-mono-num text-[11px] font-semibold">
                    ({previewState.selectedIds.length})
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Desktop inline search inside sticky bar */}
          <div className="hidden xl:flex items-center gap-2 min-w-0 flex-1 max-w-[300px] justify-end">
            <div className="relative w-full">
              <Search
                aria-hidden="true"
                className="w-3.5 h-3.5 text-[#6e7887] dark:text-[#8b98a8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={previewState.filters.query}
                onChange={(e) =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    filters: { ...prev.filters, query: e.target.value },
                  }))
                }
                placeholder="Buscar título, autor ou local..."
                aria-label="Buscar na biblioteca"
                className="w-full h-[36px] pl-8 pr-8 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[12.5px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#6e7887] dark:placeholder:text-[#7f8b9b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              />
              {previewState.filters.query && (
                <button
                  type="button"
                  onClick={() =>
                    onChangePreviewState((prev) => ({
                      ...prev,
                      filters: { ...prev.filters, query: '' },
                    }))
                  }
                  aria-label="Limpar busca"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Active removable filters row */}
        {!isEmptyCollection && activeChips.length > 0 && (
          <div
            aria-label="Filtros ativos"
            className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#e8ebef] dark:border-[#202935]"
          >
            <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mr-0.5">
              Filtros ativos:
            </span>
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    filters: removeFilterChip(prev.filters, chip.key),
                  }))
                }
                aria-label={`Remover filtro ${chip.label}: ${chip.valueLabel}`}
                className="min-h-[30px] pl-2.5 pr-1.5 inline-flex items-center gap-1.5 rounded-[4px] border border-[#cfe0d8] dark:border-[#294d3e] bg-[#ffffff] dark:bg-[#151b23] text-[12px] text-[#121820] dark:text-[#e8edf3] hover:border-[#1e5641] dark:hover:border-[#3b9c76] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <span className="text-[#6e7887] dark:text-[#8b98a8]">{chip.label}:</span>
                <span className="font-medium">{chip.valueLabel}</span>
                <X className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
              </button>
            ))}

            <button
              type="button"
              onClick={() =>
                onChangePreviewState((prev) => ({
                  ...prev,
                  filters: createEmptyPreviewFilters(),
                }))
              }
              className="min-h-[30px] px-2 text-[12px] font-medium text-[#8b2635] dark:text-[#f08b97] hover:underline whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]/40 rounded-[4px]"
            >
              Limpar todos
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Filter Panel (opened via Filtrar) */}
      {filterPanelOpen && (
        <section
          id="biblioteca-painel-filtros"
          aria-label="Opções de filtro"
          className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Refinar catálogo
            </h3>
            <button
              type="button"
              onClick={() => setFilterPanelOpen(false)}
              className="min-h-[32px] px-2 text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Fechar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="filtro-status"
                className="block text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]"
              >
                Status de leitura
              </label>
              <select
                id="filtro-status"
                value={previewState.filters.status}
                onChange={(e) =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    filters: {
                      ...prev.filters,
                      status: e.target.value as ReadingStatus | 'todos',
                    },
                  }))
                }
                className="w-full h-10 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <option value="todos">Todos os status</option>
                {(Object.keys(READING_STATUS_LABELS) as ReadingStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {READING_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="filtro-genero"
                className="block text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]"
              >
                Gênero
              </label>
              <select
                id="filtro-genero"
                value={previewState.filters.genre}
                onChange={(e) =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    filters: { ...prev.filters, genre: e.target.value },
                  }))
                }
                className="w-full h-10 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <option value="">Todos os gêneros</option>
                {availableGenres.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="filtro-estante"
                className="block text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]"
              >
                Estante
              </label>
              <select
                id="filtro-estante"
                value={previewState.filters.bookcaseCode}
                onChange={(e) =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    filters: { ...prev.filters, bookcaseCode: e.target.value },
                  }))
                }
                className="w-full h-10 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <option value="">Todas as estantes</option>
                {bookcases.map((bc) => (
                  <option key={bc.id} value={bc.code}>
                    {bc.code} — {bc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="filtro-criterio"
                className="block text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]"
              >
                Critério editorial
              </label>
              <select
                id="filtro-criterio"
                value={previewState.filters.flag}
                onChange={(e) =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    filters: {
                      ...prev.filters,
                      flag: e.target.value as LibraryPreviewSpecialFlag,
                    },
                  }))
                }
                className="w-full h-10 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                {SPECIAL_FLAGS.map((flag) => (
                  <option key={flag} value={flag}>
                    {SPECIAL_FLAG_LABELS[flag]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>
      )}

      {/* Selection bar (when selectionMode is active or items are selected) */}
      {!isEmptyCollection &&
        (previewState.selectionMode || previewState.selectedIds.length > 0) && (
          <section
            aria-label="Ações de seleção"
            className="border border-[#cfe0d8] dark:border-[#264a3c] bg-[#f2f7f4] dark:bg-[#13241d] rounded-[6px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
              <span className="font-mono-num font-semibold text-[#1e5641] dark:text-[#86d9b3]">
                {previewState.selectedIds.length} selecionado(s)
              </span>
              <button
                type="button"
                onClick={handleSelectAllVisible}
                className="min-h-[34px] px-2.5 rounded-[4px] border border-[#cfe0d8] dark:border-[#2a5242] bg-white/80 dark:bg-[#151b23] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-white dark:hover:bg-[#1c2430] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                {filteredItems.length > 0 && visibleSelectedCount === filteredItems.length
                  ? 'Desmarcar visíveis'
                  : `Selecionar visíveis (${filteredItems.length})`}
              </button>
              <button
                type="button"
                onClick={handleClearSelection}
                className="min-h-[34px] px-2 text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] whitespace-nowrap"
              >
                Encerrar seleção
              </button>
            </div>

            {selectedItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRelocateBooks(selectedItems.map((i) => i.id))}
                  className="min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[12px] font-medium whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                  Realocar ({selectedItems.length})
                </button>
              </div>
            )}
          </section>
        )}

      {/* Inline feedback / undo trash */}
      {(inlineNotice || lastTrashedReal) && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-[5px] border border-[#cfe0d8] dark:border-[#244739] bg-[#f2f7f4] dark:bg-[#14261f] text-[12.5px] text-[#1e5641] dark:text-[#86d9b3]"
        >
          <span>
            {inlineNotice ??
              `Exemplar ${lastTrashedReal?.copyCode} movido para a lixeira.`}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {lastTrashedReal && (
              <button
                type="button"
                onClick={handleUndoTrash}
                className="min-h-[32px] px-2.5 inline-flex items-center gap-1 rounded-[4px] border border-[#1e5641]/35 dark:border-[#6fd1a6]/40 bg-white dark:bg-[#151b23] text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1c2f27] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Desfazer
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setInlineNotice(null);
                setLastTrashedReal(null);
              }}
              aria-label="Dispensar aviso"
              className="p-1.5 rounded hover:bg-black/5 dark:hover:bg-white/5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sub-bar (non-sticky): Search on compact viewports + view-specific hint / cover width slider */}
      {isImplementedView && !isEmptyCollection && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search input for viewports below xl */}
          <div className="relative flex-1 max-w-md xl:hidden">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#6e7887] dark:text-[#8b98a8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={previewState.filters.query}
              onChange={(e) =>
                onChangePreviewState((prev) => ({
                  ...prev,
                  filters: { ...prev.filters, query: e.target.value },
                }))
              }
              placeholder="Buscar título, autor, local ou ISBN..."
              aria-label="Buscar na biblioteca"
              className="w-full h-10 pl-9 pr-9 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[13px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#6e7887] dark:placeholder:text-[#7f8b9b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            />
            {previewState.filters.query && (
              <button
                type="button"
                onClick={() =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    filters: { ...prev.filters, query: '' },
                  }))
                }
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="hidden xl:block text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
            {previewState.viewMode === 'lista'
              ? 'Selecione uma obra ou expanda exemplares para abrir a ficha rápida ao lado.'
              : 'Clique na capa para abrir a ficha rápida.'}
          </div>

          {/* Adjustable cover width control (Capas only) */}
          {previewState.viewMode === 'capas' && (
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="largura-capas"
                className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] whitespace-nowrap"
              >
                Largura das capas
              </label>
              <button
                type="button"
                onClick={() =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    coverWidth: clampCoverWidth(prev.coverWidth - 16),
                  }))
                }
                aria-label="Diminuir largura das capas"
                disabled={previewState.coverWidth <= COVER_WIDTH_MIN}
                className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                id="largura-capas"
                type="range"
                min={COVER_WIDTH_MIN}
                max={COVER_WIDTH_MAX}
                step={8}
                value={previewState.coverWidth}
                onChange={(e) =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    coverWidth: clampCoverWidth(Number(e.target.value)),
                  }))
                }
                aria-valuetext={`${previewState.coverWidth} pixels`}
                className="w-24 sm:w-28 accent-[#1e5641] dark:accent-[#3b9c76] cursor-pointer"
              />
              <button
                type="button"
                onClick={() =>
                  onChangePreviewState((prev) => ({
                    ...prev,
                    coverWidth: clampCoverWidth(prev.coverWidth + 16),
                  }))
                }
                aria-label="Aumentar largura das capas"
                disabled={previewState.coverWidth >= COVER_WIDTH_MAX}
                className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] w-[42px] text-right">
                {previewState.coverWidth}px
              </span>
            </div>
          )}
        </div>
      )}

      {/* Main Content Area */}
      {isEmptyCollection ? (
        /* Distinct State 1: Empty Collection (Acervo vazio) */
        <section
          data-testid="empty-collection-state"
          aria-label="Acervo vazio"
          className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-6 sm:p-10 space-y-5"
        >
          <div className="max-w-lg space-y-2">
            <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.015em] text-balance">
              Sua biblioteca ainda está vazia
            </h3>
            <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
              Nenhum exemplar foi cadastrado neste aparelho ainda. Use o leitor de código de barras
              USB ou cadastre um livro manualmente para começar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenReader}
              className="min-h-[42px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              Abrir leitor USB
            </button>

            <button
              type="button"
              onClick={onOpenNewBook}
              className="min-h-[42px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Cadastrar primeiro livro
            </button>
          </div>
        </section>
      ) : filteredItems.length === 0 ? (
        /* Distinct State 2: Search or Filter with No Results (Busca sem resultados) */
        <section
          data-testid="no-search-results-state"
          aria-label="Busca sem resultados"
          className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-6 sm:p-10 space-y-4"
        >
          <div className="max-w-lg space-y-2">
            <h3 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.015em]">
              Nenhum exemplar corresponde à busca atual
            </h3>
            <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
              Seu acervo tem{' '}
              <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                {formatNumberBR(activeItems.length)}
              </strong>{' '}
              exemplares, mas nenhum atende à combinação atual de busca e filtros. Remova um filtro
              acima ou redefina os critérios.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                onChangePreviewState((prev) => ({
                  ...prev,
                  filters: createEmptyPreviewFilters(),
                }))
              }
              className="min-h-[42px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
            >
              Limpar busca e filtros
            </button>

            <button
              type="button"
              onClick={() => setFilterPanelOpen(true)}
              className="min-h-[42px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Ajustar filtros
            </button>
          </div>
        </section>
      ) : previewState.viewMode === 'tabela' ? (
        <section
          aria-label="Tabela do acervo"
          className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-x-auto"
        >
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[11.5px] uppercase tracking-wide text-[#6e7887] dark:text-[#8b98a8] bg-[#f7f8f9] dark:bg-[#11161d]">
                <th className="py-2.5 px-3 font-medium">Título</th>
                <th className="py-2.5 px-3 font-medium">Autoria</th>
                <th className="py-2.5 px-3 font-medium">Local</th>
                <th className="py-2.5 px-3 font-medium">ISBN</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0f3] dark:divide-[#202935]">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#f7f8f9] dark:hover:bg-[#1a222d]">
                  <td className="py-2.5 px-3 font-medium text-[#121820] dark:text-[#e8edf3]">
                    <button
                      type="button"
                      onClick={() => onOpenBookDetail(item.id)}
                      className="text-left hover:underline"
                    >
                      {item.title}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-[#4e5968] dark:text-[#a7b1bf]">
                    {item.author}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-[12px] text-[#1e5641] dark:text-[#6fd1a6]">
                    {item.locationCode ?? 'Sem local'}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                    {item.isbn || '—'}
                  </td>
                  <td className="py-2.5 px-3 text-[#4e5968] dark:text-[#a7b1bf]">
                    {READING_STATUS_SINGULAR[item.status]}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditBook(item.id)}
                      className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline mr-3"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrashTarget(item)}
                      className="text-[12px] font-medium text-[#8b2635] dark:text-[#f08b97] hover:underline"
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : previewState.viewMode === 'colecoes' ? (
        <section aria-label="Coleções e gêneros" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from(
            filteredItems.reduce((map, item) => {
              const key = item.seriesName || item.genre || 'Sem classificação';
              const list = map.get(key) ?? [];
              list.push(item);
              map.set(key, list);
              return map;
            }, new Map<string, PreviewCatalogItem[]>())
          ).map(([groupLabel, list]) => (
            <div
              key={groupLabel}
              className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[17px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                  {groupLabel}
                </h3>
                <span className="font-mono-num text-[12px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                  {list.length} ex.
                </span>
              </div>
              <ul className="space-y-1 text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                {list.slice(0, 6).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenBookDetail(item.id)}
                      className="truncate hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline text-left"
                    >
                      {item.title}
                    </button>
                    <span className="font-mono-num text-[11px] text-[#6e7887] shrink-0">
                      {item.locationCode ?? '—'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : previewState.viewMode === 'lista' ? (
        /* Compact List View + Desktop ~390px side panel without hiding active row */
        <div
          data-testid="list-workspace"
          className={
            useDockedQuickRecord
              ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-4 items-start'
              : ''
          }
        >
          <CompactListView
            works={groupedWorks}
            expandedWorkIds={previewState.expandedWorkIds}
            activeItemId={quickRecordItem?.id ?? null}
            selectedIds={previewState.selectedIds}
            selectionMode={previewState.selectionMode}
            isSplitOpen={useDockedQuickRecord}
            onToggleExpandWork={handleToggleExpandWork}
            onSelectExemplar={handleOpenQuickRecord}
            onToggleSelectIds={handleToggleSelectIds}
            onRequestTrash={(target) => setTrashTarget(target)}
          />

          {useDockedQuickRecord && (
            <LibraryQuickRecordDrawer
              item={quickRecordItem}
              siblingEditions={quickRecordSiblings}
              neighbors={quickRecordNeighbors}
              mode="docked"
              onClose={handleCloseQuickRecord}
              onNavigatePrev={() => handleNavigateQuickRecord(quickRecordNeighbors.prevId)}
              onNavigateNext={() => handleNavigateQuickRecord(quickRecordNeighbors.nextId)}
              onSelectEdition={handleSelectQuickRecordEdition}
              onUpdateStatus={handleStatusUpdate}
              onClickAuthor={handleClickAuthor}
              onOpenFullRecord={(target) => handleOpenFullRecordPage(target)}
              onOpenAddCover={(target) => onOpenBookDetail(target.id)}
              onEdit={(target) => onEditBook(target.id)}
              onRelocate={(target) => onRelocateBooks([target.id])}
              onLogReading={(target) => onOpenBookDetail(target.id)}
              onRequestTrash={(target) => setTrashTarget(target)}
            />
          )}
        </div>
      ) : (
        /* Populated 2:3 Cover Gallery + Desktop ~390px side panel keeping gallery visible */
        <div
          data-testid="covers-workspace"
          className={
            useDockedQuickRecord
              ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-4 items-start'
              : ''
          }
        >
          <section
            aria-label="Galeria de capas"
            data-testid="covers-gallery-grid"
            className="grid gap-4"
            style={{
              gridTemplateColumns: `repeat(auto-fill, minmax(min(${previewState.coverWidth}px, calc(50% - 0.5rem)), 1fr))`,
            }}
          >
            {filteredItems.map((item) => (
              <CoverGalleryCard
                key={item.id}
                item={item}
                editionIndex={editionIndexById.get(item.id) ?? 1}
                editionTotal={workEditionCounts.get(item.workId) ?? 1}
                active={quickRecordItem?.id === item.id}
                selected={previewState.selectedIds.includes(item.id)}
                selectionMode={previewState.selectionMode}
                onOpenQuickRecord={handleOpenQuickRecord}
                onToggleSelect={handleToggleSelectItem}
                onRequestTrash={(target) => setTrashTarget(target)}
                onQuickStatusChange={handleStatusUpdate}
                onOpenFullRecord={(target) => handleOpenFullRecordPage(target)}
              />
            ))}
          </section>

          {useDockedQuickRecord && (
            <LibraryQuickRecordDrawer
              item={quickRecordItem}
              siblingEditions={quickRecordSiblings}
              neighbors={quickRecordNeighbors}
              mode="docked"
              onClose={handleCloseQuickRecord}
              onNavigatePrev={() => handleNavigateQuickRecord(quickRecordNeighbors.prevId)}
              onNavigateNext={() => handleNavigateQuickRecord(quickRecordNeighbors.nextId)}
              onSelectEdition={handleSelectQuickRecordEdition}
              onUpdateStatus={handleStatusUpdate}
              onClickAuthor={handleClickAuthor}
              onOpenFullRecord={(target) => handleOpenFullRecordPage(target)}
              onOpenAddCover={(target) => onOpenBookDetail(target.id)}
              onEdit={(target) => onEditBook(target.id)}
              onRelocate={(target) => onRelocateBooks([target.id])}
              onLogReading={(target) => onOpenBookDetail(target.id)}
              onRequestTrash={(target) => setTrashTarget(target)}
            />
          )}
        </div>
      )}

      {/* Mobile Full-Screen Quick Record Sheet (< 1024px) */}
      {!useDockedQuickRecord && quickRecordItem && (
        <LibraryQuickRecordDrawer
          item={quickRecordItem}
          siblingEditions={quickRecordSiblings}
          neighbors={quickRecordNeighbors}
          mode="sheet"
          onClose={handleCloseQuickRecord}
          onNavigatePrev={() => handleNavigateQuickRecord(quickRecordNeighbors.prevId)}
          onNavigateNext={() => handleNavigateQuickRecord(quickRecordNeighbors.nextId)}
          onSelectEdition={handleSelectQuickRecordEdition}
          onUpdateStatus={handleStatusUpdate}
          onClickAuthor={handleClickAuthor}
          onOpenFullRecord={(target) => handleOpenFullRecordPage(target)}
          onOpenAddCover={(target) => onOpenBookDetail(target.id)}
          onEdit={(target) => onEditBook(target.id)}
          onRelocate={(target) => onRelocateBooks([target.id])}
          onLogReading={(target) => onOpenBookDetail(target.id)}
          onRequestTrash={(target) => setTrashTarget(target)}
        />
      )}

      {/* Exemplar-specific Trash Confirmation Dialog */}
      <TrashConfirmDialog
        item={trashTarget}
        editionIndex={trashEditionIndex}
        editionTotal={trashEditionTotal}
        onCancel={() => setTrashTarget(null)}
        onConfirm={handleConfirmTrash}
      />
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Book,
  LibraryFilterPreset,
  LibraryState,
  QuickActionId,
  ViewId,
} from './types/library';
import { useLibrary } from './hooks/useLibrary';
import { MobileBottomNav, Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/views/DashboardView';
import { LibraryView } from './components/views/LibraryView';
import { ShelvesView } from './components/views/ShelvesView';
import { AuthorsView } from './components/views/AuthorsView';
import { SeriesView } from './components/views/SeriesView';
import { ReadingsView } from './components/views/ReadingsView';
import { StatsView } from './components/views/StatsView';
import { ExploreTab, ExploreView } from './components/views/ExploreView';
import { PendingView } from './components/views/PendingView';
import { TrashView } from './components/views/TrashView';
import { SettingsView } from './components/views/SettingsView';
import { ProfileView } from './components/views/ProfileView';
import { BookFormInitial, BookFormModal } from './components/modals/BookFormModal';
import { BookDetailDrawer } from './components/modals/BookDetailDrawer';
import { BarcodeScannerModal } from './components/modals/BarcodeScannerModal';
import { BulkImportModal } from './components/modals/BulkImportModal';
import { RelocateBooksModal } from './components/modals/RelocateBooksModal';
import { RandomDrawModal } from './components/modals/RandomDrawModal';
import { SearchPaletteModal } from './components/modals/SearchPaletteModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import {
  FavoriteItem,
  GlobalSearchHit,
  NavigationHistoryEntry,
  NotificationFilter,
  NotificationItem,
  RecentSearchEntry,
  addRecentSearchEntry,
  countUnreadNotifications,
  formatFavoriteTargetKey,
  isFavoritePinned,
  renameFavoriteItem,
  reorderFavoritesList,
  toggleFavoritePin,
} from './data/globalShellPreview';
import { getViewBreadcrumb } from './lib/navigation';
import {
  DashboardLayoutConfig,
  PreviewSectionId,
  createDefaultLayoutConfig,
} from './data/dashboardPreview';
import {
  LibraryPreviewState,
  applyDashboardPresetToPreview,
  createInitialLibraryPreviewState,
  getActiveFilterChips,
  hasActivePreviewFilters,
} from './data/libraryPreview';
import {
  IntakePreviewScreen,
  IntakePreviewState,
  IntakeQueueItem,
  RealLibraryBookSummary,
  RealLibraryIsbnInfo,
  ScanEventEntry,
  appendManualBookToReaderQueue,
  appendScannedCode,
  applyAsyncLookupResult,
  createInitialIntakePreviewState,
  fixPhotoBatchItemCode,
  formatLocationCode,
  markQueueItemsForRetry,
  parseBulkListLines,
  processSmartScan,
  removeBulkListLine,
  replacePhotoBatchItemFile,
  sendBulkListToQueue,
  sendPhotosToQueue,
  undoLastReaderItem,
  updateBulkListLine,
} from './data/intakePreview';
import { IsbnLookupOutcome, sharedIsbnLookupQueue } from './lib/bookLookup';
import { getShelfLocationLabel, normalizeIsbn } from './lib/analytics';
import { resolveBookcaseAndShelfIds } from './lib/locationCodes';
import { computeShelfBaseCounts } from './lib/shelfPositioning';
import { playScanSound } from './lib/scanAudio';
import { ManualEntryPreviewView } from './components/intake/ManualEntryPreviewView';
import { ContinuousReaderPreviewView } from './components/intake/ContinuousReaderPreviewView';
import { BulkIntakePreviewView } from './components/intake/BulkIntakePreviewView';
import { IntakeQueueReviewView } from './components/intake/IntakeQueueReviewView';

function hydrateIntakeStateFromLibrary(
  saved: LibraryState['intake'] | undefined
): IntakePreviewState {
  const base = createInitialIntakePreviewState();
  if (!saved) return base;

  const hydratedQueue: IntakeQueueItem[] = Array.isArray(saved.queue)
    ? (saved.queue as IntakeQueueItem[]).map((item) => {
        if (item && item.lookupStatus === 'loading') {
          return {
            ...item,
            lookupStatus: 'service_unavailable' as const,
            lookupError:
              item.lookupError ||
              'Consulta interrompida ao recarregar a página.',
          };
        }
        return item;
      })
    : [];

  const listRawText = typeof saved.listRawText === 'string' ? saved.listRawText : '';

  return {
    ...base,
    defaults: {
      bookcaseCode: saved.defaults?.bookcaseCode || base.defaults.bookcaseCode,
      shelfNumber:
        typeof saved.defaults?.shelfNumber === 'number' && saved.defaults.shelfNumber >= 1
          ? saved.defaults.shelfNumber
          : base.defaults.shelfNumber,
      awaitingShelf: Boolean(saved.defaults?.awaitingShelf),
      status: saved.defaults?.status || base.defaults.status,
      keepDefaultsOnNext:
        saved.defaults?.keepDefaultsOnNext !== undefined
          ? saved.defaults.keepDefaultsOnNext
          : base.defaults.keepDefaultsOnNext,
    },
    readerPaused: Boolean(saved.readerPaused),
    soundEnabled: saved.soundEnabled !== undefined ? saved.soundEnabled : base.soundEnabled,
    bulkTab: saved.bulkTab || base.bulkTab,
    listRawText,
    listLines: listRawText
      ? parseBulkListLines(listRawText, undefined, new Map())
      : [],
    queue: hydratedQueue,
    scanEvents: Array.isArray(saved.scanEvents) ? (saved.scanEvents as ScanEventEntry[]) : [],
    manualSavedIds: Array.isArray(saved.manualSavedIds) ? saved.manualSavedIds : [],
    nextOrder:
      typeof saved.nextOrder === 'number' && saved.nextOrder >= 1
        ? saved.nextOrder
        : hydratedQueue.length + 1,
  };
}

function serializeIntakeSnapshot(state: IntakePreviewState): NonNullable<LibraryState['intake']> {
  return {
    defaults: {
      bookcaseCode: state.defaults.bookcaseCode,
      shelfNumber: state.defaults.shelfNumber,
      awaitingShelf: Boolean(state.defaults.awaitingShelf),
      status: state.defaults.status,
      keepDefaultsOnNext: state.defaults.keepDefaultsOnNext,
    },
    readerPaused: state.readerPaused,
    soundEnabled: state.soundEnabled,
    bulkTab: state.bulkTab,
    listRawText: state.listRawText,
    queue: state.queue,
    scanEvents: state.scanEvents.slice(0, 60),
    manualSavedIds: state.manualSavedIds,
    nextOrder: state.nextOrder,
  };
}

function hydrateDashboardLayout(
  saved: LibraryState['dashboardLayout'] | undefined
): DashboardLayoutConfig {
  const fallback = createDefaultLayoutConfig();
  if (!saved || !Array.isArray(saved.order) || !saved.visible) return fallback;
  const knownKeys = new Set<string>(fallback.order);
  const filteredOrder = saved.order.filter((k): k is PreviewSectionId => knownKeys.has(k));
  const missing = fallback.order.filter((k) => !filteredOrder.includes(k));
  const mergedVisible = { ...fallback.visible };
  for (const key of fallback.order) {
    if (typeof saved.visible[key] === 'boolean') {
      mergedVisible[key] = saved.visible[key];
    }
  }
  return {
    order: [...filteredOrder, ...missing],
    visible: mergedVisible,
  };
}

export default function App() {
  const lib = useLibrary();

  const [activeView, setActiveView] = useState<ViewId>('painel');
  const [exploreTab, setExploreTab] = useState<ExploreTab>('conexoes');
  const [exploreSeedBookId, setExploreSeedBookId] = useState<string | null>(null);
  const [shelfFocus, setShelfFocus] = useState<{ bookcaseId: string; shelfId: string } | null>(
    null
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [libraryPreview, setLibraryPreview] = useState<LibraryPreviewState>(() =>
    createInitialLibraryPreviewState()
  );
  const [favoritesExpanded, setFavoritesExpanded] = useState(true);
  const [notificationFilter, setNotificationFilter] = useState<NotificationFilter>('todas');
  const [navigationHistory, setNavigationHistory] = useState<NavigationHistoryEntry[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [intakeScreen, setIntakeScreen] = useState<IntakePreviewScreen>('none');
  const [intakeState, setIntakeState] = useState<IntakePreviewState>(() =>
    hydrateIntakeStateFromLibrary(lib.state.intake)
  );
  const intakeStateRef = useRef<IntakePreviewState>(intakeState);
  const lastSavedIntakeSnapshotRef = useRef<LibraryState['intake'] | undefined>(lib.state.intake);

  useEffect(() => {
    intakeStateRef.current = intakeState;
  }, [intakeState]);

  // Unified updater that updates both React state and persistent local repository snapshot
  const updateIntakeState = useCallback(
    (updater: (prev: IntakePreviewState) => IntakePreviewState) => {
      const next = updater(intakeStateRef.current);
      intakeStateRef.current = next;
      setIntakeState(next);
      const snap = serializeIntakeSnapshot(next);
      lastSavedIntakeSnapshotRef.current = snap;
      lib.saveIntakeSnapshot(snap);
    },
    [lib.saveIntakeSnapshot]
  );

  // Sync intake state cleanly if the user imports a full JSON backup, resets seed, or clears all data
  useEffect(() => {
    if (lib.state.intake !== lastSavedIntakeSnapshotRef.current) {
      lastSavedIntakeSnapshotRef.current = lib.state.intake;
      const fresh = hydrateIntakeStateFromLibrary(lib.state.intake);
      intakeStateRef.current = fresh;
      setIntakeState(fresh);
    }
  }, [lib.state.intake]);

  const favorites = useMemo<FavoriteItem[]>(
    () => (Array.isArray(lib.state.favorites) ? (lib.state.favorites as FavoriteItem[]) : []),
    [lib.state.favorites]
  );
  const notifications = useMemo<NotificationItem[]>(
    () =>
      Array.isArray(lib.state.notifications)
        ? (lib.state.notifications as NotificationItem[])
        : [],
    [lib.state.notifications]
  );
  const recentSearches = useMemo<RecentSearchEntry[]>(
    () =>
      Array.isArray(lib.state.recentSearches)
        ? (lib.state.recentSearches as RecentSearchEntry[])
        : [],
    [lib.state.recentSearches]
  );
  const dashboardLayout = useMemo<DashboardLayoutConfig>(
    () => hydrateDashboardLayout(lib.state.dashboardLayout),
    [lib.state.dashboardLayout]
  );

  // Modals & drawers
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [bookFormOpen, setBookFormOpen] = useState(false);
  const [bookFormInitial, setBookFormInitial] = useState<BookFormInitial | null>(null);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [relocateOpen, setRelocateOpen] = useState(false);
  const [relocateIds, setRelocateIds] = useState<string[]>([]);
  const [drawOpen, setDrawOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const selectedBook: Book | null = selectedBookId
    ? lib.state.books.find((b) => b.id === selectedBookId) ?? null
    : null;

  // Global keyboard shortcut Cmd/Ctrl+K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const captureHistoryEntry = (): NavigationHistoryEntry => ({
    view: activeView,
    label: getViewBreadcrumb(activeView).current,
    libraryPreset:
      activeView === 'biblioteca' && hasActivePreviewFilters(libraryPreview.filters)
        ? {
            query: libraryPreview.filters.query || undefined,
            status:
              libraryPreview.filters.status !== 'todos'
                ? libraryPreview.filters.status
                : undefined,
            genre: libraryPreview.filters.genre || undefined,
            flag:
              libraryPreview.filters.flag === 'sem_localizacao'
                ? 'sem_localizacao'
                : libraryPreview.filters.flag === 'sem_capa'
                  ? 'sem_capa'
                  : libraryPreview.filters.flag === 'duas_edicoes'
                    ? 'duplicados'
                    : libraryPreview.filters.flag === 'revisao'
                      ? 'revisao'
                      : libraryPreview.filters.flag === 'em_serie'
                        ? 'em_series'
                        : undefined,
          }
        : undefined,
    shelfFocus,
    intakeScreen,
  });

  const pushNavigationHistory = () => {
    const entry = captureHistoryEntry();
    setNavigationHistory((prev) => {
      const last = prev[prev.length - 1];
      if (
        last &&
        last.view === entry.view &&
        last.intakeScreen === entry.intakeScreen
      ) {
        return prev;
      }
      return [...prev, entry].slice(-12);
    });
  };

  const handleGoBack = () => {
    const last = navigationHistory[navigationHistory.length - 1];
    if (!last) return;
    setNavigationHistory((prev) => prev.slice(0, -1));
    setIntakeScreen(last.intakeScreen ?? 'none');
    setActiveView(last.view);
    if (last.view === 'biblioteca' && last.libraryPreset) {
      setLibraryPreview((prev) => applyDashboardPresetToPreview(prev, last.libraryPreset!));
    }
    if (last.shelfFocus) {
      setShelfFocus(last.shelfFocus);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleNavigate = (view: ViewId, preset?: LibraryFilterPreset) => {
    if (view !== activeView || intakeScreen !== 'none' || preset !== undefined) {
      pushNavigationHistory();
    }
    setIntakeScreen('none');
    setActiveView(view);
    if (view === 'biblioteca' && preset !== undefined) {
      setLibraryPreview((prev) => applyDashboardPresetToPreview(prev, preset));
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleClickBreadcrumbParent = (parentLabel: string) => {
    if (parentLabel === 'Organização') {
      handleNavigate('biblioteca');
    } else if (parentLabel === 'Experiência de leitura') {
      handleNavigate('leituras');
    } else if (parentLabel === 'Análises') {
      handleNavigate('estatisticas');
    } else if (parentLabel === 'Cadastrar') {
      handleGoBack();
    } else {
      handleNavigate('painel');
    }
  };

  const getCurrentFavoriteCandidate = (): Omit<FavoriteItem, 'id' | 'createdAtLabel'> => {
    if (activeView === 'biblioteca' && hasActivePreviewFilters(libraryPreview.filters)) {
      const chips = getActiveFilterChips(libraryPreview.filters, {
        bookcases: lib.state.bookcases,
        authorsById: lib.authorsById,
        seriesById: lib.seriesById,
      });
      const preset: LibraryFilterPreset = {};
      if (libraryPreview.filters.query.trim()) preset.query = libraryPreview.filters.query.trim();
      if (libraryPreview.filters.status !== 'todos') preset.status = libraryPreview.filters.status;
      if (libraryPreview.filters.genre) preset.genre = libraryPreview.filters.genre;
      if (libraryPreview.filters.authorId) preset.authorId = libraryPreview.filters.authorId;
      if (libraryPreview.filters.seriesId) preset.seriesId = libraryPreview.filters.seriesId;
      if (libraryPreview.filters.arcoCode) preset.arcoCode = libraryPreview.filters.arcoCode;
      if (libraryPreview.filters.bookcaseCode) {
        const bc = lib.state.bookcases.find((b) => b.code === libraryPreview.filters.bookcaseCode);
        if (bc) preset.bookcaseId = bc.id;
      }
      if (libraryPreview.filters.flag === 'sem_localizacao') preset.flag = 'sem_localizacao';
      else if (libraryPreview.filters.flag === 'sem_capa') preset.flag = 'sem_capa';
      else if (libraryPreview.filters.flag === 'sem_classificacao') preset.flag = 'sem_classificacao';
      else if (libraryPreview.filters.flag === 'duas_edicoes') preset.flag = 'duplicados';
      else if (libraryPreview.filters.flag === 'revisao') preset.flag = 'revisao';
      else if (libraryPreview.filters.flag === 'em_serie') preset.flag = 'em_series';

      const summaryLabel =
        chips.length === 1
          ? chips[0].valueLabel.replace(/[“”]/g, '')
          : chips.map((c) => c.valueLabel.replace(/[“”]/g, '')).join(' · ');

      return {
        targetKey: formatFavoriteTargetKey({ kind: 'consulta', view: 'biblioteca', filterPreset: preset }),
        kind: 'consulta',
        label: summaryLabel.slice(0, 32),
        originLabel: `Biblioteca · ${summaryLabel}`,
        view: 'biblioteca',
        filterPreset: preset,
        originNote: 'Consulta filtrada na Biblioteca',
      };
    }

    if (activeView === 'estantes' && shelfFocus) {
      const bc = lib.state.bookcases.find((b) => b.id === shelfFocus.bookcaseId);
      const sh = bc?.shelves.find((s) => s.id === shelfFocus.shelfId);
      if (bc && sh) {
        const code = `${bc.code}-P${String(sh.number).padStart(2, '0')}`;
        return {
          targetKey: formatFavoriteTargetKey({
            kind: 'estante',
            view: 'estantes',
            bookcaseId: bc.id,
            shelfId: sh.id,
          }),
          kind: 'estante',
          label: `${code} · ${bc.name}`,
          originLabel: `${code} — ${bc.name}`,
          view: 'estantes',
          bookcaseId: bc.id,
          shelfId: sh.id,
          originNote: 'Prateleira em Estantes',
        };
      }
    }

    const bc = getViewBreadcrumb(activeView);
    return {
      targetKey: formatFavoriteTargetKey({ kind: 'pagina', view: activeView }),
      kind: 'pagina',
      label: bc.current,
      originLabel: bc.current,
      view: activeView,
      originNote: bc.parent,
    };
  };

  const currentFavoriteCandidate = getCurrentFavoriteCandidate();
  const isCurrentPinned = isFavoritePinned(favorites, currentFavoriteCandidate.targetKey);

  const handleTogglePinCurrent = () => {
    let wasPinned = false;
    lib.saveFavorites((prev) => {
      const res = toggleFavoritePin(prev as FavoriteItem[], currentFavoriteCandidate);
      wasPinned = res.pinned;
      return res.next;
    });
    lib.showToast(
      wasPinned
        ? `“${currentFavoriteCandidate.label}” fixado em Favoritos.`
        : `Atalho “${currentFavoriteCandidate.label}” desafixado (origem preservada).`
    );
  };

  const handleOpenFavorite = (fav: FavoriteItem) => {
    pushNavigationHistory();
    setIntakeScreen('none');
    if (fav.view === 'biblioteca' && fav.filterPreset) {
      setActiveView('biblioteca');
      setLibraryPreview((prev) => applyDashboardPresetToPreview(prev, fav.filterPreset!));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    if (fav.view === 'estantes' && fav.bookcaseId && fav.shelfId) {
      setShelfFocus({ bookcaseId: fav.bookcaseId, shelfId: fav.shelfId });
      setActiveView('estantes');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    setActiveView(fav.view);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSelectSearchHit = (hit: GlobalSearchHit, query: string) => {
    lib.saveRecentSearches((prev) =>
      addRecentSearchEntry(prev as RecentSearchEntry[], {
        query:
          query ||
          (hit.kind === 'livro'
            ? hit.title
            : hit.kind === 'estante'
              ? hit.code
              : hit.kind === 'tag'
                ? hit.label
                : hit.name),
        label:
          hit.kind === 'livro'
            ? hit.title
            : hit.kind === 'estante'
              ? `${hit.code} — ${hit.theme}`
              : hit.kind === 'tag'
                ? hit.label
                : hit.name,
        kindLabel:
          hit.kind === 'livro'
            ? 'Livro'
            : hit.kind === 'estante'
              ? 'Estante'
              : hit.kind === 'autor'
                ? 'Autor'
                : hit.kind === 'universo'
                  ? 'Universo'
                  : hit.kind === 'serie'
                    ? 'Série'
                    : 'Tag',
        hit,
      })
    );
    setSearchOpen(false);

    if (hit.kind === 'livro') {
      if (hit.bookRef) {
        setSelectedBookId(hit.bookRef.id);
      }
      return;
    }

    pushNavigationHistory();
    setIntakeScreen('none');

    if (hit.kind === 'estante') {
      if (hit.bookcaseId && hit.shelfId) {
        setShelfFocus({ bookcaseId: hit.bookcaseId, shelfId: hit.shelfId });
      }
      setActiveView('estantes');
      return;
    }

    if (hit.kind === 'autor') {
      setActiveView('autores');
      return;
    }

    if (hit.kind === 'universo' || hit.kind === 'serie') {
      setActiveView('series');
      return;
    }

    if (hit.kind === 'tag') {
      setActiveView('biblioteca');
      setLibraryPreview((prev) =>
        applyDashboardPresetToPreview(prev, { query: hit.label })
      );
    }
  };

  const handleViewAllSearchResults = (query: string) => {
    lib.saveRecentSearches((prev) =>
      addRecentSearchEntry(prev as RecentSearchEntry[], {
        query,
        label: query,
        kindLabel: 'Busca na Biblioteca',
      })
    );
    setSearchOpen(false);
    handleNavigate('biblioteca', { query });
  };

  const handleTriggerNotificationAction = (item: NotificationItem) => {
    lib.markNotificationRead(item.id);
    setNotificationsOpen(false);
    pushNavigationHistory();

    if (item.action.kind === 'abrir_fila') {
      setIntakeScreen('fila');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    setIntakeScreen('none');

    if (item.action.kind === 'ver_prateleira') {
      const { bookcaseCode, shelfNumber } = item.action;
      const bc = lib.state.bookcases.find((b) => b.code === bookcaseCode);
      const sh = bc?.shelves.find((s) => s.number === shelfNumber);
      if (bc && sh) setShelfFocus({ bookcaseId: bc.id, shelfId: sh.id });
      setActiveView('estantes');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    if (item.action.kind === 'ver_serie') {
      setActiveView('series');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    if (item.action.kind === 'ver_pendencias') {
      setActiveView('pendencias');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    if (item.action.kind === 'abrir_biblioteca') {
      setActiveView('biblioteca');
      if (item.action.preset) {
        setLibraryPreview((prev) =>
          applyDashboardPresetToPreview(
            prev,
            item.action.kind === 'abrir_biblioteca' ? item.action.preset! : {}
          )
        );
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const handleOpenIntakeScreen = (screen: IntakePreviewScreen) => {
    pushNavigationHistory();
    setIntakeScreen(screen);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleOpenReaderForShelf = (bookcaseCode: string, shelfNumber: number) => {
    pushNavigationHistory();
    updateIntakeState((prev) => ({
      ...prev,
      defaults: {
        ...prev.defaults,
        bookcaseCode,
        shelfNumber,
        awaitingShelf: false,
      },
    }));
    setIntakeScreen('leitor');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // Contagem real de exemplares já cadastrados por endereço físico (ex.: E01-P01 -> 3)
  // Utiliza a mesma fonte única de posicionamento físico de todos os métodos de cadastro.
  const realBaseCountsByLocation = useMemo(
    () => computeShelfBaseCounts(lib.state.copies, lib.state.bookcases),
    [lib.state.copies, lib.state.bookcases]
  );

  // Mapa real de ISBNs (livro + edições: isbn13, isbn10, barcode) para aviso instantâneo de duplicidade
  const realExistingLibraryIsbns = useMemo(() => {
    const map = new Map<string, RealLibraryIsbnInfo>();
    const formatBookLoc = (book: Book): string => {
      if (book.bookcaseId && book.shelfId) {
        const bc = lib.state.bookcases.find((b) => b.id === book.bookcaseId);
        const sh = bc?.shelves.find((s) => s.id === book.shelfId);
        if (bc && sh) return formatLocationCode(bc.code, sh.number);
      }
      return getShelfLocationLabel(book, lib.state.bookcases);
    };

    const editionsById = new Map(lib.state.editions.map((e) => [e.id, e]));

    for (const book of lib.state.books) {
      const authorName = book.authorIds
        .map((id) => lib.authorsById.get(id)?.name)
        .filter(Boolean)
        .join(', ');
      const info: RealLibraryIsbnInfo = {
        title: book.title,
        author: authorName || undefined,
        locationCode: formatBookLoc(book),
        coverUrl: book.coverUrl ?? null,
        coverTone: book.coverTone,
        hasCover: Boolean(book.hasCover),
        publisher: book.publisher || undefined,
        year: book.publicationYear != null ? String(book.publicationYear) : undefined,
        pages: book.pages > 0 ? String(book.pages) : undefined,
      };

      const edition = book.editionId ? editionsById.get(book.editionId) : undefined;
      const candidateCodes = [book.isbn, edition?.isbn13, edition?.isbn10, edition?.barcode];
      for (const raw of candidateCodes) {
        if (!raw) continue;
        const norm = normalizeIsbn(raw);
        if (norm.length >= 10 && !map.has(norm)) {
          map.set(norm, info);
        }
      }
    }
    return map;
  }, [lib.state.books, lib.state.editions, lib.state.bookcases, lib.authorsById]);

  const realLibraryBookSummaries = useMemo<RealLibraryBookSummary[]>(() => {
    return lib.state.books.map((book) => {
      const authorName = book.authorIds
        .map((id) => lib.authorsById.get(id)?.name)
        .filter(Boolean)
        .join(', ');
      let loc = 'Sem localização';
      if (book.bookcaseId && book.shelfId) {
        const bc = lib.state.bookcases.find((b) => b.id === book.bookcaseId);
        const sh = bc?.shelves.find((s) => s.id === book.shelfId);
        if (bc && sh) loc = formatLocationCode(bc.code, sh.number);
      }
      return {
        id: book.id,
        title: book.title,
        author: authorName,
        isbn: book.isbn,
        locationCode: loc,
        coverUrl: book.coverUrl ?? null,
        coverTone: book.coverTone,
        hasCover: Boolean(book.hasCover),
      };
    });
  }, [lib.state.books, lib.state.bookcases, lib.authorsById]);

  const commitQueueItemToRealLibrary = useCallback(
    (item: IntakeQueueItem, options?: { asPending?: boolean }): 'added' | 'extra' | 'pending' | 'skipped' => {
      const ids = resolveBookcaseAndShelfIds(
        lib.state.bookcases,
        item.bookcaseCode,
        item.shelfNumber
      );
      const today = new Date().toISOString().slice(0, 10);
      const normIsbn = item.code ? normalizeIsbn(item.code) : '';
      const existingEdition = normIsbn
        ? lib.state.editions.find(
            (e) =>
              (e.isbn13 && normalizeIsbn(e.isbn13) === normIsbn) ||
              (e.isbn10 && normalizeIsbn(e.isbn10) === normIsbn) ||
              (e.barcode && normalizeIsbn(e.barcode) === normIsbn)
          )
        : undefined;

      if (item.status === 'repetido') {
        if (item.duplicateResolution !== 'outro_exemplar') {
          return 'skipped';
        }
        if (existingEdition) {
          lib.addAdditionalCopy(existingEdition.id, {
            bookcaseId: ids.bookcaseId,
            shelfId: ids.shelfId,
            shelfPosition: item.positionOnShelf ?? null,
          });
          return 'extra';
        }
      }

      if (options?.asPending || item.status === 'preencher') {
        lib.upsertBook({
          title:
            item.title?.trim() ||
            (item.code ? `Pendente · ISBN ${item.code}` : 'Livro pendente'),
          newAuthorName: item.author?.trim() || 'Autor não informado',
          isbn: item.code || undefined,
          publisher: item.publisher?.trim() || '',
          publicationYear: item.year ? Number.parseInt(item.year, 10) || null : null,
          pages: item.pages ? Number.parseInt(item.pages, 10) || 0 : 0,
          pagesRead: 0,
          genre: '',
          themes: [],
          originalLanguage: 'Português',
          seriesId: null,
          seriesVolume: null,
          status: item.readingStatus,
          rating: null,
          acquisitionType: 'comprado',
          acquisitionDate: today,
          finishedAt: null,
          bookcaseId: ids.bookcaseId,
          shelfId: ids.shelfId,
          shelfPosition: item.positionOnShelf ?? null,
          coverUrl: item.coverUrl ?? null,
          coverTone: item.coverTone ?? '#1e5641',
          hasCover: Boolean(item.coverUrl),
          isPartnership: false,
          reviewStatus: 'nao_aplicavel',
          contentPotential: 'nenhum',
          forDeclutter: false,
          awaitingReview: true,
        });
        return 'pending';
      }

      lib.upsertBook({
        title: item.title?.trim() || item.code || 'Sem título',
        subtitle: item.subtitle,
        newAuthorName: item.author?.trim() || 'Autor não informado',
        translators: item.translators,
        illustrators: item.illustrators,
        isbn: item.code || undefined,
        publisher: item.publisher?.trim() || 'Não informada',
        imprint: item.imprint,
        editionNumber: item.editionNumber,
        publicationYear: item.year ? Number.parseInt(item.year, 10) || null : null,
        pages: item.pages ? Number.parseInt(item.pages, 10) || 0 : 0,
        pagesRead:
          item.readingStatus === 'lido'
            ? Number.parseInt(item.pages ?? '0', 10) || 0
            : 0,
        genre: item.genre?.trim() || '',
        themes: item.subjects ?? [],
        synopsis: item.synopsis,
        originalLanguage: item.language?.trim() || 'Português',
        editionLanguage: item.language?.trim() || 'Português',
        format: item.format === 'box' ? 'especial' : item.format ?? 'impresso',
        seriesId: null,
        seriesVolume: item.seriesVolume ?? null,
        status: item.readingStatus,
        rating: null,
        acquisitionType: 'comprado',
        acquisitionDate: today,
        finishedAt: item.readingStatus === 'lido' ? today : null,
        bookcaseId: ids.bookcaseId,
        shelfId: ids.shelfId,
        shelfPosition: item.positionOnShelf ?? null,
        coverUrl: item.coverUrl ?? null,
        coverTone: item.coverTone ?? '#1e5641',
        hasCover: Boolean(item.coverUrl),
        isPartnership: false,
        reviewStatus: 'nao_aplicavel',
        contentPotential: 'nenhum',
        forDeclutter: false,
        awaitingReview: false,
        notes: item.notes,
        fieldProvenance: item.fieldProvenance,
      });
      return item.status === 'repetido' ? 'extra' : 'added';
    },
    [lib]
  );

  const formatLookupSourceLabel = (source: string | undefined, fromCache: boolean): string => {
    const base =
      source === 'local'
        ? 'Catálogo local'
        : source === 'bookinfo'
          ? 'Bookinfo Metadados'
          : source === 'brasil_api'
            ? 'BrasilAPI'
            : source === 'google_books'
              ? 'Google Books'
              : source === 'isbnlab'
                ? 'ISBNLab'
                : source === 'open_library'
                  ? 'Open Library'
                  : 'Cache local';
    return fromCache ? `${base} (cache)` : base;
  };

  const triggerAsyncLookups = useCallback(
    (items: IntakeQueueItem[], options?: { bypassCache?: boolean }) => {
      items.forEach((queued) => {
        if (!queued.code || queued.lookupStatus !== 'loading') return;
        sharedIsbnLookupQueue.enqueue({
          itemId: queued.id,
          isbn: queued.code,
          bypassCache: options?.bypassCache,
          onComplete: (targetItemId: string, outcome: IsbnLookupOutcome) => {
            updateIntakeState((prev) =>
              applyAsyncLookupResult(
                prev,
                targetItemId,
                outcome.result
                  ? {
                      title: outcome.result.title,
                      subtitle: outcome.result.subtitle,
                      authorName: outcome.result.authorName,
                      translators: outcome.result.translators,
                      illustrators: outcome.result.illustrators,
                      publisher: outcome.result.publisher,
                      imprint: outcome.result.imprint,
                      publicationYear: outcome.result.publicationYear,
                      editionNumber: outcome.result.editionNumber,
                      language: outcome.result.originalLanguage,
                      pages: outcome.result.pages,
                      genre: outcome.result.genre,
                      subjects: outcome.result.subjects,
                      seriesName: outcome.result.seriesName,
                      seriesVolume: outcome.result.seriesVolume,
                      synopsis: outcome.result.synopsis,
                      format: outcome.result.format,
                      coverUrl: outcome.result.coverUrl,
                      source: formatLookupSourceLabel(outcome.result.source, outcome.fromCache),
                      fieldProvenance: outcome.result.fieldProvenance as Record<
                        string,
                        { source: string; sourceLabel: string; fetchedAt: string }
                      >,
                      conflicts: outcome.result.conflicts,
                      coverCandidates: outcome.result.coverCandidates,
                    }
                  : null,
                {
                  status: outcome.status,
                  error: outcome.error,
                  attempts: outcome.attempts,
                }
              )
            );
          },
        });
      });
    },
    [updateIntakeState]
  );

  const handleRetryFailedLookups = useCallback(
    (itemIds?: string[]) => {
      let toRetry: IntakeQueueItem[] = [];
      updateIntakeState((prev) => {
        const res = markQueueItemsForRetry(prev, itemIds);
        toRetry = res.itemsToRetry;
        return res.state;
      });
      if (toRetry.length > 0) {
        triggerAsyncLookups(toRetry, { bypassCache: true });
        lib.showToast(`Reprocessando ${toRetry.length} consulta(s) bibliográfica(s)...`);
      }
    },
    [lib, triggerAsyncLookups, updateIntakeState]
  );

  // Recuperação automática de consultas interrompidas ao recarregar a página ou ao voltar a conexão
  useEffect(() => {
    const recover = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const interrupted = intakeStateRef.current.queue.filter(
        (i) => i.code && i.lookupStatus === 'service_unavailable'
      );
      if (interrupted.length === 0) return;
      let toRetry: IntakeQueueItem[] = [];
      updateIntakeState((prev) => {
        const res = markQueueItemsForRetry(
          prev,
          interrupted.map((i) => i.id)
        );
        toRetry = res.itemsToRetry;
        return res.state;
      });
      if (toRetry.length > 0) {
        triggerAsyncLookups(toRetry);
      }
    };

    recover();
    window.addEventListener('online', recover);
    return () => window.removeEventListener('online', recover);
  }, [triggerAsyncLookups, updateIntakeState]);

  const handleAddManualBookInSequence = (input: { title: string; author?: string }) => {
    const current = intakeStateRef.current;
    const res = appendManualBookToReaderQueue(current, input, {
      baseCountsByLocation: realBaseCountsByLocation,
    });
    if (res.error || !res.item) {
      lib.showToast(res.error ?? 'Não foi possível inserir o livro.', 'error');
      return;
    }
    intakeStateRef.current = res.state;
    setIntakeState(res.state);
    const snap = serializeIntakeSnapshot(res.state);
    lastSavedIntakeSnapshotRef.current = snap;
    lib.saveIntakeSnapshot(snap);
    playScanSound('success', current.soundEnabled);
  };

  const handleSmartContinuousScan = (rawCode: string, isTestCode = false) => {
    const current = intakeStateRef.current;
    const result = processSmartScan(current, rawCode, {
      origin: 'leitor_usb',
      isTestCode,
      baseCountsByLocation: realBaseCountsByLocation,
      existingLibraryIsbns: realExistingLibraryIsbns,
      disableMockCatalog: true,
    });

    intakeStateRef.current = result.state;
    setIntakeState(result.state);
    const snap = serializeIntakeSnapshot(result.state);
    lastSavedIntakeSnapshotRef.current = snap;
    lib.saveIntakeSnapshot(snap);
    playScanSound(result.sound, current.soundEnabled);

    // Consulta bibliográfica assíncrona controlada por fila concorrente sem bloquear o leitor
    if (result.queuedItemForLookup) {
      triggerAsyncLookups([result.queuedItemForLookup]);
    }
  };

  const handleSaveReadyReaderItems = () => {
    const readyItems = intakeStateRef.current.queue.filter(
      (i) =>
        i.origin === 'leitor_usb' &&
        i.lookupStatus !== 'loading' &&
        (i.status === 'pronto' ||
          (i.status === 'repetido' && i.duplicateResolution === 'outro_exemplar'))
    );
    if (readyItems.length === 0) return;

    const savedIds = new Set<string>();
    let added = 0;
    let extra = 0;
    readyItems.forEach((item) => {
      const outcome = commitQueueItemToRealLibrary(item);
      if (outcome === 'added') {
        added += 1;
        savedIds.add(item.id);
      } else if (outcome === 'extra') {
        extra += 1;
        savedIds.add(item.id);
      }
    });

    updateIntakeState((prev) => ({
      ...prev,
      queue: prev.queue.filter((i) => !savedIds.has(i.id)),
    }));
    playScanSound('success', intakeStateRef.current.soundEnabled);
    lib.showToast(
      `${added + extra} livro(s) salvo(s) no acervo com suas posições físicas.`
    );
  };

  const handleSavePendingReaderItems = () => {
    const pendingItems = intakeStateRef.current.queue.filter(
      (i) =>
        i.origin === 'leitor_usb' &&
        i.lookupStatus !== 'loading' &&
        i.status === 'preencher'
    );
    if (pendingItems.length === 0) return;
    const savedIds = new Set<string>();
    pendingItems.forEach((item) => {
      commitQueueItemToRealLibrary(item, { asPending: true });
      savedIds.add(item.id);
    });
    updateIntakeState((prev) => ({
      ...prev,
      queue: prev.queue.filter((i) => !savedIds.has(i.id)),
    }));
    lib.showToast(`${pendingItems.length} item(ns) salvo(s) em Pendências.`);
  };

  const handleCommitQueueToLibrary = (): {
    added: number;
    extraCopies: number;
    pendingSaved: number;
  } => {
    const snapshot = intakeStateRef.current.queue;
    const removeIds = new Set<string>();
    let added = 0;
    let extraCopies = 0;
    let pendingSaved = 0;

    snapshot.forEach((item) => {
      if (item.lookupStatus === 'loading' || item.status === 'erro') return;
      if (item.status === 'repetido' && item.duplicateResolution !== 'outro_exemplar') {
        removeIds.add(item.id);
        return;
      }
      const outcome = commitQueueItemToRealLibrary(item, {
        asPending: item.status === 'preencher',
      });
      if (outcome === 'added') added += 1;
      if (outcome === 'extra') extraCopies += 1;
      if (outcome === 'pending') pendingSaved += 1;
      if (outcome !== 'skipped') {
        removeIds.add(item.id);
      }
    });

    if (removeIds.size > 0) {
      updateIntakeState((prev) => ({
        ...prev,
        queue: prev.queue.filter((i) => !removeIds.has(i.id)),
      }));
    }

    const total = added + extraCopies + pendingSaved;
    if (total > 0) {
      playScanSound('success', intakeStateRef.current.soundEnabled);
      lib.showToast(
        `${added} cadastrado(s), ${extraCopies} exemplar(es) extra e ${pendingSaved} pendente(s) salvos.`
      );
    }
    return { added, extraCopies, pendingSaved };
  };

  const handleSaveSingleQueueItemAsPending = (itemId: string) => {
    const target = intakeStateRef.current.queue.find((i) => i.id === itemId);
    if (!target) return;
    commitQueueItemToRealLibrary(target, { asPending: true });
    updateIntakeState((prev) => ({
      ...prev,
      queue: prev.queue.filter((i) => i.id !== itemId),
    }));
    lib.showToast('Item salvo em Pendências para preenchimento posterior.');
  };

  const anyModalOpen =
    bookFormOpen ||
    barcodeOpen ||
    bulkOpen ||
    relocateOpen ||
    drawOpen ||
    searchOpen ||
    notificationsOpen ||
    Boolean(selectedBookId);

  const handleOpenExplore = (tab: ExploreTab = 'conexoes', seedBookId?: string | null) => {
    pushNavigationHistory();
    setExploreTab(tab);
    if (seedBookId !== undefined) {
      setExploreSeedBookId(seedBookId);
    }
    setActiveView('explorar');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleInspectShelf = (bookcaseId: string, shelfId: string) => {
    pushNavigationHistory();
    setShelfFocus({ bookcaseId, shelfId });
    setActiveView('estantes');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleInspectBookcaseLocation = (locationCode: string | null) => {
    if (!locationCode) {
      handleNavigate('estantes');
      return;
    }
    const match = /^([A-Z]\d{2})-P(\d{2})$/i.exec(locationCode.trim());
    if (match) {
      const bc = lib.state.bookcases.find((b) => b.code === match[1].toUpperCase());
      const sh = bc?.shelves.find((s) => s.number === Number.parseInt(match[2], 10));
      if (bc && sh) {
        handleInspectShelf(bc.id, sh.id);
        return;
      }
    }
    handleNavigate('estantes');
  };

  const handleQuickAction = (action: QuickActionId) => {
    if (action === 'cadastrar') {
      setBookFormInitial(null);
      setBookFormOpen(true);
    } else if (action === 'barcode') {
      setBarcodeOpen(true);
    } else if (action === 'massa') {
      setBulkOpen(true);
    } else if (action === 'realocar') {
      setRelocateIds([]);
      setRelocateOpen(true);
    } else if (action === 'sortear') {
      setDrawOpen(true);
    } else if (action === 'pesquisar') {
      setSearchOpen(true);
    }
  };

  const openRelocateWithIds = (ids?: string[]) => {
    setRelocateIds(ids ?? []);
    setRelocateOpen(true);
  };

  return (
    <div className="min-h-screen flex bg-[#f7f8f9] dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] overflow-x-clip">
      <Sidebar
        activeView={activeView}
        collapsed={Boolean(lib.state.settings.sidebarCollapsed)}
        onSelectView={(view) => handleNavigate(view)}
        pendingCount={lib.analytics.pending.totalPendingItems}
        trashCount={lib.trashedBooks.length}
        ownerName={lib.state.settings.ownerName}
        ownerHandle={lib.state.settings.ownerHandle}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        favorites={favorites}
        favoritesExpanded={favoritesExpanded}
        onToggleFavoritesExpanded={() => setFavoritesExpanded((v) => !v)}
        onOpenFavorite={handleOpenFavorite}
        onReorderFavorite={(fromIndex, toIndex) =>
          lib.saveFavorites((prev) =>
            reorderFavoritesList(prev as FavoriteItem[], fromIndex, toIndex)
          )
        }
        onRenameFavorite={(id, newLabel) =>
          lib.saveFavorites((prev) =>
            renameFavoriteItem(prev as FavoriteItem[], id, newLabel)
          )
        }
        onUnpinFavorite={(id) => {
          const target = favorites.find((f) => f.id === id);
          lib.saveFavorites((prev) =>
            (prev as FavoriteItem[]).filter((f) => f.id !== id)
          );
          if (target) {
            lib.showToast(`Atalho “${target.label}” desafixado. A origem foi mantida.`);
          }
        }}
        onPinCurrentView={handleTogglePinCurrent}
        activeFavoriteKey={currentFavoriteCandidate.targetKey}
        unreadNotificationsCount={countUnreadNotifications(notifications)}
        onOpenNotifications={() => setNotificationsOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeView={activeView}
          sidebarCollapsed={Boolean(lib.state.settings.sidebarCollapsed)}
          onToggleSidebar={lib.toggleSidebarCollapsed}
          theme={lib.state.settings.theme}
          onToggleTheme={lib.toggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickAction={handleQuickAction}
          intakeScreen={intakeScreen}
          onOpenIntakePreview={handleOpenIntakeScreen}
          canGoBack={navigationHistory.length > 0}
          onGoBack={handleGoBack}
          onClickBreadcrumbParent={handleClickBreadcrumbParent}
          isCurrentPinned={isCurrentPinned}
          onTogglePinCurrent={handleTogglePinCurrent}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-6 pb-20 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {intakeScreen === 'manual' && (
            <ManualEntryPreviewView
              defaults={intakeState.defaults}
              queue={intakeState.queue}
              realBooks={realLibraryBookSummaries}
              baseCountsByLocation={realBaseCountsByLocation}
              savedCount={intakeState.manualSavedIds.length}
              onUpdateDefaults={(defaults) =>
                updateIntakeState((prev) => ({ ...prev, defaults }))
              }
              onSaveItem={(item) => {
                const today = new Date().toISOString().slice(0, 10);
                const ids = resolveBookcaseAndShelfIds(
                  lib.state.bookcases,
                  item.bookcaseCode,
                  item.shelfNumber
                );
                const normIsbn = item.code ? normalizeIsbn(item.code) : '';
                const existingEdition = normIsbn
                  ? lib.state.editions.find(
                      (e) =>
                        (e.isbn13 && normalizeIsbn(e.isbn13) === normIsbn) ||
                        (e.isbn10 && normalizeIsbn(e.isbn10) === normIsbn) ||
                        (e.barcode && normalizeIsbn(e.barcode) === normIsbn)
                    )
                  : undefined;

                if (
                  item.status === 'repetido' &&
                  item.duplicateResolution === 'outro_exemplar' &&
                  existingEdition
                ) {
                  lib.addAdditionalCopy(existingEdition.id, {
                    bookcaseId: ids.bookcaseId,
                    shelfId: ids.shelfId,
                    shelfPosition: item.positionOnShelf ?? null,
                  });
                } else {
                  lib.upsertBook({
                    title: item.title.trim() || 'Sem título',
                    newAuthorName: item.author.trim() || 'Autor não informado',
                    isbn: item.code || undefined,
                    publisher: item.publisher?.trim() || 'Não informada',
                    publicationYear: item.year ? Number.parseInt(item.year, 10) || null : null,
                    pages: item.pages ? Number.parseInt(item.pages, 10) || 0 : 0,
                    pagesRead:
                      item.readingStatus === 'lido'
                        ? Number.parseInt(item.pages ?? '0', 10) || 0
                        : 0,
                    genre: item.publicationKind === 'gibi' ? 'Quadrinhos' : 'Geral',
                    themes: [],
                    originalLanguage: item.language?.trim() || 'Português',
                    seriesId: null,
                    seriesVolume: null,
                    status: item.readingStatus,
                    rating: null,
                    acquisitionType: 'comprado',
                    acquisitionDate: today,
                    finishedAt: item.readingStatus === 'lido' ? today : null,
                    bookcaseId: ids.bookcaseId,
                    shelfId: ids.shelfId,
                    shelfPosition: item.positionOnShelf ?? null,
                    coverUrl: item.coverUrl ?? null,
                    coverTone: item.coverTone ?? '#1e5641',
                    hasCover: Boolean(item.coverUrl),
                    isPartnership: false,
                    reviewStatus: 'nao_aplicavel',
                    contentPotential: 'nenhum',
                    forDeclutter: false,
                    awaitingReview: item.status === 'preencher',
                    notes: item.notes,
                  });
                }

                const savedKey = `manual-${Date.now()}-${intakeStateRef.current.manualSavedIds.length}`;
                updateIntakeState((prev) => ({
                  ...prev,
                  manualSavedIds: [...prev.manualSavedIds, savedKey],
                }));
              }}
              onBack={() => setIntakeScreen('none')}
              onOpenQueue={() => handleOpenIntakeScreen('fila')}
              onOpenLegacyForm={() => handleQuickAction('cadastrar')}
            />
          )}

          {intakeScreen === 'leitor' && (
            <ContinuousReaderPreviewView
              defaults={intakeState.defaults}
              queue={intakeState.queue}
              scanEvents={intakeState.scanEvents}
              baseCountsByLocation={realBaseCountsByLocation}
              paused={intakeState.readerPaused}
              soundEnabled={intakeState.soundEnabled}
              anyModalOpen={anyModalOpen}
              onUpdateDefaults={(defaults) =>
                updateIntakeState((prev) => ({ ...prev, defaults }))
              }
              onTogglePaused={() =>
                updateIntakeState((prev) => ({ ...prev, readerPaused: !prev.readerPaused }))
              }
              onToggleSound={() =>
                updateIntakeState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
              }
              onScanCode={handleSmartContinuousScan}
              onUndoLast={() => updateIntakeState((prev) => undoLastReaderItem(prev))}
              onToggleDuplicateResolution={(itemId) =>
                updateIntakeState((prev) => ({
                  ...prev,
                  queue: prev.queue.map((item) =>
                    item.id === itemId
                      ? {
                          ...item,
                          duplicateResolution:
                            item.duplicateResolution === 'pular' ? 'outro_exemplar' : 'pular',
                        }
                      : item
                  ),
                }))
              }
              onSaveReadyToLibrary={handleSaveReadyReaderItems}
              onSavePendingToLibrary={handleSavePendingReaderItems}
              onSaveSinglePending={handleSaveSingleQueueItemAsPending}
              onAddManualBookInSequence={handleAddManualBookInSequence}
              onRetryFailedLookups={() => handleRetryFailedLookups()}
              onOpenManualEntry={() => handleOpenIntakeScreen('manual')}
              onOpenQueue={() => handleOpenIntakeScreen('fila')}
              onBack={() => setIntakeScreen('none')}
              onOpenLegacyScanner={() => handleQuickAction('barcode')}
            />
          )}

          {intakeScreen === 'massa' && (
            <BulkIntakePreviewView
              state={intakeState}
              onChangeTab={(bulkTab) => updateIntakeState((prev) => ({ ...prev, bulkTab }))}
              onUpdateDefaults={(defaults) =>
                updateIntakeState((prev) => ({ ...prev, defaults }))
              }
              onChangeRawList={(raw) =>
                updateIntakeState((prev) => ({
                  ...prev,
                  listRawText: raw,
                  listLines: raw
                    ? parseBulkListLines(raw, undefined, realExistingLibraryIsbns)
                    : [],
                }))
              }
              onEditListLine={(lineId, newRaw) =>
                updateIntakeState((prev) => {
                  const nextLines = updateBulkListLine(
                    prev.listLines,
                    lineId,
                    newRaw,
                    realExistingLibraryIsbns
                  );
                  return {
                    ...prev,
                    listLines: nextLines,
                    listRawText: nextLines.map((l) => l.raw).join('\n'),
                  };
                })
              }
              onRemoveListLine={(lineId) =>
                updateIntakeState((prev) => {
                  const nextLines = removeBulkListLine(
                    prev.listLines,
                    lineId,
                    realExistingLibraryIsbns
                  );
                  return {
                    ...prev,
                    listLines: nextLines,
                    listRawText: nextLines.map((l) => l.raw).join('\n'),
                  };
                })
              }
              onSendListToQueue={() => {
                let newlyQueued: IntakeQueueItem[] = [];
                updateIntakeState((prev) => {
                  const prevIds = new Set(prev.queue.map((i) => i.id));
                  const next = sendBulkListToQueue(prev, {
                    baseCountsByLocation: realBaseCountsByLocation,
                    existingLibraryIsbns: realExistingLibraryIsbns,
                    disableMockCatalog: true,
                  });
                  newlyQueued = next.queue.filter(
                    (i) => !prevIds.has(i.id) && i.lookupStatus === 'loading'
                  );
                  return next;
                });
                if (newlyQueued.length > 0) {
                  triggerAsyncLookups(newlyQueued);
                }
              }}
              onAddPhotoFiles={(files) =>
                updateIntakeState((prev) => {
                  const loc = formatLocationCode(
                    prev.defaults.bookcaseCode,
                    prev.defaults.shelfNumber
                  );
                  const startOrder = prev.photoItems.length + 1;
                  const additions = files.map((file, idx) => ({
                    id: `photo-${Date.now()}-${idx}`,
                    order: startOrder + idx,
                    fileName: file.fileName,
                    previewUrl: file.previewUrl,
                    status: 'ilegivel' as const,
                    code: '',
                    title: null,
                    author: null,
                    sourceNote: 'Selecionada localmente (sem envio nem leitura automática)',
                    isTestSample: false,
                    locationCode: loc,
                    readingStatus: prev.defaults.status,
                    sentToQueue: false,
                  }));
                  return {
                    ...prev,
                    photoItems: [...prev.photoItems, ...additions],
                  };
                })
              }
              onFixPhotoCode={(itemId, rawCode) =>
                updateIntakeState((prev) => ({
                  ...prev,
                  photoItems: fixPhotoBatchItemCode(
                    prev.photoItems,
                    itemId,
                    rawCode,
                    realExistingLibraryIsbns
                  ),
                }))
              }
              onReplacePhotoFile={(itemId, fileName, previewUrl) =>
                updateIntakeState((prev) => ({
                  ...prev,
                  photoItems: replacePhotoBatchItemFile(
                    prev.photoItems,
                    itemId,
                    fileName,
                    previewUrl
                  ),
                }))
              }
              onRemovePhotoItem={(itemId) =>
                updateIntakeState((prev) => ({
                  ...prev,
                  photoItems: prev.photoItems
                    .filter((p) => p.id !== itemId)
                    .map((p, idx) => ({ ...p, order: idx + 1 })),
                }))
              }
              onSendPhotosToQueue={() => {
                let newlyQueued: IntakeQueueItem[] = [];
                updateIntakeState((prev) => {
                  const prevIds = new Set(prev.queue.map((i) => i.id));
                  const next = sendPhotosToQueue(prev, {
                    existingLibraryIsbns: realExistingLibraryIsbns,
                    disableMockCatalog: true,
                  });
                  newlyQueued = next.queue.filter(
                    (i) => !prevIds.has(i.id) && i.lookupStatus === 'loading'
                  );
                  return next;
                });
                if (newlyQueued.length > 0) {
                  triggerAsyncLookups(newlyQueued);
                }
              }}
              onAddPhotoPlusOne={(payload) => {
                let newlyQueued: IntakeQueueItem[] = [];
                updateIntakeState((prev) => {
                  if (payload.rawCode) {
                    const prevIds = new Set(prev.queue.map((i) => i.id));
                    const next = {
                      ...appendScannedCode(
                        prev,
                        payload.rawCode,
                        'foto_mais_um',
                        Boolean(payload.isTestSample),
                        {
                          existingLibraryIsbns: realExistingLibraryIsbns,
                          disableMockCatalog: true,
                        }
                      ),
                      photoPlusOneCount: prev.photoPlusOneCount + 1,
                    };
                    newlyQueued = next.queue.filter(
                      (i) => !prevIds.has(i.id) && i.lookupStatus === 'loading'
                    );
                    return next;
                  }
                  const loc = formatLocationCode(
                    prev.defaults.bookcaseCode,
                    prev.defaults.shelfNumber
                  );
                  const now = new Date();
                  const createdAtLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
                    now.getMinutes()
                  ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
                  return {
                    ...prev,
                    queue: [
                      ...prev.queue,
                      {
                        id: `q-f1-${prev.nextOrder}-${Date.now()}`,
                        order: prev.nextOrder,
                        origin: 'foto_mais_um',
                        rawCode: '',
                        code: '',
                        publicationKind: 'livro',
                        title: '',
                        author: '',
                        coverUrl: payload.previewUrl ?? null,
                        hasCover: Boolean(payload.previewUrl),
                        bookcaseCode: prev.defaults.bookcaseCode,
                        shelfNumber: prev.defaults.shelfNumber,
                        locationCode: loc,
                        positionOnShelf: null,
                        readingStatus: prev.defaults.status,
                        status: 'preencher',
                        duplicateResolution: 'pular',
                        errorReason: payload.fileName
                          ? `Foto capturada (${payload.fileName}) aguardando preenchimento.`
                          : undefined,
                        createdAtLabel,
                        isTestCode: Boolean(payload.isTestSample),
                      },
                    ],
                    nextOrder: prev.nextOrder + 1,
                    photoPlusOneCount: prev.photoPlusOneCount + 1,
                  };
                });
                if (newlyQueued.length > 0) {
                  triggerAsyncLookups(newlyQueued);
                }
              }}
              onOpenReader={() => handleOpenIntakeScreen('leitor')}
              onOpenQueue={() => handleOpenIntakeScreen('fila')}
              onBack={() => setIntakeScreen('none')}
              onOpenLegacyBulk={() => handleQuickAction('massa')}
            />
          )}

          {intakeScreen === 'fila' && (
            <IntakeQueueReviewView
              queue={intakeState.queue}
              activeFilter={intakeState.queueFilter}
              realExistingIsbns={realExistingLibraryIsbns}
              onChangeFilter={(queueFilter) =>
                updateIntakeState((prev) => ({ ...prev, queueFilter }))
              }
              onToggleDuplicateResolution={(itemId) =>
                updateIntakeState((prev) => ({
                  ...prev,
                  queue: prev.queue.map((item) =>
                    item.id === itemId
                      ? {
                          ...item,
                          duplicateResolution:
                            item.duplicateResolution === 'pular' ? 'outro_exemplar' : 'pular',
                        }
                      : item
                  ),
                }))
              }
              onUpdateItem={(itemId, patch) =>
                updateIntakeState((prev) => ({
                  ...prev,
                  queue: prev.queue.map((item) =>
                    item.id === itemId ? { ...item, ...patch } : item
                  ),
                }))
              }
              onRemoveItem={(itemId) =>
                updateIntakeState((prev) => ({
                  ...prev,
                  queue: prev.queue.filter((item) => item.id !== itemId),
                }))
              }
              onCommitReadyToLibrary={handleCommitQueueToLibrary}
              onSaveItemAsPending={handleSaveSingleQueueItemAsPending}
              onRetryFailedLookups={handleRetryFailedLookups}
              onClearQueue={() =>
                updateIntakeState((prev) => ({ ...prev, queue: [], nextOrder: 1 }))
              }
              onOpenReader={() => handleOpenIntakeScreen('leitor')}
              onOpenBulk={() => handleOpenIntakeScreen('massa')}
              onBack={() => setIntakeScreen('none')}
            />
          )}

          {intakeScreen === 'none' && activeView === 'painel' && (
            <DashboardView
              books={lib.state.books}
              authors={lib.state.authors}
              bookcases={lib.state.bookcases}
              authorsById={lib.authorsById}
              analytics={lib.analytics}
              layout={dashboardLayout}
              intakeDefaults={intakeState.defaults}
              intakeQueue={intakeState.queue}
              onSaveLayout={(layout) => lib.saveDashboardLayout(layout)}
              onNavigate={handleNavigate}
              onOpenExplore={handleOpenExplore}
              onInspectShelf={handleInspectShelf}
              onSelectBook={(book) => setSelectedBookId(book.id)}
              onUpdateStatus={lib.updateBookStatus}
              onOpenIntake={handleOpenIntakeScreen}
              onOpenRandomDraw={() => setDrawOpen(true)}
            />
          )}

          {intakeScreen === 'none' && activeView === 'biblioteca' && (
            <LibraryView
              books={lib.state.books}
              bookcases={lib.state.bookcases}
              editions={lib.state.editions}
              copies={lib.state.copies}
              authorsById={lib.authorsById}
              seriesById={lib.seriesById}
              previewState={libraryPreview}
              onChangePreviewState={setLibraryPreview}
              onOpenBookDetail={(bookId) => setSelectedBookId(bookId)}
              onEditBook={(bookId) => {
                const target = lib.state.books.find((b) => b.id === bookId);
                if (target) {
                  setBookFormInitial({ book: target });
                  setBookFormOpen(true);
                }
              }}
              onUpdateStatus={(bookId, status) => lib.updateBookStatus(bookId, status)}
              onDeleteBook={(bookId) => lib.deleteBook(bookId)}
              onRestoreBook={(bookId) => lib.restoreBook(bookId)}
              onRelocateBooks={(bookIds) => openRelocateWithIds(bookIds)}
              onOpenNewBook={() => handleOpenIntakeScreen('manual')}
              onOpenReader={() => handleOpenIntakeScreen('leitor')}
              onOpenAuthors={() => handleNavigate('autores')}
              onInspectBookcaseLocation={handleInspectBookcaseLocation}
            />
          )}

          {intakeScreen === 'none' && activeView === 'estantes' && (
            <ShelvesView
              analytics={lib.analytics}
              books={lib.state.books}
              bookcases={lib.state.bookcases}
              authorsById={lib.authorsById}
              initialBookcaseId={shelfFocus?.bookcaseId}
              initialShelfId={shelfFocus?.shelfId}
              onSelectBook={(b) => setSelectedBookId(b.id)}
              onRelocateBooks={lib.relocateBooks}
              onReorderShelfBook={lib.reorderShelfBook}
              onOpenRelocateModal={(ids) => openRelocateWithIds(ids)}
              onOpenReaderForShelf={handleOpenReaderForShelf}
            />
          )}

          {intakeScreen === 'none' && activeView === 'autores' && (
            <AuthorsView
              authors={lib.state.authors}
              books={lib.state.books}
              onSaveAuthor={lib.upsertAuthor}
              onNavigate={handleNavigate}
            />
          )}

          {intakeScreen === 'none' && activeView === 'series' && (
            <SeriesView
              analytics={lib.analytics}
              onSelectBook={(b) => setSelectedBookId(b.id)}
              onSaveSeries={lib.upsertSeries}
            />
          )}

          {intakeScreen === 'none' && activeView === 'leituras' && (
            <ReadingsView
              books={lib.state.books}
              readingRecords={lib.state.readingRecords}
              authorsById={lib.authorsById}
              yearlyGoal={lib.state.settings.yearlyReadingGoal}
              onSelectBook={(b) => setSelectedBookId(b.id)}
              onUpdateStatus={lib.updateBookStatus}
              onOpenDraw={() => setDrawOpen(true)}
            />
          )}

          {intakeScreen === 'none' && activeView === 'explorar' && (
            <ExploreView
              books={lib.state.books}
              authorsById={lib.authorsById}
              seriesList={lib.state.series}
              seriesById={lib.seriesById}
              bookcases={lib.state.bookcases}
              availableGenres={lib.availableGenres}
              arcoCategories={lib.arcoCategories}
              arcoOverview={lib.arcoOverview}
              initialTab={exploreTab}
              initialSeedBookId={exploreSeedBookId}
              onSelectBook={(b) => setSelectedBookId(b.id)}
              onPatchBook={lib.patchBook}
              onUpsertArcoCategory={lib.upsertArcoCategory}
              onDeleteArcoCategory={lib.deleteArcoCategory}
              onLoadDefaultArcoCategories={lib.loadDefaultArcoCategories}
              onNavigateLibrary={(preset) => handleNavigate('biblioteca', preset)}
            />
          )}

          {intakeScreen === 'none' && activeView === 'estatisticas' && (
            <StatsView analytics={lib.analytics} />
          )}

          {intakeScreen === 'none' && activeView === 'pendencias' && (
            <PendingView
              analytics={lib.analytics}
              authorsById={lib.authorsById}
              bookcases={lib.state.bookcases}
              onSelectBook={(b) => setSelectedBookId(b.id)}
              onEditBook={(b) => {
                setBookFormInitial({ book: b });
                setBookFormOpen(true);
              }}
              onPatchBook={lib.patchBook}
              onOpenRelocate={(ids) => openRelocateWithIds(ids)}
              onNavigate={(v) => handleNavigate(v)}
            />
          )}

          {intakeScreen === 'none' && activeView === 'lixeira' && (
            <TrashView
              items={lib.trashedBooks}
              authorsById={lib.authorsById}
              bookcases={lib.state.bookcases}
              onRestore={lib.restoreBook}
              onPermanentDelete={lib.permanentlyDeleteBook}
              onEmptyTrash={lib.emptyTrash}
              onNavigateLibrary={() => handleNavigate('biblioteca')}
            />
          )}

          {intakeScreen === 'none' && activeView === 'configuracoes' && (
            <SettingsView
              settings={lib.state.settings}
              bookcases={lib.state.bookcases}
              schemaVersion={lib.state.version}
              entityCounts={lib.entityCounts}
              schemaBackups={lib.state.schemaBackups ?? []}
              saveRevision={lib.state.revision}
              updatedAt={lib.state.updatedAt}
              saveError={lib.saveError}
              storageDiagnostics={lib.storageDiagnostics}
              onRefreshStorageDiagnostics={lib.refreshStorageDiagnostics}
              onClearIsbnCache={lib.clearLookupCache}
              legacyContentsSummary={lib.legacyContentsSummary}
              onUpdateSettings={lib.updateSettings}
              onUpdateBookcase={lib.updateBookcase}
              onExportJson={lib.exportJson}
              onExportCsv={lib.exportCsv}
              onImportJson={lib.importJsonBackup}
              onGetBackupJson={lib.getPreMigrationBackup}
              onResetSeed={lib.resetToSeed}
              onClearAll={lib.clearAllBooks}
              onNavigate={(v) => handleNavigate(v)}
            />
          )}

          {intakeScreen === 'none' && activeView === 'perfil' && (
            <ProfileView
              settings={lib.state.settings}
              analytics={lib.analytics}
              books={lib.state.books}
              onUpdateSettings={lib.updateSettings}
              onNavigate={(v) => handleNavigate(v)}
            />
          )}
        </main>
      </div>

      <MobileBottomNav
        activeView={activeView}
        onSelectView={(v) => handleNavigate(v)}
        onOpenMenu={() => setMobileMenuOpen(true)}
      />

      {/* Drawers & Modals */}
      <BookDetailDrawer
        book={selectedBook}
        works={lib.state.works}
        editions={lib.state.editions}
        copies={lib.state.copies}
        readingRecords={lib.state.readingRecords}
        authorsById={lib.authorsById}
        seriesById={lib.seriesById}
        bookcases={lib.state.bookcases}
        arcoCategories={lib.arcoCategories}
        onClose={() => setSelectedBookId(null)}
        onEdit={(book) => {
          setBookFormInitial({ book });
          setBookFormOpen(true);
        }}
        onDelete={lib.deleteBook}
        onRelocate={(id) => openRelocateWithIds([id])}
        onUpdateStatus={lib.updateBookStatus}
        onPatchBook={lib.patchBook}
        onAddAdditionalCopy={(editionId) => lib.addAdditionalCopy(editionId)}
        onAddNewEdition={(_book, workId) => {
          setBookFormInitial({ linkToWorkId: workId });
          setBookFormOpen(true);
        }}
        onSaveReadingRecord={lib.upsertReadingRecord}
        onAddProgressEntry={lib.addProgressEntry}
        onShowToast={lib.showToast}
        onExploreBook={(bookId) => {
          setSelectedBookId(null);
          handleOpenExplore('conexoes', bookId);
        }}
      />

      <BookFormModal
        open={bookFormOpen}
        initial={bookFormInitial}
        existingBooks={lib.state.books}
        works={lib.state.works}
        editions={lib.state.editions}
        copies={lib.state.copies}
        readingRecords={lib.state.readingRecords}
        authors={lib.state.authors}
        authorsById={lib.authorsById}
        seriesList={lib.state.series}
        bookcases={lib.state.bookcases}
        availableGenres={lib.availableGenres}
        arcoCategories={lib.arcoCategories}
        onClose={() => {
          setBookFormOpen(false);
          setBookFormInitial(null);
        }}
        onSubmit={lib.upsertBook}
      />

      <BarcodeScannerModal
        open={barcodeOpen}
        existingBooks={lib.state.books}
        editions={lib.state.editions}
        authorsById={lib.authorsById}
        bookcases={lib.state.bookcases}
        onClose={() => setBarcodeOpen(false)}
        onFoundBook={(prefill) => {
          setBookFormInitial({ prefill });
          setBookFormOpen(true);
        }}
        onAddAdditionalCopy={(editionId, bookcaseId, shelfId) => {
          lib.addAdditionalCopy(editionId, { bookcaseId, shelfId });
        }}
        onQuickSave={(payload) => {
          lib.upsertBook({
            title: payload.title,
            newAuthorName: payload.authorName,
            isbn: payload.isbn,
            publisher: payload.publisher,
            publicationYear: payload.publicationYear,
            pages: payload.pages,
            pagesRead: payload.status === 'lido' ? payload.pages : 0,
            genre: payload.genre,
            subgenre: payload.subgenre,
            themes: [],
            originalLanguage: payload.originalLanguage,
            seriesId: null,
            seriesVolume: null,
            status: payload.status,
            rating: null,
            acquisitionType: 'comprado',
            acquisitionDate: new Date().toISOString().slice(0, 10),
            finishedAt: payload.status === 'lido' ? new Date().toISOString().slice(0, 10) : null,
            bookcaseId: payload.bookcaseId,
            shelfId: payload.shelfId,
            coverUrl: payload.coverUrl ?? null,
            coverTone: '#1e5641',
            hasCover: Boolean(payload.coverUrl),
            isPartnership: false,
            reviewStatus: 'nao_aplicavel',
            contentPotential: 'nenhum',
            forDeclutter: false,
            awaitingReview: false,
          });
        }}
        onSelectExistingBook={(book) => setSelectedBookId(book.id)}
      />

      <BulkImportModal
        open={bulkOpen}
        existingBooks={lib.state.books}
        onClose={() => setBulkOpen(false)}
        onImport={lib.bulkAddBooks}
      />

      <RelocateBooksModal
        open={relocateOpen}
        books={lib.state.books}
        bookcases={lib.state.bookcases}
        authorsById={lib.authorsById}
        preselectedIds={relocateIds}
        onClose={() => setRelocateOpen(false)}
        onConfirm={lib.relocateBooks}
      />

      <RandomDrawModal
        open={drawOpen}
        books={lib.state.books}
        bookcases={lib.state.bookcases}
        authorsById={lib.authorsById}
        availableGenres={lib.availableGenres}
        onClose={() => setDrawOpen(false)}
        onStartReading={(id) => lib.updateBookStatus(id, 'lendo', 0)}
        onOpenBook={(book) => setSelectedBookId(book.id)}
      />

      <SearchPaletteModal
        open={searchOpen}
        books={lib.state.books}
        authors={lib.state.authors}
        seriesList={lib.state.series}
        bookcases={lib.state.bookcases}
        authorsById={lib.authorsById}
        recentSearches={recentSearches}
        onClose={() => setSearchOpen(false)}
        onSelectHit={handleSelectSearchHit}
        onViewAllResults={handleViewAllSearchResults}
        onNavigate={handleNavigate}
        onSelectBook={(book) => setSelectedBookId(book.id)}
      />

      <NotificationsDrawer
        open={notificationsOpen}
        notifications={notifications}
        filter={notificationFilter}
        onChangeFilter={setNotificationFilter}
        onMarkAllRead={lib.markAllNotificationsRead}
        onTriggerAction={handleTriggerNotificationAction}
        onOpenPending={() => {
          setNotificationsOpen(false);
          handleNavigate('pendencias');
        }}
        onClose={() => setNotificationsOpen(false)}
      />

      {/* Toast notification */}
      {lib.toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-2.5 rounded-[6px] text-[13px] font-medium shadow-lg border ${
            lib.toast.tone === 'error'
              ? 'bg-[#8b2635] text-white border-[#8b2635]'
              : 'bg-[#121820] dark:bg-[#e8edf3] text-white dark:text-[#121820] border-black/10'
          }`}
        >
          {lib.toast.message}
        </div>
      )}
    </div>
  );
}

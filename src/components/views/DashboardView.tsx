import { ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  FolderOpen,
  Layers,
  Plus,
  ScanBarcode,
  Shuffle,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  Author,
  Book,
  Bookcase,
  LibraryFilterPreset,
  ReadingStatus,
  ViewId,
} from '../../types/library';
import {
  CollectionAnalytics,
  formatNumberBR,
  getAuthorNames,
  getShelfLocationLabel,
} from '../../lib/analytics';
import { IntakePreviewScreen, IntakeQueueItem, IntakeSessionDefaults, formatLocationCode } from '../../data/intakePreview';
import {
  DashboardLayoutConfig,
  PreviewSectionId,
  cloneLayoutConfig,
  computeDesktopSpanClasses,
  createDefaultLayoutConfig,
  isDefaultSectionOrder,
} from '../../data/dashboardPreview';
import { ExploreTab } from './ExploreView';
import { BookCover } from '../BookCover';
import { CustomizePanelDrawer } from '../dashboard/CustomizePanelDrawer';
import {
  AuthorshipProfileBlock,
  ClassificationProgressBlock,
  GenresSummaryBlock,
  ThemesSummaryBlock,
} from '../dashboard/OptionalPreviewSections';

interface DashboardViewProps {
  books: Book[];
  authors: Author[];
  bookcases: Bookcase[];
  authorsById: Map<string, Author>;
  analytics: CollectionAnalytics;
  layout: DashboardLayoutConfig;
  intakeDefaults: IntakeSessionDefaults;
  intakeQueue: IntakeQueueItem[];
  onSaveLayout: (layout: DashboardLayoutConfig) => void;
  onNavigate: (view: ViewId, preset?: LibraryFilterPreset) => void;
  onOpenExplore: (tab?: ExploreTab, seedBookId?: string | null) => void;
  onInspectShelf: (bookcaseId: string, shelfId: string) => void;
  onSelectBook: (book: Book) => void;
  onUpdateStatus: (bookId: string, status: ReadingStatus, pagesRead?: number) => void;
  onOpenIntake: (screen: IntakePreviewScreen) => void;
  onOpenRandomDraw: () => void;
}

const DEFAULT_MOBILE_ORDER_CLASSES: Record<PreviewSectionId, string> = {
  continuar: 'order-1 lg:order-none',
  lendo: 'order-2 lg:order-none',
  pendencias: 'order-3 lg:order-none',
  estantes: 'order-4 lg:order-none',
  recentes: 'order-5 lg:order-none',
  conexao: 'order-6 lg:order-none',
  perfil_autoria: 'order-[7] lg:order-none',
  generos: 'order-[8] lg:order-none',
  tematicas: 'order-[9] lg:order-none',
  progresso_classificacao: 'order-[10] lg:order-none',
};

export function DashboardView({
  books,
  authors,
  bookcases,
  authorsById,
  analytics,
  layout,
  intakeDefaults,
  intakeQueue,
  onSaveLayout,
  onNavigate,
  onOpenExplore,
  onInspectShelf,
  onSelectBook,
  onUpdateStatus,
  onOpenIntake,
  onOpenRandomDraw,
}: DashboardViewProps) {
  const customizeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [draftLayout, setDraftLayout] = useState<DashboardLayoutConfig | null>(null);
  const [editingReadingId, setEditingReadingId] = useState<string | null>(null);
  const [draftPageValue, setDraftPageValue] = useState<string>('');
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);

  const isCustomizeOpen = draftLayout !== null;
  const activeLayout = draftLayout ?? layout;
  const isEmpty = books.length === 0 && intakeQueue.length === 0;

  const notifyInline = (message: string) => {
    setInlineNotice(message);
  };

  const handleOpenOrCloseCustomize = () => {
    if (draftLayout !== null) {
      setDraftLayout(null);
      return;
    }
    setDraftLayout(cloneLayoutConfig(layout));
  };

  const handleCancelCustomize = useCallback(() => {
    setDraftLayout(null);
    requestAnimationFrame(() => {
      customizeButtonRef.current?.focus();
    });
  }, []);

  const handleApplyCustomize = () => {
    if (!draftLayout) return;
    onSaveLayout(cloneLayoutConfig(draftLayout));
    setDraftLayout(null);
    notifyInline('Personalização salva neste aparelho.');
    requestAnimationFrame(() => {
      customizeButtonRef.current?.focus();
    });
  };

  const handleResetDraftToDefault = () => {
    setDraftLayout(createDefaultLayoutConfig());
  };

  const handleRestoreDefaultFromEmptyBlocks = () => {
    const defaults = createDefaultLayoutConfig();
    if (draftLayout !== null) {
      setDraftLayout(defaults);
    } else {
      onSaveLayout(defaults);
      notifyInline('Blocos padrão restaurados.');
    }
  };

  const currentReadings = useMemo(
    () => books.filter((b) => b.status === 'lendo' || b.status === 'relendo').slice(0, 4),
    [books]
  );

  const recentBooks = useMemo(
    () =>
      [...books]
        .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
        .slice(0, 5),
    [books]
  );

  const activeShelfCode = intakeDefaults.awaitingShelf
    ? intakeDefaults.bookcaseCode
    : formatLocationCode(intakeDefaults.bookcaseCode, intakeDefaults.shelfNumber);
  const activeBookcase = bookcases.find((bc) => bc.code === intakeDefaults.bookcaseCode);
  const activeShelfObj = activeBookcase?.shelves.find((s) => s.number === intakeDefaults.shelfNumber);
  const queuePendingCount = intakeQueue.filter((q) => q.status === 'preencher' || q.status === 'erro').length;
  const queueReadyCount = intakeQueue.filter((q) => q.status === 'pronto').length;

  const walls = useMemo(() => {
    const groups = new Map<string, Bookcase[]>();
    for (const bc of bookcases) {
      const room = bc.room || 'Acervo principal';
      const arr = groups.get(room) ?? [];
      arr.push(bc);
      groups.set(room, arr);
    }
    return Array.from(groups.entries()).map(([roomName, bcs]) => {
      const totalShelves = bcs.reduce((acc, bc) => acc + bc.shelves.length, 0);
      const bookCount = books.filter((b) => bcs.some((bc) => bc.id === b.bookcaseId)).length;
      return {
        roomName,
        bookcases: bcs,
        totalShelves,
        bookCount,
      };
    });
  }, [bookcases, books]);

  const thematicConnection = useMemo(() => {
    if (books.length < 2) return null;
    const byTheme = new Map<string, Book[]>();
    for (const b of books) {
      for (const theme of b.themes) {
        const key = theme.trim();
        if (!key) continue;
        const arr = byTheme.get(key) ?? [];
        arr.push(b);
        byTheme.set(key, arr);
      }
    }
    let best: { label: string; axisLabel: string; items: Book[] } | null = null;
    for (const [label, items] of byTheme.entries()) {
      if (items.length >= 2 && (!best || items.length > best.items.length)) {
        best = { label, axisLabel: 'Temática compartilhada', items };
      }
    }
    if (best) return best;

    const byGenre = new Map<string, Book[]>();
    for (const b of books) {
      const key = b.genre?.trim();
      if (!key) continue;
      const arr = byGenre.get(key) ?? [];
      arr.push(b);
      byGenre.set(key, arr);
    }
    for (const [label, items] of byGenre.entries()) {
      if (items.length >= 2 && (!best || items.length > best.items.length)) {
        best = { label, axisLabel: 'Gênero em comum', items };
      }
    }
    return best;
  }, [books]);

  const pendingReasons = useMemo(
    () => [
      {
        id: 'correcoes' as const,
        label: 'Correções necessárias',
        description: 'Sem localização física, sem título ou aguardando revisão.',
        count: analytics.pending.mandatoryCount,
        isOptional: false,
      },
      {
        id: 'bibliografico' as const,
        label: 'Dados bibliográficos incompletos',
        description: 'Gênero, autor, editora, ano ou páginas por completar.',
        count: analytics.pending.bibliographicCount,
        isOptional: false,
      },
      {
        id: 'opcional' as const,
        label: 'Sugestões opcionais',
        description: 'Capa, medidas físicas, biografia e diversidade (não obrigatórias).',
        count: analytics.pending.optionalCount,
        isOptional: true,
      },
    ],
    [analytics.pending]
  );

  const visibleOrder = activeLayout.order.filter((id) => activeLayout.visible[id]);
  const spanById = computeDesktopSpanClasses(visibleOrder);
  const useCustomOrderClasses = !isDefaultSectionOrder(activeLayout.order);
  const getOrderClass = (id: PreviewSectionId) =>
    useCustomOrderClasses ? '' : DEFAULT_MOBILE_ORDER_CLASSES[id];

  const handleStartEditingProgress = (bookId: string, currentPage: number) => {
    setEditingReadingId(bookId);
    setDraftPageValue(String(currentPage));
    setInlineNotice(null);
  };

  const handleCommitProgress = (book: Book) => {
    const parsed = parseInt(draftPageValue, 10);
    if (!Number.isFinite(parsed)) {
      setEditingReadingId(null);
      return;
    }
    const clamped = Math.max(0, Math.min(book.pages || parsed, parsed));
    const nextStatus: ReadingStatus =
      book.pages > 0 && clamped >= book.pages ? 'lido' : book.status;
    onUpdateStatus(book.id, nextStatus, clamped);
    setEditingReadingId(null);
    notifyInline(
      nextStatus === 'lido'
        ? `“${book.title}” concluído (${clamped}/${book.pages} pág.).`
        : `Progresso de “${book.title}” atualizado para pág. ${clamped}.`
    );
  };

  const renderSection = (sectionId: PreviewSectionId): ReactNode => {
    const spanClass = spanById[sectionId] ?? 'lg:col-span-6';
    const orderClass = getOrderClass(sectionId);

    switch (sectionId) {
      case 'continuar':
        return (
          <section
            key="continuar"
            data-section-id="continuar"
            aria-label="Continuar organização"
            className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11.5px] font-medium uppercase tracking-wide text-[#1e5641] dark:text-[#6fd1a6]">
                    Continuar organização
                  </div>
                  <h3 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug mt-0.5 tabular-nums">
                    {activeShelfCode}
                    {activeBookcase ? ` · ${activeBookcase.name}` : ''}
                  </h3>
                  <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5">
                    {intakeQueue.length > 0
                      ? `${intakeQueue.length} item(ns) na fila salva (${queueReadyCount} pronto(s), ${queuePendingCount} pendente(s)).`
                      : 'Fila vazia · pronto para escanear com o leitor USB ou cadastrar manualmente.'}
                  </p>
                </div>

                <span className="font-mono-num text-[12px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                  {activeShelfObj ? `P${String(activeShelfObj.number).padStart(2, '0')}` : 'Estante'}
                </span>
              </div>

              {intakeQueue.length > 0 && (
                <div className="divide-y divide-[#eef0f3] dark:divide-[#222b36] border-t border-b border-[#eef0f3] dark:border-[#222b36]">
                  {intakeQueue.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="py-2 flex items-center justify-between gap-3 text-[12.5px]"
                    >
                      <span className="truncate text-[#121820] dark:text-[#e8edf3] flex items-center gap-1.5 min-w-0">
                        <span className="font-mono-num text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                          {item.locationCode}
                        </span>
                        <span className="text-[#c5ccd6] dark:text-[#3d4a5c] shrink-0" aria-hidden="true">·</span>
                        <span className="truncate">{item.title || item.code || 'Sem título'}</span>
                      </span>
                      <span className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenIntake('leitor')}
                className="min-h-[38px] px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12.5px] font-medium inline-flex items-center gap-1.5"
              >
                <ScanBarcode className="w-3.5 h-3.5" />
                Leitor USB
              </button>
              <button
                type="button"
                onClick={() => onOpenIntake('manual')}
                className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Cadastrar
              </button>
              {intakeQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenIntake('fila')}
                  className="min-h-[38px] px-3 rounded-[5px] border border-[#1e5641]/35 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee]/60 dark:hover:bg-[#1e5641]/20 inline-flex items-center gap-1"
                >
                  Revisar fila ({intakeQueue.length})
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </section>
        );

      case 'pendencias':
        return (
          <section
            key="pendencias"
            data-section-id="pendencias"
            aria-label="Pendências"
            className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
          >
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.01em]">
                    Pendências
                  </h3>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
                    {analytics.pending.mandatoryCount} correção(ões) obrigatória(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('pendencias')}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                >
                  Abrir tudo
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {pendingReasons.map((reason) => (
                  <li key={reason.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate('pendencias')}
                      className="w-full py-2.5 -mx-2 px-2 rounded-[5px] flex items-center justify-between gap-3 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors group"
                    >
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6]">
                          {reason.label}
                        </div>
                        <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                          {reason.description}
                        </div>
                      </div>
                      <span
                        className={`font-mono-num text-[14px] font-semibold shrink-0 ${
                          reason.count === 0
                            ? 'text-[#1e5641] dark:text-[#6fd1a6]'
                            : reason.isOptional
                              ? 'text-[#4e5968] dark:text-[#a7b1bf]'
                              : 'text-[#8b2635] dark:text-[#f08b97]'
                        }`}
                      >
                        {reason.count}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2.5 border-t border-[#eef0f3] dark:border-[#222b36] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
              Sem localização: {analytics.pending.missingLocation.length} · Aguardando revisão: {analytics.pending.awaitingReview.length}
            </div>
          </section>
        );

      case 'lendo':
        return (
          <section
            key="lendo"
            data-section-id="lendo"
            aria-label="Lendo agora"
            className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
          >
            <div className="space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.01em]">
                    Lendo agora
                  </h3>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
                    {currentReadings.length} livro(s) em leitura
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenRandomDraw}
                  disabled={books.length === 0}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline disabled:opacity-40 whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Sortear próximo
                </button>
              </div>

              {currentReadings.length === 0 ? (
                <div className="py-6 text-center space-y-2 border border-dashed border-[#e3e6ea] dark:border-[#2a3441] rounded-[5px]">
                  <BookOpen className="w-5 h-5 mx-auto text-[#8a94a3]" />
                  <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                    Nenhum livro marcado como “Lendo” no momento.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {currentReadings.map((book) => {
                    const authorName = getAuthorNames(book, authorsById);
                    const pct = book.pages > 0 ? Math.round((book.pagesRead / book.pages) * 100) : 0;
                    const isEditing = editingReadingId === book.id;

                    return (
                      <div
                        key={book.id}
                        className="flex gap-3 p-2.5 rounded-[5px] border border-[#eef0f3] dark:border-[#222b36] bg-[#fafbfc] dark:bg-[#11171f]"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectBook(book)}
                          className="shrink-0"
                        >
                          <BookCover book={book} authorName={authorName} size="xs" />
                        </button>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectBook(book)}
                            className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] truncate block w-full text-left"
                          >
                            {book.title}
                          </button>
                          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                            {authorName}
                          </div>
                          {book.pages > 0 && (
                            <div className="space-y-1">
                              <div className="h-1.5 w-full rounded-[2px] bg-[#e3e6ea] dark:bg-[#26303d] overflow-hidden">
                                <div
                                  className="h-full bg-[#1e5641] dark:bg-[#3b9c76]"
                                  style={{ width: `${Math.min(100, pct)}%` }}
                                />
                              </div>
                              {isEditing ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    handleCommitProgress(book);
                                  }}
                                  className="flex items-center gap-1.5"
                                >
                                  <input
                                    type="number"
                                    min={0}
                                    max={book.pages}
                                    value={draftPageValue}
                                    onChange={(e) => setDraftPageValue(e.target.value)}
                                    aria-label={`Página atual de ${book.title}`}
                                    autoFocus
                                    className="w-16 h-6 px-1.5 rounded-[3px] border border-[#1e5641] bg-white dark:bg-[#0e1217] font-mono-num text-[11px]"
                                  />
                                  <button
                                    type="submit"
                                    className="h-6 px-2 rounded-[3px] bg-[#1e5641] text-white text-[10.5px] font-medium"
                                  >
                                    OK
                                  </button>
                                </form>
                              ) : (
                                <div className="flex items-center justify-between text-[11px] font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                                  <span>
                                    {book.pagesRead}/{book.pages} ({pct}%)
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditingProgress(book.id, book.pagesRead)}
                                    className="font-sans font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                                  >
                                    Atualizar
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );

      case 'estantes':
        return (
          <section
            key="estantes"
            data-section-id="estantes"
            aria-label="Minhas estantes"
            className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
          >
            <div className="space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.01em]">
                    Minhas estantes
                  </h3>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
                    {analytics.shelves.totalBookcases} estantes · {analytics.shelves.totalShelves} prateleiras · {formatNumberBR(analytics.shelves.totalPlaced)} alocados
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('estantes')}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                >
                  Abrir mapa
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {walls.map((wall) => (
                  <div key={wall.roomName} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                      <span className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">
                        {wall.roomName}
                      </span>
                      <span className="font-mono-num">
                        {wall.bookcases.length} {wall.bookcases.length === 1 ? 'estante' : 'estantes'} · {wall.bookCount} {wall.bookCount === 1 ? 'livro' : 'livros'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {wall.bookcases.map((bc) => {
                        const firstShelf = bc.shelves[0];
                        const count = books.filter((b) => b.bookcaseId === bc.id).length;
                        return (
                          <button
                            key={bc.id}
                            type="button"
                            onClick={() =>
                              firstShelf
                                ? onInspectShelf(bc.id, firstShelf.id)
                                : onNavigate('estantes')
                            }
                            title={`${bc.code} · ${bc.name} (${count} livros)`}
                            className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] hover:border-[#1e5641]/60 hover:bg-[#eaf2ee]/60 dark:hover:bg-[#1e5641]/20 inline-flex items-center gap-2 transition-colors"
                          >
                            <span className="font-mono-num text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                              {bc.code}
                            </span>
                            <span className="font-mono-num text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'recentes':
        return (
          <section
            key="recentes"
            data-section-id="recentes"
            aria-label="Adicionados recentemente"
            className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
          >
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.01em]">
                    Adicionados recentemente
                  </h3>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                    Últimos exemplares incluídos no acervo
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('biblioteca')}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                >
                  Biblioteca
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {recentBooks.length === 0 ? (
                <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] py-4">
                  Nenhum livro cadastrado ainda.
                </p>
              ) : (
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                  {recentBooks.map((book) => {
                    const authorName = getAuthorNames(book, authorsById);
                    return (
                      <li key={book.id}>
                        <button
                          type="button"
                          onClick={() => onSelectBook(book)}
                          className="w-full py-2.5 -mx-2 px-2 rounded-[5px] flex items-center justify-between gap-3 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <BookCover book={book} authorName={authorName} size="xs" />
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6] truncate">
                                {book.title}
                              </div>
                              <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                                {authorName}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                            {getShelfLocationLabel(book, bookcases)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        );

      case 'conexao':
        return (
          <section
            key="conexao"
            data-section-id="conexao"
            aria-label="Conexão temática"
            className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
          >
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.01em]">
                    Conexão temática
                  </h3>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                    {thematicConnection
                      ? `${thematicConnection.axisLabel}: ${thematicConnection.label}`
                      : 'Ponte calculada a partir das temáticas e gêneros cadastrados'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenExplore('conexoes', thematicConnection?.items[0]?.id ?? null)}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                >
                  <Compass className="w-3.5 h-3.5" />
                  Explorar
                </button>
              </div>

              {!thematicConnection ? (
                <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] py-4">
                  Cadastre pelo menos dois livros com temáticas ou gêneros em comum para gerar conexões automáticas.
                </p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {thematicConnection.items.slice(0, 4).map((item) => {
                    const authorName = getAuthorNames(item, authorsById);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectBook(item)}
                        className="flex items-center gap-2.5 p-2 rounded-[5px] border border-[#eef0f3] dark:border-[#222b36] hover:border-[#1e5641]/40 text-left min-w-0 max-w-[230px]"
                      >
                        <BookCover book={item} authorName={authorName} size="xs" />
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                            {authorName}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );

      case 'perfil_autoria':
        return (
          <AuthorshipProfileBlock
            key="perfil_autoria"
            spanClass={spanClass}
            orderClass={orderClass}
            books={books}
            authors={authors}
            analytics={analytics}
            onNavigate={onNavigate}
            onOpenExplore={onOpenExplore}
          />
        );

      case 'generos':
        return (
          <GenresSummaryBlock
            key="generos"
            spanClass={spanClass}
            orderClass={orderClass}
            books={books}
            authors={authors}
            analytics={analytics}
            onNavigate={onNavigate}
            onOpenExplore={onOpenExplore}
          />
        );

      case 'tematicas':
        return (
          <ThemesSummaryBlock
            key="tematicas"
            spanClass={spanClass}
            orderClass={orderClass}
            books={books}
            authors={authors}
            analytics={analytics}
            onNavigate={onNavigate}
            onOpenExplore={onOpenExplore}
          />
        );

      case 'progresso_classificacao':
        return (
          <ClassificationProgressBlock
            key="progresso_classificacao"
            spanClass={spanClass}
            orderClass={orderClass}
            books={books}
            authors={authors}
            analytics={analytics}
            onNavigate={onNavigate}
            onOpenExplore={onOpenExplore}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div>
          <h2 className="font-display text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
            Painel
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5">
            Visão geral do acervo físico · salvo neste aparelho
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            ref={customizeButtonRef}
            type="button"
            onClick={handleOpenOrCloseCustomize}
            aria-expanded={isCustomizeOpen}
            className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
            Personalizar painel
          </button>
        </div>
      </div>

      {/* Inline feedback banner */}
      {inlineNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[5px] border border-[#1e5641]/30 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
        >
          <span className="inline-flex items-center gap-2">
            <Check className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
            {inlineNotice}
          </span>
          <button
            type="button"
            onClick={() => setInlineNotice(null)}
            aria-label="Fechar aviso"
            className="text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] divide-y sm:divide-y-0 sm:divide-x divide-[#e3e6ea] dark:divide-[#26303d] overflow-hidden">
        <button
          type="button"
          onClick={() => onNavigate('biblioteca')}
          className="px-4 py-3.5 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors"
        >
          <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">Exemplares</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {formatNumberBR(analytics.overview.totalPhysicalCopies)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('biblioteca')}
          className="px-4 py-3.5 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors"
        >
          <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">Obras distintas</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {formatNumberBR(analytics.overview.totalDistinctWorks)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('autores')}
          className="px-4 py-3.5 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors"
        >
          <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">Autores</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {formatNumberBR(authors.length)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('biblioteca', { status: 'lido' })}
          className="px-4 py-3.5 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors"
        >
          <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">Lidos</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] mt-0.5">
            {formatNumberBR(analytics.overview.readCopiesCount)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('biblioteca', { flag: 'sem_localizacao' })}
          className="col-span-2 sm:col-span-1 px-4 py-3.5 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors"
        >
          <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">Sem local</div>
          <div
            className={`font-mono-num text-[24px] font-semibold mt-0.5 ${
              analytics.pending.missingLocation.length > 0
                ? 'text-[#8b2635] dark:text-[#f08b97]'
                : 'text-[#121820] dark:text-[#e8edf3]'
            }`}
          >
            {formatNumberBR(analytics.pending.missingLocation.length)}
          </div>
        </button>
      </div>

      {/* Empty collection state */}
      {isEmpty ? (
        <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 sm:p-12 text-center space-y-5">
          <div className="w-11 h-11 mx-auto rounded-[6px] bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="font-display text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Comece a organizar sua biblioteca
            </h3>
            <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf]">
              Suas {analytics.shelves.totalBookcases} estantes e {analytics.shelves.totalShelves} prateleiras já estão prontas com as etiquetas oficiais. Use o leitor USB ou cadastre manualmente o primeiro livro.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenIntake('leitor')}
              className="min-h-[42px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-2"
            >
              <ScanBarcode className="w-4 h-4" />
              Abrir leitor USB
            </button>
            <button
              type="button"
              onClick={() => onOpenIntake('manual')}
              className="min-h-[42px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Cadastrar livro
            </button>
            <button
              type="button"
              onClick={() => onNavigate('estantes')}
              className="min-h-[42px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-2"
            >
              <FolderOpen className="w-4 h-4" />
              Ver estantes
            </button>
          </div>
        </section>
      ) : visibleOrder.length === 0 ? (
        <section className="border border-dashed border-[#c7cdd6] dark:border-[#394454] rounded-[6px] p-10 text-center space-y-3">
          <p className="text-[14px] font-medium text-[#121820] dark:text-[#e8edf3]">
            Todos os blocos do painel estão ocultos.
          </p>
          <button
            type="button"
            onClick={handleRestoreDefaultFromEmptyBlocks}
            className="min-h-[38px] px-4 rounded-[5px] bg-[#1e5641] text-white text-[13px] font-medium"
          >
            Restaurar blocos padrão
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {visibleOrder.map((id) => renderSection(id))}
        </div>
      )}

      {/* Customize drawer */}
      {isCustomizeOpen && (
        <CustomizePanelDrawer
          draftLayout={activeLayout}
          committedLayout={layout}
          isEmptyScenario={isEmpty}
          onChangeDraft={(updater) =>
            setDraftLayout((prev) => updater(prev ?? cloneLayoutConfig(layout)))
          }
          onResetDefault={handleResetDraftToDefault}
          onCancel={handleCancelCustomize}
          onApply={handleApplyCustomize}
        />
      )}
    </div>
  );
}

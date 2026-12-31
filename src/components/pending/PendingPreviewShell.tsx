import { useMemo } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  EyeOff,
  GitCompareArrows,
  Play,
  RotateCcw,
  Search,
  Tags,
  X,
} from 'lucide-react';
import {
  EXCLUDED_SENSITIVE_COUNT,
  PENDING_GROUP_META,
  PENDING_REASON_META,
  PendingFilterState,
  PendingGroupId,
  PendingItem,
  PendingTrashPreviewState,
  computePendingSummary,
} from '../../data/pendingTrashPreview';
import { PendingReviewDrawer } from './PendingReviewDrawer';

interface PendingPreviewShellProps {
  state: PendingTrashPreviewState;
  onChangeState: (updater: (prev: PendingTrashPreviewState) => PendingTrashPreviewState) => void;
  onOpenLegacyPending: () => void;
  onApplyField: (itemId: string, value: string, advanceToNext: boolean) => void;
  onSnooze: (itemId: string, advanceToNext?: boolean) => void;
  onIgnore: (itemId: string, advanceToNext?: boolean) => void;
  onReopen: (itemId: string) => void;
  onResolveDuplicate: (
    itemId: string,
    decision: 'exemplares_diferentes' | 'edicoes_diferentes' | 'mesclar' | 'decidir_depois',
    mergeChoices?: Partial<
      Record<
        'title' | 'author' | 'isbn' | 'publisher' | 'edition' | 'language' | 'location' | 'history',
        'a' | 'b'
      >
    >
  ) => void;
  onResetPreview: () => void;
}

const GROUP_ICONS: Record<PendingGroupId, typeof AlertCircle> = {
  organizacao: AlertCircle,
  catalogo: BookOpen,
  classificacao: Tags,
};

const STATUS_OPTIONS: Array<{ id: PendingFilterState['status']; label: string }> = [
  { id: 'ativas', label: 'Abertas' },
  { id: 'adiada', label: 'Adiadas' },
  { id: 'ignorada', label: 'Ignoradas' },
  { id: 'resolvida', label: 'Resolvidas' },
  { id: 'todas', label: 'Todas' },
];

export function PendingPreviewShell({
  state,
  onChangeState,
  onOpenLegacyPending,
  onApplyField,
  onSnooze,
  onIgnore,
  onReopen,
  onResolveDuplicate,
  onResetPreview,
}: PendingPreviewShellProps) {
  const summary = useMemo(
    () => computePendingSummary(state.items, state.filters),
    [state.items, state.filters]
  );

  const activeReviewItem = useMemo(
    () => state.items.find((i) => i.id === state.activeReviewItemId) ?? null,
    [state.items, state.activeReviewItemId]
  );

  const activeQueueIndex = useMemo(() => {
    if (!activeReviewItem) return -1;
    return summary.queueItems.findIndex((i) => i.id === activeReviewItem.id);
  }, [summary.queueItems, activeReviewItem]);

  const hasActiveFilters =
    state.filters.group !== 'todas' ||
    state.filters.reason !== 'todos' ||
    state.filters.shelf !== 'todas' ||
    state.filters.batch !== 'todos' ||
    state.filters.status !== 'ativas' ||
    state.filters.query.trim() !== '';

  const groupedVisible = useMemo(() => {
    return PENDING_GROUP_META.map((group) => ({
      ...group,
      items: summary.filteredItems.filter((item) => item.group === group.id),
    })).filter((g) => g.items.length > 0);
  }, [summary.filteredItems]);

  const openItem = (item: PendingItem) => {
    onChangeState((prev) => ({
      ...prev,
      activeReviewItemId: item.id,
      reviewMode: 'padrao',
      lastAnchorItemId: item.id,
    }));
  };

  const handleStartOrContinueQueue = () => {
    if (summary.queueItems.length === 0) return;
    const anchor = summary.queueItems.find((i) => i.id === state.lastAnchorItemId);
    const target = anchor ?? summary.queueItems[0];
    openItem(target);
  };

  const handleNavigateQueue = (direction: 'prev' | 'next') => {
    if (!activeReviewItem || summary.queueItems.length === 0) return;
    const idx = summary.queueItems.findIndex((i) => i.id === activeReviewItem.id);
    if (idx === -1) return;
    const targetIdx = direction === 'next' ? idx + 1 : idx - 1;
    const target = summary.queueItems[targetIdx];
    if (target) {
      openItem(target);
    }
  };

  const updateFilter = (patch: Partial<PendingFilterState>) => {
    onChangeState((prev) => ({
      ...prev,
      filters: { ...prev.filters, ...patch },
    }));
  };

  const clearFilters = () => {
    onChangeState((prev) => ({
      ...prev,
      filters: {
        group: 'todas',
        reason: 'todos',
        shelf: 'todas',
        batch: 'todos',
        status: 'ativas',
        query: '',
      },
    }));
  };

  const showResetPreview = state.items.some((i) => i.status === 'resolvida' || i.status === 'ignorada');

  return (
    <div className="space-y-5 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
              Pendências
            </h2>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
              Prévia em memória · {summary.totalOpenReasons} pendência(s) aberta(s) em{' '}
              {summary.uniqueOpenItems} item(ns) único(s) · dados fictícios separados do catálogo real
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            {showResetPreview && (
              <button
                type="button"
                onClick={onResetPreview}
                className="text-[12.5px] font-medium text-[#6e7887] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar prévia
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLegacyPending}
              className="text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
            >
              Ver fluxo atual
            </button>
          </div>
        </div>

        {/* Notice banner (resolution feedback, acceptance explanation) */}
        {state.notice && (
          <div
            role="status"
            className={`px-3.5 py-2.5 rounded-[5px] border flex items-start justify-between gap-3 text-[12.5px] ${
              state.notice.tone === 'success'
                ? 'border-[#1e5641]/25 bg-[#eaf2ee]/70 dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                : 'border-[#d6dae0] dark:border-[#2e3947] bg-[#f7f8f9] dark:bg-[#19202b] text-[#35404f] dark:text-[#c7d0dc]'
            }`}
          >
            <div className="min-w-0 space-y-0.5">
              <div className="font-medium">{state.notice.message}</div>
              {state.notice.detail && (
                <div className="text-[12px] opacity-90">{state.notice.detail}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onChangeState((prev) => ({ ...prev, notice: null }))}
              aria-label="Fechar aviso"
              className="shrink-0 p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 3-group summary strip (clickable to filter) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[#e3e6ea] dark:bg-[#26303d] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
        {PENDING_GROUP_META.map((group) => {
          const Icon = GROUP_ICONS[group.id];
          const counts = summary.byGroup[group.id];
          const active = state.filters.group === group.id;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() =>
                updateFilter({
                  group: active ? 'todas' : group.id,
                  reason: 'todos',
                })
              }
              aria-pressed={active}
              className={`text-left px-4 py-3.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e5641]/40 ${
                active
                  ? 'bg-[#eaf2ee] dark:bg-[#14261f]'
                  : 'bg-white dark:bg-[#151b23] hover:bg-[#f9fafb] dark:hover:bg-[#19202b]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium ${
                    active
                      ? 'text-[#1e5641] dark:text-[#6fd1a6]'
                      : 'text-[#4e5968] dark:text-[#a7b1bf]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {group.label}
                </span>
                {active && (
                  <span className="text-[11px] font-medium text-[#1e5641] dark:text-[#6fd1a6]">
                    Filtrado
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-mono-num text-[24px] font-semibold leading-none text-[#121820] dark:text-[#e8edf3]">
                  {counts.reasons}
                </span>
                <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                  motivo(s) · {counts.uniqueItems} item(ns) único(s)
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Reason counts strip (compact inline buttons) */}
      {summary.byReason.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
          <span className="text-[#6e7887] dark:text-[#8b98a8]">Por motivo:</span>
          {summary.byReason.map((entry) => {
            const active = state.filters.reason === entry.reason;
            return (
              <button
                key={entry.reason}
                type="button"
                onClick={() =>
                  updateFilter({
                    reason: active ? 'todos' : entry.reason,
                    group: active ? 'todas' : entry.group,
                  })
                }
                aria-pressed={active}
                className={`inline-flex items-baseline gap-1 hover:text-[#1e5641] dark:hover:text-[#6fd1a6] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded ${
                  active ? 'font-semibold text-[#1e5641] dark:text-[#6fd1a6] underline' : ''
                }`}
              >
                <span>{entry.label}</span>
                <span className="font-mono-num text-[11.5px] opacity-80">{entry.count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Filter bar + queue launcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[210px] max-w-[270px]">
            <Search className="w-3.5 h-3.5 text-[#6e7887] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={state.filters.query}
              onChange={(e) => updateFilter({ query: e.target.value })}
              placeholder="Buscar título, cópia ou lote"
              aria-label="Buscar nas pendências"
              className="w-full h-9 pl-8 pr-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/35"
            />
          </div>

          <select
            aria-label="Filtrar por estante"
            value={state.filters.shelf}
            onChange={(e) => updateFilter({ shelf: e.target.value })}
            className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
          >
            <option value="todas">Todas as estantes</option>
            <option value="sem_local">Sem estante</option>
            {summary.shelves
              .filter((s) => s !== 'Sem estante')
              .map((shelf) => (
                <option key={shelf} value={shelf}>
                  {shelf}
                </option>
              ))}
          </select>

          <select
            aria-label="Filtrar por lote"
            value={state.filters.batch}
            onChange={(e) => updateFilter({ batch: e.target.value })}
            className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
          >
            <option value="todos">Todos os lotes</option>
            {summary.batches.map((batch) => (
              <option key={batch} value={batch}>
                {batch}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por situação"
            value={state.filters.status}
            onChange={(e) =>
              updateFilter({ status: e.target.value as PendingFilterState['status'] })
            }
            className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-9 px-2.5 text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3]"
            >
              Limpar filtros
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={summary.queueItems.length === 0}
          onClick={handleStartOrContinueQueue}
          className="h-9 px-3.5 rounded-[5px] bg-[#1e5641] dark:bg-[#2b7a5b] text-white text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-95 disabled:opacity-40 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
        >
          <Play className="w-3.5 h-3.5" />
          {state.lastAnchorItemId &&
          summary.queueItems.some((i) => i.id === state.lastAnchorItemId)
            ? `Continuar fila (${summary.queueItems.length})`
            : `Iniciar fila (${summary.queueItems.length})`}
        </button>
      </div>

      {/* Work queue grouped cleanly into Organização, Catálogo, Classificação */}
      {groupedVisible.length === 0 ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 text-center space-y-2">
          <p className="font-display text-[20px] text-[#121820] dark:text-[#e8edf3]">
            Nenhuma pendência neste recorte
          </p>
          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] max-w-md mx-auto">
            {hasActiveFilters
              ? 'Ajuste ou limpe os filtros para visualizar os demais registros da fila.'
              : 'Todos os itens abertos desta prévia foram revisados.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
            >
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {groupedVisible.map((group) => {
            const Icon = GROUP_ICONS[group.id];
            const uniqueInGroup = new Set(group.items.map((i) => i.entityId)).size;
            return (
              <section
                key={group.id}
                aria-labelledby={`group-heading-${group.id}`}
                className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-[#eef0f3] dark:border-[#222b36] flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
                    <h3
                      id={`group-heading-${group.id}`}
                      className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]"
                    >
                      {group.label}
                    </h3>
                    <span className="font-mono-num text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                      {group.items.length} registro(s) · {uniqueInGroup} item(ns)
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                    {group.description}
                  </p>
                </div>

                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                  {group.items.map((item) => {
                    const isLastAnchor = state.lastAnchorItemId === item.id;
                    const actionLabel = PENDING_REASON_META[item.reason].shortAction;

                    return (
                      <li
                        key={item.id}
                        className={`px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                          isLastAnchor
                            ? 'bg-[#f4f8f6]/70 dark:bg-[#13201b]'
                            : 'hover:bg-[#f9fafb] dark:hover:bg-[#19202b]'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <button
                              type="button"
                              onClick={() => openItem(item)}
                              className="text-left text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
                            >
                              {item.title}
                            </button>
                            {item.copyCode && (
                              <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                                {item.copyCode}
                              </span>
                            )}
                            {item.status !== 'aberta' && (
                              <span className="text-[11px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                                ·{' '}
                                {item.status === 'adiada'
                                  ? 'Adiada'
                                  : item.status === 'ignorada'
                                    ? 'Ignorada'
                                    : 'Resolvida'}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
                            <span>{item.author}</span>
                            <span>·</span>
                            <span className="font-medium text-[#121820] dark:text-[#dce3ec]">
                              {item.reasonLabel}
                            </span>
                            {item.optional && (
                              <span className="text-[#6e7887] dark:text-[#8b98a8]">(opcional)</span>
                            )}
                            <span>·</span>
                            <span className="text-[#6e7887] dark:text-[#8b98a8]">
                              {item.shelfCode
                                ? `${item.shelfCode} · ${item.batchCode}`
                                : item.reason === 'sem_local'
                                  ? item.batchCode
                                  : `Sem local · ${item.batchCode}`}
                            </span>
                          </div>

                          {item.resolutionSummary && (
                            <div className="text-[11.5px] text-[#1e5641] dark:text-[#6fd1a6] flex items-center gap-1 pt-0.5">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>{item.resolutionSummary}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openItem(item)}
                            className="h-8 px-3 rounded-[5px] border border-[#1e5641]/35 dark:border-[#6fd1a6]/35 text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] text-[12px] font-medium inline-flex items-center gap-1 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                          >
                            {item.reason === 'duplicidade_possivel' && (
                              <GitCompareArrows className="w-3.5 h-3.5" />
                            )}
                            {item.status === 'resolvida' ? 'Ver revisão' : actionLabel}
                          </button>

                          {item.status === 'aberta' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onSnooze(item.id, false)}
                                aria-label={`Adiar ${item.title}`}
                                className="h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] text-[12px] inline-flex items-center gap-1 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                Adiar
                              </button>
                              <button
                                type="button"
                                onClick={() => onIgnore(item.id, false)}
                                aria-label={`Ignorar ${item.title}`}
                                className="h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] text-[12px] inline-flex items-center gap-1 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                              >
                                <EyeOff className="w-3.5 h-3.5" />
                                Ignorar
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onReopen(item.id)}
                              className="h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] text-[12px] inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Reabrir
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {/* Preserved distinct copies confirmation section (12.02 acceptance visibility) */}
      {state.distinctPairsKept.length > 0 && (
        <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Cópias e edições distintas mantidas na prévia
            </h3>
            <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              {state.distinctPairsKept.length} par(es)
            </span>
          </div>
          <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] text-[12.5px]">
            {state.distinctPairsKept.map((pair) => (
              <li
                key={pair.itemId}
                className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
              >
                <span className="text-[#121820] dark:text-[#e8edf3]">
                  <strong>{pair.title}</strong> · ISBN{' '}
                  <span className="font-mono-num">{pair.isbn}</span> (
                  {pair.decision === 'exemplares_diferentes'
                    ? 'exemplares diferentes'
                    : 'edições diferentes'}
                  )
                </span>
                <span className="font-mono-num text-[12px] text-[#1e5641] dark:text-[#6fd1a6]">
                  {pair.copies.map((c) => `${c.copyCode} (${c.location})`).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Quiet, clear policy note (optional fields + excluded author self-declaration) */}
      <footer className="pt-2 text-[12px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed border-t border-[#e3e6ea] dark:border-[#26303d] space-y-1">
        <p>
          Medidas físicas e capas são opcionais e nunca bloqueiam o uso da Biblioteca. O descarte de
          exemplares fica separado na <strong>Lixeira</strong>, no rodapé do menu.
        </p>
        <p>
          Ausências de autodeclaração de autoria ({EXCLUDED_SENSITIVE_COUNT} perfis fictícios sem
          informação pública) ficam fora desta fila — o Acervo não cobra nem infere dados sensíveis.
        </p>
      </footer>

      {/* Slide-over Review Drawer */}
      <PendingReviewDrawer
        item={activeReviewItem}
        queueIndex={activeQueueIndex}
        queueTotal={summary.queueItems.length}
        mode={state.reviewMode}
        onChangeMode={(mode) => onChangeState((prev) => ({ ...prev, reviewMode: mode }))}
        onClose={() =>
          onChangeState((prev) => ({
            ...prev,
            activeReviewItemId: null,
            reviewMode: 'padrao',
          }))
        }
        onNavigateQueue={handleNavigateQueue}
        onApplyField={onApplyField}
        onSnooze={onSnooze}
        onIgnore={onIgnore}
        onResolveDuplicate={onResolveDuplicate}
      />
    </div>
  );
}

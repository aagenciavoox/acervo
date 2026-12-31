import { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  ExternalLink,
  Layers,
  Link2,
  MapPin,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ACQUISITION_SINGULAR,
  READING_STATUS_SINGULAR,
  ReadingStatus,
} from '../../types/library';
import {
  ActiveFilterChip,
  FullRecordSessionState,
  LibraryPreviewViewMode,
  PreviewCatalogItem,
  VIEW_MODE_LABELS,
  getReadingProgressSummary,
} from '../../data/libraryPreview';
import {
  FULL_RECORD_TABS,
  FullRecordTab,
  PreviewReadingCycle,
  getConnectionsSplit,
  getWorkFullRecordDetail,
  groupEditionsForFullRecord,
} from '../../data/fullRecordPreview';
import {
  ArcoGroupId,
  ArcoTermSuggestion,
  WorkArcoSessionState,
} from '../../data/arcoClassification';
import { ArcoClassificationTab } from './ArcoClassificationTab';
import { CoverTileVisual } from './CoverTileVisual';

interface BookFullRecordViewProps {
  item: PreviewCatalogItem;
  siblingEditions: PreviewCatalogItem[];
  allCatalogItems: PreviewCatalogItem[];
  session: FullRecordSessionState;
  arcoState: WorkArcoSessionState;
  returnViewMode: Extract<LibraryPreviewViewMode, 'capas' | 'lista'>;
  activeChips: ActiveFilterChip[];
  onBackToCatalog: () => void;
  onChangeTab: (tab: FullRecordTab) => void;
  onToggleSynopsis: () => void;
  onToggleEdition: (editionId: string) => void;
  onToggleSpoiler: (spoilerId: string) => void;
  onToggleArcoTerm: (groupId: ArcoGroupId, termId: string) => void;
  onRemoveArcoTerm: (groupId: ArcoGroupId, termId: string) => void;
  onAddArcoSuggestion: (suggestion: ArcoTermSuggestion, autoSelect: boolean) => void;
  onToggleArcoAlertDetails: () => void;
  onToggleArcoSpoilerTerm: (termId: string) => void;
  onAddPersonalTag: (rawTag: string) => void;
  onRemovePersonalTag: (tag: string) => void;
  onSelectArcoEdition: (editionId: string) => void;
  onUpdateStatus: (itemId: string, status: ReadingStatus) => void;
  onClickAuthor: (item: PreviewCatalogItem) => void;
  onEdit: (item: PreviewCatalogItem) => void;
  onLogReading: (item: PreviewCatalogItem) => void;
  onOpenPhysicalAddress: (item: PreviewCatalogItem) => void;
  onRequestTrash: (item: PreviewCatalogItem) => void;
  onOpenConnectedWork: (workId: string) => void;
}

const STATUS_OPTIONS: ReadingStatus[] = [
  'nao_lido',
  'lendo',
  'lido',
  'relendo',
  'pausado',
  'abandonado',
];

function getStatusTextClass(status: ReadingStatus): string {
  switch (status) {
    case 'lido':
      return 'text-[#1e5641] dark:text-[#6fd1a6]';
    case 'lendo':
    case 'relendo':
      return 'text-[#1e4d6b] dark:text-[#7dbbe6]';
    case 'pausado':
      return 'text-[#875313] dark:text-[#e5b567]';
    case 'abandonado':
      return 'text-[#8b2635] dark:text-[#f08b97]';
    default:
      return 'text-[#4e5968] dark:text-[#a7b1bf]';
  }
}

export function BookFullRecordView({
  item,
  siblingEditions,
  allCatalogItems,
  session,
  arcoState,
  returnViewMode,
  activeChips,
  onBackToCatalog,
  onChangeTab,
  onToggleSynopsis,
  onToggleEdition,
  onToggleSpoiler,
  onToggleArcoTerm,
  onRemoveArcoTerm,
  onAddArcoSuggestion,
  onToggleArcoAlertDetails,
  onToggleArcoSpoilerTerm,
  onAddPersonalTag,
  onRemovePersonalTag,
  onSelectArcoEdition,
  onUpdateStatus,
  onClickAuthor,
  onEdit,
  onLogReading,
  onOpenPhysicalAddress,
  onRequestTrash,
  onOpenConnectedWork,
}: BookFullRecordViewProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onBackToCatalog();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBackToCatalog]);

  const detail = getWorkFullRecordDetail(item);
  const editions = groupEditionsForFullRecord(siblingEditions);
  const progress = getReadingProgressSummary(item);
  const { firstReading, rereadings } = {
    firstReading: detail.readingCycles.find((c) => c.kind === 'primeira') ?? null,
    rereadings: detail.readingCycles
      .filter((c) => c.kind === 'releitura')
      .sort((a, b) => a.cycleNumber - b.cycleNumber),
  };
  const { works: connectedWorks, externalRefs } = getConnectionsSplit(detail.connections);
  const returnViewLabel = VIEW_MODE_LABELS[returnViewMode];
  const seriesDisplay =
    item.seriesName && item.seriesVolume
      ? `${item.seriesName} · Volume ${item.seriesVolume}`
      : item.seriesLabel ?? 'Obra independente · volume único';

  const isSpoilerVisible = (id: string) => session.revealedSpoilerIds.includes(id);

  const renderSpoilerBlock = (spoiler: {
    id: string;
    label: string;
    content: string;
  }) => {
    const revealed = isSpoilerVisible(spoiler.id);
    return (
      <div className="pt-2.5 mt-2.5 border-t border-dashed border-[#dce1e7] dark:border-[#2a3441] space-y-2">
        <button
          type="button"
          onClick={() => onToggleSpoiler(spoiler.id)}
          aria-expanded={revealed}
          data-testid={`spoiler-toggle-${spoiler.id}`}
          className="min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#10161e] hover:bg-[#eef1f4] dark:hover:bg-[#1b2430] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          {revealed ? (
            <>
              <EyeOff className="w-3.5 h-3.5 shrink-0 text-[#5c6776] dark:text-[#8b98a8]" />
              Ocultar spoiler
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 shrink-0 text-[#8a5b14] dark:text-[#e5b567]" />
              Revelar spoiler · {spoiler.label}
            </>
          )}
        </button>

        {revealed ? (
          <p
            data-testid={`spoiler-content-${spoiler.id}`}
            className="text-[13px] text-[#4e5968] dark:text-[#b7c0cc] leading-relaxed bg-[#fafbfc] dark:bg-[#10161e] border border-[#e3e6ea] dark:border-[#26303d] rounded-[5px] px-3.5 py-2.5"
          >
            {spoiler.content}
          </p>
        ) : (
          <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
            Trecho com spoiler oculto até você escolher revelar.
          </p>
        )}
      </div>
    );
  };

  const renderReadingCycle = (cycle: PreviewReadingCycle) => {
    const pct =
      cycle.status === 'lido'
        ? 100
        : cycle.totalPages > 0
        ? Math.min(100, Math.round((cycle.pagesRead / cycle.totalPages) * 100))
        : 0;

    return (
      <article
        key={cycle.id}
        data-testid={`reading-cycle-${cycle.kind}-${cycle.cycleNumber}`}
        className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <h5 className="font-display text-[17px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              {cycle.label}
            </h5>
            <span className={`text-[12.5px] font-medium ${getStatusTextClass(cycle.status)}`}>
              {READING_STATUS_SINGULAR[cycle.status]}
            </span>
          </div>

          <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
            {cycle.startDate ?? 'Sem data'}
            {cycle.endDate ? ` — ${cycle.endDate}` : ' — em andamento'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12.5px]">
          <div>
            <div className="text-[#6e7887] dark:text-[#8b98a8] text-[11.5px]">
              Edição e cópia lida
            </div>
            <div className="text-[#121820] dark:text-[#e8edf3] font-medium mt-0.5">
              {cycle.editionSummary} ·{' '}
              <span className="font-mono-num text-[#1e5641] dark:text-[#6fd1a6]">
                {cycle.copyCode}
              </span>
            </div>
          </div>

          <div>
            <div className="text-[#6e7887] dark:text-[#8b98a8] text-[11.5px]">Progresso</div>
            <div className="mt-1 space-y-1">
              <div className="flex items-baseline justify-between gap-2 tabular-nums">
                <span className="text-[#121820] dark:text-[#e8edf3]">
                  {cycle.pagesRead} de {cycle.totalPages} págs.
                </span>
                <span className="font-mono-num text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                  {pct}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#e8ebef] dark:bg-[#232d3a] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#1e5641] dark:bg-[#49b386]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>

          <div>
            <div className="text-[#6e7887] dark:text-[#8b98a8] text-[11.5px]">Avaliação</div>
            <div className="text-[#121820] dark:text-[#e8edf3] font-medium mt-0.5">
              {cycle.rating ?? 'Sem nota ainda'}
            </div>
          </div>
        </div>

        {cycle.reflection && (
          <p className="text-[13px] text-[#4e5968] dark:text-[#b1bac7] leading-relaxed pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
            {cycle.reflection}
          </p>
        )}

        {cycle.spoilerNote && renderSpoilerBlock(cycle.spoilerNote)}
      </article>
    );
  };

  return (
    <div
      data-testid="book-full-record-page"
      className="space-y-5 pb-12"
    >
      {/* Top breadcrumb / back path */}
      <nav
        aria-label="Caminho de volta"
        className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e3e6ea] dark:border-[#26303d]"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="min-h-[40px] px-3 -ml-1 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            Voltar para {returnViewLabel}
          </button>

          <span
            aria-hidden="true"
            className="hidden sm:inline text-[#c5ccd4] dark:text-[#3b4757]"
          >
            /
          </span>

          <span className="hidden sm:inline text-[12.5px] text-[#5c6776] dark:text-[#8b98a8] truncate max-w-[340px]">
            {activeChips.length > 0
              ? `Filtros ativos (${activeChips.map((c) => c.valueLabel).join(', ')})`
              : 'Biblioteca'}
          </span>
        </div>

        <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] whitespace-nowrap">
          Prévia em memória · dados fictícios
        </span>
      </nav>

      {/* Main Header: Cover, Title, Original Title, Author, Series/Volume, Reading State, Editar, Registrar leitura */}
      <header className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-4 sm:gap-5 min-w-0 flex-1">
            <div className="w-[104px] sm:w-[132px] shrink-0">
              <CoverTileVisual item={item} size="drawer" />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px]">
                <span className="font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
                  A história
                </span>
                <span aria-hidden="true" className="text-[#c5ccd4] dark:text-[#3b4757]">
                  ·
                </span>
                <span className="text-[#6e7887] dark:text-[#8b98a8]">
                  {detail.originalLanguage}, {detail.firstPublishedYear}
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="font-display text-[clamp(1.45rem,2.4vw,2rem)] font-semibold text-[#121820] dark:text-[#e8edf3] leading-[1.15] tracking-[-0.02em] text-balance">
                  {item.title}
                </h2>
                {detail.originalTitle && (
                  <p className="text-[13px] italic text-[#5c6776] dark:text-[#98a4b5]">
                    Título original: {detail.originalTitle}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px]">
                <button
                  type="button"
                  onClick={() => onClickAuthor(item)}
                  aria-label={`Ver obras de ${item.author}`}
                  className="inline-flex items-center gap-1 font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline rounded-[3px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <span>{item.author}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </button>

                <span className="inline-flex items-center gap-1.5 text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
                  <BookMarked
                    aria-hidden="true"
                    className="w-3.5 h-3.5 shrink-0 text-[#6e7887] dark:text-[#8b98a8]"
                  />
                  <span>{seriesDisplay}</span>
                </span>
              </div>

              {/* Desktop inline Everyday Layer Strip: Reading State + Editions count */}
              <div className="hidden md:flex pt-2.5 mt-2 border-t border-[#eef0f3] dark:border-[#222b36] flex-wrap items-center gap-x-5 gap-y-2.5">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="full-record-status"
                    className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]"
                  >
                    Minha leitura:
                  </label>
                  <select
                    id="full-record-status"
                    value={item.status}
                    onChange={(e) => onUpdateStatus(item.id, e.target.value as ReadingStatus)}
                    className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {READING_STATUS_SINGULAR[status]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
                  <span>{progress.headline}</span>
                  {progress.percent > 0 && progress.percent < 100 && (
                    <span className="font-mono-num font-semibold text-[#1e5641] dark:text-[#6fd1a6] ml-1.5">
                      ({progress.percent}%)
                    </span>
                  )}
                </div>

                <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
                  <span className="font-mono-num font-medium text-[#121820] dark:text-[#e8edf3]">
                    {editions.length}
                  </span>{' '}
                  {editions.length === 1 ? 'edição publicada' : 'edições publicadas'} ·{' '}
                  <span className="font-mono-num font-medium text-[#121820] dark:text-[#e8edf3]">
                    {siblingEditions.length}
                  </span>{' '}
                  {siblingEditions.length === 1 ? 'cópia na estante' : 'cópias na estante'}
                </div>
              </div>
            </div>
          </div>

          {/* Mobile full-width Everyday Layer Strip */}
          <div className="md:hidden pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="full-record-status-mobile"
                  className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]"
                >
                  Minha leitura:
                </label>
                <select
                  id="full-record-status-mobile"
                  value={item.status}
                  onChange={(e) => onUpdateStatus(item.id, e.target.value as ReadingStatus)}
                  className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {READING_STATUS_SINGULAR[status]}
                    </option>
                  ))}
                </select>
              </div>

              <span className="font-mono-num text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] tabular-nums">
                {progress.percent}%
              </span>
            </div>

            <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{progress.headline}</span>
              <span aria-hidden="true" className="text-[#c5ccd4] dark:text-[#3b4757]">
                ·
              </span>
              <span>
                {editions.length}{' '}
                {editions.length === 1 ? 'edição' : 'edições'} · {siblingEditions.length}{' '}
                {siblingEditions.length === 1 ? 'cópia' : 'cópias'}
              </span>
            </div>
          </div>

          {/* Primary top actions: Editar & Registrar leitura */}
          <div className="flex flex-wrap md:flex-col items-stretch gap-2 shrink-0 md:min-w-[168px]">
            <button
              type="button"
              onClick={() => onLogReading(item)}
              className="flex-1 md:flex-initial min-h-[42px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
            >
              <BookOpenCheck className="w-4 h-4 shrink-0" />
              Registrar leitura
            </button>

            <button
              type="button"
              onClick={() => onEdit(item)}
              className="flex-1 md:flex-initial min-h-[42px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              <Pencil className="w-4 h-4 shrink-0 text-[#4e5968] dark:text-[#a7b1bf]" />
              Editar
            </button>
          </div>
        </div>
      </header>

      {/* Tabs bar: Resumo, Edições e exemplares, Classificação, Leituras, Conexões */}
      <div
        role="tablist"
        aria-label="Seções da ficha completa"
        className="flex items-center gap-0.5 sm:gap-1 border-b border-[#e3e6ea] dark:border-[#26303d] overflow-x-auto no-scrollbar pr-4 sm:pr-0"
      >
        {FULL_RECORD_TABS.map((tab) => {
          const isActive = session.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              onClick={(e) => {
                onChangeTab(tab.id);
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
              className={`min-h-[44px] px-3 sm:px-4 text-[12.5px] sm:text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e5641]/40 ${
                isActive
                  ? 'border-[#1e5641] dark:border-[#6fd1a6] text-[#1e5641] dark:text-[#6fd1a6]'
                  : 'border-transparent text-[#5c6776] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3]'
              }`}
            >
              {tab.label}
              {tab.id === 'edicoes' && (
                <span className="ml-1.5 font-mono-num text-[11.5px] opacity-80">
                  {siblingEditions.length}
                </span>
              )}
              {tab.id === 'leituras' && detail.readingCycles.length > 0 && (
                <span className="ml-1.5 font-mono-num text-[11.5px] opacity-80">
                  {detail.readingCycles.length}
                </span>
              )}
              {tab.id === 'conexoes' && detail.connections.length > 0 && (
                <span className="ml-1.5 font-mono-num text-[11.5px] opacity-80">
                  {detail.connections.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div
        role="tabpanel"
        id={`tabpanel-${session.activeTab}`}
        aria-labelledby={`tab-${session.activeTab}`}
        className="space-y-5"
      >
        {/* TAB 1: RESUMO */}
        {session.activeTab === 'resumo' && (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-5 items-start">
            <div className="space-y-5">
              {/* Collapsible synopsis */}
              <section
                aria-label="Sinopse"
                className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
                      A história
                    </div>
                    <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                      Sinopse
                    </h3>
                  </div>

                  {detail.synopsis && (
                    <button
                      type="button"
                      onClick={onToggleSynopsis}
                      aria-expanded={session.synopsisOpen}
                      className="min-h-[38px] px-3 inline-flex items-center gap-1 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                    >
                      {session.synopsisOpen ? (
                        <>
                          Recolher sinopse
                          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                        </>
                      ) : (
                        <>
                          Mostrar sinopse
                          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                        </>
                      )}
                    </button>
                  )}
                </div>

                {detail.synopsis ? (
                  session.synopsisOpen ? (
                    <p
                      data-testid="full-record-synopsis"
                      className="text-[14px] text-[#374151] dark:text-[#c7d0dc] leading-[1.65]"
                    >
                      {detail.synopsis}
                    </p>
                  ) : (
                    <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                      Sinopse recolhida para evitar informações indesejadas antes da leitura.
                    </p>
                  )
                ) : (
                  <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                    Esta obra ainda não tem sinopse registrada na prévia.
                  </p>
                )}
              </section>

              {/* My Notes */}
              <section
                aria-label="Minhas notas"
                className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 space-y-2.5"
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
                  Minha experiência de leitura
                </div>
                <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Minhas notas
                </h3>
                {detail.personalNotes ? (
                  <p className="text-[14px] text-[#374151] dark:text-[#c7d0dc] leading-[1.65]">
                    {detail.personalNotes}
                  </p>
                ) : (
                  <div className="space-y-2 pt-1">
                    <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                      Você ainda não registrou notas pessoais para este livro.
                    </p>
                    <button
                      type="button"
                      onClick={() => onLogReading(item)}
                      className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#f4f8f6] dark:hover:bg-[#14261f] transition-colors"
                    >
                      <BookOpenCheck className="w-3.5 h-3.5" />
                      Registrar primeira nota
                    </button>
                  </div>
                )}
              </section>
            </div>

            {/* Right summary column: Genres & Main Themes */}
            <aside className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 space-y-5">
              <div className="space-y-2">
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#5c6776] dark:text-[#8b98a8]">
                  Gêneros
                </h4>
                <p className="text-[14px] font-medium text-[#121820] dark:text-[#e8edf3] leading-relaxed">
                  {detail.genres.join(' · ')}
                </p>
              </div>

              <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2">
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#5c6776] dark:text-[#8b98a8]">
                  Principais temas
                </h4>
                {detail.themes.length > 0 ? (
                  <p className="text-[13.5px] text-[#374151] dark:text-[#c7d0dc] leading-relaxed">
                    {detail.themes.join(' · ')}
                  </p>
                ) : (
                  <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                    Nenhum tema listado ainda.
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2">
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#5c6776] dark:text-[#8b98a8]">
                  Onde está minha cópia
                </h4>
                <button
                  type="button"
                  onClick={() => onOpenPhysicalAddress(item)}
                  className="min-h-[40px] px-3 inline-flex items-center gap-2 rounded-[5px] border border-[#dce6e1] dark:border-[#244337] bg-[#f4f8f6] dark:bg-[#12221c] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:border-[#1e5641] dark:hover:border-[#6fd1a6] transition-colors"
                >
                  <MapPin
                    className={`w-4 h-4 shrink-0 ${
                      item.locationCode
                        ? 'text-[#1e5641] dark:text-[#6fd1a6]'
                        : 'text-[#8b2635] dark:text-[#f08b97]'
                    }`}
                  />
                  <span className="font-mono-num font-semibold">
                    {item.locationCode ?? 'Sem local'}
                  </span>
                  <span className="text-[#5c6776] dark:text-[#98a4b5]">· {item.copyCode}</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: EDIÇÕES E EXEMPLARES */}
        {session.activeTab === 'edicoes' && (
          <section aria-label="Edições publicadas e cópias na estante" className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
                Cada bloco abaixo representa uma{' '}
                <strong className="text-[#121820] dark:text-[#e8edf3]">edição publicada</strong>.
                Expanda para ver cada{' '}
                <strong className="text-[#121820] dark:text-[#e8edf3]">cópia na estante</strong>,
                seu endereço físico e condição.
              </p>
            </div>

            {editions.length === 0 ? (
              <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-6 text-[13.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Nenhuma edição ou exemplar cadastrado para esta obra na prévia.
              </div>
            ) : (
              <div className="space-y-3">
                {editions.map((edition) => {
                  const isExpanded = session.expandedEditionIds.includes(edition.editionId);
                  const panelId = `edition-copies-${edition.editionId}`;

                  return (
                    <article
                      key={edition.editionId}
                      data-testid={`edition-group-${edition.editionIndex}`}
                      className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleEdition(edition.editionId)}
                        aria-expanded={isExpanded}
                        aria-controls={panelId}
                        className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#f9fafb] dark:hover:bg-[#19212c]/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e5641]/40"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
                            <Layers className="w-3.5 h-3.5 shrink-0" />
                            <span>Edição publicada {edition.editionIndex}</span>
                          </div>
                          <h3 className="font-display text-[17.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                            {edition.publisher} ({edition.publicationYear}) · {edition.binding}
                          </h3>
                          <p className="text-[12.5px] text-[#5c6776] dark:text-[#8b98a8] tabular-nums">
                            {edition.editionLabel} · {edition.pages} páginas · ISBN{' '}
                            <span className="font-mono-num">{edition.isbn}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
                          <span className="whitespace-nowrap">
                            {edition.copies.length}{' '}
                            {edition.copies.length === 1 ? 'exemplar' : 'exemplares'}
                          </span>
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-[#5c6776] dark:text-[#8b98a8]" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div
                          id={panelId}
                          className="border-t border-[#e8ebef] dark:border-[#202935] bg-[#fafbfc] dark:bg-[#10161e] divide-y divide-[#e8ebef] dark:divide-[#1f2834]"
                        >
                          {edition.copies.map(({ item: copy, condition }) => (
                            <div
                              key={copy.id}
                              data-testid={`full-record-copy-${copy.copyCode}`}
                              className="px-4 sm:px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                            >
                              <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5c6776] dark:text-[#8b98a8]">
                                    Cópia na estante
                                  </span>
                                  <span className="font-mono-num text-[12.5px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                                    {copy.copyCode}
                                  </span>
                                  <span
                                    className={`text-[12px] font-medium ${getStatusTextClass(
                                      copy.status
                                    )}`}
                                  >
                                    {READING_STATUS_SINGULAR[copy.status]}
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[12.5px]">
                                  <div>
                                    <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                                      Condição física
                                    </div>
                                    <div className="text-[#121820] dark:text-[#e8edf3] font-medium mt-0.5">
                                      {condition.conditionLabel}
                                    </div>
                                    <p className="text-[12px] text-[#5c6776] dark:text-[#98a4b5] mt-0.5 leading-snug">
                                      {condition.conditionDetail}
                                    </p>
                                  </div>

                                  <div>
                                    <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                                      Aquisição e extras
                                    </div>
                                    <div className="text-[#121820] dark:text-[#e8edf3] mt-0.5">
                                      {ACQUISITION_SINGULAR[copy.acquisitionType]} ·{' '}
                                      {condition.acquiredDate}
                                    </div>
                                    {condition.extras && (
                                      <p className="text-[12px] text-[#5c6776] dark:text-[#98a4b5] mt-0.5">
                                        {condition.extras}
                                      </p>
                                    )}
                                  </div>

                                  <div>
                                    <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                                      Endereço físico
                                    </div>
                                    <div className="mt-1">
                                      <button
                                        type="button"
                                        onClick={() => onOpenPhysicalAddress(copy)}
                                        data-testid={`open-address-${copy.copyCode}`}
                                        aria-label={`Abrir endereço físico ${copy.locationCode ?? 'Sem local'} do exemplar ${copy.copyCode}`}
                                        className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-[5px] border border-[#dce6e1] dark:border-[#244337] bg-[#f4f8f6] dark:bg-[#12221c] hover:border-[#1e5641] dark:hover:border-[#6fd1a6] text-[12.5px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                                      >
                                        <MapPin
                                          className={`w-3.5 h-3.5 shrink-0 ${
                                            copy.locationCode
                                              ? 'text-[#1e5641] dark:text-[#6fd1a6]'
                                              : 'text-[#8b2635] dark:text-[#f08b97]'
                                          }`}
                                        />
                                        <span
                                          className={`font-mono-num font-semibold ${
                                            copy.locationCode
                                              ? 'text-[#121820] dark:text-[#e8edf3]'
                                              : 'text-[#8b2635] dark:text-[#f08b97]'
                                          }`}
                                        >
                                          {copy.locationCode ?? 'Sem local'}
                                        </span>
                                        <ArrowUpRight className="w-3.5 h-3.5 text-[#5c6776] dark:text-[#8b98a8]" />
                                      </button>
                                    </div>
                                    {copy.shelfTheme && (
                                      <p className="text-[11.5px] text-[#5c6776] dark:text-[#98a4b5] mt-1">
                                        {copy.shelfTheme}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
                                <button
                                  type="button"
                                  onClick={() => onRequestTrash(copy)}
                                  aria-label={`Mover exemplar ${copy.copyCode} de ${copy.title} para a lixeira`}
                                  title={`Mover ${copy.copyCode} para a lixeira`}
                                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#6e7887] dark:text-[#8b98a8] hover:text-[#8b2635] dark:hover:text-[#f08b97] hover:bg-[#f9ecee] dark:hover:bg-[#8b2635]/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]/40"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: CLASSIFICAÇÃO */}
        {session.activeTab === 'classificacao' && (
          <ArcoClassificationTab
            item={item}
            editions={editions}
            originalLanguage={detail.originalLanguage}
            shelfSuggestion={detail.shelfSuggestion}
            catalogingNote={detail.catalogingNote}
            seriesDisplay={seriesDisplay}
            audienceLabel={detail.audienceLabel}
            readingPaceLabel={detail.readingPaceLabel}
            arcoState={arcoState}
            onToggleTerm={onToggleArcoTerm}
            onRemoveTerm={onRemoveArcoTerm}
            onAddSuggestion={onAddArcoSuggestion}
            onToggleAlertDetails={onToggleArcoAlertDetails}
            onToggleSpoilerTerm={onToggleArcoSpoilerTerm}
            onAddPersonalTag={onAddPersonalTag}
            onRemovePersonalTag={onRemovePersonalTag}
            onSelectEdition={onSelectArcoEdition}
            onOpenAuthorProfile={onClickAuthor}
          />
        )}

        {/* TAB 4: LEITURAS */}
        {session.activeTab === 'leituras' && (
          <section aria-label="Histórico de leituras" className="space-y-5">
            {detail.readingCycles.length === 0 ? (
              <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-6 sm:p-8 space-y-3">
                <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Nenhuma leitura registrada ainda
                </h3>
                <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] max-w-xl">
                  Quando você iniciar este livro, a primeira leitura e eventuais releituras
                  aparecerão separadas aqui com datas, edição lida e notas.
                </p>
                <button
                  type="button"
                  onClick={() => onLogReading(item)}
                  className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
                >
                  <BookOpenCheck className="w-4 h-4" />
                  Registrar leitura
                </button>
              </div>
            ) : (
              <>
                {/* Primeira leitura */}
                {firstReading && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>Primeira leitura</span>
                    </div>
                    {renderReadingCycle(firstReading)}
                  </div>
                )}

                {/* Releituras */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Releituras ({rereadings.length})</span>
                  </div>

                  {rereadings.length > 0 ? (
                    <div className="space-y-3">{rereadings.map(renderReadingCycle)}</div>
                  ) : (
                    <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] border border-dashed border-[#d9dfe6] dark:border-[#2a3441] rounded-[6px] px-4 py-3.5">
                      Nenhuma releitura registrada até o momento.
                    </p>
                  )}
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB 5: CONEXÕES */}
        {session.activeTab === 'conexoes' && (
          <section aria-label="Conexões da obra" className="space-y-5">
            {detail.connections.length === 0 ? (
              <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-6 sm:p-8 space-y-2">
                <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Nenhuma conexão registrada
                </h3>
                <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] max-w-xl">
                  Obras relacionadas e referências externas (com o motivo do vínculo e proteção
                  de spoilers) aparecerão aqui quando adicionadas.
                </p>
              </div>
            ) : (
              <>
                {/* Related works */}
                {connectedWorks.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Obras relacionadas ({connectedWorks.length})</span>
                    </div>

                    <div className="space-y-3">
                      {connectedWorks.map((conn) => {
                        const targetInCatalog = conn.targetWorkId
                          ? allCatalogItems.find((c) => c.workId === conn.targetWorkId)
                          : undefined;

                        return (
                          <article
                            key={conn.id}
                            className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 sm:p-5 space-y-2"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h4 className="font-display text-[17px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                                  {conn.title}
                                </h4>
                                <p className="text-[12.5px] text-[#5c6776] dark:text-[#8b98a8]">
                                  {conn.authorOrSource}
                                </p>
                              </div>

                              {targetInCatalog && (
                                <button
                                  type="button"
                                  onClick={() => onOpenConnectedWork(targetInCatalog.workId)}
                                  className="min-h-[38px] px-3 inline-flex items-center gap-1 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#f4f8f6] dark:hover:bg-[#14261f] transition-colors whitespace-nowrap"
                                >
                                  Abrir obra
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <p className="text-[13.5px] text-[#374151] dark:text-[#c7d0dc] leading-relaxed">
                              <strong className="font-medium text-[#121820] dark:text-[#e8edf3]">
                                Motivo do vínculo:
                              </strong>{' '}
                              {conn.reason}
                            </p>

                            {conn.spoilerNote && renderSpoilerBlock(conn.spoilerNote)}
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* External references */}
                {externalRefs.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>Referências externas ({externalRefs.length})</span>
                    </div>

                    <div className="space-y-3">
                      {externalRefs.map((ref) => (
                        <article
                          key={ref.id}
                          className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 sm:p-5 space-y-2"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                              <h4 className="font-display text-[16.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                                {ref.title}
                              </h4>
                              <p className="text-[12.5px] text-[#5c6776] dark:text-[#8b98a8]">
                                {ref.referenceType ? `${ref.referenceType} · ` : ''}
                                {ref.authorOrSource}
                              </p>
                            </div>
                          </div>

                          <p className="text-[13.5px] text-[#374151] dark:text-[#c7d0dc] leading-relaxed">
                            <strong className="font-medium text-[#121820] dark:text-[#e8edf3]">
                              Motivo do vínculo:
                            </strong>{' '}
                            {ref.reason}
                          </p>

                          {ref.spoilerNote && renderSpoilerBlock(ref.spoilerNote)}
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

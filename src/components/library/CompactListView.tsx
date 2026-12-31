import { ChevronDown, ChevronRight, MapPin, Trash2 } from 'lucide-react';
import { READING_STATUS_SINGULAR, ReadingStatus } from '../../types/library';
import { PreviewCatalogItem, PreviewWorkGroup } from '../../data/libraryPreview';
import { CoverTileVisual } from './CoverTileVisual';

interface CompactListViewProps {
  works: PreviewWorkGroup[];
  expandedWorkIds: string[];
  activeItemId: string | null;
  selectedIds: string[];
  selectionMode: boolean;
  isSplitOpen: boolean;
  onToggleExpandWork: (workId: string) => void;
  onSelectExemplar: (item: PreviewCatalogItem, triggerEl: HTMLElement | null) => void;
  onToggleSelectIds: (ids: string[]) => void;
  onRequestTrash: (item: PreviewCatalogItem) => void;
}

function getStatusTextClass(status: ReadingStatus): string {
  switch (status) {
    case 'lendo':
    case 'relendo':
      return 'text-[#1e4d6b] dark:text-[#7dbbe6]';
    case 'lido':
      return 'text-[#1e5641] dark:text-[#6fd1a6]';
    case 'pausado':
      return 'text-[#875313] dark:text-[#e5b567]';
    case 'abandonado':
      return 'text-[#8b2635] dark:text-[#f08b97]';
    default:
      return 'text-[#4e5968] dark:text-[#a7b1bf]';
  }
}

function summarizeWorkLocations(exemplars: PreviewCatalogItem[]): {
  label: string;
  hasMissingOnly: boolean;
} {
  const uniqueLocs = Array.from(
    new Set(exemplars.map((e) => e.locationCode ?? 'Sem local'))
  );
  if (uniqueLocs.length === 1) {
    return {
      label: uniqueLocs[0],
      hasMissingOnly: uniqueLocs[0] === 'Sem local',
    };
  }
  if (uniqueLocs.length === 2) {
    return {
      label: `${uniqueLocs[0]} · ${uniqueLocs[1]}`,
      hasMissingOnly: false,
    };
  }
  return {
    label: `${uniqueLocs[0]} +${uniqueLocs.length - 1}`,
    hasMissingOnly: false,
  };
}

function summarizeWorkStatuses(exemplars: PreviewCatalogItem[]): {
  label: string;
  primaryStatus: ReadingStatus;
} {
  const uniqueStatuses = Array.from(new Set(exemplars.map((e) => e.status)));
  if (uniqueStatuses.length === 1) {
    return {
      label: READING_STATUS_SINGULAR[uniqueStatuses[0]],
      primaryStatus: uniqueStatuses[0],
    };
  }
  return {
    label: uniqueStatuses
      .slice(0, 2)
      .map((s) => READING_STATUS_SINGULAR[s])
      .join(' · '),
    primaryStatus: uniqueStatuses[0],
  };
}

export function CompactListView({
  works,
  expandedWorkIds,
  activeItemId,
  selectedIds,
  selectionMode,
  isSplitOpen,
  onToggleExpandWork,
  onSelectExemplar,
  onToggleSelectIds,
  onRequestTrash,
}: CompactListViewProps) {
  const showSelectionBoxes = selectionMode || selectedIds.length > 0;

  return (
    <section
      aria-label="Lista compacta por obra"
      data-testid="compact-list-view"
      className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] overflow-hidden"
    >
      {/* Desktop column header */}
      <div
        aria-hidden="true"
        className={`hidden md:grid items-center gap-3 px-4 py-2.5 border-b border-[#e3e6ea] dark:border-[#26303d] bg-[#f8f9fa] dark:bg-[#111720] text-[11.5px] font-medium text-[#5c6776] dark:text-[#8b98a8] ${
          isSplitOpen
            ? showSelectionBoxes
              ? 'md:grid-cols-[24px_38px_minmax(0,1fr)_148px_124px]'
              : 'md:grid-cols-[38px_minmax(0,1fr)_148px_124px]'
            : showSelectionBoxes
            ? 'md:grid-cols-[24px_38px_minmax(0,1.6fr)_minmax(0,1.05fr)_110px_148px_132px]'
            : 'md:grid-cols-[38px_minmax(0,1.6fr)_minmax(0,1.05fr)_110px_148px_132px]'
        }`}
      >
        {showSelectionBoxes && <span />}
        <span />
        <span>Obra e autor</span>
        {!isSplitOpen && <span>Série e volume</span>}
        {!isSplitOpen && <span>Leitura</span>}
        <span>{isSplitOpen ? 'Leitura e endereço' : 'Endereço'}</span>
        <span className="text-right">Exemplares</span>
      </div>

      {/* Work rows */}
      <ul className="divide-y divide-[#e8ebef] dark:divide-[#202935]" role="list">
        {works.map((work) => {
          const isMultiCopy = work.exemplars.length > 1;
          const singleItem = work.exemplars[0];
          const isExpanded = isMultiCopy && expandedWorkIds.includes(work.workId);
          const containsActiveItem = work.exemplars.some((e) => e.id === activeItemId);
          const isParentRowActive = !isMultiCopy
            ? activeItemId === singleItem.id
            : containsActiveItem && !isExpanded;

          const workItemIds = work.exemplars.map((e) => e.id);
          const selectedWorkCount = workItemIds.filter((id) =>
            selectedIds.includes(id)
          ).length;
          const isAllWorkSelected = selectedWorkCount === workItemIds.length;

          const locationSummary = summarizeWorkLocations(work.exemplars);
          const statusSummary = summarizeWorkStatuses(work.exemplars);
          const editionsPanelId = `obra-exemplares-${work.workId}`;

          return (
            <li
              key={work.workId}
              data-testid={`work-row-${work.workId}`}
              className="transition-colors"
            >
              {/* Primary row (1 row per work) */}
              <div
                className={`px-3.5 sm:px-4 py-3 flex items-center gap-3 md:grid transition-colors ${
                  isSplitOpen
                    ? showSelectionBoxes
                      ? 'md:grid-cols-[24px_38px_minmax(0,1fr)_148px_124px]'
                      : 'md:grid-cols-[38px_minmax(0,1fr)_148px_124px]'
                    : showSelectionBoxes
                    ? 'md:grid-cols-[24px_38px_minmax(0,1.6fr)_minmax(0,1.05fr)_110px_148px_132px]'
                    : 'md:grid-cols-[38px_minmax(0,1.6fr)_minmax(0,1.05fr)_110px_148px_132px]'
                } ${
                  isParentRowActive
                    ? 'bg-[#eaf2ee] dark:bg-[#152921] ring-1 ring-inset ring-[#1e5641]/30 dark:ring-[#6fd1a6]/35'
                    : isAllWorkSelected
                    ? 'bg-[#f4f8f6] dark:bg-[#14231d]'
                    : 'hover:bg-[#f9fafb] dark:hover:bg-[#19212c]/70'
                }`}
              >
                {/* Selection checkbox (visible in selection mode or when items are selected) */}
                {showSelectionBoxes && (
                  <div className="shrink-0 flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={isAllWorkSelected}
                      ref={(el) => {
                        if (el) {
                          el.indeterminate =
                            selectedWorkCount > 0 && !isAllWorkSelected;
                        }
                      }}
                      onChange={() => onToggleSelectIds(workItemIds)}
                      aria-label={
                        isMultiCopy
                          ? `Selecionar todos os ${work.exemplars.length} exemplares de ${work.title}`
                          : `Selecionar exemplar ${singleItem.copyCode} de ${work.title}`
                      }
                      className="w-4 h-4 rounded border-[#b8c2cd] accent-[#1e5641] dark:accent-[#3b9c76] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                    />
                  </div>
                )}

                {/* Thumbnail (2:3 miniature cover or typographic spine) */}
                <button
                  type="button"
                  onClick={(e) => {
                    if (isMultiCopy && !isExpanded) {
                      onToggleExpandWork(work.workId);
                    }
                    onSelectExemplar(work.primaryItem, e.currentTarget);
                  }}
                  aria-label={`Abrir ficha rápida de ${work.title}`}
                  className="w-10 md:w-[38px] shrink-0 rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
                >
                  <CoverTileVisual item={work.primaryItem} size="compact" />
                </button>

                {/* Main identity (Mobile: Title, Author, Local prominent; Desktop: Title + Author) */}
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    data-quick-focus-id={!isMultiCopy ? singleItem.id : undefined}
                    data-work-focus-id={work.workId}
                    onClick={(e) => {
                      if (isMultiCopy && !isExpanded) {
                        onToggleExpandWork(work.workId);
                      }
                      onSelectExemplar(work.primaryItem, e.currentTarget);
                    }}
                    aria-current={isParentRowActive ? 'true' : undefined}
                    className="w-full text-left group rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
                  >
                    <div className="font-display text-[15px] md:text-[14.5px] font-semibold text-[#121820] dark:text-[#eef2f6] leading-[1.25] line-clamp-2 group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6] transition-colors">
                      {work.title}
                    </div>
                    <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] truncate mt-0.5">
                      {work.author}
                    </div>
                  </button>

                  {/* Series inline when desktop split panel is docked open */}
                  {isSplitOpen && work.seriesLabel && (
                    <div className="hidden md:block text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate mt-0.5">
                      {work.seriesLabel}
                    </div>
                  )}

                  {/* Mobile prominent metadata: Local + Reading status (+ optional series) */}
                  <div className="md:hidden mt-1.5 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px]">
                      <span
                        className={`inline-flex items-center gap-1 font-mono-num font-semibold ${
                          locationSummary.hasMissingOnly
                            ? 'text-[#8b2635] dark:text-[#f08b97]'
                            : 'text-[#121820] dark:text-[#e8edf3]'
                        }`}
                      >
                        <MapPin
                          aria-hidden="true"
                          className={`w-3 h-3 shrink-0 ${
                            locationSummary.hasMissingOnly
                              ? 'text-[#8b2635] dark:text-[#f08b97]'
                              : 'text-[#1e5641] dark:text-[#6fd1a6]'
                          }`}
                        />
                        {locationSummary.label}
                      </span>
                      <span
                        className={`font-medium ${getStatusTextClass(
                          statusSummary.primaryStatus
                        )}`}
                      >
                        {statusSummary.label}
                      </span>
                    </div>

                    {work.seriesLabel && (
                      <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                        {work.seriesLabel}
                      </div>
                    )}
                  </div>
                </div>

                {/* Desktop: Série e volume column (full width) */}
                {!isSplitOpen && (
                  <div className="hidden md:block min-w-0 text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] truncate">
                    {work.seriesLabel ? (
                      work.seriesLabel
                    ) : (
                      <span className="text-[#9aa4b2] dark:text-[#5b6675]">—</span>
                    )}
                  </div>
                )}

                {/* Desktop: Leitura column (full width) */}
                {!isSplitOpen && (
                  <div
                    className={`hidden md:block min-w-0 text-[12.5px] font-medium truncate ${getStatusTextClass(
                      statusSummary.primaryStatus
                    )}`}
                  >
                    {statusSummary.label}
                  </div>
                )}

                {/* Desktop: Endereço column (or stacked Leitura + Endereço when split open) */}
                <div className="hidden md:flex md:flex-col min-w-0 justify-center">
                  <div
                    className={`font-mono-num text-[12px] font-semibold whitespace-nowrap ${
                      locationSummary.hasMissingOnly
                        ? 'text-[#8b2635] dark:text-[#f08b97]'
                        : 'text-[#121820] dark:text-[#e8edf3]'
                    }`}
                  >
                    {locationSummary.label}
                  </div>
                  {isSplitOpen && (
                    <div
                      className={`text-[11.5px] font-medium truncate mt-0.5 ${getStatusTextClass(
                        statusSummary.primaryStatus
                      )}`}
                    >
                      {statusSummary.label}
                    </div>
                  )}
                </div>

                {/* Right action column: Expand copies (if multi-copy) OR Trash icon (ONLY for single identified exemplar) */}
                <div className="shrink-0 flex items-center justify-end gap-1">
                  {isMultiCopy ? (
                    <button
                      type="button"
                      onClick={() => onToggleExpandWork(work.workId)}
                      aria-expanded={isExpanded}
                      aria-controls={editionsPanelId}
                      aria-label={`${
                        isExpanded ? 'Recolher' : 'Expandir'
                      } ${work.exemplars.length} exemplares de ${work.title}`}
                      className={`min-h-[40px] px-2.5 inline-flex items-center gap-1 rounded-[5px] border text-[12px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                        isExpanded
                          ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                          : 'border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]'
                      }`}
                    >
                      <span className="font-mono-num">
                        {work.exemplars.length}{' '}
                        <span className="hidden sm:inline">exemplares</span>
                        <span className="sm:hidden">ex.</span>
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      {!isSplitOpen && (
                        <span className="hidden lg:inline font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                          {singleItem.copyCode}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onRequestTrash(singleItem)}
                        aria-label={`Mover exemplar ${singleItem.copyCode} de ${singleItem.title} (${singleItem.publisher}, ${singleItem.publicationYear}) para a lixeira`}
                        title={`Mover ${singleItem.copyCode} para a lixeira`}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[5px] text-[#6e7887] dark:text-[#8b98a8] hover:text-[#8b2635] dark:hover:text-[#f08b97] hover:bg-[#f9ecee] dark:hover:bg-[#8b2635]/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Expanded sub-rows for multi-exemplar works */}
              {isMultiCopy && isExpanded && (
                <div
                  id={editionsPanelId}
                  aria-label={`Exemplares de ${work.title}`}
                  className="border-t border-[#e8ebef] dark:border-[#202935] bg-[#f8faf9] dark:bg-[#10161e]"
                >
                  <ul
                    className="divide-y divide-[#e8ebef] dark:divide-[#1e2733]"
                    role="list"
                  >
                    {work.exemplars.map((edition, idx) => {
                      const isEditionActive = activeItemId === edition.id;
                      const isEditionSelected = selectedIds.includes(edition.id);

                      return (
                        <li
                          key={edition.id}
                          data-testid={`exemplar-subrow-${edition.copyCode}`}
                          className={`pl-6 sm:pl-14 pr-3.5 sm:pr-4 py-2.5 flex items-center gap-2.5 transition-colors ${
                            isEditionActive
                              ? 'bg-[#e6f1eb] dark:bg-[#162d23] ring-1 ring-inset ring-[#1e5641]/35 dark:ring-[#6fd1a6]/40'
                              : isEditionSelected
                              ? 'bg-[#f1f6f3] dark:bg-[#14231d]'
                              : 'hover:bg-[#f1f4f2] dark:hover:bg-[#17202b]'
                          }`}
                        >
                          {showSelectionBoxes && (
                            <input
                              type="checkbox"
                              checked={isEditionSelected}
                              onChange={() => onToggleSelectIds([edition.id])}
                              aria-label={`Selecionar exemplar ${edition.copyCode} de ${edition.title}`}
                              className="w-4 h-4 shrink-0 rounded border-[#b8c2cd] accent-[#1e5641] dark:accent-[#3b9c76] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                            />
                          )}

                          {/* Clickable exemplar details row */}
                          <button
                            type="button"
                            data-quick-focus-id={edition.id}
                            onClick={(e) => onSelectExemplar(edition, e.currentTarget)}
                            aria-current={isEditionActive ? 'true' : undefined}
                            aria-label={`Selecionar ${idx + 1}º exemplar ${edition.copyCode} de ${edition.title}, ${edition.publisher} ${edition.publicationYear}, endereço ${edition.locationCode ?? 'Sem local'}`}
                            className="flex-1 min-w-0 py-1 text-left rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[12.5px]">
                                <span className="font-mono-num font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                                  {edition.copyCode}
                                </span>
                                <span className="font-medium text-[#121820] dark:text-[#e8edf3]">
                                  Ed. {idx + 1} · {edition.publisher}, {edition.publicationYear}
                                </span>
                                <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                                  {edition.binding}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] shrink-0">
                              <span
                                className={`font-medium ${getStatusTextClass(
                                  edition.status
                                )}`}
                              >
                                {READING_STATUS_SINGULAR[edition.status]}
                              </span>
                              <span
                                aria-hidden="true"
                                className="text-[#c5ccd4] dark:text-[#3b4757]"
                              >
                                ·
                              </span>
                              <span
                                data-testid={`exemplar-location-${edition.copyCode}`}
                                className={`inline-flex items-center gap-1 font-mono-num font-semibold ${
                                  edition.locationCode
                                    ? 'text-[#121820] dark:text-[#e8edf3]'
                                    : 'text-[#8b2635] dark:text-[#f08b97]'
                                }`}
                              >
                                <MapPin
                                  aria-hidden="true"
                                  className={`w-3 h-3 shrink-0 ${
                                    edition.locationCode
                                      ? 'text-[#1e5641] dark:text-[#6fd1a6]'
                                      : 'text-[#8b2635] dark:text-[#f08b97]'
                                  }`}
                                />
                                {edition.locationCode ?? 'Sem local'}
                              </span>
                            </div>
                          </button>

                          {/* Trash button strictly next to the identified exemplar */}
                          <button
                            type="button"
                            onClick={() => onRequestTrash(edition)}
                            aria-label={`Mover exemplar ${edition.copyCode} de ${edition.title} (${edition.publisher}, ${edition.publicationYear}) para a lixeira`}
                            title={`Mover ${edition.copyCode} para a lixeira`}
                            className="min-h-[40px] min-w-[40px] shrink-0 inline-flex items-center justify-center rounded-[5px] text-[#6e7887] dark:text-[#8b98a8] hover:text-[#8b2635] dark:hover:text-[#f08b97] hover:bg-[#f9ecee] dark:hover:bg-[#8b2635]/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]/40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

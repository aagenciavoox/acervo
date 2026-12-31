import { useEffect, useRef } from 'react';
import {
  ArrowUpRight,
  BookMarked,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Layers,
  MapPin,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACQUISITION_SINGULAR,
  READING_STATUS_SINGULAR,
  ReadingStatus,
} from '../../types/library';
import {
  PreviewCatalogItem,
  QuickRecordNeighbors,
  getReadingProgressSummary,
} from '../../data/libraryPreview';
import { CoverTileVisual } from './CoverTileVisual';

interface LibraryQuickRecordDrawerProps {
  item: PreviewCatalogItem | null;
  siblingEditions: PreviewCatalogItem[];
  neighbors: QuickRecordNeighbors;
  mode?: 'docked' | 'sheet';
  onClose: () => void;
  onNavigatePrev: () => void;
  onNavigateNext: () => void;
  onSelectEdition: (itemId: string) => void;
  onUpdateStatus: (itemId: string, status: ReadingStatus) => void;
  onClickAuthor: (item: PreviewCatalogItem) => void;
  onOpenFullRecord: (item: PreviewCatalogItem) => void;
  onOpenAddCover: (item: PreviewCatalogItem) => void;
  onEdit: (item: PreviewCatalogItem) => void;
  onRelocate: (item: PreviewCatalogItem) => void;
  onLogReading: (item: PreviewCatalogItem) => void;
  onRequestTrash: (item: PreviewCatalogItem) => void;
}

const STATUS_OPTIONS: ReadingStatus[] = [
  'nao_lido',
  'lendo',
  'lido',
  'relendo',
  'pausado',
  'abandonado',
];

function getProgressBarClass(status: ReadingStatus): string {
  switch (status) {
    case 'lido':
      return 'bg-[#1e5641] dark:bg-[#49b386]';
    case 'lendo':
    case 'relendo':
      return 'bg-[#1e5641] dark:bg-[#6fd1a6]';
    case 'pausado':
      return 'bg-[#a46a1a] dark:bg-[#e5b567]';
    case 'abandonado':
      return 'bg-[#8b2635] dark:bg-[#f08b97]';
    default:
      return 'bg-[#b9c2ce] dark:bg-[#3d4a5a]';
  }
}

export function LibraryQuickRecordDrawer({
  item,
  siblingEditions,
  neighbors,
  mode = 'docked',
  onClose,
  onNavigatePrev,
  onNavigateNext,
  onSelectEdition,
  onUpdateStatus,
  onClickAuthor,
  onOpenFullRecord,
  onOpenAddCover,
  onEdit,
  onRelocate,
  onLogReading,
  onRequestTrash,
}: LibraryQuickRecordDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const isSheet = mode === 'sheet';

  useEffect(() => {
    if (!item) return;
    if (isSheet) {
      closeBtnRef.current?.focus({ preventScroll: true });
    }
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [item?.id, isSheet]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const hasMultipleEditions = siblingEditions.length > 1;
  const activeEditionIndex = Math.max(
    1,
    siblingEditions.findIndex((ed) => ed.id === item.id) + 1
  );
  const progress = getReadingProgressSummary(item);

  const seriesDisplay =
    item.seriesName && item.seriesVolume
      ? `${item.seriesName} · Volume ${item.seriesVolume}`
      : item.seriesLabel ?? 'Obra independente · volume único';

  const positionText =
    neighbors.totalCount > 0 && neighbors.currentIndex >= 0
      ? `${neighbors.currentIndex + 1}/${neighbors.totalCount}`
      : null;

  return (
    <aside
      role={isSheet ? 'dialog' : 'complementary'}
      aria-modal={isSheet ? 'true' : undefined}
      aria-labelledby="quick-record-title"
      data-testid="quick-record-panel"
      data-presentation={mode}
      className={
        isSheet
          ? 'fixed inset-0 z-40 w-full h-full bg-[#ffffff] dark:bg-[#151b23] flex flex-col overflow-hidden'
          : 'w-full bg-[#ffffff] dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] flex flex-col lg:sticky lg:top-[122px] lg:max-h-[calc(100vh-138px)] overflow-hidden'
      }
    >
      {/* Top navigation bar: Anterior, Próximo, Abrir ficha completa, Fechar */}
      <header className="px-3.5 pt-2.5 pb-2 border-b border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] shrink-0 space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          {/* Prev / Next book navigation */}
          <div className="inline-flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onNavigatePrev}
              disabled={!neighbors.prevId}
              aria-label="Livro anterior"
              title="Livro anterior"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] disabled:opacity-35 disabled:pointer-events-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {positionText && (
              <span
                data-testid="quick-record-position"
                aria-label={`Livro ${neighbors.currentIndex + 1} de ${neighbors.totalCount}`}
                className="font-mono-num text-[11.5px] font-medium text-[#5c6776] dark:text-[#8b98a8] px-1.5 tabular-nums whitespace-nowrap"
              >
                {positionText}
              </span>
            )}

            <button
              type="button"
              onClick={onNavigateNext}
              disabled={!neighbors.nextId}
              aria-label="Próximo livro"
              title="Próximo livro"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] disabled:opacity-35 disabled:pointer-events-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Open full record + Close */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenFullRecord(item)}
              className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-[5px] border border-[#cfe0d8] dark:border-[#2a4e3f] bg-[#f4f8f6] dark:bg-[#14261f] hover:bg-[#e8f2ed] dark:hover:bg-[#1b3329] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              <span>Abrir ficha completa</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </button>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Fechar ficha rápida"
              title="Fechar"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[5px] text-[#5c6776] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
          <span>Ficha rápida · salvo neste aparelho</span>
          <span
            data-testid="quick-record-copy-code"
            className="font-mono-num font-semibold text-[#1e5641] dark:text-[#6fd1a6]"
          >
            {item.copyCode}
          </span>
        </div>
      </header>

      {/* Scrollable Body */}
      <div
        ref={bodyScrollRef}
        className="flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 space-y-4"
      >
        {/* 1. A HISTÓRIA — Cover, Title, Clickable Author, Series & Volume */}
        <section aria-label="A história" className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
              A história
            </h4>
            <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              {item.genre}
            </span>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-[88px] shrink-0">
              <CoverTileVisual item={item} size="drawer" />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <h3
                id="quick-record-title"
                className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-[1.2] tracking-[-0.015em]"
              >
                {item.title}
              </h3>

              <div>
                <button
                  type="button"
                  onClick={() => onClickAuthor(item)}
                  aria-label={`Ver obras de ${item.author}`}
                  className="inline-flex items-center gap-1 max-w-full text-left text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline rounded-[3px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <span className="truncate">{item.author}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>

              <div className="flex items-start gap-1.5 text-[12px] text-[#4e5968] dark:text-[#a7b1bf] leading-snug">
                <BookMarked
                  aria-hidden="true"
                  className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#6e7887] dark:text-[#8b98a8]"
                />
                <span data-testid="quick-record-series">{seriesDisplay}</span>
              </div>

              {!item.hasCover && (
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => onOpenAddCover(item)}
                    className="min-h-[32px] px-2.5 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[11.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#f2f7f4] dark:hover:bg-[#14261f] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                  >
                    <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                    Sem capa · adicionar capa
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* HIGHLIGHTED LOCATION — Where this copy sits on the shelf */}
        <section
          aria-label="Localização em destaque"
          className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36]"
        >
          <div className="rounded-[5px] border border-[#dce6e1] dark:border-[#244337] bg-[#f4f8f6] dark:bg-[#12221c] px-3.5 py-2.5 flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] font-medium text-[#4e5968] dark:text-[#98a8a0]">
                Onde esta cópia está na estante
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 ${
                    item.locationCode
                      ? 'text-[#1e5641] dark:text-[#6fd1a6]'
                      : 'text-[#8b2635] dark:text-[#f08b97]'
                  }`}
                />
                <span
                  data-testid="quick-record-location"
                  className={`font-mono-num text-[16px] font-semibold tracking-tight ${
                    item.locationCode
                      ? 'text-[#121820] dark:text-[#eef2f6]'
                      : 'text-[#8b2635] dark:text-[#f08b97]'
                  }`}
                >
                  {item.locationCode ?? 'Sem local'}
                </span>
              </div>
              <p className="text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-snug">
                {item.shelfTheme ?? 'Nenhuma prateleira definida para esta cópia.'}
              </p>
            </div>

            {hasMultipleEditions && (
              <span className="font-mono-num text-[11px] font-medium text-[#1e5641] dark:text-[#6fd1a6] shrink-0 whitespace-nowrap">
                Cópia {activeEditionIndex}/{siblingEditions.length}
              </span>
            )}
          </div>
        </section>

        {/* 2. MINHA LEITURA — Status & Reading Progress */}
        <section
          aria-label="Minha leitura"
          className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
              Minha leitura
            </h4>
            <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              sua experiência com este livro
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="quick-record-status"
                className="text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] shrink-0"
              >
                Status
              </label>
              <select
                id="quick-record-status"
                value={item.status}
                onChange={(e) => onUpdateStatus(item.id, e.target.value as ReadingStatus)}
                className="flex-1 max-w-[200px] h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {READING_STATUS_SINGULAR[status]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                <span
                  data-testid="quick-record-progress-headline"
                  className="font-medium text-[#121820] dark:text-[#e8edf3]"
                >
                  {progress.headline}
                </span>
                <span
                  data-testid="quick-record-progress-percent"
                  className="font-mono-num text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] tabular-nums"
                >
                  {progress.percent}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Progresso de leitura"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.percent}
                className="h-1.5 w-full rounded-full bg-[#e8ebef] dark:bg-[#232d3a] overflow-hidden"
              >
                <div
                  className={`h-full rounded-full transition-[width] duration-200 ${getProgressBarClass(
                    item.status
                  )}`}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <p className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                {item.status === 'lendo' && progress.totalPages > progress.currentPage
                  ? `Faltam ${progress.totalPages - progress.currentPage} páginas para concluir`
                  : progress.detail}
              </p>
            </div>
          </div>
        </section>

        {/* EDITION & COPY SELECTOR (when 2+ exemplares exist for this story) */}
        {hasMultipleEditions && (
          <section
            aria-label="Seletor de edição e cópia"
            className="pt-3.5 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[12px] font-semibold text-[#121820] dark:text-[#e8edf3] inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
                Trocar edição e cópia ({siblingEditions.length})
              </h4>
              <span className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                na mesma história
              </span>
            </div>

            <ul className="space-y-1.5" role="list">
              {siblingEditions.map((edition, idx) => {
                const isCurrent = edition.id === item.id;
                return (
                  <li
                    key={edition.id}
                    className={`rounded-[5px] border transition-colors ${
                      isCurrent
                        ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#f4f8f6] dark:bg-[#14261f]'
                        : 'border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#121820]'
                    }`}
                  >
                    <div className="flex items-center gap-1 pr-1">
                      <button
                        type="button"
                        onClick={() => onSelectEdition(edition.id)}
                        aria-current={isCurrent ? 'true' : undefined}
                        aria-label={`Selecionar cópia ${edition.copyCode}, ${edition.publisher} ${edition.publicationYear}, local ${edition.locationCode ?? 'Sem local'}`}
                        className="flex-1 min-w-0 px-3 py-2 text-left rounded-[5px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                            Ed. {idx + 1} · {edition.publisher} ({edition.publicationYear})
                          </span>
                          <span className="font-mono-num text-[11px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] shrink-0">
                            {edition.copyCode}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                          <span>{edition.binding}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num font-medium text-[#121820] dark:text-[#d8e0ea]">
                            {edition.locationCode ?? 'Sem local'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{READING_STATUS_SINGULAR[edition.status]}</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRequestTrash(edition)}
                        aria-label={`Mover exemplar ${edition.copyCode} de ${edition.title} (${edition.publisher}, ${edition.publicationYear}) para a lixeira`}
                        title={`Mover ${edition.copyCode} para a lixeira`}
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[4px] text-[#6e7887] dark:text-[#8b98a8] hover:text-[#8b2635] dark:hover:text-[#f08b97] hover:bg-[#f9ecee] dark:hover:bg-[#8b2635]/20 transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* 3. EDIÇÃO PUBLICADA — Publisher, Year, Binding, Pages, ISBN */}
        <section
          aria-label="Edição publicada"
          className="pt-3.5 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
              Edição publicada
            </h4>
            <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              esta publicação
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[12px]">
            <div>
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Editora e ano</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3] font-medium">
                {item.publisher}, {item.publicationYear}
              </dd>
            </div>
            <div>
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Acabamento</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3]">{item.binding}</dd>
            </div>
            <div>
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Edição</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3]">{item.editionLabel}</dd>
            </div>
            <div>
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Extensão</dt>
              <dd className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                {item.pages} páginas
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">ISBN</dt>
              <dd className="font-mono-num text-[#121820] dark:text-[#e8edf3]">{item.isbn}</dd>
            </div>
          </dl>
        </section>

        {/* 4. CÓPIA NA ESTANTE — Copy code, Acquisition, Notes, Copy-specific Trash */}
        <section
          aria-label="Cópia na estante"
          className="pt-3.5 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
              Cópia na estante
            </h4>
            <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              este exemplar físico
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[12px]">
            <div>
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Identificação</dt>
              <dd className="font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3]">
                {item.copyCode}
              </dd>
            </div>
            <div>
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Como chegou</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3]">
                {ACQUISITION_SINGULAR[item.acquisitionType]}
              </dd>
            </div>
            {item.notes && (
              <div className="col-span-2">
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Notas desta cópia</dt>
                <dd className="text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                  {item.notes}
                </dd>
              </div>
            )}
          </dl>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onRequestTrash(item)}
              aria-label={`Mover exemplar ${item.copyCode} de ${item.title} para a lixeira`}
              className="min-h-[36px] px-2.5 -ml-2.5 inline-flex items-center gap-1.5 rounded-[5px] text-[12px] font-medium text-[#8b2635] dark:text-[#f08b97] hover:bg-[#f9ecee] dark:hover:bg-[#8b2635]/15 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]/40"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              Mover cópia {item.copyCode} para a lixeira
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Footer Actions: Editar, Realocar, Registrar leitura */}
      <footer className="px-3.5 py-3 border-t border-[#e3e6ea] dark:border-[#26303d] bg-[#fafbfc] dark:bg-[#121820] flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onEdit(item)}
          className="min-h-[42px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <Pencil className="w-3.5 h-3.5 shrink-0 text-[#4e5968] dark:text-[#a7b1bf]" />
          <span>Editar</span>
        </button>

        <button
          type="button"
          onClick={() => onRelocate(item)}
          className="min-h-[42px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#4e5968] dark:text-[#a7b1bf]" />
          <span>Realocar</span>
        </button>

        <button
          type="button"
          onClick={() => onLogReading(item)}
          className="flex-1 min-h-[42px] px-3 inline-flex items-center justify-center gap-1.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
        >
          <BookOpenCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Registrar leitura</span>
        </button>
      </footer>
    </aside>
  );
}

import { ArrowLeft, Compass, Edit3, Info, Plus } from 'lucide-react';
import { READING_STATUS_SINGULAR } from '../../types/library';
import {
  OWNERSHIP_LABELS,
  PreviewCatalogWork,
  PreviewUniverse,
  SeriesComputedSummary,
  SeriesVolumeEntry,
  VOLUME_KIND_LABELS,
  isMainSeriesVolume,
  isVolumeOwned,
  toPreviewCoverBookFromWork,
} from '../../data/seriesPreview';
import { BookCover } from '../BookCover';

interface SeriesDetailPageProps {
  summary: SeriesComputedSummary;
  universe: PreviewUniverse | null;
  worksById: Map<string, PreviewCatalogWork>;
  includeOptionalInDetail: boolean;
  onToggleIncludeOptional: () => void;
  onBack: () => void;
  onOpenUniverse: (universeId: string) => void;
  onEditSeries: () => void;
  onAddVolume: () => void;
  onOpenBookProvisional: (workId: string, contextLabel: string) => void;
  onToggleVolumeOwnership: (volumeId: string) => void;
  onToggleVolumeRead: (volumeId: string) => void;
}

export function SeriesDetailPage({
  summary,
  universe,
  worksById,
  includeOptionalInDetail,
  onToggleIncludeOptional,
  onBack,
  onOpenUniverse,
  onEditSeries,
  onAddVolume,
  onOpenBookProvisional,
  onToggleVolumeOwnership,
  onToggleVolumeRead,
}: SeriesDetailPageProps) {
  const { series } = summary;
  const totalUnknown = !series.totalKnown || summary.knownPrincipalTotal === null;
  const sortedVolumes = [...series.volumes].sort((a, b) => a.sortOrder - b.sortOrder);

  const displayOwnedCount = includeOptionalInDetail
    ? summary.combinedOwnedCount
    : summary.ownedPrincipalCount;
  const displayReadCount = includeOptionalInDetail
    ? summary.combinedReadCount
    : summary.readPrincipalCount;
  const displayTotal = includeOptionalInDetail
    ? summary.combinedTotalCount
    : summary.knownPrincipalTotal;
  const displayOwnedPct =
    displayTotal !== null && displayTotal > 0
      ? Math.min(100, Math.round((displayOwnedCount / displayTotal) * 100))
      : null;
  const displayReadPct =
    displayTotal !== null && displayTotal > 0
      ? Math.min(100, Math.round((displayReadCount / displayTotal) * 100))
      : null;

  const getVolumeTitle = (entry: SeriesVolumeEntry): string => {
    if (entry.workId) {
      const work = worksById.get(entry.workId);
      if (work) return work.title;
    }
    return entry.placeholderTitle ?? `Volume ${entry.numberLabel}`;
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Top navigation & actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-2 -ml-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] rounded-[5px] self-start focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao catálogo</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {universe && (
            <button
              type="button"
              onClick={() => onOpenUniverse(universe.id)}
              className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              <Compass className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
              <span>Ver universo</span>
            </button>
          )}
          <button
            type="button"
            onClick={onEditSeries}
            className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <Edit3 className="w-4 h-4" />
            <span>Editar série</span>
          </button>
          <button
            type="button"
            onClick={onAddVolume}
            className="min-h-[40px] px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar volume</span>
          </button>
        </div>
      </div>

      {/* Series heading */}
      <header className="space-y-2 pb-5 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <h2 className="font-display text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
          {series.name}
        </h2>
        <div className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span>{series.author}</span>
          <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
            ·
          </span>
          <span>Situação editorial: {summary.editorialLabel}</span>
          {universe && (
            <>
              <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                ·
              </span>
              <button
                type="button"
                onClick={() => onOpenUniverse(universe.id)}
                className="text-[#1e5641] dark:text-[#6fd1a6] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
              >
                Universo: {universe.name}
              </button>
            </>
          )}
        </div>
        {series.description && (
          <p className="text-[13.5px] text-[#6e7887] dark:text-[#8b98a8] max-w-3xl leading-relaxed">
            {series.description}
          </p>
        )}
      </header>

      {/* Two strictly separate summaries: Posse física vs Minha leitura */}
      <section aria-label="Resumos de posse e leitura" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Coleção física (Na estante)
            </h3>
            <span className="font-mono-num text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              {displayTotal === null
                ? `${displayOwnedCount} vol.`
                : `${displayOwnedCount} de ${displayTotal}`}
              {displayOwnedPct !== null && (
                <span className="text-[12.5px] font-normal text-[#6e7887] dark:text-[#8b98a8] ml-1.5">
                  ({displayOwnedPct}%)
                </span>
              )}
            </span>
          </div>

          {displayTotal === null ? (
            <div className="h-2 w-full rounded-[2px] border border-dashed border-[#c7cdd6] dark:border-[#3b4757]" />
          ) : (
            <div className="h-2 w-full rounded-[2px] bg-[#eceff2] dark:bg-[#222b36] overflow-hidden">
              <div
                className="h-full bg-[#3f6f5b] dark:bg-[#498f72]"
                style={{ width: `${displayOwnedPct ?? 0}%` }}
              />
            </div>
          )}

          <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed tabular-nums">
            {summary.missingPrincipalCount === 0 && !totalUnknown
              ? 'Todos os volumes principais publicados estão na sua estante física.'
              : summary.missingPrincipalCount > 0
              ? `${summary.missingPrincipalCount} volume(s) principal(is) ausente(s) da coleção física.`
              : 'Total desconhecido — exibindo apenas quantidades confirmadas.'}
            {summary.readByLoanAbsentCount > 0 &&
              ` ${summary.readByLoanAbsentCount} volume(s) lido(s) por empréstimo continua(m) listado(s) como ausente(s).`}
          </p>
        </div>

        <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Minha leitura (Lidos)
            </h3>
            <span className="font-mono-num text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              {displayTotal === null
                ? `${displayReadCount} vol.`
                : `${displayReadCount} de ${displayTotal}`}
              {displayReadPct !== null && (
                <span className="text-[12.5px] font-normal text-[#6e7887] dark:text-[#8b98a8] ml-1.5">
                  ({displayReadPct}%)
                </span>
              )}
            </span>
          </div>

          {displayTotal === null ? (
            <div className="h-2 w-full rounded-[2px] border border-dashed border-[#c7cdd6] dark:border-[#3b4757]" />
          ) : (
            <div className="h-2 w-full rounded-[2px] bg-[#eceff2] dark:bg-[#222b36] overflow-hidden">
              <div
                className="h-full bg-[#1e5641] dark:bg-[#6fd1a6]"
                style={{ width: `${displayReadPct ?? 0}%` }}
              />
            </div>
          )}

          <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed tabular-nums">
            Próximo volume: <span className="text-[#121820] dark:text-[#e8edf3] font-medium">{summary.nextVolumeLabel}</span>
            {summary.readByLoanAbsentCount > 0 &&
              ` · Leitura concluída via empréstimo conta como lida mesmo sem posse física.`}
          </p>
        </div>
      </section>

      {/* Transparent explanation of how extras / fractional volumes affect totals */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#fafbfc] dark:bg-[#18202a]">
        <div className="flex items-start gap-2.5 text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
          <Info className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <div className="font-medium text-[#121820] dark:text-[#e8edf3]">
              {summary.totalNote}
            </div>
            <div>{summary.optionalExclusionExplanation}</div>
          </div>
        </div>

        {summary.optionalTotalCount > 0 && (
          <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] cursor-pointer shrink-0 select-none min-h-[40px]">
            <input
              type="checkbox"
              checked={includeOptionalInDetail}
              onChange={onToggleIncludeOptional}
              className="w-4 h-4 accent-[#1e5641] rounded"
            />
            <span>
              Incluir opcionais nos resumos ({summary.combinedTotalCount ?? summary.combinedOwnedCount})
            </span>
          </label>
        )}
      </section>

      {/* Volumes sequence */}
      <section aria-label="Sequência de volumes" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Volumes em sequência
          </h3>
          <span className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
            {sortedVolumes.length} item(ns) listado(s)
          </span>
        </div>

        {sortedVolumes.length === 0 ? (
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 text-center space-y-3">
            <p className="text-[14px] text-[#121820] dark:text-[#e8edf3]">
              Nenhum volume vinculado ainda.
            </p>
            <button
              type="button"
              onClick={onAddVolume}
              className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar volume</span>
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
            <ul className="divide-y divide-[#e3e6ea] dark:divide-[#26303d]">
              {sortedVolumes.map((entry) => {
                const work = entry.workId ? worksById.get(entry.workId) : undefined;
                const title = getVolumeTitle(entry);
                const owned = isVolumeOwned(entry);
                const isMain = isMainSeriesVolume(entry);
                const isRead = entry.readingStatus === 'lido';

                return (
                  <li
                    key={entry.id}
                    className={`px-4 sm:px-5 py-4 transition-colors ${
                      owned
                        ? 'hover:bg-[#fafbfc] dark:hover:bg-[#1a222c]'
                        : 'bg-[#f8f9fa]/70 dark:bg-[#12171e] hover:bg-[#f2f4f6] dark:hover:bg-[#181f28]'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                      {/* Cover + Number + Title */}
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        {work && owned ? (
                          <BookCover
                            book={toPreviewCoverBookFromWork(work)}
                            authorName={work.author}
                            size="sm"
                          />
                        ) : (
                          <div
                            aria-label={`Volume ${entry.numberLabel} ausente`}
                            className="w-12 h-[70px] shrink-0 rounded-[3px] border border-dashed border-[#c7cdd6] dark:border-[#394454] bg-[#f1f3f5] dark:bg-[#1a212b] flex flex-col items-center justify-center text-[10px] font-mono-num text-[#6e7887] dark:text-[#8b98a8] select-none"
                          >
                            <span>{entry.numberLabel}</span>
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="font-mono-num text-[12.5px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                              Vol. {entry.numberLabel}
                            </span>
                            <span
                              className={`text-[15.5px] font-semibold leading-snug ${
                                owned
                                  ? 'text-[#121820] dark:text-[#e8edf3]'
                                  : 'text-[#4e5968] dark:text-[#98a3b2]'
                              }`}
                            >
                              {title}
                            </span>
                          </div>

                          <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>{VOLUME_KIND_LABELS[entry.kind]}</span>
                            <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                              ·
                            </span>
                            <span>
                              {isMain
                                ? 'Conta no total principal'
                                : 'Opcional (fora do total principal)'}
                            </span>
                            {entry.publicationYear && (
                              <>
                                <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                                  ·
                                </span>
                                <span className="font-mono-num">{entry.publicationYear}</span>
                              </>
                            )}
                          </div>

                          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span
                              className={
                                owned
                                  ? 'text-[#121820] dark:text-[#e8edf3] font-medium'
                                  : 'text-[#8b2635] dark:text-[#f08b97]'
                              }
                            >
                              {OWNERSHIP_LABELS[entry.ownership]}
                            </span>
                            <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                              ·
                            </span>
                            <span className={isRead ? 'text-[#1e5641] dark:text-[#6fd1a6] font-medium' : ''}>
                              {READING_STATUS_SINGULAR[entry.readingStatus]}
                              {entry.readViaLoan ? ' por empréstimo' : ''}
                            </span>
                            <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                              ·
                            </span>
                            <span>
                              {entry.editionLabel ?? work?.editionLabel ?? 'Edição não registrada'}
                            </span>
                            <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                              ·
                            </span>
                            <span className="font-mono-num">
                              {owned
                                ? work?.shelfLocation ?? 'Sem estante'
                                : 'Ausente da coleção'}
                            </span>
                          </div>

                          {entry.note && (
                            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] pt-0.5">
                              {entry.note}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0 pl-[62px] lg:pl-0">
                        <button
                          type="button"
                          onClick={() => onToggleVolumeOwnership(entry.id)}
                          aria-label={
                            owned
                              ? `Simular ausência de ${title}`
                              : `Simular presença na estante de ${title}`
                          }
                          className="min-h-[36px] px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                        >
                          {owned ? 'Simular ausência' : 'Marcar na estante'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleVolumeRead(entry.id)}
                          aria-label={
                            isRead
                              ? `Marcar ${title} como não lido`
                              : `Marcar ${title} como lido`
                          }
                          className="min-h-[36px] px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                        >
                          {isRead ? 'Desmarcar lido' : 'Marcar lido'}
                        </button>
                        {work && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenBookProvisional(
                                work.id,
                                `Aberto a partir da série “${series.name}”.`
                              )
                            }
                            aria-label={`Ver ficha de ${title}`}
                            className="min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                          >
                            Ver ficha
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

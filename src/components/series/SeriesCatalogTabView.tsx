import { useMemo } from 'react';
import { ArrowRight, BookMarked, Compass, Plus, Search, X } from 'lucide-react';
import {
  CATALOG_FILTER_OPTIONS,
  PreviewCatalogWork,
  PreviewUniverse,
  SeriesCatalogFilter,
  SeriesCatalogTab,
  SeriesComputedSummary,
  filterSeriesSummaries,
} from '../../data/seriesPreview';

interface SeriesCatalogTabViewProps {
  tab: SeriesCatalogTab;
  filter: SeriesCatalogFilter;
  search: string;
  summaries: SeriesComputedSummary[];
  universes: PreviewUniverse[];
  worksById: Map<string, PreviewCatalogWork>;
  onChangeTab: (tab: SeriesCatalogTab) => void;
  onChangeFilter: (filter: SeriesCatalogFilter) => void;
  onChangeSearch: (search: string) => void;
  onOpenSeries: (seriesId: string) => void;
  onOpenUniverse: (universeId: string) => void;
  onOpenNewSeries: () => void;
  onOpenNewUniverse: () => void;
  onOpenSampleBookDraft: () => void;
}

export function SeriesCatalogTabView({
  tab,
  filter,
  search,
  summaries,
  universes,
  worksById,
  onChangeTab,
  onChangeFilter,
  onChangeSearch,
  onOpenSeries,
  onOpenUniverse,
  onOpenNewSeries,
  onOpenNewUniverse,
  onOpenSampleBookDraft,
}: SeriesCatalogTabViewProps) {
  const filterCounts = useMemo(() => {
    const counts: Record<SeriesCatalogFilter, number> = {
      todas: summaries.length,
      colecao_completa: 0,
      faltam_volumes: 0,
      em_publicacao: 0,
      nao_iniciada: 0,
      leitura_em_andamento: 0,
      leitura_concluida: 0,
    };
    for (const s of summaries) {
      if (s.isCollectionComplete) counts.colecao_completa += 1;
      if (s.hasMissingVolumes) counts.faltam_volumes += 1;
      if (s.isOngoing) counts.em_publicacao += 1;
      if (s.readingState === 'nao_iniciada') counts.nao_iniciada += 1;
      if (s.readingState === 'em_andamento') counts.leitura_em_andamento += 1;
      if (s.readingState === 'concluida') counts.leitura_concluida += 1;
    }
    return counts;
  }, [summaries]);

  const displayedSeries = useMemo(
    () => filterSeriesSummaries(summaries, filter, search),
    [summaries, filter, search]
  );

  const displayedUniverses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return universes;
    return universes.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.author.toLowerCase().includes(q) ||
        u.description.toLowerCase().includes(q)
    );
  }, [universes, search]);

  const universeNameById = useMemo(
    () => new Map(universes.map((u) => [u.id, u.name])),
    [universes]
  );

  const hasActiveFilterOrSearch = filter !== 'todas' || search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Tabs + Primary Action */}
      <div className="flex items-center justify-between gap-2 border-b border-[#e3e6ea] dark:border-[#26303d] pb-3">
        <div
          role="tablist"
          aria-label="Visualização do catálogo"
          className="flex items-center gap-1 min-w-0"
        >
          <button
            type="button"
            role="tab"
            id="tab-series"
            aria-selected={tab === 'series'}
            aria-controls="panel-series"
            onClick={() => onChangeTab('series')}
            className={`min-h-[40px] px-2.5 sm:px-3.5 rounded-[5px] inline-flex items-center gap-1.5 sm:gap-2 text-[13px] sm:text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
              tab === 'series'
                ? 'bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] hover:text-[#121820] dark:hover:text-[#e8edf3]'
            }`}
          >
            <BookMarked className="w-4 h-4 shrink-0 hidden sm:block" strokeWidth={1.8} />
            <span>Séries</span>
            <span className="font-mono-num text-[12px] opacity-80">{summaries.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-universos"
            aria-selected={tab === 'universos'}
            aria-controls="panel-universos"
            onClick={() => onChangeTab('universos')}
            className={`min-h-[40px] px-2.5 sm:px-3.5 rounded-[5px] inline-flex items-center gap-1.5 sm:gap-2 text-[13px] sm:text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
              tab === 'universos'
                ? 'bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] hover:text-[#121820] dark:hover:text-[#e8edf3]'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0 hidden sm:block" strokeWidth={1.8} />
            <span>Universos</span>
            <span className="font-mono-num text-[12px] opacity-80">{universes.length}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={tab === 'series' ? onOpenNewSeries : onOpenNewUniverse}
          className="min-h-[40px] px-3 sm:px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12.5px] sm:text-[13px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
        >
          <Plus className="w-4 h-4 shrink-0" strokeWidth={2} />
          <span>{tab === 'series' ? 'Nova série' : 'Novo universo'}</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <label htmlFor="series-preview-search" className="sr-only">
              {tab === 'series' ? 'Buscar séries por título ou autoria' : 'Buscar universos'}
            </label>
            <Search
              className="w-4 h-4 text-[#6e7887] dark:text-[#7f8b9b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="series-preview-search"
              type="search"
              value={search}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder={
                tab === 'series' ? 'Filtrar por título, autoria ou próximo volume…' : 'Filtrar por universo ou autoria…'
              }
              className="w-full min-h-[40px] pl-9 pr-9 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13.5px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#7c8796] dark:placeholder:text-[#6f7b8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            />
            {search && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => onChangeSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded text-[#6e7887] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSampleBookDraft}
            className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline self-start md:self-auto whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded px-1 py-1"
          >
            Simular vínculo a partir de ficha de livro em edição
          </button>
        </div>

        {tab === 'series' && (
          <div
            className="flex flex-nowrap overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 items-center gap-1.5 -mx-1 px-1"
            role="group"
            aria-label="Filtros de séries"
          >
            {CATALOG_FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeFilter(opt.id)}
                  className={`min-h-[36px] px-3 rounded-[5px] text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                    active
                      ? 'bg-[#1e5641] dark:bg-[#2b7a5b] text-white'
                      : 'bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                  }`}
                >
                  {opt.label} ({filterCounts[opt.id]})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Séries list (hairline rows, zero card clutter) */}
      {tab === 'series' && (
        <div id="panel-series" role="tabpanel" aria-labelledby="tab-series">
          {displayedSeries.length === 0 ? (
            <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 text-center space-y-3">
              <p className="text-[14px] font-medium text-[#121820] dark:text-[#e8edf3]">
                Nenhuma série corresponde ao filtro atual.
              </p>
              <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                Ajuste a busca ou volte para todas as séries para continuar explorando a prévia.
              </p>
              {hasActiveFilterOrSearch && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeFilter('todas');
                    onChangeSearch('');
                  }}
                  className="min-h-[40px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee]/70 dark:hover:bg-[#14261f]"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
              {/* Desktop column header */}
              <div className="hidden lg:grid lg:grid-cols-[minmax(250px,1.5fr)_minmax(190px,1fr)_minmax(190px,1fr)_minmax(210px,1fr)_auto] gap-5 px-5 py-2.5 border-b border-[#e3e6ea] dark:border-[#26303d] bg-[#fafbfc] dark:bg-[#18202a] text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                <span>Série, autoria e situação</span>
                <span>Na estante</span>
                <span>Lidos</span>
                <span>Próximo volume</span>
                <span className="sr-only">Ação</span>
              </div>

              <ul className="divide-y divide-[#e3e6ea] dark:divide-[#26303d]">
                {displayedSeries.map((summary) => {
                  const s = summary.series;
                  const universeName = s.universeId ? universeNameById.get(s.universeId) : null;
                  const totalUnknown = !s.totalKnown || summary.knownPrincipalTotal === null;

                  return (
                    <li
                      key={s.id}
                      className="px-4 sm:px-5 py-4 hover:bg-[#fafbfc] dark:hover:bg-[#1a222c] transition-colors"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-[minmax(250px,1.5fr)_minmax(190px,1fr)_minmax(190px,1fr)_minmax(210px,1fr)_auto] gap-4 lg:gap-5 lg:items-center">
                        {/* Title + author + editorial status */}
                        <div className="min-w-0 space-y-1">
                          <button
                            type="button"
                            onClick={() => onOpenSeries(s.id)}
                            className="text-left font-display text-[18px] font-semibold tracking-[-0.01em] text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
                          >
                            {s.name}
                          </button>

                          <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>{s.author}</span>
                            <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                              ·
                            </span>
                            <span>{summary.editorialLabel}</span>
                            {universeName && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-[#c2c8d1] dark:text-[#3b4757]"
                                >
                                  ·
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onOpenUniverse(s.universeId!)}
                                  className="text-[#1e5641] dark:text-[#6fd1a6] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
                                >
                                  {universeName}
                                </button>
                              </>
                            )}
                          </div>

                          {(summary.isOngoing || totalUnknown || summary.optionalTotalCount > 0) && (
                            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                              {summary.isOngoing &&
                                'Total considera apenas volumes já publicados.'}
                              {totalUnknown && 'Total desconhecido — apenas quantidades, sem percentual.'}
                              {!summary.isOngoing &&
                                !totalUnknown &&
                                summary.optionalTotalCount > 0 &&
                                `Inclui +${summary.optionalTotalCount} volume(s) opcional(is) fora do total principal.`}
                            </p>
                          )}
                        </div>

                        {/* Bar 1: Na estante */}
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-baseline justify-between gap-2 text-[12.5px] tabular-nums">
                            <span className="text-[#4e5968] dark:text-[#a7b1bf] font-medium">
                              Na estante
                            </span>
                            <span className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                              {totalUnknown
                                ? `${summary.ownedPrincipalCount} vol.`
                                : `${summary.ownedPrincipalCount} de ${summary.knownPrincipalTotal}`}
                              {summary.ownedPercent !== null && (
                                <span className="text-[#6e7887] dark:text-[#8b98a8] ml-1.5">
                                  ({summary.ownedPercent}%)
                                </span>
                              )}
                            </span>
                          </div>
                          {totalUnknown ? (
                            <div
                              className="h-1.5 w-full rounded-[2px] border border-dashed border-[#c7cdd6] dark:border-[#3b4757]"
                              aria-label="Total desconhecido, sem percentual para volumes na estante"
                            />
                          ) : (
                            <div
                              className="h-1.5 w-full rounded-[2px] bg-[#eceff2] dark:bg-[#222b36] overflow-hidden"
                              role="progressbar"
                              aria-label={`Na estante: ${summary.ownedPrincipalCount} de ${summary.knownPrincipalTotal}`}
                              aria-valuenow={summary.ownedPrincipalCount}
                              aria-valuemin={0}
                              aria-valuemax={summary.knownPrincipalTotal ?? undefined}
                            >
                              <div
                                className="h-full bg-[#3f6f5b] dark:bg-[#498f72]"
                                style={{ width: `${summary.ownedPercent ?? 0}%` }}
                              />
                            </div>
                          )}
                          {summary.missingPrincipalCount > 0 && (
                            <div className="text-[11.5px] text-[#8b2635] dark:text-[#f08b97] tabular-nums">
                              {summary.missingPrincipalCount === 1
                                ? 'Falta 1 volume na estante'
                                : `Faltam ${summary.missingPrincipalCount} volumes na estante`}
                            </div>
                          )}
                        </div>

                        {/* Bar 2: Lidos */}
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-baseline justify-between gap-2 text-[12.5px] tabular-nums">
                            <span className="text-[#4e5968] dark:text-[#a7b1bf] font-medium">
                              Lidos
                            </span>
                            <span className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                              {totalUnknown
                                ? `${summary.readPrincipalCount} vol.`
                                : `${summary.readPrincipalCount} de ${summary.knownPrincipalTotal}`}
                              {summary.readPercent !== null && (
                                <span className="text-[#6e7887] dark:text-[#8b98a8] ml-1.5">
                                  ({summary.readPercent}%)
                                </span>
                              )}
                            </span>
                          </div>
                          {totalUnknown ? (
                            <div
                              className="h-1.5 w-full rounded-[2px] border border-dashed border-[#c7cdd6] dark:border-[#3b4757]"
                              aria-label="Total desconhecido, sem percentual para volumes lidos"
                            />
                          ) : (
                            <div
                              className="h-1.5 w-full rounded-[2px] bg-[#eceff2] dark:bg-[#222b36] overflow-hidden"
                              role="progressbar"
                              aria-label={`Lidos: ${summary.readPrincipalCount} de ${summary.knownPrincipalTotal}`}
                              aria-valuenow={summary.readPrincipalCount}
                              aria-valuemin={0}
                              aria-valuemax={summary.knownPrincipalTotal ?? undefined}
                            >
                              <div
                                className="h-full bg-[#1e5641] dark:bg-[#6fd1a6]"
                                style={{ width: `${summary.readPercent ?? 0}%` }}
                              />
                            </div>
                          )}
                          {summary.readByLoanAbsentCount > 0 && (
                            <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                              Inclui {summary.readByLoanAbsentCount} lido(s) por empréstimo
                            </div>
                          )}
                        </div>

                        {/* Next volume */}
                        <div className="min-w-0">
                          <div className="lg:hidden text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8] mb-0.5">
                            Próximo volume
                          </div>
                          <div className="text-[13px] text-[#121820] dark:text-[#e8edf3] leading-snug">
                            {summary.nextVolumeLabel}
                          </div>
                        </div>

                        {/* Open button */}
                        <div className="flex justify-start lg:justify-end">
                          <button
                            type="button"
                            onClick={() => onOpenSeries(s.id)}
                            aria-label={`Abrir série ${s.name}`}
                            className="min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                          >
                            <span>Abrir</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Universos list */}
      {tab === 'universos' && (
        <div id="panel-universos" role="tabpanel" aria-labelledby="tab-universos">
          {displayedUniverses.length === 0 ? (
            <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 text-center space-y-3">
              <p className="text-[14px] font-medium text-[#121820] dark:text-[#e8edf3]">
                Nenhum universo encontrado para esta busca.
              </p>
              <button
                type="button"
                onClick={() => onChangeSearch('')}
                className="min-h-[40px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f]"
              >
                Limpar busca
              </button>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
              <ul className="divide-y divide-[#e3e6ea] dark:divide-[#26303d]">
                {displayedUniverses.map((u) => {
                  const independentCount = u.standaloneWorks.filter(
                    (w) => w.role === 'romance_independente' && worksById.has(w.workId)
                  ).length;
                  const shortTextCount = u.standaloneWorks.filter(
                    (w) => w.role === 'texto_curto' && worksById.has(w.workId)
                  ).length;
                  return (
                    <li
                      key={u.id}
                      className="px-4 sm:px-5 py-5 hover:bg-[#fafbfc] dark:hover:bg-[#1a222c] transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0 max-w-2xl">
                          <button
                            type="button"
                            onClick={() => onOpenUniverse(u.id)}
                            className="text-left font-display text-[20px] font-semibold tracking-[-0.01em] text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
                          >
                            {u.name}
                          </button>
                          <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                            <span>{u.author}</span>
                            <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                              ·
                            </span>
                            <span>{u.seriesIds.length} série(s)</span>
                            <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                              ·
                            </span>
                            <span>{independentCount} independente(s)</span>
                            <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                              ·
                            </span>
                            <span>{shortTextCount} texto(s) curto(s)</span>
                            <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
                              ·
                            </span>
                            <span>{u.readingPaths.length} percurso(s) de leitura</span>
                          </div>
                          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
                            {u.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenUniverse(u.id)}
                          aria-label={`Ver universo ${u.name}`}
                          className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                        >
                          <span>Ver percursos</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import {
  Activity,
  BarChart3,
  BookMarked,
  BookOpen,
  Compass,
  Layers,
  Network,
  Sparkles,
  Table2,
  Tags,
  Users,
} from 'lucide-react';
import {
  STATS_COPIES,
  STATS_WORKS,
  StatsPreviewState,
  StatsTabId,
} from '../../data/statsPreview';
import { StatsOverviewTab } from './StatsOverviewTab';
import { StatsDiversityTab } from './StatsDiversityTab';
import { StatsRepresentationTab } from './StatsRepresentationTab';
import { StatsGenresTab } from './StatsGenresTab';
import { StatsThemesTab } from './StatsThemesTab';
import { StatsTropesTab } from './StatsTropesTab';
import { StatsVibeTab } from './StatsVibeTab';
import { StatsReadingTab } from './StatsReadingTab';
import { StatsSeriesTab } from './StatsSeriesTab';
import { StatsShelvesTab } from './StatsShelvesTab';
import { StatsPivotTab } from './StatsPivotTab';
import { DrilldownDrawer, ExportPreviewModal } from './StatsShared';

interface StatsPreviewShellProps {
  state: StatsPreviewState;
  onChangeState: (updater: (prev: StatsPreviewState) => StatsPreviewState) => void;
  onOpenLegacyStats: () => void;
  onOpenExploreMap: (termId?: string) => void;
  onOpenLibraryGenre: (genre: string) => void;
}

const STATS_TABS: Array<{ id: StatsTabId; label: string; icon: typeof BarChart3 }> = [
  { id: 'visao_geral', label: 'Visão geral', icon: BarChart3 },
  { id: 'autoria', label: 'Autoria', icon: Users },
  { id: 'representacao', label: 'Representação', icon: Compass },
  { id: 'generos', label: 'Gêneros', icon: Tags },
  { id: 'tematicas', label: 'Temáticas', icon: Network },
  { id: 'tropes', label: 'Tropes', icon: BookOpen },
  { id: 'atmosfera', label: 'Atmosfera', icon: Sparkles },
  { id: 'leitura', label: 'Leitura', icon: Activity },
  { id: 'series', label: 'Séries', icon: BookMarked },
  { id: 'estantes', label: 'Estantes', icon: Layers },
  { id: 'cruzamentos', label: 'Cruzamentos', icon: Table2 },
];

export function StatsPreviewShell({
  state,
  onChangeState,
  onOpenLegacyStats,
  onOpenExploreMap,
  onOpenLibraryGenre,
}: StatsPreviewShellProps) {
  const [exportCsv, setExportCsv] = useState('');

  const openDrilldown = (
    title: string,
    subtitle: string,
    workIds: string[],
    basisNote: string
  ) => {
    onChangeState((prev) => ({
      ...prev,
      drilldown: { title, subtitle, workIds, basisNote, fromTab: prev.activeTab },
    }));
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header matching Acervo Explore/Series preview shells */}
      <div className="flex flex-col gap-3.5 pb-3.5 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
              Estatísticas
            </h2>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
              Prévia em memória · {STATS_WORKS.length} obras distintas · {STATS_COPIES.length}{' '}
              exemplares fictícios separados do catálogo real
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenLegacyStats}
            className="self-start sm:self-auto text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
          >
            Ver fluxo atual
          </button>
        </div>

        {/* Clean single-line tabs; wrap cleanly on desktop so all 11 stay visible */}
        <div
          role="tablist"
          aria-label="Análises de estatísticas"
          className="flex items-center gap-1 overflow-x-auto lg:overflow-visible lg:flex-wrap pb-0.5 -mx-1 px-1"
        >
          {STATS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = state.activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  onChangeState((prev) => ({
                    ...prev,
                    activeTab: tab.id,
                    toastMessage: null,
                  }))
                }
                className={`h-8 px-2.5 rounded-[5px] inline-flex items-center gap-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                  active
                    ? 'bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                    : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {state.toastMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[5px] border border-[#1e5641]/25 bg-[#eaf2ee]/70 dark:bg-[#14261f] text-[12.5px] text-[#1e5641] dark:text-[#6fd1a6]"
        >
          <span>{state.toastMessage}</span>
          <button
            type="button"
            onClick={() => onChangeState((prev) => ({ ...prev, toastMessage: null }))}
            className="text-[12px] font-medium hover:underline whitespace-nowrap"
          >
            Dispensar
          </button>
        </div>
      )}

      {state.activeTab === 'visao_geral' && (
        <StatsOverviewTab
          unit={state.overviewUnit}
          period={state.overviewPeriod}
          section={state.overviewSection}
          acquisitionsOpen={state.overviewAcquisitionsOpen}
          onChangeUnit={(overviewUnit) => onChangeState((prev) => ({ ...prev, overviewUnit }))}
          onChangePeriod={(overviewPeriod) =>
            onChangeState((prev) => ({ ...prev, overviewPeriod }))
          }
          onChangeSection={(overviewSection) =>
            onChangeState((prev) => ({ ...prev, overviewSection }))
          }
          onToggleAcquisitions={() =>
            onChangeState((prev) => ({
              ...prev,
              overviewAcquisitionsOpen: !prev.overviewAcquisitionsOpen,
            }))
          }
          onOpenTab={(activeTab) => onChangeState((prev) => ({ ...prev, activeTab }))}
          onOpenDrilldown={openDrilldown}
        />
      )}

      {state.activeTab === 'autoria' && (
        <StatsDiversityTab
          unit={state.diversityUnit}
          period={state.diversityPeriod}
          showTable={state.diversityShowTable}
          denominator={state.diversityDenominator}
          onChangeUnit={(diversityUnit) => onChangeState((prev) => ({ ...prev, diversityUnit }))}
          onChangePeriod={(diversityPeriod) =>
            onChangeState((prev) => ({ ...prev, diversityPeriod }))
          }
          onToggleShowTable={() =>
            onChangeState((prev) => ({ ...prev, diversityShowTable: !prev.diversityShowTable }))
          }
          onChangeDenominator={(diversityDenominator) =>
            onChangeState((prev) => ({ ...prev, diversityDenominator }))
          }
          onOpenDrilldown={openDrilldown}
        />
      )}

      {state.activeTab === 'representacao' && (
        <StatsRepresentationTab
          axis={state.repAxis}
          dimension={state.repDimension}
          revealSpoilers={state.repRevealSpoilers}
          onChangeAxis={(repAxis) => onChangeState((prev) => ({ ...prev, repAxis }))}
          onChangeDimension={(repDimension) => onChangeState((prev) => ({ ...prev, repDimension }))}
          onToggleSpoilers={() =>
            onChangeState((prev) => ({ ...prev, repRevealSpoilers: !prev.repRevealSpoilers }))
          }
          onOpenDrilldown={openDrilldown}
        />
      )}

      {state.activeTab === 'generos' && (
        <StatsGenresTab
          sortBy={state.genresSortBy}
          period={state.genresPeriod}
          selectedGenre={state.selectedGenre}
          onChangeSortBy={(genresSortBy) => onChangeState((prev) => ({ ...prev, genresSortBy }))}
          onChangePeriod={(genresPeriod) => onChangeState((prev) => ({ ...prev, genresPeriod }))}
          onSelectGenre={(selectedGenre) => onChangeState((prev) => ({ ...prev, selectedGenre }))}
          onOpenDrilldown={openDrilldown}
          onOpenLibraryPreview={onOpenLibraryGenre}
        />
      )}

      {state.activeTab === 'tematicas' && (
        <StatsThemesTab
          kindFilter={state.themesKindFilter}
          selectedPair={state.themesSelectedPair}
          onChangeKindFilter={(themesKindFilter) =>
            onChangeState((prev) => ({ ...prev, themesKindFilter }))
          }
          onSelectPair={(themesSelectedPair) =>
            onChangeState((prev) => ({ ...prev, themesSelectedPair }))
          }
          onOpenDrilldown={openDrilldown}
          onOpenInExploreMap={onOpenExploreMap}
        />
      )}

      {state.activeTab === 'tropes' && (
        <StatsTropesTab
          kindFilter={state.tropesKindFilter}
          genreFilter={state.tropesGenreFilter}
          authorFilter={state.tropesAuthorFilter}
          favoritesOnly={state.tropesFavoritesOnly}
          selectedTropeIds={state.tropesSelectedIds}
          onChangeKindFilter={(tropesKindFilter) =>
            onChangeState((prev) => ({ ...prev, tropesKindFilter }))
          }
          onChangeGenreFilter={(tropesGenreFilter) =>
            onChangeState((prev) => ({ ...prev, tropesGenreFilter }))
          }
          onChangeAuthorFilter={(tropesAuthorFilter) =>
            onChangeState((prev) => ({ ...prev, tropesAuthorFilter }))
          }
          onToggleFavoritesOnly={() =>
            onChangeState((prev) => ({
              ...prev,
              tropesFavoritesOnly: !prev.tropesFavoritesOnly,
            }))
          }
          onToggleTropeSelection={(id) =>
            onChangeState((prev) => {
              const exists = prev.tropesSelectedIds.includes(id);
              return {
                ...prev,
                tropesSelectedIds: exists
                  ? prev.tropesSelectedIds.filter((item) => item !== id)
                  : [...prev.tropesSelectedIds.slice(-1), id],
              };
            })
          }
          onOpenDrilldown={openDrilldown}
        />
      )}

      {state.activeTab === 'atmosfera' && (
        <StatsVibeTab
          category={state.vibeCategory}
          genreFilter={state.vibeGenreFilter}
          sortBy={state.vibeSortBy}
          onChangeCategory={(vibeCategory) => onChangeState((prev) => ({ ...prev, vibeCategory }))}
          onChangeGenreFilter={(vibeGenreFilter) =>
            onChangeState((prev) => ({ ...prev, vibeGenreFilter }))
          }
          onChangeSortBy={(vibeSortBy) => onChangeState((prev) => ({ ...prev, vibeSortBy }))}
          onOpenDrilldown={openDrilldown}
        />
      )}

      {state.activeTab === 'leitura' && (
        <StatsReadingTab
          period={state.readingPeriod}
          onChangePeriod={(readingPeriod) => onChangeState((prev) => ({ ...prev, readingPeriod }))}
          onOpenDrilldown={openDrilldown}
        />
      )}

      {state.activeTab === 'series' && (
        <StatsSeriesTab
          expandedSeriesIds={state.expandedSeriesIds}
          onToggleExpand={(id) =>
            onChangeState((prev) => ({
              ...prev,
              expandedSeriesIds: prev.expandedSeriesIds.includes(id)
                ? prev.expandedSeriesIds.filter((item) => item !== id)
                : [...prev.expandedSeriesIds, id],
            }))
          }
          onOpenDrilldown={openDrilldown}
        />
      )}

      {state.activeTab === 'estantes' && (
        <StatsShelvesTab
          selectedBookcaseId={state.selectedBookcaseId}
          relocationApplied={state.relocationApplied}
          onSelectBookcase={(selectedBookcaseId) =>
            onChangeState((prev) => ({ ...prev, selectedBookcaseId }))
          }
          onSimulateMove={(copyId, targetShelfCode) =>
            onChangeState((prev) => ({
              ...prev,
              relocationApplied: { ...prev.relocationApplied, [copyId]: targetShelfCode },
              toastMessage: `Simulação aplicada em memória: exemplar movido para ${targetShelfCode}.`,
            }))
          }
          onResetSimulation={() =>
            onChangeState((prev) => ({
              ...prev,
              relocationApplied: {},
              toastMessage: 'Simulação de realocação desfeita.',
            }))
          }
          onOpenDrilldown={openDrilldown}
        />
      )}

      {state.activeTab === 'cruzamentos' && (
        <StatsPivotTab
          config={state.pivot}
          savedAnalyses={state.savedAnalyses}
          onChangeConfig={(patch) =>
            onChangeState((prev) => ({ ...prev, pivot: { ...prev.pivot, ...patch } }))
          }
          onSaveAnalysis={(name) =>
            onChangeState((prev) => ({
              ...prev,
              savedAnalyses: [
                {
                  id: `sa-${Date.now()}`,
                  name,
                  createdAt: '2026-03-31',
                  unit: prev.pivot.unit,
                  rowDim: prev.pivot.rowDim,
                  colMode: prev.pivot.colMode,
                  metric: prev.pivot.metric,
                  period: prev.pivot.period,
                  format: prev.pivot.format,
                },
                ...prev.savedAnalyses,
              ],
              toastMessage: `Análise “${name}” salva apenas em memória.`,
            }))
          }
          onLoadAnalysis={(sa) =>
            onChangeState((prev) => ({
              ...prev,
              pivot: {
                ...prev.pivot,
                unit: sa.unit,
                rowDim: sa.rowDim,
                colMode: sa.colMode,
                metric: sa.metric,
                period: sa.period,
                format: sa.format,
              },
              toastMessage: `Configuração “${sa.name}” restaurada.`,
            }))
          }
          onOpenExportPreview={(csvText) => {
            setExportCsv(csvText);
            onChangeState((prev) => ({ ...prev, showExportPreview: true }));
          }}
          onOpenDrilldown={openDrilldown}
        />
      )}

      <DrilldownDrawer
        request={state.drilldown}
        onClose={() => onChangeState((prev) => ({ ...prev, drilldown: null }))}
        onOpenInExplore={
          state.activeTab === 'tematicas'
            ? () => {
                onChangeState((prev) => ({ ...prev, drilldown: null }));
                onOpenExploreMap('arco-tema-imortalidade');
              }
            : undefined
        }
      />

      <ExportPreviewModal
        open={state.showExportPreview}
        title="Análise cruzada"
        csvText={exportCsv}
        onClose={() => onChangeState((prev) => ({ ...prev, showExportPreview: false }))}
      />
    </div>
  );
}

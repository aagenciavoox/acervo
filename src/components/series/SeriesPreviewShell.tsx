import { useMemo } from 'react';
import {
  PreviewSeries,
  PreviewUniverse,
  SeriesPreviewState,
  computeSeriesSummary,
  reorderReadingPathSteps,
} from '../../data/seriesPreview';
import { SeriesCatalogTabView } from './SeriesCatalogTabView';
import { SeriesDetailPage } from './SeriesDetailPage';
import { UniverseDetailPage } from './UniverseDetailPage';
import { SeriesUniverseFormPage } from './SeriesUniverseFormPage';
import { ProvisionalBookDialog } from './ProvisionalBookDialog';

interface SeriesPreviewShellProps {
  state: SeriesPreviewState;
  onChangeState: (updater: (prev: SeriesPreviewState) => SeriesPreviewState) => void;
  onOpenLegacySeries: () => void;
}

export function SeriesPreviewShell({
  state,
  onChangeState,
  onOpenLegacySeries,
}: SeriesPreviewShellProps) {
  const worksById = useMemo(
    () => new Map(state.works.map((w) => [w.id, w])),
    [state.works]
  );

  const summaries = useMemo(
    () => state.seriesList.map((s) => computeSeriesSummary(s, worksById)),
    [state.seriesList, worksById]
  );

  const handleNotice = (message: string) => {
    onChangeState((prev) => ({ ...prev, lastActionNotice: message }));
  };

  const handleSaveSeries = (savedSeries: PreviewSeries) => {
    onChangeState((prev) => {
      const exists = prev.seriesList.some((s) => s.id === savedSeries.id);
      const nextSeriesList = exists
        ? prev.seriesList.map((s) => (s.id === savedSeries.id ? savedSeries : s))
        : [savedSeries, ...prev.seriesList];

      // Update universe linkage without duplicating entries
      const nextUniverses = prev.universes.map((u) => {
        const shouldContain = u.id === savedSeries.universeId;
        const alreadyContains = u.seriesIds.includes(savedSeries.id);
        if (shouldContain && !alreadyContains) {
          return { ...u, seriesIds: [...u.seriesIds, savedSeries.id] };
        }
        if (!shouldContain && alreadyContains) {
          return { ...u, seriesIds: u.seriesIds.filter((id) => id !== savedSeries.id) };
        }
        return u;
      });

      const returnTo = prev.route.kind === 'formulario' ? prev.route.returnTo : { kind: 'catalogo' as const };
      if (returnTo.kind === 'ficha_livro') {
        const existingDraft = prev.bookDrafts[returnTo.workId];
        return {
          ...prev,
          seriesList: nextSeriesList,
          universes: nextUniverses,
          route: { kind: 'catalogo' },
          provisional: {
            kind: 'ficha_livro',
            workId: returnTo.workId,
            fromRoute: { kind: 'catalogo' },
            contextLabel: `Série “${savedSeries.name}” registrada em memória sem duplicar a obra.`,
            editingDraft: true,
          },
          bookDrafts: existingDraft
            ? {
                ...prev.bookDrafts,
                [returnTo.workId]: {
                  ...existingDraft,
                  linkedSeriesLabel: savedSeries.name,
                },
              }
            : prev.bookDrafts,
          lastActionNotice: `Série “${savedSeries.name}” aplicada em memória (${prev.works.length} obras distintas mantidas, sem duplicação).`,
        };
      }

      return {
        ...prev,
        seriesList: nextSeriesList,
        universes: nextUniverses,
        route: { kind: 'serie', seriesId: savedSeries.id },
        lastActionNotice: `Série “${savedSeries.name}” ${exists ? 'atualizada' : 'adicionada'} em memória.`,
      };
    });
  };

  const handleSaveUniverse = (savedUniverse: PreviewUniverse) => {
    onChangeState((prev) => {
      const exists = prev.universes.some((u) => u.id === savedUniverse.id);
      const nextUniverses = exists
        ? prev.universes.map((u) => (u.id === savedUniverse.id ? savedUniverse : u))
        : [savedUniverse, ...prev.universes];

      const returnTo = prev.route.kind === 'formulario' ? prev.route.returnTo : { kind: 'catalogo' as const };
      if (returnTo.kind === 'ficha_livro') {
        const existingDraft = prev.bookDrafts[returnTo.workId];
        return {
          ...prev,
          universes: nextUniverses,
          route: { kind: 'catalogo' },
          provisional: {
            kind: 'ficha_livro',
            workId: returnTo.workId,
            fromRoute: { kind: 'catalogo' },
            contextLabel: `Universo “${savedUniverse.name}” registrado em memória.`,
            editingDraft: true,
          },
          bookDrafts: existingDraft
            ? {
                ...prev.bookDrafts,
                [returnTo.workId]: {
                  ...existingDraft,
                  linkedSeriesLabel: savedUniverse.name,
                },
              }
            : prev.bookDrafts,
          lastActionNotice: `Universo “${savedUniverse.name}” aplicado em memória.`,
        };
      }

      return {
        ...prev,
        universes: nextUniverses,
        route: { kind: 'universo', universeId: savedUniverse.id },
        lastActionNotice: `Universo “${savedUniverse.name}” ${exists ? 'atualizado' : 'adicionado'} em memória.`,
      };
    });
  };

  const handleToggleVolumeOwnership = (seriesId: string, volumeId: string) => {
    onChangeState((prev) => ({
      ...prev,
      seriesList: prev.seriesList.map((s) => {
        if (s.id !== seriesId) return s;
        return {
          ...s,
          volumes: s.volumes.map((v) => {
            if (v.id !== volumeId) return v;
            const nextOwned = v.ownership !== 'na_estante';
            return {
              ...v,
              ownership: nextOwned ? 'na_estante' : v.readViaLoan ? 'emprestado_de_terceiro' : 'ausente',
            };
          }),
        };
      }),
    }));
  };

  const handleToggleVolumeRead = (seriesId: string, volumeId: string) => {
    onChangeState((prev) => ({
      ...prev,
      seriesList: prev.seriesList.map((s) => {
        if (s.id !== seriesId) return s;
        return {
          ...s,
          volumes: s.volumes.map((v) => {
            if (v.id !== volumeId) return v;
            const nextRead = v.readingStatus !== 'lido';
            return {
              ...v,
              readingStatus: nextRead ? 'lido' : 'nao_lido',
              readViaLoan: nextRead && v.ownership !== 'na_estante' ? true : false,
            };
          }),
        };
      }),
    }));
  };

  const handleCancelForm = () => {
    onChangeState((prev) => {
      if (prev.route.kind !== 'formulario') return { ...prev, route: { kind: 'catalogo' } };
      const { returnTo } = prev.route;
      if (returnTo.kind === 'ficha_livro') {
        return {
          ...prev,
          route: { kind: 'catalogo' },
          provisional: {
            kind: 'ficha_livro',
            workId: returnTo.workId,
            fromRoute: { kind: 'catalogo' },
            contextLabel: 'Retorno direto à ficha em edição — os campos digitados foram preservados.',
            editingDraft: true,
          },
        };
      }
      return { ...prev, route: returnTo };
    });
  };

  const currentRoute = state.route;
  const activeSeriesSummary =
    currentRoute.kind === 'serie'
      ? summaries.find((s) => s.series.id === currentRoute.seriesId) ?? null
      : null;

  const activeUniverse =
    currentRoute.kind === 'universo'
      ? state.universes.find((u) => u.id === currentRoute.universeId) ?? null
      : null;

  const formOriginWorkTitle =
    state.route.kind === 'formulario' && state.route.returnTo.kind === 'ficha_livro'
      ? state.bookDrafts[state.route.returnTo.workId]?.title ??
        worksById.get(state.route.returnTo.workId)?.title ??
        'Livro em edição'
      : null;

  return (
    <div className="space-y-5 pb-12">
      {/* Subtle consistent Acervo preview header */}
      <div
        className={`flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#e3e6ea] dark:border-[#26303d] ${
          currentRoute.kind === 'catalogo' ? '' : 'sm:items-center'
        }`}
      >
        <div className="min-w-0">
          {currentRoute.kind === 'catalogo' ? (
            <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
              Séries e universos
            </h2>
          ) : null}
          <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
            Prévia em memória · {state.works.length} obras distintas no recorte fictício · separado
            do catálogo real
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenLegacySeries}
          className="self-start sm:self-auto text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
        >
          Ver fluxo atual
        </button>
      </div>

      {/* Inline feedback notice (non-intrusive, dismissible) */}
      {state.lastActionNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[5px] border border-[#1e5641]/25 bg-[#eaf2ee]/70 dark:bg-[#14261f] text-[12.5px] text-[#1e5641] dark:text-[#6fd1a6]"
        >
          <span>{state.lastActionNotice}</span>
          <button
            type="button"
            onClick={() => onChangeState((prev) => ({ ...prev, lastActionNotice: null }))}
            className="text-[12px] font-medium hover:underline whitespace-nowrap"
          >
            Dispensar
          </button>
        </div>
      )}

      {/* Active route */}
      {state.route.kind === 'catalogo' && (
        <SeriesCatalogTabView
          tab={state.catalogTab}
          filter={state.catalogFilter}
          search={state.catalogSearch}
          summaries={summaries}
          universes={state.universes}
          worksById={worksById}
          onChangeTab={(catalogTab) =>
            onChangeState((prev) => ({ ...prev, catalogTab }))
          }
          onChangeFilter={(catalogFilter) =>
            onChangeState((prev) => ({ ...prev, catalogFilter }))
          }
          onChangeSearch={(catalogSearch) =>
            onChangeState((prev) => ({ ...prev, catalogSearch }))
          }
          onOpenSeries={(seriesId) =>
            onChangeState((prev) => ({
              ...prev,
              lastActionNotice: null,
              route: { kind: 'serie', seriesId },
            }))
          }
          onOpenUniverse={(universeId) =>
            onChangeState((prev) => ({
              ...prev,
              lastActionNotice: null,
              route: { kind: 'universo', universeId },
            }))
          }
          onOpenNewSeries={() =>
            onChangeState((prev) => ({
              ...prev,
              lastActionNotice: null,
              route: {
                kind: 'formulario',
                initialEntityType: 'serie',
                returnTo: { kind: 'catalogo' },
              },
            }))
          }
          onOpenNewUniverse={() =>
            onChangeState((prev) => ({
              ...prev,
              lastActionNotice: null,
              route: {
                kind: 'formulario',
                initialEntityType: 'universo',
                returnTo: { kind: 'catalogo' },
              },
            }))
          }
          onOpenSampleBookDraft={() =>
            onChangeState((prev) => ({
              ...prev,
              provisional: {
                kind: 'ficha_livro',
                workId: 'cw-avulso-1',
                fromRoute: prev.route,
                contextLabel:
                  'Simulação de ficha em edição para testar ida e volta ao formulário de série ou universo.',
                editingDraft: true,
              },
            }))
          }
        />
      )}

      {state.route.kind === 'serie' && activeSeriesSummary && (
        <SeriesDetailPage
          summary={activeSeriesSummary}
          universe={
            activeSeriesSummary.series.universeId
              ? state.universes.find((u) => u.id === activeSeriesSummary.series.universeId) ?? null
              : null
          }
          worksById={worksById}
          includeOptionalInDetail={state.includeOptionalInDetail}
          onToggleIncludeOptional={() =>
            onChangeState((prev) => ({
              ...prev,
              includeOptionalInDetail: !prev.includeOptionalInDetail,
            }))
          }
          onBack={() =>
            onChangeState((prev) => ({ ...prev, route: { kind: 'catalogo' } }))
          }
          onOpenUniverse={(universeId) =>
            onChangeState((prev) => ({
              ...prev,
              route: {
                kind: 'universo',
                universeId,
                returnToSeriesId: activeSeriesSummary.series.id,
              },
            }))
          }
          onEditSeries={() =>
            onChangeState((prev) => ({
              ...prev,
              route: {
                kind: 'formulario',
                initialEntityType: 'serie',
                editingSeriesId: activeSeriesSummary.series.id,
                returnTo: { kind: 'serie', seriesId: activeSeriesSummary.series.id },
              },
            }))
          }
          onAddVolume={() =>
            onChangeState((prev) => ({
              ...prev,
              route: {
                kind: 'formulario',
                initialEntityType: 'serie',
                editingSeriesId: activeSeriesSummary.series.id,
                focusVolumeSection: true,
                returnTo: { kind: 'serie', seriesId: activeSeriesSummary.series.id },
              },
            }))
          }
          onOpenBookProvisional={(workId, contextLabel) =>
            onChangeState((prev) => ({
              ...prev,
              provisional: {
                kind: 'ficha_livro',
                workId,
                fromRoute: prev.route,
                contextLabel,
                editingDraft: false,
              },
            }))
          }
          onToggleVolumeOwnership={(volId) =>
            handleToggleVolumeOwnership(activeSeriesSummary.series.id, volId)
          }
          onToggleVolumeRead={(volId) =>
            handleToggleVolumeRead(activeSeriesSummary.series.id, volId)
          }
        />
      )}

      {state.route.kind === 'universo' && activeUniverse && (
        <UniverseDetailPage
          universe={activeUniverse}
          seriesList={state.seriesList}
          worksById={worksById}
          viewMode={state.universeViewMode}
          revealAllSpoilers={state.revealAllSpoilers}
          revealedStepIds={state.revealedStepIds}
          returnLabel={
            state.route.returnToSeriesId
              ? 'Voltar para a série'
              : 'Voltar para Universos'
          }
          onBack={() =>
            onChangeState((prev) => {
              if (prev.route.kind === 'universo' && prev.route.returnToSeriesId) {
                return {
                  ...prev,
                  route: { kind: 'serie', seriesId: prev.route.returnToSeriesId },
                };
              }
              return {
                ...prev,
                catalogTab: 'universos',
                route: { kind: 'catalogo' },
              };
            })
          }
          onChangeViewMode={(universeViewMode) =>
            onChangeState((prev) => ({ ...prev, universeViewMode }))
          }
          onSelectPath={(pathId) =>
            onChangeState((prev) => ({
              ...prev,
              universes: prev.universes.map((u) =>
                u.id === activeUniverse.id ? { ...u, activePathId: pathId } : u
              ),
            }))
          }
          onCreatePath={(name, description) => {
            const newId = `path-${Date.now()}`;
            onChangeState((prev) => {
              const target = prev.universes.find((u) => u.id === activeUniverse.id);
              if (!target) return prev;
              const basePath =
                target.readingPaths.find((p) => p.id === target.activePathId) ??
                target.readingPaths[0];
              const clonedSteps = (basePath?.steps ?? []).map((st, idx) => ({
                ...st,
                id: `st-${newId}-${idx}`,
              }));
              return {
                ...prev,
                universes: prev.universes.map((u) =>
                  u.id === activeUniverse.id
                    ? {
                        ...u,
                        activePathId: newId,
                        readingPaths: [
                          ...u.readingPaths,
                          { id: newId, name, description, steps: clonedSteps },
                        ],
                      }
                    : u
                ),
                lastActionNotice: `Percurso “${name}” criado em memória.`,
              };
            });
          }}
          onReorderSteps={(pathId, fromIndex, toIndex) =>
            onChangeState((prev) => ({
              ...prev,
              universes: prev.universes.map((u) => {
                if (u.id !== activeUniverse.id) return u;
                return {
                  ...u,
                  readingPaths: u.readingPaths.map((p) =>
                    p.id === pathId
                      ? { ...p, steps: reorderReadingPathSteps(p.steps, fromIndex, toIndex) }
                      : p
                  ),
                };
              }),
            }))
          }
          onToggleRevealAllSpoilers={() =>
            onChangeState((prev) => ({
              ...prev,
              revealAllSpoilers: !prev.revealAllSpoilers,
            }))
          }
          onToggleStepSpoiler={(stepId) =>
            onChangeState((prev) => {
              const exists = prev.revealedStepIds.includes(stepId);
              return {
                ...prev,
                revealedStepIds: exists
                  ? prev.revealedStepIds.filter((id) => id !== stepId)
                  : [...prev.revealedStepIds, stepId],
              };
            })
          }
          onOpenSeries={(seriesId) =>
            onChangeState((prev) => ({
              ...prev,
              route: { kind: 'serie', seriesId },
            }))
          }
          onOpenBookProvisional={(workId, contextLabel) =>
            onChangeState((prev) => ({
              ...prev,
              provisional: {
                kind: 'ficha_livro',
                workId,
                fromRoute: prev.route,
                contextLabel,
                activePathId: activeUniverse.activePathId,
                universeViewMode: prev.universeViewMode,
                editingDraft: false,
              },
            }))
          }
          onEditUniverse={() =>
            onChangeState((prev) => ({
              ...prev,
              route: {
                kind: 'formulario',
                initialEntityType: 'universo',
                editingUniverseId: activeUniverse.id,
                returnTo: { kind: 'universo', universeId: activeUniverse.id },
              },
            }))
          }
        />
      )}

      {currentRoute.kind === 'formulario' && (
        <SeriesUniverseFormPage
          initialEntityType={currentRoute.initialEntityType}
          editingSeries={
            currentRoute.editingSeriesId
              ? state.seriesList.find((s) => s.id === currentRoute.editingSeriesId) ?? null
              : null
          }
          editingUniverse={
            currentRoute.editingUniverseId
              ? state.universes.find((u) => u.id === currentRoute.editingUniverseId) ?? null
              : null
          }
          preselectedUniverseId={currentRoute.preselectedUniverseId}
          focusVolumeSection={currentRoute.focusVolumeSection}
          originBookTitle={formOriginWorkTitle}
          allWorks={state.works}
          allSeries={state.seriesList}
          allUniverses={state.universes}
          onCancel={handleCancelForm}
          onSaveSeries={handleSaveSeries}
          onSaveUniverse={handleSaveUniverse}
        />
      )}

      {/* Provisional book return modal preserving exact route, filter & path state */}
      {state.provisional && (
        <ProvisionalBookDialog
          target={state.provisional}
          work={worksById.get(state.provisional.workId)}
          draft={state.bookDrafts[state.provisional.workId]}
          onUpdateDraft={(draft) =>
            onChangeState((prev) => ({
              ...prev,
              bookDrafts: {
                ...prev.bookDrafts,
                [draft.workId]: draft,
              },
            }))
          }
          onClose={() => {
            onChangeState((prev) => ({ ...prev, provisional: null }));
            handleNotice('Retorno ao ponto anterior concluído sem perda de filtros ou percurso.');
          }}
          onOpenSeriesFormFromDraft={(workId) =>
            onChangeState((prev) => ({
              ...prev,
              provisional: null,
              route: {
                kind: 'formulario',
                initialEntityType: 'serie',
                returnTo: { kind: 'ficha_livro', workId },
              },
            }))
          }
        />
      )}
    </div>
  );
}

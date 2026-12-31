import { useMemo } from 'react';
import {
  Compass,
  Filter,
  Link2,
  Share2,
  Tags,
} from 'lucide-react';
import {
  ExplorePreviewState,
  ExplorePreviewTab,
  PREVIEW_WORKS,
  PreviewPersonalConnection,
  PreviewReference,
  computeLibraryVsReferencesCounts,
  getAllReferences,
  getAllTerms,
} from '../../data/explorePreview';
import { ExploreMapTab } from './ExploreMapTab';
import { ExploreTagsTab } from './ExploreTagsTab';
import { ExploreFiltersTab } from './ExploreFiltersTab';
import { ExploreDiscoveriesTab } from './ExploreDiscoveriesTab';
import { ExplorePersonalConnectionsTab } from './ExplorePersonalConnectionsTab';
import { ExploreProvisionalPanel } from './ExploreProvisionalPanel';

interface ExplorePreviewShellProps {
  state: ExplorePreviewState;
  onChangeState: (updater: (prev: ExplorePreviewState) => ExplorePreviewState) => void;
  onOpenLegacyExplore: (tab?: 'conexoes' | 'caminhos' | 'arco') => void;
}

const PREVIEW_TABS: Array<{
  id: ExplorePreviewTab;
  label: string;
  icon: typeof Share2;
}> = [
  { id: 'mapa', label: 'Mapa', icon: Share2 },
  { id: 'tags', label: 'Tags', icon: Tags },
  { id: 'filtros', label: 'Combinar filtros', icon: Filter },
  { id: 'descobertas', label: 'Descobertas', icon: Compass },
  { id: 'conexoes_pessoais', label: 'Conexões pessoais', icon: Link2 },
];

export function ExplorePreviewShell({
  state,
  onChangeState,
  onOpenLegacyExplore,
}: ExplorePreviewShellProps) {
  const terms = useMemo(() => getAllTerms(state), [state]);
  const references = useMemo(
    () => getAllReferences(state.customReferences),
    [state.customReferences]
  );
  const counts = useMemo(
    () => computeLibraryVsReferencesCounts(PREVIEW_WORKS, references),
    [references]
  );

  const handleOpenWorkProvisional = (workId: string, description: string) => {
    onChangeState((prev) => ({
      ...prev,
      provisional: {
        kind: 'obra',
        workId,
        from: prev.activeTab,
        description,
      },
    }));
  };

  const handleOpenLibraryForTerm = (term: { id: string; label: string }, workIds: string[]) => {
    onChangeState((prev) => ({
      ...prev,
      provisional: {
        kind: 'biblioteca_termo',
        termId: term.id,
        label: term.label,
        workIds,
        from: prev.activeTab,
      },
    }));
  };

  const handleViewTermInMap = (termId: string) => {
    onChangeState((prev) => ({
      ...prev,
      activeTab: 'mapa',
      map: {
        ...prev.map,
        focusNodeId: termId,
        selectedNodeId: termId,
        selectedEdgeId: null,
        viewMode: 'local',
        depth: 1,
        showListAlternative: false,
      },
    }));
  };

  const handleCreatePersonalConnectionFromMap = (seedTermId?: string) => {
    onChangeState((prev) => ({
      ...prev,
      activeTab: 'conexoes_pessoais',
      editingConnectionId: null,
      draftConnectionSeedTermId: seedTermId ?? null,
    }));
  };

  const handleEditPersonalConnectionFromMap = (connectionId: string) => {
    onChangeState((prev) => ({
      ...prev,
      activeTab: 'conexoes_pessoais',
      editingConnectionId: connectionId,
      draftConnectionSeedTermId: null,
    }));
  };

  const handleViewConnectionOnMap = (conn: PreviewPersonalConnection) => {
    const anchor = conn.referenceIds[0] ?? conn.termIds?.[0] ?? 'arco-tema-imortalidade';
    onChangeState((prev) => ({
      ...prev,
      activeTab: 'mapa',
      map: {
        ...prev.map,
        viewMode: 'global',
        selectedNodeId: anchor,
        selectedEdgeId: null,
        focusNodeId: anchor,
        showListAlternative: false,
      },
    }));
  };

  const handleSaveConnection = (connection: PreviewPersonalConnection) => {
    onChangeState((prev) => {
      const exists = prev.personalConnections.some((c) => c.id === connection.id);
      const next = exists
        ? prev.personalConnections.map((c) => (c.id === connection.id ? connection : c))
        : [connection, ...prev.personalConnections];
      return {
        ...prev,
        personalConnections: next,
      };
    });
  };

  const handleDeleteConnection = (connectionId: string) => {
    onChangeState((prev) => ({
      ...prev,
      personalConnections: prev.personalConnections.filter((c) => c.id !== connectionId),
      map: {
        ...prev.map,
        selectedEdgeId:
          prev.map.selectedEdgeId?.includes(connectionId) ? null : prev.map.selectedEdgeId,
      },
    }));
  };

  const handleAddCustomReference = (ref: PreviewReference) => {
    onChangeState((prev) => ({
      ...prev,
      customReferences: [...prev.customReferences, ref],
    }));
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3.5 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
              Explorar
            </h2>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
              Prévia em memória · {counts.distinctBooks} obras distintas ·{' '}
              {counts.externalReferences} referências externas · dados fictícios separados do acervo
              real
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenLegacyExplore('arco')}
            className="self-start sm:self-auto text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline whitespace-nowrap"
          >
            Ver fluxo atual (ARCO)
          </button>
        </div>

        {/* 5 top tabs visible */}
        <div
          role="tablist"
          aria-label="Áreas de exploração"
          className="flex items-center gap-1 overflow-x-auto pb-0.5 -mx-1 px-1"
        >
          {PREVIEW_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = state.activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeState((prev) => ({ ...prev, activeTab: tab.id }))}
                className={`h-9 px-3 rounded-[5px] inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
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

      {/* Active tab */}
      {state.activeTab === 'mapa' && (
        <ExploreMapTab
          map={state.map}
          terms={terms}
          references={references}
          personalConnections={state.personalConnections}
          onUpdateMap={(updater) =>
            onChangeState((prev) => ({ ...prev, map: updater(prev.map) }))
          }
          onOpenLibraryForTerm={handleOpenLibraryForTerm}
          onCreatePersonalConnection={handleCreatePersonalConnectionFromMap}
          onOpenWorkProvisional={handleOpenWorkProvisional}
          onEditPersonalConnection={handleEditPersonalConnectionFromMap}
        />
      )}

      {state.activeTab === 'tags' && (
        <ExploreTagsTab
          terms={terms}
          personalConnections={state.personalConnections}
          search={state.tagsSearch}
          viewMode={state.tagsViewMode}
          originFilter={state.tagsOriginFilter}
          selectedTagId={state.selectedTagId}
          onChangeSearch={(tagsSearch) => onChangeState((prev) => ({ ...prev, tagsSearch }))}
          onChangeViewMode={(tagsViewMode) => onChangeState((prev) => ({ ...prev, tagsViewMode }))}
          onChangeOriginFilter={(tagsOriginFilter) =>
            onChangeState((prev) => ({ ...prev, tagsOriginFilter }))
          }
          onSelectTag={(selectedTagId) => onChangeState((prev) => ({ ...prev, selectedTagId }))}
          onUpdatePersonalTag={(tagId, patch) =>
            onChangeState((prev) => ({
              ...prev,
              personalTags: prev.personalTags.map((t) =>
                t.id === tagId && !t.isReadOnly ? { ...t, ...patch } : t
              ),
            }))
          }
          onViewInMap={handleViewTermInMap}
          onConsultBooks={handleOpenLibraryForTerm}
          onOpenArcoManager={(termId) =>
            onChangeState((prev) => ({
              ...prev,
              provisional: {
                kind: 'gerenciador_arco',
                termId,
                from: 'tags',
              },
            }))
          }
        />
      )}

      {state.activeTab === 'filtros' && (
        <ExploreFiltersTab
          query={state.filterQuery}
          options={state.filterOptions}
          savedViews={state.savedViews}
          terms={terms}
          onChangeQuery={(filterQuery) => onChangeState((prev) => ({ ...prev, filterQuery }))}
          onChangeOptions={(filterOptions) => onChangeState((prev) => ({ ...prev, filterOptions }))}
          onSaveView={(name, resultCount) =>
            onChangeState((prev) => ({
              ...prev,
              savedViews: [
                {
                  id: `sv-${Date.now()}`,
                  name,
                  createdAt: new Date().toISOString().slice(0, 10),
                  query: structuredClone(prev.filterQuery),
                  options: { ...prev.filterOptions },
                  resultCount,
                },
                ...prev.savedViews,
              ],
            }))
          }
          onLoadSavedView={(view) =>
            onChangeState((prev) => ({
              ...prev,
              filterQuery: structuredClone(view.query),
              filterOptions: { ...view.options },
            }))
          }
          onDeleteSavedView={(viewId) =>
            onChangeState((prev) => ({
              ...prev,
              savedViews: prev.savedViews.filter((v) => v.id !== viewId),
            }))
          }
          onOpenWorkProvisional={handleOpenWorkProvisional}
        />
      )}

      {state.activeTab === 'descobertas' && (
        <ExploreDiscoveriesTab
          terms={terms}
          disabledCriteriaById={state.disabledDiscoveryCriteria}
          selectedDiscoveryId={state.selectedDiscoveryId}
          compareWorkAId={state.compareWorkAId}
          compareWorkBId={state.compareWorkBId}
          onSelectDiscovery={(selectedDiscoveryId) =>
            onChangeState((prev) => ({ ...prev, selectedDiscoveryId }))
          }
          onToggleCriterion={(discId, critId) =>
            onChangeState((prev) => {
              const curr = prev.disabledDiscoveryCriteria[discId] ?? [];
              const next = curr.includes(critId)
                ? curr.filter((id) => id !== critId)
                : [...curr, critId];
              return {
                ...prev,
                disabledDiscoveryCriteria: {
                  ...prev.disabledDiscoveryCriteria,
                  [discId]: next,
                },
              };
            })
          }
          onRestoreCriteria={(discId) =>
            onChangeState((prev) => ({
              ...prev,
              disabledDiscoveryCriteria: {
                ...prev.disabledDiscoveryCriteria,
                [discId]: [],
              },
            }))
          }
          onChangeCompareWorks={(compareWorkAId, compareWorkBId) =>
            onChangeState((prev) => ({ ...prev, compareWorkAId, compareWorkBId }))
          }
          onOpenWorkProvisional={handleOpenWorkProvisional}
        />
      )}

      {state.activeTab === 'conexoes_pessoais' && (
        <ExplorePersonalConnectionsTab
          connections={state.personalConnections}
          references={references}
          terms={terms}
          hideSpoilers={state.map.hideSpoilers}
          editingConnectionId={state.editingConnectionId}
          draftSeedTermId={state.draftConnectionSeedTermId}
          onClearEditingSeed={() =>
            onChangeState((prev) => ({
              ...prev,
              editingConnectionId: null,
              draftConnectionSeedTermId: null,
            }))
          }
          onSaveConnection={handleSaveConnection}
          onDeleteConnection={handleDeleteConnection}
          onAddCustomReference={handleAddCustomReference}
          onViewConnectionOnMap={handleViewConnectionOnMap}
        />
      )}

      {/* Provisional return dialog preserving exact map/filter state */}
      {state.provisional && (
        <ExploreProvisionalPanel
          target={state.provisional}
          terms={terms}
          showSensitiveAuthorData={state.map.showSensitiveAuthorData}
          onClose={() => onChangeState((prev) => ({ ...prev, provisional: null }))}
          onOpenLegacyArco={() => {
            onChangeState((prev) => ({ ...prev, provisional: null }));
            onOpenLegacyExplore('arco');
          }}
          onSelectWorkInProvisional={(workId) =>
            onChangeState((prev) => ({
              ...prev,
              provisional: {
                kind: 'obra',
                workId,
                from: prev.activeTab,
                description: 'Obra aberta a partir da lista provisória da Biblioteca.',
              },
            }))
          }
        />
      )}
    </div>
  );
}

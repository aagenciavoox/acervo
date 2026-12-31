import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Database,
  GitBranch,
  Palette,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import {
  ArcoTermRecord,
  SETTINGS_SUBSECTIONS,
  SettingsArcoPreviewState,
  SettingsSubsectionId,
} from '../../data/settingsArcoPreview';
import { PreferencesAppearanceSection } from './PreferencesAppearanceSection';
import { PersonalTagsSection } from './PersonalTagsSection';
import { ArcoManagerSection } from './ArcoManagerSection';
import { DataMaintenanceSection } from './DataMaintenanceSection';

interface SettingsPreviewShellProps {
  state: SettingsArcoPreviewState;
  onChangeState: (
    updater: (prev: SettingsArcoPreviewState) => SettingsArcoPreviewState
  ) => void;
  onOpenLegacySettings: () => void;
}

const SUBSECTION_ICONS: Record<SettingsSubsectionId, typeof SlidersHorizontal> = {
  preferencias: SlidersHorizontal,
  aparencia: Palette,
  tags: Tag,
  arco: GitBranch,
  dados: Database,
};

export function SettingsPreviewShell({
  state,
  onChangeState,
  onOpenLegacySettings,
}: SettingsPreviewShellProps) {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  // On mobile, allow showing the index list first or one subsection at a time.
  const [mobileShowingDetail, setMobileShowingDetail] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const selectSubsection = (id: SettingsSubsectionId) => {
    onChangeState((prev) => ({
      ...prev,
      activeSubsection: id,
    }));
    if (!isDesktop) {
      setMobileShowingDetail(true);
    }
  };

  const handleInspectArcoTermFromTags = (term: ArcoTermRecord) => {
    onChangeState((prev) => ({
      ...prev,
      activeSubsection: 'arco',
      arcoFilters: {
        ...prev.arcoFilters,
        dimension: term.dimension,
        subView: 'tabela',
        selectedTermId: term.id,
        query: '',
        status: 'todas',
        expandedIds: term.parentId
          ? Array.from(new Set([...prev.arcoFilters.expandedIds, term.parentId]))
          : prev.arcoFilters.expandedIds,
      },
    }));
    if (!isDesktop) {
      setMobileShowingDetail(true);
    }
  };

  const handleSaveArcoTerm = (
    term: ArcoTermRecord,
    isNew: boolean,
    fromSuggestionId?: string
  ) => {
    onChangeState((prev) => {
      const nextTerms = isNew
        ? [...prev.arcoTerms, term]
        : prev.arcoTerms.map((t) => (t.id === term.id ? term : t));
      const nextSuggestions = fromSuggestionId
        ? prev.suggestions.map((s) =>
            s.id === fromSuggestionId
              ? {
                  ...s,
                  status: 'rascunho_criado' as const,
                  createdDraftTermId: term.id,
                }
              : s
          )
        : prev.suggestions;
      const previousTerm = isNew ? null : prev.arcoTerms.find((t) => t.id === term.id) ?? null;
      const diffs = previousTerm
        ? [
            ...(previousTerm.name !== term.name
              ? [{ field: 'nome' as const, label: 'Nome', before: previousTerm.name, after: term.name }]
              : []),
            ...(previousTerm.code !== term.code
              ? [{ field: 'codigo' as const, label: 'Código textual', before: previousTerm.code, after: term.code }]
              : []),
            ...(previousTerm.inclusionCriteria !== term.inclusionCriteria
              ? [
                  {
                    field: 'definicao' as const,
                    label: 'Critérios de inclusão',
                    before: previousTerm.inclusionCriteria || '—',
                    after: term.inclusionCriteria || '—',
                  },
                ]
              : []),
            ...(previousTerm.parentId !== term.parentId
              ? [
                  {
                    field: 'relacoes' as const,
                    label: 'Categoria superior',
                    before:
                      prev.arcoTerms.find((t) => t.id === previousTerm.parentId)?.code ?? 'Raiz',
                    after: prev.arcoTerms.find((t) => t.id === term.parentId)?.code ?? 'Raiz',
                  },
                ]
              : []),
            ...(previousTerm.status !== term.status
              ? [
                  {
                    field: 'situacao' as const,
                    label: 'Situação',
                    before: previousTerm.status,
                    after: term.status,
                  },
                ]
              : []),
          ]
        : [];
      const nextHistory =
        diffs.length > 0 && previousTerm
          ? [
              {
                id: `vh-live-${Date.now()}`,
                termId: term.id,
                termCode: term.code,
                termName: term.name,
                dimension: term.dimension,
                versionFrom: previousTerm.version,
                versionTo: term.version,
                date: term.updatedAt,
                summary: 'Edição realizada nesta prévia em memória (relações preservadas).',
                affectedUses: term.usageCount,
                diffs,
              },
              ...prev.versionHistory,
            ]
          : prev.versionHistory;

      return {
        ...prev,
        arcoTerms: nextTerms,
        suggestions: nextSuggestions,
        versionHistory: nextHistory,
      };
    });
  };

  const activeMeta =
    SETTINGS_SUBSECTIONS.find((s) => s.id === state.activeSubsection) ?? SETTINGS_SUBSECTIONS[0];

  const pendingSuggestionsCount = state.suggestions.filter(
    (s) => s.status === 'pendente' || s.status === 'em_revisao'
  ).length;

  const renderActiveSection = () => {
    switch (state.activeSubsection) {
      case 'preferencias':
      case 'aparencia':
        return (
          <PreferencesAppearanceSection
            mode={state.activeSubsection}
            savedPreferences={state.preferences}
            onSave={(next) =>
              onChangeState((prev) => ({
                ...prev,
                preferences: next,
              }))
            }
          />
        );
      case 'tags':
        return (
          <PersonalTagsSection
            tags={state.tags}
            arcoTerms={state.arcoTerms}
            search={state.tagSearch}
            scopeFilter={state.tagScopeFilter}
            categoryFilter={state.tagCategoryFilter}
            onChangeSearch={(tagSearch) =>
              onChangeState((prev) => ({ ...prev, tagSearch }))
            }
            onChangeScopeFilter={(tagScopeFilter) =>
              onChangeState((prev) => ({ ...prev, tagScopeFilter }))
            }
            onChangeCategoryFilter={(tagCategoryFilter) =>
              onChangeState((prev) => ({ ...prev, tagCategoryFilter }))
            }
            onChangeTags={(tags) => onChangeState((prev) => ({ ...prev, tags }))}
            onInspectArcoTerm={handleInspectArcoTermFromTags}
          />
        );
      case 'arco':
        return (
          <ArcoManagerSection
            terms={state.arcoTerms}
            filters={state.arcoFilters}
            suggestions={state.suggestions}
            versionHistory={state.versionHistory}
            originBookDraft={state.originBookDraft}
            onChangeFilters={(arcoFilters) =>
              onChangeState((prev) => ({ ...prev, arcoFilters }))
            }
            onSaveTerm={handleSaveArcoTerm}
            onUpdateOriginBookDraft={(originBookDraft) =>
              onChangeState((prev) => ({ ...prev, originBookDraft }))
            }
            onAddSuggestion={(suggestion) =>
              onChangeState((prev) => ({
                ...prev,
                suggestions: [suggestion, ...prev.suggestions],
              }))
            }
            onLinkSuggestion={(suggestionId, termId) =>
              onChangeState((prev) => ({
                ...prev,
                suggestions: prev.suggestions.map((s) =>
                  s.id === suggestionId
                    ? { ...s, status: 'vinculada' as const, linkedTermId: termId }
                    : s
                ),
              }))
            }
            onKeepSuggestionInReview={(suggestionId) =>
              onChangeState((prev) => ({
                ...prev,
                suggestions: prev.suggestions.map((s) =>
                  s.id === suggestionId ? { ...s, status: 'em_revisao' as const } : s
                ),
              }))
            }
          />
        );
      case 'dados':
        return (
          <DataMaintenanceSection
            sampleImportItems={state.importSampleItems}
            onOpenLegacySettings={onOpenLegacySettings}
          />
        );
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div>
          <h2 className="font-display text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
            Configurações
          </h2>
          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] mt-1">
            Prévia navegável em memória · exemplos separados do catálogo real · ARCO em desenvolvimento
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenLegacySettings}
          className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline self-start sm:self-auto whitespace-nowrap"
        >
          Abrir funções atuais preservadas
        </button>
      </header>

      {/* Mobile: either index OR single subsection */}
      {!isDesktop ? (
        !mobileShowingDetail ? (
          <nav
            aria-label="Índice de Configurações"
            className="border-y border-[#e3e6ea] dark:border-[#26303d] divide-y divide-[#eef0f3] dark:divide-[#222b36]"
          >
            {SETTINGS_SUBSECTIONS.map((sub) => {
              const Icon = SUBSECTION_ICONS[sub.id];
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => selectSubsection(sub.id)}
                  className="w-full py-4 px-1 flex items-center justify-between gap-3 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1a222c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className="w-4 h-4 mt-0.5 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-[14.5px] text-[#121820] dark:text-[#e8edf3] flex items-center gap-2">
                        <span>{sub.label}</span>
                        {sub.id === 'arco' && pendingSuggestionsCount > 0 && (
                          <span className="font-mono-num text-[11.5px] text-[#8c5e28] dark:text-[#e6b376]">
                            {pendingSuggestionsCount}
                          </span>
                        )}
                      </div>
                      <div className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                        {sub.description}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8a94a3] shrink-0" />
                </button>
              );
            })}
          </nav>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setMobileShowingDetail(false)}
              className="h-9 px-2.5 -ml-2.5 rounded-[5px] inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/25"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao índice ({activeMeta.label})
            </button>
            <div className="min-w-0">{renderActiveSection()}</div>
          </div>
        )
      ) : (
        /* Desktop: discrete internal menu + content on the right */
        <div className="grid grid-cols-[216px_minmax(0,1fr)] gap-8 items-start">
          <nav
            aria-label="Índice interno de Configurações"
            className="sticky top-20 space-y-1 pr-2 border-r border-[#e3e6ea] dark:border-[#26303d]"
          >
            {SETTINGS_SUBSECTIONS.map((sub) => {
              const Icon = SUBSECTION_ICONS[sub.id];
              const active = state.activeSubsection === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => selectSubsection(sub.id)}
                  className={`w-full h-9 px-2.5 rounded-[5px] flex items-center justify-between gap-2 text-left text-[13px] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                    active
                      ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] font-semibold'
                      : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] hover:text-[#121820] dark:hover:text-[#e8edf3] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2 : 1.75} />
                    <span className="truncate">{sub.label}</span>
                  </span>
                  {sub.id === 'arco' && pendingSuggestionsCount > 0 && (
                    <span className="font-mono-num text-[11px] text-[#8c5e28] dark:text-[#e6b376] shrink-0">
                      {pendingSuggestionsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="min-w-0">{renderActiveSection()}</div>
        </div>
      )}
    </div>
  );
}

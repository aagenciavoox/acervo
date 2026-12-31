import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  GitBranch,
  History,
  Inbox,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Table2,
  X,
} from 'lucide-react';
import {
  ARCO_DIMENSIONS,
  ARCO_DOMAIN_LABELS,
  ARCO_STATUS_LABELS,
  ARCO_STATUS_ORDER,
  ArcoDimensionCode,
  ArcoDimensionDomain,
  ArcoManagerFilters,
  ArcoSuggestionRecord,
  ArcoSubView,
  ArcoTermRecord,
  ArcoTermStatus,
  ArcoVersionHistoryEntry,
  OriginBookDraft,
  buildArcoTreeRows,
  buildHierarchyPath,
  filterArcoTerms,
  getDimensionMeta,
} from '../../data/settingsArcoPreview';
import { ArcoSuggestionsVersionsPanel } from './ArcoSuggestionsVersionsPanel';
import { ArcoTermEditorInitial, ArcoTermEditorModal } from './ArcoTermEditorModal';

interface ArcoManagerSectionProps {
  terms: ArcoTermRecord[];
  filters: ArcoManagerFilters;
  suggestions: ArcoSuggestionRecord[];
  versionHistory: ArcoVersionHistoryEntry[];
  originBookDraft: OriginBookDraft;
  onChangeFilters: (next: ArcoManagerFilters) => void;
  onSaveTerm: (term: ArcoTermRecord, isNew: boolean, fromSuggestionId?: string) => void;
  onUpdateOriginBookDraft: (next: OriginBookDraft) => void;
  onAddSuggestion: (suggestion: ArcoSuggestionRecord) => void;
  onLinkSuggestion: (suggestionId: string, termId: string) => void;
  onKeepSuggestionInReview: (suggestionId: string) => void;
}

const DOMAIN_ORDER: ArcoDimensionDomain[] = ['obra', 'autoria', 'edicao'];

function getStatusTextTone(status: ArcoTermStatus): string {
  switch (status) {
    case 'validado':
      return 'text-[#1e5641] dark:text-[#6fd1a6]';
    case 'em_revisao':
      return 'text-[#2e5e7a] dark:text-[#82bddc]';
    case 'em_teste':
      return 'text-[#8c5e28] dark:text-[#e6b376]';
    case 'descontinuado':
      return 'text-[#8b2635] dark:text-[#f09ca7]';
    default:
      return 'text-[#5b6574] dark:text-[#98a4b3]';
  }
}

export function ArcoManagerSection({
  terms,
  filters,
  suggestions,
  versionHistory,
  originBookDraft,
  onChangeFilters,
  onSaveTerm,
  onUpdateOriginBookDraft,
  onAddSuggestion,
  onLinkSuggestion,
  onKeepSuggestionInReview,
}: ArcoManagerSectionProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorInitial, setEditorInitial] = useState<ArcoTermEditorInitial | null>(null);

  const activeDim = getDimensionMeta(filters.dimension);

  const filteredTableTerms = useMemo(
    () =>
      filterArcoTerms(terms, filters.dimension, filters.query, filters.status).sort((a, b) =>
        a.code.localeCompare(b.code, 'pt-BR', { numeric: true })
      ),
    [terms, filters.dimension, filters.query, filters.status]
  );

  const treeRows = useMemo(
    () =>
      buildArcoTreeRows(
        terms,
        filters.dimension,
        filters.query,
        filters.status,
        filters.expandedIds
      ),
    [terms, filters.dimension, filters.query, filters.status, filters.expandedIds]
  );

  const selectedTerm = useMemo(
    () =>
      filters.selectedTermId
        ? terms.find((t) => t.id === filters.selectedTermId) ?? null
        : null,
    [terms, filters.selectedTermId]
  );

  const pendingSuggestionsCount = suggestions.filter(
    (s) => s.status === 'pendente' || s.status === 'em_revisao'
  ).length;

  const patchFilters = (partial: Partial<ArcoManagerFilters>) => {
    onChangeFilters({ ...filters, ...partial });
  };

  const toggleExpandNode = (id: string) => {
    const exists = filters.expandedIds.includes(id);
    patchFilters({
      expandedIds: exists
        ? filters.expandedIds.filter((item) => item !== id)
        : [...filters.expandedIds, id],
    });
  };

  const openNewTerm = () => {
    setEditorInitial({
      mode: 'create',
      defaultDimension: filters.dimension,
      defaultParentId:
        selectedTerm && selectedTerm.dimension === filters.dimension
          ? selectedTerm.id
          : null,
    });
    setEditorOpen(true);
  };

  const openEditTerm = (term: ArcoTermRecord) => {
    setEditorInitial({
      mode: 'edit',
      term,
    });
    setEditorOpen(true);
  };

  const openDraftFromSuggestion = (suggestion: ArcoSuggestionRecord) => {
    const parentMatch = suggestion.suggestedParentCode
      ? terms.find(
          (t) =>
            t.dimension === suggestion.dimension &&
            t.code.toLowerCase() === suggestion.suggestedParentCode!.toLowerCase()
        )
      : undefined;
    setEditorInitial({
      mode: 'create',
      defaultDimension: suggestion.dimension,
      defaultParentId: parentMatch?.id ?? null,
      defaultName: suggestion.proposedName,
      defaultContext: suggestion.context,
      defaultStatus: 'rascunho',
      fromSuggestionId: suggestion.id,
    });
    setEditorOpen(true);
  };

  const handleInspectTerm = (term: ArcoTermRecord) => {
    onChangeFilters({
      ...filters,
      dimension: term.dimension,
      subView: filters.subView === 'sugestoes' || filters.subView === 'versoes' ? 'tabela' : filters.subView,
      selectedTermId: term.id,
      expandedIds: term.parentId
        ? Array.from(new Set([...filters.expandedIds, term.parentId]))
        : filters.expandedIds,
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div>
          <h3 className="font-display text-[22px] font-semibold tracking-[-0.015em] text-[#121820] dark:text-[#e8edf3]">
            Gerenciador do ARCO
          </h3>
          <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 max-w-2xl">
            Autoria, Representação e Classificação de Obras. Termos e códigos desta prévia são exemplos provisórios em desenvolvimento.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewTerm}
          className="h-10 sm:h-9 px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo termo
        </button>
      </div>

      {/* Sub-navigation tabs: Tabela / Árvore / Sugestões / Versões */}
      <div
        role="tablist"
        aria-label="Visualizações do Gerenciador do ARCO"
        className="flex items-center gap-5 border-b border-[#e3e6ea] dark:border-[#26303d] overflow-x-auto"
      >
        {([
          { id: 'tabela', label: 'Tabela', icon: Table2 },
          { id: 'arvore', label: 'Árvore', icon: GitBranch },
          {
            id: 'sugestoes',
            label: pendingSuggestionsCount > 0 ? `Sugestões (${pendingSuggestionsCount})` : 'Sugestões',
            icon: Inbox,
          },
          { id: 'versoes', label: 'Versões', icon: History },
        ] as Array<{ id: ArcoSubView; label: string; icon: typeof Table2 }>).map((tab) => {
          const Icon = tab.icon;
          const active = filters.subView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => patchFilters({ subView: tab.id })}
              className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                active
                  ? 'border-[#1e5641] dark:border-[#6fd1a6] text-[#1e5641] dark:text-[#6fd1a6]'
                  : 'border-transparent text-[#6e7887] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {filters.subView === 'sugestoes' || filters.subView === 'versoes' ? (
        <ArcoSuggestionsVersionsPanel
          mode={filters.subView}
          terms={terms}
          suggestions={suggestions}
          versionHistory={versionHistory}
          originBookDraft={originBookDraft}
          onUpdateOriginBookDraft={onUpdateOriginBookDraft}
          onAddSuggestionFromBook={onAddSuggestion}
          onCreateDraftFromSuggestion={openDraftFromSuggestion}
          onLinkSuggestionToTerm={onLinkSuggestion}
          onKeepSuggestionInReview={onKeepSuggestionInReview}
          onInspectTerm={handleInspectTerm}
        />
      ) : (
        <div className="space-y-4">
          {/* Grouped Dimension Selector + Search + Status Filter */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
            <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-[292px_1fr] gap-2.5">
              <select
                aria-label="Selecionar dimensão do ARCO"
                value={filters.dimension}
                onChange={(e) => {
                  const nextDim = e.target.value as ArcoDimensionCode;
                  const firstInDim = terms.find((t) => t.dimension === nextDim);
                  patchFilters({
                    dimension: nextDim,
                    selectedTermId: firstInDim?.id ?? null,
                    expandedIds: firstInDim ? [firstInDim.id] : [],
                  });
                }}
                className="h-10 sm:h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                {DOMAIN_ORDER.map((domain) => (
                  <optgroup key={domain} label={ARCO_DOMAIN_LABELS[domain]}>
                    {ARCO_DIMENSIONS.filter((d) => d.domain === domain).map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code} — {d.name}
                        {d.experimental ? ' (experimental)' : ''}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>

              <div className="relative">
                <Search className="w-4 h-4 text-[#6e7887] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={filters.query}
                  onChange={(e) => patchFilters({ query: e.target.value })}
                  placeholder="Buscar por código (ex.: R1), nome ou sinônimo..."
                  aria-label="Buscar termo do ARCO por código, nome ou sinônimo"
                  className="w-full h-10 sm:h-9 pl-9 pr-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                />
              </div>
            </div>

            <select
              aria-label="Filtrar por situação"
              value={filters.status}
              onChange={(e) =>
                patchFilters({ status: e.target.value as ArcoTermStatus | 'todas' })
              }
              className="h-10 sm:h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] lg:w-44 shrink-0"
            >
              <option value="todas">Todas as situações</option>
              {ARCO_STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {ARCO_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          {/* Active Dimension Context Line */}
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
            <span>
              <strong className="text-[#121820] dark:text-[#e8edf3]">
                {activeDim.code} — {activeDim.name}
              </strong>{' '}
              · {ARCO_DOMAIN_LABELS[activeDim.domain]}
              {activeDim.experimental ? (
                <span className="text-[#8c5e28] dark:text-[#e6b376] font-medium">
                  {' '}· experimental
                </span>
              ) : null}
            </span>
            <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              {filteredTableTerms.length} termo(s) · exemplos provisórios
            </span>
          </div>

          {/* Authorship vocabulary-only notice (no people exposed) */}
          {activeDim.vocabularyOnly && (
            <div className="px-3.5 py-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-[#f7f8f9] dark:bg-[#11161d] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 mt-0.5 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
              <span>
                Dimensão de <strong>perfil de autoria</strong>: nesta demonstração você gerencia somente o vocabulário controlado. Nenhuma pessoa ou ficha individual é exposta aqui.
              </span>
            </div>
          )}

          {/* Main grid: Table/Tree + Side Definition Panel */}
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_310px] gap-5 items-start">
            <div className="min-w-0">
              {filters.subView === 'tabela' ? (
                filteredTableTerms.length === 0 ? (
                  <div className="py-10 text-center border-y border-[#e3e6ea] dark:border-[#26303d] space-y-2">
                    <p className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
                      Nenhum termo encontrado para os filtros atuais.
                    </p>
                    <button
                      type="button"
                      onClick={() => patchFilters({ query: '', status: 'todas' })}
                      className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                    >
                      Limpar busca e situação
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto border-y border-[#e3e6ea] dark:border-[#26303d]">
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                          <th className="py-2.5 pr-3">Termo</th>
                          <th className="py-2.5 px-2 hidden sm:table-cell">Categoria superior</th>
                          <th className="py-2.5 px-2 text-right">Usos</th>
                          <th className="py-2.5 px-2 text-right hidden md:table-cell">Versão</th>
                          <th className="py-2.5 pl-2 text-right">Situação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                        {filteredTableTerms.map((term) => {
                          const isSelected = term.id === filters.selectedTermId;
                          const parent = term.parentId
                            ? terms.find((t) => t.id === term.parentId)
                            : null;
                          return (
                            <tr
                              key={term.id}
                              aria-selected={isSelected}
                              className={`transition-colors ${
                                isSelected
                                  ? 'bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20'
                                  : 'hover:bg-[#f7f8f9] dark:hover:bg-[#1a222c]'
                              }`}
                            >
                              <td className="py-2.5 pr-3">
                                <button
                                  type="button"
                                  onClick={() => patchFilters({ selectedTermId: term.id })}
                                  className="text-left block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[3px]"
                                >
                                  <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">
                                    {term.name}
                                  </div>
                                  <div className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                                    {term.code}
                                    {term.englishName ? ` · ${term.englishName}` : ''}
                                  </div>
                                </button>
                              </td>
                              <td className="py-2.5 px-2 hidden sm:table-cell text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                                {parent ? (
                                  <span>
                                    {parent.name}{' '}
                                    <span className="font-mono-num text-[11px] text-[#6e7887]">
                                      ({parent.code})
                                    </span>
                                  </span>
                                ) : (
                                  <span className="text-[#8a94a3]">Raiz</span>
                                )}
                              </td>
                              <td className="py-2.5 px-2 text-right font-mono-num text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                                {activeDim.vocabularyOnly ? '—' : term.usageCount}
                              </td>
                              <td className="py-2.5 px-2 text-right font-mono-num text-[12px] text-[#6e7887] dark:text-[#8b98a8] hidden md:table-cell">
                                v{term.version}
                              </td>
                              <td
                                className={`py-2.5 pl-2 text-right text-[12px] font-medium whitespace-nowrap ${getStatusTextTone(term.status)}`}
                              >
                                {ARCO_STATUS_LABELS[term.status]}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                /* Árvore */
                treeRows.length === 0 ? (
                  <div className="py-10 text-center border-y border-[#e3e6ea] dark:border-[#26303d] space-y-2">
                    <p className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
                      Nenhum nó na árvore para os filtros atuais.
                    </p>
                    <button
                      type="button"
                      onClick={() => patchFilters({ query: '', status: 'todas' })}
                      className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                    >
                      Limpar filtros
                    </button>
                  </div>
                ) : (
                  <div
                    role="tree"
                    aria-label={`Árvore de ${activeDim.name}`}
                    className="border-y border-[#e3e6ea] dark:border-[#26303d] divide-y divide-[#eef0f3] dark:divide-[#222b36]"
                  >
                    {treeRows.map(({ term, depth, hasChildren, isExpanded, isContextParent }) => {
                      const isSelected = term.id === filters.selectedTermId;
                      return (
                        <div
                          key={term.id}
                          role="treeitem"
                          aria-level={depth + 1}
                          aria-expanded={hasChildren ? isExpanded : undefined}
                          aria-selected={isSelected}
                          className={`flex items-center justify-between gap-2 py-2.5 pr-2 transition-colors ${
                            isSelected
                              ? 'bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20'
                              : 'hover:bg-[#f7f8f9] dark:hover:bg-[#1a222c]'
                          }`}
                          style={{ paddingLeft: `${8 + depth * 20}px` }}
                        >
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            {hasChildren ? (
                              <button
                                type="button"
                                onClick={() => toggleExpandNode(term.id)}
                                aria-label={
                                  isExpanded
                                    ? `Recolher subníveis de ${term.name}`
                                    : `Expandir subníveis de ${term.name}`
                                }
                                className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] text-[#6e7887] hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4" />
                                ) : (
                                  <ChevronRight className="w-4 h-4" />
                                )}
                              </button>
                            ) : (
                              <span className="w-7 shrink-0" aria-hidden="true" />
                            )}

                            <button
                              type="button"
                              onClick={() => patchFilters({ selectedTermId: term.id })}
                              className="text-left min-w-0 flex-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[3px]"
                            >
                              <div
                                className={`text-[13.5px] truncate ${
                                  isContextParent
                                    ? 'text-[#6e7887] dark:text-[#8b98a8] font-medium'
                                    : 'text-[#121820] dark:text-[#e8edf3] font-semibold'
                                }`}
                              >
                                {term.name}
                              </div>
                              <div className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                                {term.code}
                                {!activeDim.vocabularyOnly ? ` · ${term.usageCount} usos` : ''}
                              </div>
                            </button>
                          </div>
                          <span
                            className={`text-[11.5px] font-medium shrink-0 ${getStatusTextTone(term.status)}`}
                          >
                            {ARCO_STATUS_LABELS[term.status]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </div>

            {/* Side definition panel */}
            <aside
              aria-label="Definição do termo selecionado"
              className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 space-y-4"
            >
              {!selectedTerm ? (
                <div className="py-8 text-center text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                  Selecione um termo na tabela ou na árvore para ver sua definição.
                </div>
              ) : (
                <>
                  <div className="space-y-1 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-[11.5px] font-medium ${getStatusTextTone(selectedTerm.status)}`}>
                        {ARCO_STATUS_LABELS[selectedTerm.status]} · v{selectedTerm.version}
                      </span>
                      <button
                        type="button"
                        onClick={() => patchFilters({ selectedTermId: null })}
                        aria-label="Fechar painel de definição"
                        className="p-0.5 text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <h4
                      data-testid="arco-selected-term-name"
                      className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-tight"
                    >
                      {selectedTerm.name}
                    </h4>
                    <div className="font-mono-num text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                      {selectedTerm.code}
                      {selectedTerm.englishName ? ` · ${selectedTerm.englishName}` : ''}
                    </div>
                  </div>

                  {/* Hierarchy path */}
                  <div className="space-y-1">
                    <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                      Caminho hierárquico
                    </div>
                    <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] flex flex-wrap items-center gap-1">
                      {buildHierarchyPath(selectedTerm.id, undefined, undefined, undefined, terms).map(
                        (node, idx) => (
                          <span key={node.id} className="inline-flex items-center gap-1">
                            {idx > 0 && <ChevronRight className="w-3 h-3 text-[#9aa5b4]" />}
                            <span className={node.id === selectedTerm.id ? 'font-semibold text-[#121820] dark:text-[#e8edf3]' : ''}>
                              {node.code}
                            </span>
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  {selectedTerm.inclusionCriteria && (
                    <div className="space-y-1 text-[12.5px]">
                      <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">Inclusão</div>
                      <p className="text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                        {selectedTerm.inclusionCriteria}
                      </p>
                    </div>
                  )}

                  {selectedTerm.exclusionCriteria && (
                    <div className="space-y-1 text-[12.5px]">
                      <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">Exclusão</div>
                      <p className="text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                        {selectedTerm.exclusionCriteria}
                      </p>
                    </div>
                  )}

                  {selectedTerm.synonyms.length > 0 && (
                    <div className="space-y-1 text-[12.5px]">
                      <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">Sinônimos</div>
                      <p className="text-[#4e5968] dark:text-[#a7b1bf]">
                        {selectedTerm.synonyms.join(' · ')}
                      </p>
                    </div>
                  )}

                  {selectedTerm.relatedTermIds.length > 0 && (
                    <div className="space-y-1 text-[12.5px]">
                      <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">Relacionados</div>
                      <div className="flex flex-wrap gap-x-2.5 gap-y-1">
                        {selectedTerm.relatedTermIds.map((rid) => {
                          const rel = terms.find((t) => t.id === rid);
                          if (!rel) return null;
                          return (
                            <button
                              key={rid}
                              type="button"
                              onClick={() => handleInspectTerm(rel)}
                              className="text-[#1e5641] dark:text-[#6fd1a6] hover:underline font-medium text-left"
                            >
                              {rel.name} <span className="font-mono-num font-normal opacity-80">({rel.code})</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {selectedTerm.status === 'descontinuado' && selectedTerm.replacedByTermId && (
                    <div className="p-2.5 rounded-[5px] border border-[#8b2635]/30 bg-[#fdf2f3] dark:bg-[#2c1519] text-[12px] text-[#8b2635] dark:text-[#f5a3ad]">
                      Substituto indicado:{' '}
                      <strong>
                        {terms.find((t) => t.id === selectedTerm.replacedByTermId)?.name ?? 'Termo'}
                      </strong>
                    </div>
                  )}

                  {selectedTerm.notes && (
                    <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                      {selectedTerm.notes}
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditTerm(selectedTerm)}
                      className="flex-1 h-9 px-3 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar termo
                    </button>
                  </div>
                </>
              )}
            </aside>
          </div>
        </div>
      )}

      <ArcoTermEditorModal
        open={editorOpen}
        initial={editorInitial}
        allTerms={terms}
        onClose={() => setEditorOpen(false)}
        onSave={(saved, isNew, fromSuggestionId) => {
          onSaveTerm(saved, isNew, fromSuggestionId);
          setEditorOpen(false);
          patchFilters({
            dimension: saved.dimension,
            selectedTermId: saved.id,
            subView:
              filters.subView === 'sugestoes' && fromSuggestionId
                ? 'sugestoes'
                : filters.subView,
          });
        }}
      />
    </div>
  );
}

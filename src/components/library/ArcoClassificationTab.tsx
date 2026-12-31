import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  FlaskConical,
  Layers,
  Plus,
  Search,
  Tag,
  User,
  X,
} from 'lucide-react';
import type { PreviewCatalogItem } from '../../data/libraryPreview';
import type { FullRecordEditionGroup } from '../../data/fullRecordPreview';
import {
  ARCO_GROUPS,
  ArcoGroupId,
  ArcoTermNode,
  ArcoTermSuggestion,
  WorkArcoSessionState,
  createArcoSuggestion,
  getArcoTermsForGroup,
  getChildCountMap,
  getEditionLanguageLabel,
  getVisibleArcoTreeRows,
} from '../../data/arcoClassification';

interface ArcoClassificationTabProps {
  item: PreviewCatalogItem;
  editions: FullRecordEditionGroup[];
  originalLanguage: string;
  shelfSuggestion: string | null;
  catalogingNote: string | null;
  seriesDisplay: string;
  audienceLabel: string;
  readingPaceLabel: string;
  arcoState: WorkArcoSessionState;
  onToggleTerm: (groupId: ArcoGroupId, termId: string) => void;
  onRemoveTerm: (groupId: ArcoGroupId, termId: string) => void;
  onAddSuggestion: (suggestion: ArcoTermSuggestion, autoSelect: boolean) => void;
  onToggleAlertDetails: () => void;
  onToggleSpoilerTerm: (termId: string) => void;
  onAddPersonalTag: (rawTag: string) => void;
  onRemovePersonalTag: (tag: string) => void;
  onSelectEdition: (editionId: string) => void;
  onOpenAuthorProfile: (item: PreviewCatalogItem) => void;
}

const DEFAULT_EXPANDED_PARENTS: Record<ArcoGroupId, string[]> = {
  generos: ['gen-ficcao', 'gen-romance', 'gen-especulativa'],
  representacao: ['rep-geracoes', 'rep-territorios'],
  tropes: ['trp-documentos'],
  atmosfera: ['atm-contemplativa', 'atm-intimista'],
  tematicas: ['tem-memoria', 'tem-perda', 'tem-memoria-familiar'],
  alertas: ['ale-perdas', 'ale-relacoes'],
};

export function ArcoClassificationTab({
  item,
  editions,
  originalLanguage,
  shelfSuggestion,
  catalogingNote,
  seriesDisplay,
  audienceLabel,
  readingPaceLabel,
  arcoState,
  onToggleTerm,
  onRemoveTerm,
  onAddSuggestion,
  onToggleAlertDetails,
  onToggleSpoilerTerm,
  onAddPersonalTag,
  onRemovePersonalTag,
  onSelectEdition,
  onOpenAuthorProfile,
}: ArcoClassificationTabProps) {
  const [openGroups, setOpenGroups] = useState<Record<ArcoGroupId, boolean>>(() =>
    ARCO_GROUPS.reduce((acc, g) => {
      acc[g.id] = g.defaultOpen;
      return acc;
    }, {} as Record<ArcoGroupId, boolean>)
  );

  const [groupQueries, setGroupQueries] = useState<Record<ArcoGroupId, string>>({
    generos: '',
    representacao: '',
    tropes: '',
    atmosfera: '',
    tematicas: '',
    alertas: '',
  });

  const [expandedParents, setExpandedParents] = useState<Record<ArcoGroupId, string[]>>(
    DEFAULT_EXPANDED_PARENTS
  );

  const [suggestOpenGroup, setSuggestOpenGroup] = useState<ArcoGroupId | null>(null);
  const [sugName, setSugName] = useState('');
  const [sugDesc, setSugDesc] = useState('');
  const [sugSynonyms, setSugSynonyms] = useState('');
  const [sugParentId, setSugParentId] = useState('');
  const [sugNotice, setSugNotice] = useState<Record<ArcoGroupId, string | null>>({
    generos: null,
    representacao: null,
    tropes: null,
    atmosfera: null,
    tematicas: null,
    alertas: null,
  });

  const [tagInput, setTagInput] = useState('');

  const activeEdition = useMemo(() => {
    if (editions.length === 0) return null;
    if (arcoState.selectedEditionId) {
      const found = editions.find((e) => e.editionId === arcoState.selectedEditionId);
      if (found) return found;
    }
    return editions[0];
  }, [editions, arcoState.selectedEditionId]);

  const activeEditionSampleCopy = activeEdition?.copies[0]?.item ?? item;
  const editionLanguageLabel = getEditionLanguageLabel(activeEditionSampleCopy);

  const toggleGroupOpen = (groupId: ArcoGroupId) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const toggleParentExpand = (groupId: ArcoGroupId, parentId: string) => {
    setExpandedParents((prev) => {
      const current = prev[groupId];
      const next = current.includes(parentId)
        ? current.filter((id) => id !== parentId)
        : [...current, parentId];
      return { ...prev, [groupId]: next };
    });
  };

  const openSuggestionForm = (groupId: ArcoGroupId, initialName = '') => {
    setSuggestOpenGroup(groupId);
    setSugName(initialName);
    setSugDesc('');
    setSugSynonyms('');
    setSugParentId('');
    setOpenGroups((prev) => ({ ...prev, [groupId]: true }));
  };

  const handleSubmitSuggestion = (event: FormEvent, groupId: ArcoGroupId) => {
    event.preventDefault();
    const created = createArcoSuggestion(
      groupId,
      {
        name: sugName,
        description: sugDesc,
        synonymsText: sugSynonyms,
        parentId: sugParentId || null,
      },
      arcoState.suggestions.length
    );
    if (!created) return;
    onAddSuggestion(created, true);
    setSugNotice((prev) => ({
      ...prev,
      [groupId]: `Termo “${created.name}” sugerido e marcado apenas nesta prévia (identificado como experimental).`,
    }));
    setSuggestOpenGroup(null);
    setSugName('');
    setSugDesc('');
    setSugSynonyms('');
    setSugParentId('');
  };

  const handleAddTagSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!tagInput.trim()) return;
    onAddPersonalTag(tagInput);
    setTagInput('');
  };

  const totalSelectedArco = ARCO_GROUPS.reduce(
    (sum, g) => sum + (arcoState.selections[g.id]?.length ?? 0),
    0
  );

  return (
    <div className="space-y-5" data-testid="arco-classification-tab">
      {/* Compact Everyday Layer Strip: Edition selector (Idioma da edição) & Author profile reference */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Edição publicada: Idioma da edição */}
        <section
          aria-label="Idioma da edição publicada"
          data-testid="edition-language-section"
          className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Edição publicada · idioma desta edição</span>
            </div>
            <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Original da história: {originalLanguage}
            </span>
          </div>

          <div className="space-y-2">
            <label htmlFor="arco-edition-selector" className="sr-only">
              Selecionar edição para ver o idioma
            </label>
            <select
              id="arco-edition-selector"
              data-testid="arco-edition-selector"
              value={activeEdition?.editionId ?? ''}
              onChange={(e) => onSelectEdition(e.target.value)}
              className="w-full h-10 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              {editions.map((ed) => (
                <option key={ed.editionId} value={ed.editionId}>
                  {ed.publisher} ({ed.publicationYear}) · {ed.binding}
                </option>
              ))}
            </select>

            <div className="text-[12.5px] flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="text-[#6e7887] dark:text-[#8b98a8]">Idioma desta edição: </span>
                <span
                  data-testid="selected-edition-language"
                  className="font-semibold text-[#121820] dark:text-[#e8edf3]"
                >
                  {editionLanguageLabel}
                </span>
              </div>
              {activeEdition && (
                <span className="text-[11.5px] font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                  {activeEdition.copies.map((c) => c.item.copyCode).join(', ')}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Perfil do autor: nacionalidade e identidades SOMENTE por referência */}
        <section
          aria-label="Referência ao perfil do autor"
          data-testid="author-profile-reference"
          className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 flex flex-col justify-between gap-2.5"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
              <User className="w-3.5 h-3.5 shrink-0" />
              <span>Autoria · perfil do autor</span>
            </div>
            <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-snug">
              Nacionalidade e identidades de autoria ficam consultáveis apenas no perfil do
              autor, sem misturar com a representação da história.
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] truncate">
              {item.author}
            </span>
            <button
              type="button"
              onClick={() => onOpenAuthorProfile(item)}
              data-testid="open-author-from-classification"
              className="min-h-[38px] px-3 inline-flex items-center gap-1 rounded-[5px] border border-[#dce6e1] dark:border-[#244337] bg-[#f4f8f6] dark:bg-[#12221c] hover:border-[#1e5641] dark:hover:border-[#6fd1a6] text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Ver perfil do autor
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </section>
      </div>

      {/* Header for ARCO Story Classification */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
            A história · Classificação literária e ARCO
          </div>
          <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Vocabulário estruturado em grupos independentes
          </h3>
        </div>
        <span className="text-[12.5px] text-[#5c6776] dark:text-[#8b98a8] tabular-nums">
          <span className="font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3]">
            {totalSelectedArco}
          </span>{' '}
          {totalSelectedArco === 1 ? 'marcação ativa' : 'marcações ativas'} nesta prévia
        </span>
      </div>

      {/* 6 Independent ARCO Groups */}
      <div className="space-y-3">
        {ARCO_GROUPS.map((group) => {
          const isOpen = openGroups[group.id];
          const isAlertGroup = group.id === 'alertas';
          const groupTerms = getArcoTermsForGroup(group.id, arcoState.suggestions);
          const childCounts = getChildCountMap(groupTerms);
          const selectedIds = arcoState.selections[group.id] ?? [];
          const selectedNodes = selectedIds
            .map((id) => groupTerms.find((t) => t.id === id))
            .filter((t): t is ArcoTermNode => Boolean(t));

          const query = groupQueries[group.id] ?? '';
          const visibleRows = getVisibleArcoTreeRows(
            groupTerms,
            query,
            expandedParents[group.id] ?? []
          );
          const alertsDetailsHidden = isAlertGroup && !arcoState.revealedAlertDetails;
          const isSuggestOpen = suggestOpenGroup === group.id;
          const notice = sugNotice[group.id];
          const parentOptions = groupTerms.filter((t) => t.parentId === null);

          return (
            <section
              key={group.id}
              data-testid={`arco-group-${group.id}`}
              aria-label={group.label}
              className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] overflow-hidden"
            >
              {/* Group header */}
              <div className="px-4 sm:px-5 py-3.5 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleGroupOpen(group.id)}
                    aria-expanded={isOpen}
                    aria-controls={`arco-panel-${group.id}`}
                    className="flex-1 min-w-0 flex items-start gap-2 text-left rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                  >
                    <span className="mt-0.5 text-[#5c6776] dark:text-[#8b98a8]">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h4 className="font-display text-[17px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                          {group.label}
                        </h4>
                        <span className="text-[12px] font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                          {selectedNodes.length}{' '}
                          {selectedNodes.length === 1 ? 'selecionado' : 'selecionados'}
                        </span>
                      </div>
                      <p className="text-[12.5px] text-[#5c6776] dark:text-[#8b98a8] leading-snug">
                        {group.description}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 self-start">
                    {isAlertGroup && (
                      <button
                        type="button"
                        onClick={onToggleAlertDetails}
                        aria-pressed={arcoState.revealedAlertDetails}
                        data-testid="toggle-alert-details"
                        className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#fafbfc] dark:bg-[#10161e] hover:bg-[#f0f2f5] dark:hover:bg-[#1c2430] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                      >
                        {arcoState.revealedAlertDetails ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 shrink-0 text-[#5c6776] dark:text-[#8b98a8]" />
                            Ocultar detalhes
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 shrink-0 text-[#8a5b14] dark:text-[#e5b567]" />
                            Mostrar detalhes
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openSuggestionForm(group.id)}
                      data-testid={`suggest-term-btn-${group.id}`}
                      className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-[5px] border border-[#dce6e1] dark:border-[#244337] bg-[#f4f8f6] dark:bg-[#12221c] hover:border-[#1e5641] dark:hover:border-[#6fd1a6] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      Sugerir termo
                    </button>
                  </div>
                </div>

                {/* Active selections strip (always visible even when collapsed!) — Name BEFORE Code */}
                {selectedNodes.length > 0 ? (
                  <div
                    aria-label={`Termos selecionados em ${group.label}`}
                    data-testid={`selected-terms-${group.id}`}
                    className="flex flex-wrap items-center gap-1.5 pl-6"
                  >
                    {selectedNodes.map((node) => (
                      <span
                        key={node.id}
                        data-testid={`selected-chip-${group.id}-${node.id}`}
                        className={`min-h-[32px] pl-2.5 pr-1 inline-flex items-center gap-1.5 rounded-[4px] border text-[12.5px] ${
                          isAlertGroup
                            ? 'border-[#e6d6be] dark:border-[#554223] bg-[#fcf8f2] dark:bg-[#221b11] text-[#5c3d0c] dark:text-[#f0c986]'
                            : 'border-[#cfe0d8] dark:border-[#294d3e] bg-[#f2f7f4] dark:bg-[#14261f] text-[#121820] dark:text-[#e8edf3]'
                        }`}
                      >
                        <span className="font-medium">{node.name}</span>
                        <span className="font-mono-num text-[11px] opacity-75">
                          {node.code}
                        </span>
                        {node.experimental && (
                          <span
                            title="Termo experimental"
                            className="inline-flex items-center gap-0.5 text-[10.5px] font-medium text-[#8a5b14] dark:text-[#e5b567]"
                          >
                            <FlaskConical className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span className="sr-only">Experimental</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveTerm(group.id, node.id)}
                          data-testid={`remove-chip-${group.id}-${node.id}`}
                          aria-label={`Retirar “${node.name}” (${node.code}) de ${group.label}`}
                          className="min-w-[26px] min-h-[26px] inline-flex items-center justify-center rounded-[3px] hover:bg-black/10 dark:hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] pl-6">
                    Nenhum termo marcado neste grupo ainda.
                  </p>
                )}

                {notice && (
                  <p
                    role="status"
                    className="ml-6 text-[12px] text-[#1e5641] dark:text-[#6fd1a6]"
                  >
                    {notice}
                  </p>
                )}
              </div>

              {/* Expanded body: search + tree navigation + inline suggest form */}
              {isOpen && (
                <div
                  id={`arco-panel-${group.id}`}
                  className="border-t border-[#e8ebef] dark:border-[#202935] bg-[#fafbfc] dark:bg-[#10161e] px-4 sm:px-5 py-4 space-y-3"
                >
                  {/* Group Search (name, code or synonym) */}
                  <div className="relative max-w-md">
                    <Search
                      aria-hidden="true"
                      className="w-3.5 h-3.5 text-[#6e7887] dark:text-[#8b98a8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) =>
                        setGroupQueries((prev) => ({ ...prev, [group.id]: e.target.value }))
                      }
                      placeholder="Buscar por nome, código ou sinônimo..."
                      aria-label={`Buscar em ${group.label} por nome, código ou sinônimo`}
                      data-testid={`arco-search-${group.id}`}
                      className="w-full h-9 pl-8 pr-8 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[12.5px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#6e7887] dark:placeholder:text-[#7f8b9b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() =>
                          setGroupQueries((prev) => ({ ...prev, [group.id]: '' }))
                        }
                        aria-label={`Limpar busca em ${group.label}`}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {isAlertGroup && alertsDetailsHidden && (
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6e5628] dark:text-[#e5c38a] border border-dashed border-[#dfd0b8] dark:border-[#4c3e26] rounded-[5px] px-3 py-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Detalhes e descrições dos alertas estão ocultos. Use “Mostrar detalhes”
                        acima se quiser consultar.
                      </span>
                    </div>
                  )}

                  {/* Inline "Sugerir termo" form */}
                  {isSuggestOpen && (
                    <form
                      onSubmit={(e) => handleSubmitSuggestion(e, group.id)}
                      data-testid={`suggest-form-${group.id}`}
                      className="border border-[#cfe0d8] dark:border-[#264a3c] bg-[#f4f8f6] dark:bg-[#13241d] rounded-[5px] p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-semibold text-[#1e5641] dark:text-[#86d9b3]">
                          Sugerir novo termo em {group.label} (prévia em memória)
                        </span>
                        <button
                          type="button"
                          onClick={() => setSuggestOpenGroup(null)}
                          aria-label="Cancelar sugestão"
                          className="p-1 rounded text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label
                            htmlFor={`sug-name-${group.id}`}
                            className="block text-[11.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
                          >
                            Nome do termo
                          </label>
                          <input
                            id={`sug-name-${group.id}`}
                            type="text"
                            required
                            value={sugName}
                            onChange={(e) => setSugName(e.target.value)}
                            placeholder="Ex.: Salitre noturno"
                            className="w-full h-9 px-2.5 rounded-[4px] border border-[#cfe0d8] dark:border-[#294d3e] bg-white dark:bg-[#0e1217] text-[12.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`sug-parent-${group.id}`}
                            className="block text-[11.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
                          >
                            Dentro da categoria (opcional)
                          </label>
                          <select
                            id={`sug-parent-${group.id}`}
                            value={sugParentId}
                            onChange={(e) => setSugParentId(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-[4px] border border-[#cfe0d8] dark:border-[#294d3e] bg-white dark:bg-[#0e1217] text-[12.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                          >
                            <option value="">Nível principal</option>
                            {parentOptions.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.name} ({opt.code})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1 sm:col-span-2">
                          <label
                            htmlFor={`sug-desc-${group.id}`}
                            className="block text-[11.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
                          >
                            Descrição curta (opcional)
                          </label>
                          <input
                            id={`sug-desc-${group.id}`}
                            type="text"
                            value={sugDesc}
                            onChange={(e) => setSugDesc(e.target.value)}
                            placeholder="Explique brevemente quando usar este termo"
                            className="w-full h-9 px-2.5 rounded-[4px] border border-[#cfe0d8] dark:border-[#294d3e] bg-white dark:bg-[#0e1217] text-[12.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                          />
                        </div>

                        <div className="space-y-1 sm:col-span-2">
                          <label
                            htmlFor={`sug-syn-${group.id}`}
                            className="block text-[11.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
                          >
                            Sinônimos separados por vírgula (opcional)
                          </label>
                          <input
                            id={`sug-syn-${group.id}`}
                            type="text"
                            value={sugSynonyms}
                            onChange={(e) => setSugSynonyms(e.target.value)}
                            placeholder="Ex.: brisa salgada, maré baixa"
                            className="w-full h-9 px-2.5 rounded-[4px] border border-[#cfe0d8] dark:border-[#294d3e] bg-white dark:bg-[#0e1217] text-[12.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="submit"
                          className="min-h-[36px] px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[12.5px] font-medium transition-colors"
                        >
                          Registrar sugestão
                        </button>
                        <button
                          type="button"
                          onClick={() => setSuggestOpenGroup(null)}
                          className="min-h-[36px] px-3 rounded-[5px] border border-[#cfe0d8] dark:border-[#294d3e] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Hierarchical tree rows */}
                  {visibleRows.length === 0 ? (
                    <div className="border border-dashed border-[#d9dfe6] dark:border-[#2a3441] rounded-[5px] px-4 py-4 space-y-2 text-[12.5px] text-[#5c6776] dark:text-[#8b98a8]">
                      <p>Nenhum termo encontrado para “{query}” neste grupo.</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setGroupQueries((prev) => ({ ...prev, [group.id]: '' }))
                          }
                          className="min-h-[34px] px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3]"
                        >
                          Limpar busca
                        </button>
                        <button
                          type="button"
                          onClick={() => openSuggestionForm(group.id, query.trim())}
                          className="min-h-[34px] px-2.5 rounded-[4px] border border-[#dce6e1] dark:border-[#244337] bg-[#f4f8f6] dark:bg-[#12221c] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6]"
                        >
                          Sugerir “{query.trim()}”
                        </button>
                      </div>
                    </div>
                  ) : (
                    <ul
                      role="tree"
                      aria-label={`Árvore de termos de ${group.label}`}
                      className="divide-y divide-[#eaedf1] dark:divide-[#1f2834] border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[5px]"
                    >
                      {visibleRows.map(({ term, depth, isContextParent }) => {
                        const childCount = childCounts.get(term.id) ?? 0;
                        const isParentExpanded =
                          query.trim().length > 0 ||
                          (expandedParents[group.id] ?? []).includes(term.id);
                        const isChecked = selectedIds.includes(term.id);
                        const isSpoilerRevealed = arcoState.revealedSpoilerTermIds.includes(
                          term.id
                        );
                        const showDescription = !isAlertGroup || !alertsDetailsHidden;

                        return (
                          <li
                            key={term.id}
                            role="treeitem"
                            aria-level={depth + 1}
                            aria-expanded={childCount > 0 ? isParentExpanded : undefined}
                            aria-selected={isChecked}
                            className="py-2.5 pr-3 sm:pr-4 transition-colors hover:bg-[#f9fafb] dark:hover:bg-[#19212c]/60"
                            style={{ paddingLeft: `${12 + depth * 22}px` }}
                          >
                            <div className="flex items-start gap-2">
                              {childCount > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => toggleParentExpand(group.id, term.id)}
                                  aria-label={`${
                                    isParentExpanded ? 'Recolher' : 'Expandir'
                                  } subtermos de ${term.name}`}
                                  aria-expanded={isParentExpanded}
                                  className="mt-0.5 w-6 h-6 shrink-0 inline-flex items-center justify-center rounded-[4px] text-[#5c6776] dark:text-[#8b98a8] hover:bg-[#eef1f4] dark:hover:bg-[#232e3c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                                >
                                  {isParentExpanded ? (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              ) : (
                                <span
                                  aria-hidden="true"
                                  className="mt-0.5 w-6 h-6 shrink-0"
                                />
                              )}

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <label className="relative inline-flex items-center gap-2 cursor-pointer min-h-[28px]">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => onToggleTerm(group.id, term.id)}
                                      data-testid={`arco-check-${group.id}-${term.id}`}
                                      className="peer sr-only"
                                    />
                                    <span
                                      aria-hidden="true"
                                      className={`w-4 h-4 shrink-0 rounded-[4px] border inline-flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#1e5641]/50 peer-focus-visible:ring-offset-1 dark:peer-focus-visible:ring-offset-[#151b23] ${
                                        isChecked
                                          ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#1e5641] dark:bg-[#2b7a5b] text-white'
                                          : 'border-[#b8c1cc] dark:border-[#3a4759] bg-[#ffffff] dark:bg-[#10161e]'
                                      }`}
                                    >
                                      {isChecked && <Check className="w-3 h-3 stroke-[2.8]" />}
                                    </span>
                                    {/* Nome SEMPRE antes do código */}
                                    <span
                                      className={`text-[13.5px] ${
                                        isChecked
                                          ? 'font-semibold text-[#121820] dark:text-[#e8edf3]'
                                          : isContextParent
                                          ? 'font-medium text-[#5c6776] dark:text-[#8b98a8]'
                                          : 'font-medium text-[#222a35] dark:text-[#d6dde6]'
                                      }`}
                                    >
                                      {term.name}
                                    </span>
                                  </label>

                                  <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                                    {term.code}
                                  </span>

                                  {term.experimental && (
                                    <span
                                      data-testid={`experimental-badge-${term.id}`}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] border border-[#e3d2b3] dark:border-[#594626] bg-[#fcf7ee] dark:bg-[#211a10] text-[11px] font-medium text-[#7e5412] dark:text-[#e8bc72]"
                                    >
                                      <FlaskConical className="w-3 h-3 shrink-0" />
                                      Experimental
                                    </span>
                                  )}

                                  {childCount > 0 && (
                                    <span className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                                      {childCount}{' '}
                                      {childCount === 1 ? 'subtermo' : 'subtermos'}
                                    </span>
                                  )}
                                </div>

                                {showDescription ? (
                                  <p className="text-[12.5px] text-[#5c6776] dark:text-[#98a4b5] leading-snug pl-6">
                                    {term.description}
                                  </p>
                                ) : (
                                  <p className="text-[12px] italic text-[#6e7887] dark:text-[#8b98a8] pl-6">
                                    Detalhe do alerta oculto.
                                  </p>
                                )}

                                {term.spoilerNote && (
                                  <div className="pl-6 pt-1 space-y-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onToggleSpoilerTerm(term.id)}
                                      aria-expanded={isSpoilerRevealed}
                                      data-testid={`arco-spoiler-toggle-${term.id}`}
                                      className="min-h-[30px] px-2 inline-flex items-center gap-1 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#10161e] text-[11.5px] font-medium text-[#4e5968] dark:text-[#b1bac7] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                                    >
                                      {isSpoilerRevealed ? (
                                        <>
                                          <EyeOff className="w-3 h-3 shrink-0" />
                                          Ocultar detalhe com spoiler
                                        </>
                                      ) : (
                                        <>
                                          <Eye className="w-3 h-3 shrink-0 text-[#8a5b14] dark:text-[#e5b567]" />
                                          Revelar detalhe com spoiler
                                        </>
                                      )}
                                    </button>
                                    {isSpoilerRevealed && (
                                      <p
                                        data-testid={`arco-spoiler-content-${term.id}`}
                                        className="text-[12px] text-[#4e5968] dark:text-[#b7c0cc] bg-[#fafbfc] dark:bg-[#10161e] border border-[#e3e6ea] dark:border-[#26303d] rounded-[4px] px-2.5 py-2 leading-relaxed"
                                      >
                                        {term.spoilerNote}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Dedicated Space: Tags pessoais (Minha experiência de leitura) */}
      <section
        aria-label="Tags pessoais"
        data-testid="personal-tags-section"
        className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 space-y-3.5"
      >
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
            <Tag className="w-3.5 h-3.5 shrink-0" />
            <span>Minha leitura · espaço pessoal</span>
          </div>
          <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Tags pessoais
          </h3>
          <p className="text-[12.5px] text-[#5c6776] dark:text-[#8b98a8]">
            Etiquetas livres para organizar como você lê este livro — separadas da classificação
            ARCO da história.
          </p>
        </div>

        {arcoState.personalTags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {arcoState.personalTags.map((tag) => (
              <span
                key={tag}
                data-testid={`personal-tag-${tag}`}
                className="min-h-[32px] pl-3 pr-1 inline-flex items-center gap-1.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#10161e] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3]"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => onRemovePersonalTag(tag)}
                  aria-label={`Remover tag pessoal “${tag}”`}
                  className="min-w-[26px] min-h-[26px] inline-flex items-center justify-center rounded-[3px] text-[#6e7887] hover:text-[#8b2635] dark:hover:text-[#f08b97] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
            Nenhuma tag pessoal adicionada ainda.
          </p>
        )}

        <form onSubmit={handleAddTagSubmit} className="flex flex-wrap items-center gap-2">
          <label htmlFor="personal-tag-input" className="sr-only">
            Nova tag pessoal
          </label>
          <input
            id="personal-tag-input"
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder="Adicionar tag pessoal (ex.: Clube de leitura)"
            className="flex-1 min-w-[210px] max-w-sm h-10 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#6e7887] dark:placeholder:text-[#7f8b9b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          />
          <button
            type="submit"
            className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[12.5px] font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar tag
          </button>
        </form>
      </section>

      {/* Preserved compact story/shelf context */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 sm:p-5 space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
            A história · dados gerais
          </div>
          <dl className="divide-y divide-[#eef0f3] dark:divide-[#222b36] text-[12.5px]">
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Série e volume</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3] text-right">{seriesDisplay}</dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Público</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3] text-right">{audienceLabel}</dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Ritmo de leitura</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3] text-right">{readingPaceLabel}</dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Idioma original</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3] text-right">{originalLanguage}</dd>
            </div>
          </dl>
        </section>

        <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 sm:p-5 space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1e5641] dark:text-[#6fd1a6]">
            Cópia na estante · organização no acervo
          </div>
          <dl className="space-y-2.5 text-[12.5px]">
            <div>
              <dt className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Prateleira sugerida
              </dt>
              <dd className="text-[#121820] dark:text-[#e8edf3] font-medium mt-0.5">
                {shelfSuggestion ?? 'Ainda não definida'}
              </dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Nota de organização
              </dt>
              <dd className="text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed mt-0.5">
                {catalogingNote ?? 'Sem observações adicionais de catalogação.'}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

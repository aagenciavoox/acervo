import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Lock,
  Pencil,
  Search,
  Share2,
  X,
} from 'lucide-react';
import {
  PREVIEW_WORKS,
  PreviewPersonalConnection,
  PreviewTerm,
  TERM_CATEGORY_LABELS,
  TermOrigin,
  computeTagLibraryEntries,
} from '../../data/explorePreview';

interface ExploreTagsTabProps {
  terms: PreviewTerm[];
  personalConnections: PreviewPersonalConnection[];
  search: string;
  viewMode: 'alfabetica' | 'arvore' | 'nuvem';
  originFilter: 'todos' | TermOrigin;
  selectedTagId: string | null;
  onChangeSearch: (value: string) => void;
  onChangeViewMode: (mode: 'alfabetica' | 'arvore' | 'nuvem') => void;
  onChangeOriginFilter: (origin: 'todos' | TermOrigin) => void;
  onSelectTag: (tagId: string | null) => void;
  onUpdatePersonalTag: (tagId: string, patch: { label: string; definition: string; synonyms: string[] }) => void;
  onViewInMap: (termId: string) => void;
  onConsultBooks: (term: PreviewTerm, workIds: string[]) => void;
  onOpenArcoManager: (termId: string) => void;
}

export function ExploreTagsTab({
  terms,
  personalConnections,
  search,
  viewMode,
  originFilter,
  selectedTagId,
  onChangeSearch,
  onChangeViewMode,
  onChangeOriginFilter,
  onSelectTag,
  onUpdatePersonalTag,
  onViewInMap,
  onConsultBooks,
  onOpenArcoManager,
}: ExploreTagsTabProps) {
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftDef, setDraftDef] = useState('');
  const [draftSynonyms, setDraftSynonyms] = useState('');
  const [editError, setEditError] = useState('');

  const entries = useMemo(
    () => computeTagLibraryEntries(PREVIEW_WORKS, terms, personalConnections, search, originFilter),
    [originFilter, personalConnections, search, terms]
  );

  const selectedEntry = entries.find((e) => e.term.id === selectedTagId) ?? entries[0] ?? null;

  const groupedByCategory = useMemo(() => {
    const groups = new Map<string, typeof entries>();
    for (const entry of entries) {
      const key =
        entry.term.origin === 'arco'
          ? `ARCO · ${TERM_CATEGORY_LABELS[entry.term.category]}`
          : 'Etiquetas pessoais';
      const list = groups.get(key) ?? [];
      list.push(entry);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [entries]);

  const maxWorks = useMemo(
    () => Math.max(1, ...entries.map((e) => e.workCount)),
    [entries]
  );

  const startEditing = (term: PreviewTerm) => {
    if (term.isReadOnly || term.origin === 'arco') return;
    setEditingTagId(term.id);
    setDraftLabel(term.label);
    setDraftDef(term.definition);
    setDraftSynonyms(term.synonyms.join(', '));
    setEditError('');
  };

  const handleSavePersonal = (e: React.FormEvent, term: PreviewTerm) => {
    e.preventDefault();
    if (term.isReadOnly || term.origin === 'arco') return;
    if (!draftLabel.trim()) {
      setEditError('Informe um nome para a etiqueta pessoal.');
      return;
    }
    onUpdatePersonalTag(term.id, {
      label: draftLabel.trim(),
      definition: draftDef.trim(),
      synonyms: draftSynonyms
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setEditingTagId(null);
    setEditError('');
  };

  const renderTermDetail = (entry: (typeof entries)[number]) => {
    const { term, workCount, readCount, connectionCount } = entry;
    const workIds = PREVIEW_WORKS.filter((w) => w.termIds.includes(term.id)).map((w) => w.id);
    const isEditing = editingTagId === term.id;

    return (
      <div className="p-5 space-y-4 text-[13px]">
        <div className="space-y-1 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
            {term.origin === 'arco' && (
              <Lock className="w-3 h-3 text-[#1e5641] dark:text-[#6fd1a6]" />
            )}
            <span>
              {term.origin === 'arco'
                ? `Vocabulário controlado ARCO · ${term.categoryLabel}`
                : 'Etiqueta pessoal (editável)'}
            </span>
          </div>
          <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            {term.label}
          </h3>
        </div>

        <p className="text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">{term.definition}</p>

        {term.synonyms.length > 0 && (
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
            Sinônimos: {term.synonyms.join(', ')}
          </div>
        )}

        {term.hierarchyPath && (
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
            Classificação: {term.hierarchyPath.join(' › ')}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-[#eef0f3] dark:border-[#222b36] tabular-nums">
          <div>
            <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Obras</div>
            <div className="font-mono-num text-[18px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              {workCount}
            </div>
          </div>
          <div>
            <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Lidas</div>
            <div className="font-mono-num text-[18px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
              {readCount}
            </div>
          </div>
          <div>
            <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Conexões</div>
            <div className="font-mono-num text-[18px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
              {connectionCount}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onViewInMap(term.id)}
            className="w-full min-h-[38px] px-3 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            Ver no mapa
          </button>
          <button
            type="button"
            onClick={() => onConsultBooks(term, workIds)}
            className="w-full min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center justify-center gap-1.5"
          >
            Consultar livros ({workCount})
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {term.origin === 'arco' ? (
            <div className="pt-2 space-y-2">
              <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
                Edições pessoais não alteram termos controlados do ARCO.
              </p>
              <button
                type="button"
                onClick={() => onOpenArcoManager(term.id)}
                className="w-full min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center justify-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                Abrir gerenciador ARCO
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => startEditing(term)}
              className="w-full min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#f2f7f4] dark:hover:bg-[#1c2430] inline-flex items-center justify-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar etiqueta pessoal
            </button>
          )}
        </div>

        {isEditing && term.origin === 'pessoal' && (
          <form
            onSubmit={(e) => handleSavePersonal(e, term)}
            className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-3"
          >
            {editError && (
              <div className="text-[12px] text-[#8b2635] dark:text-[#f08b97]">{editError}</div>
            )}
            <div>
              <label
                htmlFor="personal-tag-label"
                className="block text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mb-1"
              >
                Nome da etiqueta
              </label>
              <input
                id="personal-tag-label"
                type="text"
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px]"
              />
            </div>
            <div>
              <label
                htmlFor="personal-tag-def"
                className="block text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mb-1"
              >
                Descrição pessoal
              </label>
              <textarea
                id="personal-tag-def"
                rows={2}
                value={draftDef}
                onChange={(e) => setDraftDef(e.target.value)}
                className="w-full p-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px]"
              />
            </div>
            <div>
              <label
                htmlFor="personal-tag-syn"
                className="block text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mb-1"
              >
                Sinônimos (separados por vírgula)
              </label>
              <input
                id="personal-tag-syn"
                type="text"
                value={draftSynonyms}
                onChange={(e) => setDraftSynonyms(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTagId(null)}
                className="h-8 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-8 px-3 rounded-[5px] bg-[#1e5641] text-white text-[12px] font-medium"
              >
                Aplicar na prévia
              </button>
            </div>
          </form>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 pb-3 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#6e7887] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Buscar por nome ou sinônimo (ex.: Luto, sangue)..."
            aria-label="Buscar tags por nome ou sinônimo"
            className="w-full h-9 pl-8 pr-7 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/30"
          />
          {search && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label="Limpar busca de tags"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6e7887]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Origin filter */}
        <select
          aria-label="Filtrar por origem"
          value={originFilter}
          onChange={(e) => onChangeOriginFilter(e.target.value as 'todos' | TermOrigin)}
          className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px]"
        >
          <option value="todos">ARCO e pessoais</option>
          <option value="arco">Somente ARCO (controlado)</option>
          <option value="pessoal">Somente tags pessoais</option>
        </select>

        {/* View mode segmented control */}
        <div
          role="group"
          aria-label="Formato da biblioteca de tags"
          className="inline-flex items-center p-0.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f1f3f5] dark:bg-[#1c2430] ml-auto"
        >
          {(
            [
              { id: 'alfabetica', label: 'Alfabética' },
              { id: 'arvore', label: 'Árvore' },
              { id: 'nuvem', label: 'Nuvem' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChangeViewMode(mode.id)}
              className={`h-8 px-3 rounded-[4px] text-[12px] font-medium whitespace-nowrap transition-colors ${
                viewMode === mode.id
                  ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-sm'
                  : 'text-[#4e5968] dark:text-[#a7b1bf]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden">
          {entries.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="font-display text-[19px] text-[#121820] dark:text-[#e8edf3]">
                Nenhum termo encontrado
              </p>
              <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                Tente buscar por outro nome, sinônimo ou limpar o filtro de origem.
              </p>
            </div>
          ) : viewMode === 'alfabetica' ? (
            <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
              {entries.map((entry) => {
                const active = selectedEntry?.term.id === entry.term.id;
                return (
                  <li key={entry.term.id}>
                    <button
                      type="button"
                      onClick={() => onSelectTag(entry.term.id)}
                      className={`w-full px-5 py-3.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-[#f4f8f6] dark:bg-[#14261f]'
                          : 'hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2.5 flex-wrap">
                          <span className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                            {entry.term.label}
                          </span>
                          <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] inline-flex items-center gap-1">
                            {entry.term.origin === 'arco' && (
                              <Lock className="w-3 h-3 text-[#1e5641] dark:text-[#6fd1a6]" />
                            )}
                            {entry.term.origin === 'arco'
                              ? `ARCO · ${entry.term.categoryLabel}`
                              : 'Tag pessoal'}
                          </span>
                        </div>
                        {entry.term.synonyms.length > 0 && (
                          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 truncate">
                            Sinônimos: {entry.term.synonyms.join(', ')}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-4 text-[12px] text-[#4e5968] dark:text-[#a7b1bf] font-mono-num shrink-0">
                        <span>
                          {entry.workCount} {entry.workCount === 1 ? 'obra' : 'obras'}
                        </span>
                        <span>
                          {entry.readCount} {entry.readCount === 1 ? 'lida' : 'lidas'}
                        </span>
                        <span>
                          {entry.connectionCount}{' '}
                          {entry.connectionCount === 1 ? 'conexão' : 'conexões'}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : viewMode === 'arvore' ? (
            <div className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
              {groupedByCategory.map(([groupLabel, groupEntries]) => (
                <section key={groupLabel} className="p-5 space-y-2.5">
                  <h3 className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    {groupLabel}{' '}
                    <span className="font-mono-num font-normal text-[#6e7887] dark:text-[#8b98a8]">
                      ({groupEntries.length})
                    </span>
                  </h3>
                  <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] pl-4 border-l border-[#e3e6ea] dark:border-[#2a3441]">
                    {groupEntries.map((entry) => {
                      const active = selectedEntry?.term.id === entry.term.id;
                      return (
                        <li key={entry.term.id}>
                          <button
                            type="button"
                            onClick={() => onSelectTag(entry.term.id)}
                            className={`w-full py-2 px-2.5 -mx-2.5 rounded-[4px] text-left flex items-center justify-between gap-3 text-[13px] ${
                              active
                                ? 'bg-[#f4f8f6] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6] font-semibold'
                                : 'text-[#121820] dark:text-[#e8edf3] hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430]'
                            }`}
                          >
                            <span>{entry.term.label}</span>
                            <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                              {entry.workCount} {entry.workCount === 1 ? 'obra' : 'obras'} ·{' '}
                              {entry.readCount} {entry.readCount === 1 ? 'lida' : 'lidas'} ·{' '}
                              {entry.connectionCount} conex.
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <div className="p-5 space-y-5">
              <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                O tamanho de cada palavra é proporcional à quantidade de obras distintas (cópias
                extras não aumentam o peso). Abaixo, a lista equivalente para navegação por teclado.
              </p>

              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-3 py-4 border-y border-[#eef0f3] dark:border-[#222b36]">
                {entries.map((entry) => {
                  const active = selectedEntry?.term.id === entry.term.id;
                  const ratio = entry.workCount / maxWorks;
                  const fontSize = Math.round(13 + ratio * 18);
                  return (
                    <button
                      key={entry.term.id}
                      type="button"
                      onClick={() => onSelectTag(entry.term.id)}
                      style={{ fontSize: `${fontSize}px` }}
                      className={`font-display leading-tight transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[3px] px-1 ${
                        active
                          ? 'text-[#1e5641] dark:text-[#6fd1a6] underline underline-offset-4'
                          : entry.term.origin === 'pessoal'
                          ? 'text-[#2e5a88] dark:text-[#7fb0e3] hover:opacity-75'
                          : entry.term.category === 'aviso'
                          ? 'text-[#8b2635] dark:text-[#f08b97] hover:opacity-75'
                          : 'text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6]'
                      }`}
                    >
                      {entry.term.label}
                      <span className="font-mono-num text-[10px] text-[#6e7887] dark:text-[#8b98a8] ml-1 align-super">
                        {entry.workCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                  Lista equivalente por teclado
                </div>
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] text-[12.5px]">
                  {entries.map((entry) => (
                    <li key={`kbd-${entry.term.id}`} className="py-1.5 flex justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectTag(entry.term.id)}
                        className="text-left hover:text-[#1e5641] dark:hover:text-[#6fd1a6] font-medium"
                      >
                        {entry.term.label}{' '}
                        <span className="font-normal text-[#6e7887] dark:text-[#8b98a8]">
                          ({entry.term.origin === 'arco' ? `ARCO · ${entry.term.categoryLabel}` : 'Tag pessoal'})
                        </span>
                      </button>
                      <span className="font-mono-num text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                        {entry.workCount} {entry.workCount === 1 ? 'obra' : 'obras'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Detail side panel */}
        <aside className="lg:col-span-4 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px]">
          {selectedEntry ? (
            renderTermDetail(selectedEntry)
          ) : (
            <div className="p-5 text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
              Selecione um termo para ver sua origem, definição e ações.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

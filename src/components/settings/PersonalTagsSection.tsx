import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  GitMerge,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  ArcoTermRecord,
  DISCRETE_TAG_COLORS,
  PersonalTagRecord,
  PersonalTagScope,
  findArcoHomonymForTag,
  mergePersonalTags,
  normalizeArcoText,
  simulateMergePreview,
} from '../../data/settingsArcoPreview';

interface PersonalTagsSectionProps {
  tags: PersonalTagRecord[];
  arcoTerms: ArcoTermRecord[];
  search: string;
  scopeFilter: 'todas' | PersonalTagScope;
  categoryFilter: string;
  onChangeSearch: (q: string) => void;
  onChangeScopeFilter: (s: 'todas' | PersonalTagScope) => void;
  onChangeCategoryFilter: (c: string) => void;
  onChangeTags: (next: PersonalTagRecord[]) => void;
  onInspectArcoTerm: (term: ArcoTermRecord) => void;
}

export function PersonalTagsSection({
  tags,
  arcoTerms,
  search,
  scopeFilter,
  categoryFilter,
  onChangeSearch,
  onChangeScopeFilter,
  onChangeCategoryFilter,
  onChangeTags,
  onInspectArcoTerm,
}: PersonalTagsSectionProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectTagId, setInspectTagId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newScope, setNewScope] = useState<PersonalTagScope>('obra');
  const [newCategory, setNewCategory] = useState('Curadoria pessoal');
  const [newColor, setNewColor] = useState(DISCRETE_TAG_COLORS[0].value);

  // Rename / group draft
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editColor, setEditColor] = useState('');

  // Merge state
  const [mergeSurvivorId, setMergeSurvivorId] = useState<string>('');
  const [mergeFinalName, setMergeFinalName] = useState<string>('');
  const [mergeFinalCategory, setMergeFinalCategory] = useState<string>('');
  const [mergeFinalColor, setMergeFinalColor] = useState<string>(DISCRETE_TAG_COLORS[0].value);

  const categories = useMemo(() => {
    const set = new Set<string>();
    tags.forEach((t) => set.add(t.category));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [tags]);

  const filteredTags = useMemo(() => {
    const norm = normalizeArcoText(search);
    return tags.filter((tag) => {
      if (scopeFilter !== 'todas' && tag.scope !== scopeFilter) return false;
      if (categoryFilter !== 'todas' && tag.category !== categoryFilter) return false;
      if (!norm) return true;
      return (
        normalizeArcoText(tag.name).includes(norm) ||
        normalizeArcoText(tag.category).includes(norm)
      );
    });
  }, [tags, search, scopeFilter, categoryFilter]);

  const obraTags = filteredTags.filter((t) => t.scope === 'obra');
  const leituraTags = filteredTags.filter((t) => t.scope === 'leitura');

  const inspectedTag = tags.find((t) => t.id === inspectTagId) ?? null;

  const mergePreview = useMemo(
    () => simulateMergePreview(tags, selectedIds, mergeFinalName),
    [tags, selectedIds, mergeFinalName]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openMergeDialog = () => {
    if (selectedIds.length < 2) return;
    const first = tags.find((t) => t.id === selectedIds[0]);
    const preferred =
      tags.find((t) => selectedIds.includes(t.id) && /[áéíóúãõç]/i.test(t.name)) ?? first;
    if (!preferred) return;
    setMergeSurvivorId(preferred.id);
    setMergeFinalName(preferred.name);
    setMergeFinalCategory(preferred.category);
    setMergeFinalColor(preferred.color);
    setMergeOpen(true);
  };

  const handleConfirmMerge = () => {
    const sourceNames = mergePreview.sourceTags.map((t) => `“${t.name}”`).join(' + ');
    const homonym = findArcoHomonymForTag(mergeFinalName, arcoTerms);
    const next = mergePersonalTags(
      tags,
      selectedIds,
      mergeSurvivorId,
      mergeFinalName,
      mergeFinalCategory,
      mergeFinalColor
    );
    onChangeTags(next);
    setSelectedIds([]);
    setMergeOpen(false);
    setInspectTagId(mergeSurvivorId);
    setNotice(
      homonym
        ? `Simulação concluída: ${sourceNames} combinadas em “${mergeFinalName}”. O termo ARCO homônimo “${homonym.name}” (${homonym.code}) foi preservado intacto.`
        : `Simulação concluída: ${sourceNames} combinadas em “${mergeFinalName}” (${mergePreview.uniqueWorks.length} obra(s), ${mergePreview.uniqueReadings.length} leitura(s)).`
    );
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: PersonalTagRecord = {
      id: `tag-custom-${Date.now()}`,
      name: newName.trim(),
      scope: newScope,
      category: newCategory.trim() || 'Sem categoria',
      color: newColor,
      workUsages: [],
      readingUsages: [],
    };
    onChangeTags([created, ...tags]);
    const homonym = findArcoHomonymForTag(created.name, arcoTerms);
    setNotice(
      homonym
        ? `Tag pessoal “${created.name}” criada em memória. Aviso de origem: existe um termo ARCO com o mesmo nome (${homonym.code}); ambos permanecem separados.`
        : `Tag pessoal “${created.name}” criada em memória.`
    );
    setNewName('');
    setCreateOpen(false);
  };

  const startEdit = (tag: PersonalTagRecord) => {
    setEditingTagId(tag.id);
    setEditName(tag.name);
    setEditCategory(tag.category);
    setEditColor(tag.color);
  };

  const commitEdit = (tagId: string) => {
    if (!editName.trim()) return;
    onChangeTags(
      tags.map((t) =>
        t.id === tagId
          ? {
              ...t,
              name: editName.trim(),
              category: editCategory.trim() || t.category,
              color: editColor || t.color,
            }
          : t
      )
    );
    setEditingTagId(null);
    setNotice(`Tag atualizada para “${editName.trim()}” (somente na prévia).`);
  };

  const renderGroup = (title: string, description: string, list: PersonalTagRecord[]) => {
    if (list.length === 0) return null;
    return (
      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h4 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              {title}{' '}
              <span className="font-mono-num text-[12px] font-normal text-[#6e7887] dark:text-[#8b98a8]">
                ({list.length})
              </span>
            </h4>
            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">{description}</p>
          </div>
        </div>

        <div className="border-t border-[#e3e6ea] dark:border-[#26303d] divide-y divide-[#eef0f3] dark:divide-[#222b36]">
          {list.map((tag) => {
            const checked = selectedIds.includes(tag.id);
            const homonym = findArcoHomonymForTag(tag.name, arcoTerms);
            const isEditing = editingTagId === tag.id;
            const isInspected = inspectTagId === tag.id;

            if (isEditing) {
              return (
                <div
                  key={tag.id}
                  className="py-3 px-2 bg-[#f7f8f9] dark:bg-[#1a222c] flex flex-wrap items-center gap-2.5 text-[13px]"
                >
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    aria-label="Novo nome da tag"
                    className="h-9 px-2.5 rounded-[5px] border border-[#1e5641]/50 bg-white dark:bg-[#0e1217] flex-1 min-w-[160px]"
                  />
                  <input
                    type="text"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    aria-label="Grupo ou categoria da tag"
                    className="h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] w-44"
                  />
                  <select
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    aria-label="Cor discreta"
                    className="h-9 px-2 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                  >
                    {DISCRETE_TAG_COLORS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => commitEdit(tag.id)}
                    className="h-9 px-3 rounded-[5px] bg-[#1e5641] text-white text-[12.5px] font-medium whitespace-nowrap"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTagId(null)}
                    className="h-9 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]"
                  >
                    Cancelar
                  </button>
                </div>
              );
            }

            return (
              <div
                key={tag.id}
                className={`py-2.5 px-2 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 transition-colors ${
                  isInspected
                    ? 'bg-[#eaf2ee]/55 dark:bg-[#1e5641]/15'
                    : 'hover:bg-[#f7f8f9] dark:hover:bg-[#1a222c]'
                }`}
              >
                <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSelect(tag.id)}
                    aria-label={`Selecionar tag ${tag.name} para mesclar`}
                    className="mt-1 sm:mt-0 h-4 w-4 accent-[#1e5641] shrink-0"
                  />
                  <span
                    className="mt-1.5 sm:mt-0 w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: tag.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <button
                        type="button"
                        onClick={() => setInspectTagId(isInspected ? null : tag.id)}
                        className="text-left font-medium text-[13.5px] text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[3px]"
                      >
                        {tag.name}
                      </button>
                      <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                        {tag.category}
                      </span>
                    </div>
                    {homonym && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11.5px] text-[#8c5e28] dark:text-[#e6b376]">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Origem dupla: tag pessoal livre · também existe termo ARCO{' '}
                          <strong className="font-mono-num font-semibold">{homonym.code}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => onInspectArcoTerm(homonym)}
                          className="underline hover:opacity-80 font-medium inline-flex items-center gap-0.5"
                        >
                          Ver no ARCO
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 pl-7 sm:pl-0 shrink-0 text-[12px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
                  <div className="flex items-center gap-3">
                    <span>
                      <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                        {tag.workUsages.length}
                      </strong>{' '}
                      obra(s)
                    </span>
                    <span className="text-[#c2c8d1] dark:text-[#3b4757]" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                        {tag.readingUsages.length}
                      </strong>{' '}
                      leitura(s)
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setInspectTagId(isInspected ? null : tag.id)}
                      className="h-8 px-2 rounded-[4px] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/25 whitespace-nowrap"
                    >
                      {isInspected ? 'Ocultar' : 'Usos'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(tag)}
                      aria-label={`Renomear ou agrupar ${tag.name}`}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-[4px] text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#232d3a]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div>
          <h3 className="font-display text-[22px] font-semibold tracking-[-0.015em] text-[#121820] dark:text-[#e8edf3]">
            Tags pessoais
          </h3>
          <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 max-w-2xl">
            Etiquetas livres criadas por você, separadas das classificações controladas do ARCO.
            Tags homônimas nunca alteram nem substituem termos do vocabulário ARCO.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedIds.length >= 2 && (
            <button
              type="button"
              onClick={openMergeDialog}
              className="h-10 sm:h-9 px-3.5 rounded-[5px] border border-[#1e5641]/40 bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <GitMerge className="w-3.5 h-3.5" />
              Simular mesclagem ({selectedIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setCreateOpen((v) => !v)}
            className="h-10 sm:h-9 px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nova tag
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="px-3.5 py-2.5 rounded-[5px] border border-[#1e5641]/25 dark:border-[#6fd1a6]/30 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[12.5px] text-[#121820] dark:text-[#e8edf3] flex items-start gap-2"
        >
          <Check className="w-4 h-4 mt-0.5 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
          <span className="flex-1">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Fechar aviso"
            className="text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {createOpen && (
        <form
          onSubmit={handleCreateSubmit}
          className="p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#11161d] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Criar nova tag pessoal (em memória)
            </h4>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              aria-label="Fechar formulário"
              className="p-1 text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[13px]">
            <div>
              <label htmlFor="new-tag-name" className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Nome
              </label>
              <input
                id="new-tag-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex.: Favorito de outono"
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
              />
            </div>
            <div>
              <label htmlFor="new-tag-scope" className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Onde aplicar
              </label>
              <select
                id="new-tag-scope"
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as PersonalTagScope)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
              >
                <option value="obra">Ligada à obra</option>
                <option value="leitura">Impressão de leitura</option>
              </select>
            </div>
            <div>
              <label htmlFor="new-tag-cat" className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Categoria
              </label>
              <input
                id="new-tag-cat"
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
              />
            </div>
            <div>
              <label htmlFor="new-tag-color" className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Cor discreta
              </label>
              <select
                id="new-tag-color"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
              >
                {DISCRETE_TAG_COLORS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {newName.trim() && findArcoHomonymForTag(newName, arcoTerms) && (
            <p className="text-[12px] text-[#8c5e28] dark:text-[#e6b376] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Já existe um termo ARCO com este nome. Se continuar, os dois serão mantidos separados com aviso de origem.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-9 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-3.5 rounded-[5px] bg-[#1e5641] text-white text-[12.5px] font-medium"
            >
              Criar tag
            </button>
          </div>
        </form>
      )}

      {/* Search & filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6e7887] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Pesquisar tag pessoal ou categoria..."
            aria-label="Pesquisar tag pessoal ou categoria"
            className="w-full h-10 sm:h-9 pl-9 pr-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filtrar por tipo de tag"
            value={scopeFilter}
            onChange={(e) => onChangeScopeFilter(e.target.value as 'todas' | PersonalTagScope)}
            className="h-10 sm:h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px]"
          >
            <option value="todas">Todos os tipos</option>
            <option value="obra">Ligadas à obra</option>
            <option value="leitura">Impressões de leitura</option>
          </select>

          <select
            aria-label="Filtrar por categoria"
            value={categoryFilter}
            onChange={(e) => onChangeCategoryFilter(e.target.value)}
            className="h-10 sm:h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px]"
          >
            <option value="todas">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedIds.length === 1 && (
        <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] flex items-center justify-between gap-2 px-3 py-2 rounded-[5px] bg-[#f7f8f9] dark:bg-[#1a222c] border border-[#e3e6ea] dark:border-[#26303d]">
          <span>Selecione mais uma tag para simular a mesclagem de grafias.</span>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="text-[#1e5641] dark:text-[#6fd1a6] font-medium hover:underline"
          >
            Limpar seleção
          </button>
        </div>
      )}

      {/* Groups */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className={inspectedTag ? 'xl:col-span-2 space-y-6' : 'xl:col-span-3 space-y-6'}>
          {filteredTags.length === 0 ? (
            <div className="py-10 text-center border-y border-[#e3e6ea] dark:border-[#26303d] space-y-2">
              <p className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
                Nenhuma tag pessoal corresponde à busca atual.
              </p>
              <button
                type="button"
                onClick={() => {
                  onChangeSearch('');
                  onChangeScopeFilter('todas');
                  onChangeCategoryFilter('todas');
                }}
                className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <>
              {renderGroup(
                'Etiquetas ligadas à obra',
                'Acompanhamento curatorial do livro em todas as leituras.',
                obraTags
              )}
              {renderGroup(
                'Impressões de uma leitura específica',
                'Sentimentos ou lembretes pessoais registrados por leitura (ex.: “Quero reler”, “Me fez chorar”).',
                leituraTags
              )}
            </>
          )}
        </div>

        {/* Inline usage consultation panel */}
        {inspectedTag && (
          <aside
            aria-label={`Usos de ${inspectedTag.name}`}
            className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-4 space-y-4"
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
              <div>
                <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                  Tag pessoal · {inspectedTag.scope === 'obra' ? 'Obra' : 'Impressão de leitura'}
                </div>
                <h5 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: inspectedTag.color }}
                    aria-hidden="true"
                  />
                  {inspectedTag.name}
                </h5>
              </div>
              <button
                type="button"
                onClick={() => setInspectTagId(null)}
                aria-label="Fechar painel de usos"
                className="p-1 text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const homonym = findArcoHomonymForTag(inspectedTag.name, arcoTerms);
              if (!homonym) return null;
              return (
                <div className="p-3 rounded-[5px] border border-[#8c5e28]/30 bg-[#fdf8f0] dark:bg-[#2a2216] text-[12px] text-[#5e3d16] dark:text-[#f0c790] space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Homônimo no ARCO preservado
                  </div>
                  <p>
                    Esta etiqueta livre coexiste com o termo controlado{' '}
                    <strong>{homonym.name}</strong> ({homonym.code}) na dimensão {homonym.dimension}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onInspectArcoTerm(homonym)}
                    className="font-medium underline inline-flex items-center gap-1 pt-0.5"
                  >
                    Abrir termo no Gerenciador do ARCO
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              );
            })()}

            <div className="space-y-2">
              <h6 className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Obras relacionadas ({inspectedTag.workUsages.length})
              </h6>
              {inspectedTag.workUsages.length === 0 ? (
                <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                  Nenhuma obra vinculada diretamente.
                </p>
              ) : (
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] text-[12.5px]">
                  {inspectedTag.workUsages.map((u) => (
                    <li key={u.id} className="py-1.5">
                      <div className="font-medium text-[#121820] dark:text-[#e8edf3]">{u.title}</div>
                      <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">{u.subtitle}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2">
              <h6 className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Usos em leituras ({inspectedTag.readingUsages.length})
              </h6>
              {inspectedTag.readingUsages.length === 0 ? (
                <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                  Nenhum registro de leitura com esta tag.
                </p>
              ) : (
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] text-[12.5px]">
                  {inspectedTag.readingUsages.map((u) => (
                    <li key={u.id} className="py-1.5 flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium text-[#121820] dark:text-[#e8edf3] truncate">
                          {u.title}
                        </div>
                        <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                          {u.subtitle}
                        </div>
                      </div>
                      {u.dateLabel && (
                        <span className="font-mono-num text-[11px] text-[#6e7887] shrink-0">
                          {u.dateLabel}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Merge simulation modal */}
      {mergeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <button
            type="button"
            aria-label="Fechar prévia de mesclagem"
            onClick={() => setMergeOpen(false)}
            className="fixed inset-0"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Simular mesclagem de etiquetas pessoais"
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
              <div>
                <h4 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Prévia da mesclagem de tags
                </h4>
                <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                  Simulação em memória · nenhuma alteração é gravada no catálogo real.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMergeOpen(false)}
                aria-label="Fechar"
                className="p-1 text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-[13px]">
              <div>
                <span className="text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf]">
                  Etiquetas que serão combinadas:
                </span>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[#121820] dark:text-[#e8edf3]">
                  {mergePreview.sourceTags.map((t, idx) => (
                    <span key={t.id} className="inline-flex items-center gap-1.5 font-medium">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: t.color }}
                        aria-hidden="true"
                      />
                      {t.name}
                      {idx < mergePreview.sourceTags.length - 1 && (
                        <span className="text-[#8a94a3] font-normal ml-0.5">+</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="merge-final-name"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Nome que ficará
                  </label>
                  <input
                    id="merge-final-name"
                    type="text"
                    value={mergeFinalName}
                    onChange={(e) => setMergeFinalName(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="merge-final-cat"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Categoria final
                  </label>
                  <input
                    id="merge-final-cat"
                    type="text"
                    value={mergeFinalCategory}
                    onChange={(e) => setMergeFinalCategory(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                  Usar registro base de:
                </span>
                <div className="flex flex-wrap gap-2">
                  {mergePreview.sourceTags.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setMergeSurvivorId(t.id);
                        setMergeFinalName(t.name);
                        setMergeFinalCategory(t.category);
                        setMergeFinalColor(t.color);
                      }}
                      className={`h-8 px-2.5 rounded-[4px] border text-[12.5px] font-medium ${
                        mergeSurvivorId === t.id
                          ? 'border-[#1e5641] bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                          : 'border-[#d6dbe2] dark:border-[#2e3a48] text-[#4e5968] dark:text-[#a7b1bf]'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const homonym = findArcoHomonymForTag(mergeFinalName, arcoTerms);
                if (!homonym) return null;
                return (
                  <div className="p-3 rounded-[5px] border border-[#8c5e28]/30 bg-[#fdf8f0] dark:bg-[#2a2216] text-[12px] text-[#5e3d16] dark:text-[#f0c790] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>
                      Aviso de origem: a classificação ARCO <strong>“{homonym.name}”</strong> (
                      <span className="font-mono-num">{homonym.code}</span>) tem o mesmo nome, mas{' '}
                      <strong>continuará intacta e separada</strong> desta união de tags pessoais.
                    </span>
                  </div>
                );
              })()}

              <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2 text-[12.5px]">
                <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Registros afetados (sem duplicar vínculos):
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mb-1">
                      Obras ({mergePreview.uniqueWorks.length})
                    </div>
                    <ul className="space-y-0.5 text-[#121820] dark:text-[#e8edf3]">
                      {mergePreview.uniqueWorks.length === 0 ? (
                        <li className="text-[#6e7887]">Nenhuma</li>
                      ) : (
                        mergePreview.uniqueWorks.map((w) => <li key={w.id}>{w.title}</li>)
                      )}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mb-1">
                      Leituras ({mergePreview.uniqueReadings.length})
                    </div>
                    <ul className="space-y-0.5 text-[#121820] dark:text-[#e8edf3]">
                      {mergePreview.uniqueReadings.length === 0 ? (
                        <li className="text-[#6e7887]">Nenhuma</li>
                      ) : (
                        mergePreview.uniqueReadings.map((r) => <li key={r.id}>{r.title}</li>)
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMergeOpen(false)}
                className="h-9 px-3.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!mergeFinalName.trim()}
                onClick={handleConfirmMerge}
                className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] disabled:opacity-45 text-white text-[13px] font-medium"
              >
                Confirmar simulação de mesclagem
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

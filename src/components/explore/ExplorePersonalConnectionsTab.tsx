import { useEffect, useMemo, useState } from 'react';
import {
  EyeOff,
  Link2,
  Pencil,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  PREVIEW_WORKS,
  PreviewPersonalConnection,
  PreviewReference,
  PreviewTerm,
  REFERENCE_KIND_LABELS,
  ReferenceKind,
  computeLibraryVsReferencesCounts,
} from '../../data/explorePreview';

interface ExplorePersonalConnectionsTabProps {
  connections: PreviewPersonalConnection[];
  references: PreviewReference[];
  terms: PreviewTerm[];
  hideSpoilers: boolean;
  editingConnectionId: string | null;
  draftSeedTermId: string | null;
  onClearEditingSeed: () => void;
  onSaveConnection: (connection: PreviewPersonalConnection) => void;
  onDeleteConnection: (connectionId: string) => void;
  onAddCustomReference: (ref: PreviewReference) => void;
  onViewConnectionOnMap: (connection: PreviewPersonalConnection) => void;
}

export function ExplorePersonalConnectionsTab({
  connections,
  references,
  terms,
  hideSpoilers,
  editingConnectionId,
  draftSeedTermId,
  onClearEditingSeed,
  onSaveConnection,
  onDeleteConnection,
  onAddCustomReference,
  onViewConnectionOnMap,
}: ExplorePersonalConnectionsTabProps) {
  const [sortBy, setSortBy] = useState<'data' | 'titulo' | 'tema'>('data');
  const [formOpen, setFormOpen] = useState(false);
  const [activeEditId, setActiveEditId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [explanation, setExplanation] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [hasSpoiler, setHasSpoiler] = useState(false);
  const [selectedRefIds, setSelectedRefIds] = useState<string[]>([]);
  const [selectedTermIds, setSelectedTermIds] = useState<string[]>([]);
  const [formError, setFormError] = useState('');

  // Quick custom reference inline creator
  const [newRefKind, setNewRefKind] = useState<ReferenceKind>('filme');
  const [newRefTitle, setNewRefTitle] = useState('');

  const refById = useMemo(() => new Map(references.map((r) => [r.id, r])), [references]);
  const termById = useMemo(() => new Map(terms.map((t) => [t.id, t])), [terms]);

  const totals = useMemo(
    () => computeLibraryVsReferencesCounts(PREVIEW_WORKS, references),
    [references]
  );

  // Open editor automatically when navigated from map detail panel
  useEffect(() => {
    if (editingConnectionId) {
      const target = connections.find((c) => c.id === editingConnectionId);
      if (target) {
        setActiveEditId(target.id);
        setTitle(target.title);
        setExplanation(target.explanation);
        setTagsRaw(target.tags.join(', '));
        setLinkUrl(target.linkUrl);
        setHasSpoiler(target.hasSpoiler);
        setSelectedRefIds([...target.referenceIds]);
        setSelectedTermIds(target.termIds ? [...target.termIds] : []);
        setFormError('');
        setFormOpen(true);
      }
      onClearEditingSeed();
    } else if (draftSeedTermId) {
      const seedTerm = termById.get(draftSeedTermId);
      setActiveEditId(null);
      setTitle(seedTerm ? `Ligação sobre ${seedTerm.label}` : '');
      setExplanation('');
      setTagsRaw(seedTerm ? seedTerm.label.toLowerCase() : '');
      setLinkUrl('');
      setHasSpoiler(false);
      setSelectedRefIds([]);
      setSelectedTermIds(draftSeedTermId ? [draftSeedTermId] : []);
      setFormError('');
      setFormOpen(true);
      onClearEditingSeed();
    }
  }, [connections, draftSeedTermId, editingConnectionId, onClearEditingSeed, termById]);

  const sortedConnections = useMemo(() => {
    const copy = [...connections];
    if (sortBy === 'titulo') {
      return copy.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    }
    if (sortBy === 'tema') {
      return copy.sort((a, b) => (a.tags[0] ?? 'zzz').localeCompare(b.tags[0] ?? 'zzz', 'pt-BR'));
    }
    return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [connections, sortBy]);

  const openNewForm = () => {
    setActiveEditId(null);
    setTitle('');
    setExplanation('');
    setTagsRaw('');
    setLinkUrl('');
    setHasSpoiler(false);
    setSelectedRefIds([]);
    setSelectedTermIds([]);
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (conn: PreviewPersonalConnection) => {
    setActiveEditId(conn.id);
    setTitle(conn.title);
    setExplanation(conn.explanation);
    setTagsRaw(conn.tags.join(', '));
    setLinkUrl(conn.linkUrl);
    setHasSpoiler(conn.hasSpoiler);
    setSelectedRefIds([...conn.referenceIds]);
    setSelectedTermIds(conn.termIds ? [...conn.termIds] : []);
    setFormError('');
    setFormOpen(true);
  };

  const toggleRef = (refId: string) => {
    setSelectedRefIds((prev) =>
      prev.includes(refId) ? prev.filter((id) => id !== refId) : [...prev, refId]
    );
  };

  const toggleTerm = (termId: string) => {
    setSelectedTermIds((prev) =>
      prev.includes(termId) ? prev.filter((id) => id !== termId) : [...prev, termId]
    );
  };

  const handleCreateCustomRef = () => {
    const clean = newRefTitle.trim();
    if (!clean) return;
    const id = `ref-custom-${Date.now()}`;
    onAddCustomReference({
      id,
      kind: newRefKind,
      title: clean,
      subtitle: `${REFERENCE_KIND_LABELS[newRefKind]} (adicionada em memória)`,
    });
    setSelectedRefIds((prev) => [...prev, id]);
    setNewRefTitle('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Informe um nome para a conexão pessoal.');
      return;
    }
    if (selectedRefIds.length + selectedTermIds.length < 2) {
      setFormError('Selecione pelo menos duas referências ou termos para criar a ligação.');
      return;
    }
    const cleanLink = linkUrl.trim();
    if (cleanLink && !/^https?:\/\//i.test(cleanLink)) {
      setFormError('O link opcional deve começar com http:// ou https://.');
      return;
    }

    onSaveConnection({
      id: activeEditId ?? `pc-${Date.now()}`,
      title: title.trim(),
      explanation: explanation.trim(),
      tags: tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      linkUrl: cleanLink,
      hasSpoiler,
      createdAt:
        activeEditId
          ? connections.find((c) => c.id === activeEditId)?.createdAt ??
            new Date().toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
      referenceIds: selectedRefIds,
      termIds: selectedTermIds,
    });
    setFormOpen(false);
    setActiveEditId(null);
    setFormError('');
  };

  return (
    <div className="space-y-5">
      {/* Header strip proving external references never enter total books */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div className="space-y-0.5">
          <div className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
            <strong className="text-[#121820] dark:text-[#e8edf3]">
              {totals.distinctBooks} livros distintos
            </strong>{' '}
            ({totals.totalPhysicalCopies} exemplares) ·{' '}
            <strong className="text-[#121820] dark:text-[#e8edf3]">
              {totals.externalReferences} referências externas
            </strong>{' '}
            ({totals.byKind.filme} filme · {totals.byKind.jogo} jogo · {totals.byKind.acontecimento}{' '}
            acontecimento · {totals.byKind.conceito} conceito)
          </div>
          <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
            Filmes, jogos, acontecimentos históricos e conceitos nunca entram no total de livros nem
            alteram contagens de coocorrência.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <select
            aria-label="Ordenar conexões pessoais"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'data' | 'titulo' | 'tema')}
            className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px]"
          >
            <option value="data">Ordenar por data</option>
            <option value="titulo">Ordenar por título</option>
            <option value="tema">Ordenar por tema</option>
          </select>
          <button
            type="button"
            onClick={openNewForm}
            className="h-9 px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nova conexão
          </button>
        </div>
      </div>

      {/* Create / Edit form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="border border-[#1e5641]/40 dark:border-[#3b9c76]/40 bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4 text-[13px]"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#eef0f3] dark:border-[#222b36]">
            <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              {activeEditId ? 'Editar conexão pessoal' : 'Nova conexão pessoal'}
            </h3>
            <button
              type="button"
              aria-label="Fechar editor de conexão pessoal"
              onClick={() => setFormOpen(false)}
              className="h-8 w-8 inline-flex items-center justify-center rounded-[5px] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-2.5 rounded-[4px] border border-[#8b2635]/40 bg-[#8b2635]/10 text-[#8b2635] dark:text-[#f08b97] text-[12.5px]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="pc-title"
                className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Nome da ligação *
              </label>
              <input
                id="pc-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Honra, família e ruptura"
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
              />
            </div>

            <div>
              <label
                htmlFor="pc-tags"
                className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Tags (separadas por vírgula)
              </label>
              <input
                id="pc-tags"
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="honra, família, memória"
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="pc-explanation"
                className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Explicação escrita por mim
              </label>
              <textarea
                id="pc-explanation"
                rows={3}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Escreva com suas palavras por que estas referências se aproximam..."
                className="w-full p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
              />
            </div>

            <div>
              <label
                htmlFor="pc-link"
                className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Link opcional
              </label>
              <input
                id="pc-link"
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
              />
            </div>

            <div className="flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 text-[12.5px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasSpoiler}
                  onChange={(e) => setHasSpoiler(e.target.checked)}
                  className="accent-[#1e5641]"
                />
                Contém spoiler (ocultar quando o filtro de spoilers estiver ativo)
              </label>
            </div>
          </div>

          {/* Reference multi-select */}
          <div className="space-y-2.5 pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
            <div className="text-[12px] font-medium text-[#121820] dark:text-[#e8edf3]">
              Selecione duas ou mais referências ({selectedRefIds.length + selectedTermIds.length}{' '}
              selecionadas)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
              {references.map((ref) => {
                const checked = selectedRefIds.includes(ref.id);
                return (
                  <label
                    key={ref.id}
                    className={`flex items-start gap-2 p-2 rounded-[4px] border text-[12px] cursor-pointer ${
                      checked
                        ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#f4f8f6] dark:bg-[#14261f]'
                        : 'border-[#e3e6ea] dark:border-[#2a3441]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRef(ref.id)}
                      className="mt-0.5 accent-[#1e5641]"
                    />
                    <span className="min-w-0">
                      <strong className="block truncate text-[#121820] dark:text-[#e8edf3]">
                        {ref.title}
                      </strong>
                      <span className="text-[#6e7887] dark:text-[#8b98a8]">
                        {REFERENCE_KIND_LABELS[ref.kind]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            {/* Optional quick terms link */}
            <div className="pt-2 space-y-1.5">
              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Ou vincule termos diretamente (não altera contagens automáticas de coocorrência):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {terms.slice(0, 8).map((t) => {
                  const active = selectedTermIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTerm(t.id)}
                      className={`h-7 px-2 rounded-[4px] border text-[11.5px] font-medium ${
                        active
                          ? 'border-[#1e5641] bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                          : 'border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Add custom external reference */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <select
                aria-label="Tipo de nova referência externa"
                value={newRefKind}
                onChange={(e) => setNewRefKind(e.target.value as ReferenceKind)}
                className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px]"
              >
                <option value="filme">Filme</option>
                <option value="jogo">Jogo</option>
                <option value="acontecimento">Acontecimento histórico</option>
                <option value="conceito">Conceito</option>
              </select>
              <input
                type="text"
                value={newRefTitle}
                onChange={(e) => setNewRefTitle(e.target.value)}
                placeholder="Adicionar nova referência externa..."
                aria-label="Nome da nova referência externa"
                className="flex-1 min-w-[180px] h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12px]"
              />
              <button
                type="button"
                onClick={handleCreateCustomRef}
                className="h-8 px-3 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
              >
                Incluir referência
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#eef0f3] dark:border-[#222b36]">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white font-medium"
            >
              Salvar conexão
            </button>
          </div>
        </form>
      )}

      {/* Connections list */}
      {sortedConnections.length === 0 ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 text-center space-y-2">
          <p className="font-display text-[19px] text-[#121820] dark:text-[#e8edf3]">
            Nenhuma conexão pessoal registrada
          </p>
          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
            Suas obras e referências externas permanecem preservadas. Crie uma nova conexão quando
            quiser relacioná-las.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {sortedConnections.map((conn) => {
            const isSpoilerHidden = conn.hasSpoiler && hideSpoilers;
            const refItems = conn.referenceIds
              .map((id) => refById.get(id))
              .filter((r): r is PreviewReference => Boolean(r));
            const linkedTerms = (conn.termIds ?? [])
              .map((id) => termById.get(id))
              .filter((t): t is PreviewTerm => Boolean(t));

            return (
              <article
                key={conn.id}
                className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                      <span className="inline-flex items-center gap-1 text-[#b47b1e] dark:text-[#d9a441] font-medium">
                        <Link2 className="w-3.5 h-3.5" />
                        Associação pessoal
                      </span>
                      <span>·</span>
                      <span className="font-mono-num">{conn.createdAt}</span>
                      {conn.tags.length > 0 && (
                        <>
                          <span>·</span>
                          <span>{conn.tags.join(', ')}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                      {conn.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onViewConnectionOnMap(conn)}
                      className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#f2f7f4] dark:hover:bg-[#1c2430] inline-flex items-center gap-1"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Ver no mapa
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(conn)}
                      aria-label={`Editar conexão ${conn.title}`}
                      className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] inline-flex items-center gap-1 hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar
                    </button>
                    {confirmDeleteId === conn.id ? (
                      <div className="inline-flex items-center gap-1 text-[12px]">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteConnection(conn.id);
                            setConfirmDeleteId(null);
                          }}
                          className="h-8 px-2.5 rounded-[4px] bg-[#8b2635] text-white font-medium"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441]"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(conn.id)}
                        aria-label={`Desfazer vínculo ${conn.title}`}
                        className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#8b2635]/10 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Desfazer vínculo
                      </button>
                    )}
                  </div>
                </div>

                {/* References list */}
                <div className="text-[13px] text-[#121820] dark:text-[#e8edf3] leading-relaxed">
                  {refItems.map((r, i) => (
                    <span key={r.id}>
                      {i > 0 && <span className="text-[#6e7887] mx-1.5">·</span>}
                      <strong>{r.title}</strong>{' '}
                      <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                        ({REFERENCE_KIND_LABELS[r.kind]})
                      </span>
                    </span>
                  ))}
                  {linkedTerms.map((t) => (
                    <span key={t.id}>
                      <span className="text-[#6e7887] mx-1.5">·</span>
                      <strong>{t.label}</strong>{' '}
                      <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                        ({t.categoryLabel})
                      </span>
                    </span>
                  ))}
                </div>

                {/* User note */}
                <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
                  {isSpoilerHidden ? (
                    <div className="inline-flex items-center gap-2 text-[12.5px] text-[#8b2635] dark:text-[#f08b97]">
                      <EyeOff className="w-4 h-4 shrink-0" />
                      Anotação com spoiler ocultada pela preferência do mapa.
                    </div>
                  ) : conn.explanation ? (
                    <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                      {conn.explanation}
                    </p>
                  ) : (
                    <p className="text-[12.5px] italic text-[#6e7887] dark:text-[#8b98a8]">
                      Motivo em aberto — clique em “Editar” para registrar por que você aproximou
                      estas obras e referências.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

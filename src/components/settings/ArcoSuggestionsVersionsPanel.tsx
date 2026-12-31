import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Download,
  History,
  Link2,
  Plus,
  X,
} from 'lucide-react';
import {
  ARCO_DIMENSIONS,
  ARCO_STATUS_LABELS,
  ARCO_SUGGESTION_STATUS_LABELS,
  ArcoDimensionCode,
  ArcoSuggestionRecord,
  ArcoTermRecord,
  ArcoVersionHistoryEntry,
  OriginBookDraft,
  buildArcoExportPreviewText,
  findSimilarTermsForSuggestion,
  getDimensionMeta,
} from '../../data/settingsArcoPreview';

interface ArcoSuggestionsVersionsPanelProps {
  mode: 'sugestoes' | 'versoes';
  terms: ArcoTermRecord[];
  suggestions: ArcoSuggestionRecord[];
  versionHistory: ArcoVersionHistoryEntry[];
  originBookDraft: OriginBookDraft;
  onUpdateOriginBookDraft: (next: OriginBookDraft) => void;
  onAddSuggestionFromBook: (suggestion: ArcoSuggestionRecord) => void;
  onCreateDraftFromSuggestion: (suggestion: ArcoSuggestionRecord) => void;
  onLinkSuggestionToTerm: (suggestionId: string, termId: string) => void;
  onKeepSuggestionInReview: (suggestionId: string) => void;
  onInspectTerm: (term: ArcoTermRecord) => void;
}

export function ArcoSuggestionsVersionsPanel({
  mode,
  terms,
  suggestions,
  versionHistory,
  originBookDraft,
  onUpdateOriginBookDraft,
  onAddSuggestionFromBook,
  onCreateDraftFromSuggestion,
  onLinkSuggestionToTerm,
  onKeepSuggestionInReview,
  onInspectTerm,
}: ArcoSuggestionsVersionsPanelProps) {
  const [linkingSuggestionId, setLinkingSuggestionId] = useState<string | null>(null);
  const [linkTargetTermId, setLinkTargetTermId] = useState<string>('');
  const [exportPreviewOpen, setExportPreviewOpen] = useState(false);
  const [exportDimension, setExportDimension] = useState<ArcoDimensionCode | 'todas'>('todas');
  const [bookEditorOpen, setBookEditorOpen] = useState(false);
  const [sugFormOpen, setSugFormOpen] = useState(false);
  const [sugName, setSugName] = useState('');
  const [sugDimension, setSugDimension] = useState<ArcoDimensionCode>('T');
  const [sugContext, setSugContext] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const exportCsvPreview = useMemo(
    () => buildArcoExportPreviewText(terms, exportDimension),
    [terms, exportDimension]
  );

  const handleBookSuggestionSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!sugName.trim()) return;
    const created: ArcoSuggestionRecord = {
      id: `sug-book-${Date.now()}`,
      proposedName: sugName.trim(),
      dimension: sugDimension,
      context: sugContext.trim() || 'Sugestão enviada durante a edição da ficha do livro.',
      originBookId: originBookDraft.bookId,
      originBookTitle: originBookDraft.title,
      originBookAuthor: originBookDraft.author,
      originLocation: originBookDraft.shelfCode,
      originContextLabel: 'Ficha do livro · Prévia de edição',
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'pendente',
      fromLibraryRecord: true,
    };
    onAddSuggestionFromBook(created);
    setSugName('');
    setSugContext('');
    setSugFormOpen(false);
    setNotice(
      `Sugestão “${created.proposedName}” enviada como Pendente (não validada). Todos os campos do livro continuam preservados.`
    );
  };

  if (mode === 'versoes') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Histórico e comparação de versões
            </h4>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Compare mudanças de nome, código, definição e relações por data antes de revisar os usos afetados.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setExportPreviewOpen(true)}
            className="h-9 px-3.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
            Prévia de exportação
          </button>
        </div>

        <div className="border-t border-[#e3e6ea] dark:border-[#26303d] divide-y divide-[#e3e6ea] dark:divide-[#26303d]">
          {versionHistory.map((entry) => {
            const liveTerm = terms.find((t) => t.id === entry.termId);
            return (
              <article key={entry.id} className="py-4 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <History className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6] self-center" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => liveTerm && onInspectTerm(liveTerm)}
                      className="font-semibold text-[14px] text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline"
                    >
                      {liveTerm?.name ?? entry.termName}
                    </button>
                    <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                      {liveTerm?.code ?? entry.termCode} · v{entry.versionFrom} → v{entry.versionTo}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                    {entry.date} · <strong className="text-[#121820] dark:text-[#e8edf3]">{entry.affectedUses}</strong> uso(s) afetado(s)
                  </div>
                </div>

                <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">{entry.summary}</p>

                <div className="divide-y divide-[#eef0f3] dark:divide-[#222b36] border border-[#e3e6ea] dark:border-[#26303d] rounded-[5px] bg-[#fafafa] dark:bg-[#11161d]">
                  {entry.diffs.map((diff, idx) => (
                    <div
                      key={`${entry.id}-${idx}`}
                      className="grid grid-cols-1 md:grid-cols-[160px_1fr_1fr] gap-2 px-3 py-2 text-[12px]"
                    >
                      <div className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">
                        {diff.label}
                      </div>
                      <div className="text-[#8b2635] dark:text-[#f0a3ad]">
                        <span className="text-[10.5px] text-[#6e7887] mr-1">Antes:</span>
                        {diff.before}
                      </div>
                      <div className="text-[#1e5641] dark:text-[#80d8b2]">
                        <span className="text-[10.5px] text-[#6e7887] mr-1">Depois:</span>
                        {diff.after}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        {/* Export preview modal */}
        {exportPreviewOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
            <button
              type="button"
              aria-label="Fechar prévia de exportação"
              onClick={() => setExportPreviewOpen(false)}
              className="fixed inset-0"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Prévia de exportação das tabelas do ARCO"
              className="relative z-10 w-full max-w-2xl rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-2xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h5 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    Prévia de exportação das tabelas ARCO
                  </h5>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                    Somente simulação visual em CSV. Nenhum arquivo é gravado ou baixado nesta prévia.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setExportPreviewOpen(false)}
                  aria-label="Fechar"
                  className="p-1 text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2 text-[12.5px]">
                <label htmlFor="export-dim-select" className="text-[#4e5968] dark:text-[#a7b1bf]">
                  Dimensão:
                </label>
                <select
                  id="export-dim-select"
                  value={exportDimension}
                  onChange={(e) => setExportDimension(e.target.value as ArcoDimensionCode | 'todas')}
                  className="h-8 px-2 rounded-[4px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                >
                  <option value="todas">Todas as dimensões ({terms.length} termos)</option>
                  {ARCO_DIMENSIONS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <pre className="p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#0e1217] text-[11.5px] font-mono-num text-[#121820] dark:text-[#e8edf3] overflow-auto max-h-72 whitespace-pre">
                {exportCsvPreview}
              </pre>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setExportPreviewOpen(false)}
                  className="h-9 px-4 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[13px] font-medium"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Fila de sugestões recebidas
          </h4>
          <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
            Sugestões enviadas a partir da ficha do livro nunca viram classificação validada automaticamente.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBookEditorOpen((v) => !v)}
          className="h-9 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
          {bookEditorOpen ? 'Fechar livro de origem' : 'Abrir livro de origem (prévia)'}
        </button>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="px-3.5 py-2.5 rounded-[5px] border border-[#1e5641]/25 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[12.5px] text-[#121820] dark:text-[#e8edf3] flex items-start gap-2"
        >
          <Check className="w-4 h-4 mt-0.5 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
          <span className="flex-1">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Fechar aviso"
            className="text-[#6e7887]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Editable origin book preview to demonstrate suggestion without losing fields */}
      {bookEditorOpen && (
        <section
          aria-label="Edição de livro de origem (simulada)"
          className="p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#11161d] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Retorno provisório · edição preservada em memória
              </div>
              <h5 className="font-display text-[17px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                {originBookDraft.title}
              </h5>
            </div>
            <button
              type="button"
              onClick={() => setBookEditorOpen(false)}
              className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] inline-flex items-center gap-1 hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar à fila de sugestões
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
            <div>
              <label htmlFor="origin-summary" className="block text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Resumo da obra (mantido ao sugerir)
              </label>
              <textarea
                id="origin-summary"
                rows={2}
                value={originBookDraft.summaryNote}
                onChange={(e) =>
                  onUpdateOriginBookDraft({ ...originBookDraft, summaryNote: e.target.value })
                }
                className="w-full p-2 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
              />
            </div>
            <div>
              <label htmlFor="origin-notes" className="block text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Anotações pessoais (mantidas ao sugerir)
              </label>
              <textarea
                id="origin-notes"
                rows={2}
                value={originBookDraft.personalNotes}
                onChange={(e) =>
                  onUpdateOriginBookDraft({ ...originBookDraft, personalNotes: e.target.value })
                }
                className="w-full p-2 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
              />
            </div>
          </div>

          {!sugFormOpen ? (
            <button
              type="button"
              onClick={() => setSugFormOpen(true)}
              className="h-9 px-3 rounded-[5px] bg-[#1e5641] text-white text-[12.5px] font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Sugerir nova temática a partir deste livro
            </button>
          ) : (
            <form onSubmit={handleBookSuggestionSubmit} className="pt-3 border-t border-[#e3e6ea] dark:border-[#26303d] space-y-2.5 text-[12.5px]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  value={sugName}
                  onChange={(e) => setSugName(e.target.value)}
                  placeholder="Nome proposto (ex.: Memória insular)"
                  aria-label="Nome da temática sugerida"
                  className="sm:col-span-2 h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                />
                <select
                  value={sugDimension}
                  onChange={(e) => setSugDimension(e.target.value as ArcoDimensionCode)}
                  aria-label="Dimensão sugerida"
                  className="h-9 px-2 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                >
                  {ARCO_DIMENSIONS.filter((d) => d.domain === 'obra').map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code} — {d.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={sugContext}
                onChange={(e) => setSugContext(e.target.value)}
                placeholder="Contexto breve na leitura (opcional)"
                aria-label="Contexto da sugestão"
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSugFormOpen(false)}
                  className="h-8 px-3 rounded-[4px] border border-[#d6dbe2] dark:border-[#2e3a48]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-8 px-3 rounded-[4px] bg-[#1e5641] text-white font-medium"
                >
                  Enviar sugestão (sem validar)
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Suggestions queue */}
      {suggestions.length === 0 ? (
        <div className="py-10 text-center border-y border-[#e3e6ea] dark:border-[#26303d] text-[13px] text-[#6e7887]">
          Nenhuma sugestão na fila nesta prévia.
        </div>
      ) : (
        <div className="border-t border-[#e3e6ea] dark:border-[#26303d] divide-y divide-[#e3e6ea] dark:divide-[#26303d]">
          {suggestions.map((sug) => {
            const dimMeta = getDimensionMeta(sug.dimension);
            const similar = findSimilarTermsForSuggestion(sug.proposedName, sug.dimension, terms);
            const linkedTerm = sug.linkedTermId
              ? terms.find((t) => t.id === sug.linkedTermId)
              : null;
            const draftTerm = sug.createdDraftTermId
              ? terms.find((t) => t.id === sug.createdDraftTermId)
              : null;

            return (
              <article key={sug.id} className="py-4 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h5 className="font-semibold text-[14.5px] text-[#121820] dark:text-[#e8edf3]">
                        {sug.proposedName}
                      </h5>
                      <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                        {dimMeta.code} — {dimMeta.shortName}
                        {dimMeta.experimental ? ' (experimental)' : ''}
                        {sug.suggestedParentCode ? ` · pai sugerido ${sug.suggestedParentCode}` : ''}
                      </span>
                    </div>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 flex flex-wrap items-center gap-x-1.5">
                      <span>Origem: {sug.originBookTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sug.originContextLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{sug.createdAt}</span>
                    </div>
                  </div>
                  <span
                    className={`text-[12px] font-medium shrink-0 ${
                      sug.status === 'pendente'
                        ? 'text-[#8c5e28] dark:text-[#e6b376]'
                        : sug.status === 'em_revisao'
                          ? 'text-[#2e5e7a] dark:text-[#7db6d6]'
                          : 'text-[#1e5641] dark:text-[#6fd1a6]'
                    }`}
                  >
                    {ARCO_SUGGESTION_STATUS_LABELS[sug.status]}
                  </span>
                </div>

                <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed max-w-3xl">
                  {sug.context}
                </p>

                {similar.length > 0 && (
                  <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[#6e7887] dark:text-[#8b98a8]">Termos semelhantes:</span>
                    {similar.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onInspectTerm(t)}
                        className="text-[#1e5641] dark:text-[#6fd1a6] hover:underline font-medium"
                      >
                        {t.name} <span className="font-mono-num font-normal opacity-80">({t.code})</span>
                      </button>
                    ))}
                  </div>
                )}

                {linkedTerm && (
                  <div className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>
                      Vinculada ao termo existente: <strong>{linkedTerm.name}</strong> ({linkedTerm.code} · {ARCO_STATUS_LABELS[linkedTerm.status]})
                    </span>
                  </div>
                )}

                {draftTerm && (
                  <div className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <button
                      type="button"
                      onClick={() => onInspectTerm(draftTerm)}
                      className="hover:underline"
                    >
                      Rascunho criado: <strong>{draftTerm.name}</strong> ({draftTerm.code} · {ARCO_STATUS_LABELS[draftTerm.status]})
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onCreateDraftFromSuggestion(sug)}
                    className="h-9 sm:h-8 px-3 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12.5px] font-medium whitespace-nowrap"
                  >
                    Criar rascunho
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLinkingSuggestionId(linkingSuggestionId === sug.id ? null : sug.id);
                      setLinkTargetTermId(similar[0]?.id ?? terms[0]?.id ?? '');
                    }}
                    className="h-9 sm:h-8 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] whitespace-nowrap"
                  >
                    Vincular a termo existente
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onKeepSuggestionInReview(sug.id);
                      setNotice(`Sugestão “${sug.proposedName}” mantida em revisão (ainda não validada).`);
                    }}
                    className="h-9 sm:h-8 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] whitespace-nowrap"
                  >
                    Deixar em revisão
                  </button>
                  {sug.originBookId === originBookDraft.bookId && (
                    <button
                      type="button"
                      onClick={() => setBookEditorOpen(true)}
                      className="h-9 sm:h-8 px-2 text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] inline-flex items-center gap-1 hover:underline ml-auto"
                    >
                      Ver livro de origem
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {linkingSuggestionId === sug.id && (
                  <div className="pt-2 flex flex-wrap items-center gap-2 text-[12.5px]">
                    <select
                      aria-label="Escolher termo ARCO existente"
                      value={linkTargetTermId}
                      onChange={(e) => setLinkTargetTermId(e.target.value)}
                      className="h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] flex-1 min-w-[220px]"
                    >
                      {terms.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.code} — {t.name} ({t.dimension})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!linkTargetTermId}
                      onClick={() => {
                        onLinkSuggestionToTerm(sug.id, linkTargetTermId);
                        setLinkingSuggestionId(null);
                        setNotice(`Sugestão “${sug.proposedName}” vinculada na prévia.`);
                      }}
                      className="h-9 px-3 rounded-[5px] bg-[#1e5641] text-white font-medium"
                    >
                      Confirmar vínculo
                    </button>
                    <button
                      type="button"
                      onClick={() => setLinkingSuggestionId(null)}
                      className="h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48]"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

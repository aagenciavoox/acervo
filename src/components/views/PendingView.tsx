import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  MapPin,
  Pencil,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Author, Book, Bookcase, ViewId } from '../../types/library';
import {
  CollectionAnalytics,
  PendingCopyRow,
  PendingTier,
  getAuthorNames,
  getShelfLocationLabel,
} from '../../lib/analytics';

interface PendingViewProps {
  analytics: CollectionAnalytics;
  authorsById: Map<string, Author>;
  bookcases?: Bookcase[];
  onSelectBook: (book: Book) => void;
  onEditBook?: (book: Book) => void;
  onPatchBook: (bookId: string, partial: Partial<Book>, message?: string) => void;
  onOpenRelocate: (bookIds: string[]) => void;
  onNavigate: (view: ViewId) => void;
}

type PendingTab = 'correcao' | 'bibliografico' | 'opcional' | 'todos';

const TIER_BADGE_CLASSES: Record<PendingTier, string> = {
  correcao:
    'border-[#e5c2c7] bg-[#fdf3f4] text-[#8b2635] dark:border-[#5b2a33] dark:bg-[#2a171b] dark:text-[#f08b97]',
  bibliografico:
    'border-[#e5d2aa] bg-[#fcf7ec] text-[#8a6213] dark:border-[#523f19] dark:bg-[#261f12] dark:text-[#e3be6d]',
  opcional:
    'border-[#dce2e8] bg-[#f7f8f9] text-[#4e5968] dark:border-[#2a3441] dark:bg-[#19202a] dark:text-[#a7b1bf]',
};

const TIER_LABEL: Record<PendingTier, string> = {
  correcao: 'Correção',
  bibliografico: 'Bibliográfico',
  opcional: 'Opcional',
};

export function PendingView({
  analytics,
  authorsById,
  bookcases = [],
  onSelectBook,
  onEditBook,
  onPatchBook,
  onOpenRelocate,
  onNavigate,
}: PendingViewProps) {
  const { pending } = analytics;
  const [activeTab, setActiveTab] = useState<PendingTab>(() => {
    if (pending.mandatoryCount > 0) return 'correcao';
    if (pending.bibliographicCount > 0) return 'bibliografico';
    if (pending.optionalCount > 0) return 'opcional';
    return 'todos';
  });

  const visibleRows: PendingCopyRow[] = useMemo(() => {
    if (activeTab === 'correcao') return pending.correctionRows;
    if (activeTab === 'bibliografico') return pending.bibliographicRows;
    if (activeTab === 'opcional') return pending.optionalRows;
    return pending.groupedCopies;
  }, [activeTab, pending]);

  const missingLocationIdsInTab = useMemo(
    () =>
      visibleRows
        .filter((row) => row.corrections.some((r) => r.code === 'missing_location'))
        .map((row) => row.book.id),
    [visibleRows]
  );

  const hasAnyItem =
    pending.groupedCopies.length > 0 || pending.optionalAuthors.length > 0;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
            Pendências e revisão
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5">
            Uma única linha por exemplar, separando correções obrigatórias, lacunas bibliográficas e sugestões opcionais.
          </p>
        </div>

        {missingLocationIdsInTab.length > 0 && (
          <button
            type="button"
            onClick={() => onOpenRelocate(missingLocationIdsInTab)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[5px] border border-[#1e5641]/30 bg-[#edf5f1] dark:bg-[#142c22] text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#e1efe8] dark:hover:bg-[#1a3a2d] transition-colors"
          >
            <MapPin className="w-3.5 h-3.5" />
            Realocar sem endereço ({missingLocationIdsInTab.length})
          </button>
        )}
      </div>

      {/* Resumo dos 3 níveis */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => setActiveTab('correcao')}
          className={`text-left border rounded-[6px] p-4 transition-colors ${
            activeTab === 'correcao'
              ? 'border-[#8b2635] bg-[#fdf7f8] dark:border-[#c25967] dark:bg-[#231519]'
              : 'border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] hover:bg-[#fafbfc] dark:hover:bg-[#19202a]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#8b2635] dark:text-[#f08b97]">
              <AlertTriangle className="w-3.5 h-3.5" />
              Correções necessárias
            </span>
            <span className="font-mono-num text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              {pending.mandatoryCount}
            </span>
          </div>
          <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-1">
            Sem localização física, sem título ou aguardando revisão de ISBN/cadastro.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bibliografico')}
          className={`text-left border rounded-[6px] p-4 transition-colors ${
            activeTab === 'bibliografico'
              ? 'border-[#8a6213] bg-[#fdfaf2] dark:border-[#b58b33] dark:bg-[#231d12]'
              : 'border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] hover:bg-[#fafbfc] dark:hover:bg-[#19202a]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#8a6213] dark:text-[#e3be6d]">
              <BookOpen className="w-3.5 h-3.5" />
              Bibliográficos incompletos
            </span>
            <span className="font-mono-num text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              {pending.bibliographicCount}
            </span>
          </div>
          <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-1">
            Falta gênero/classificação, autor, editora, ano de publicação ou páginas.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('opcional')}
          className={`text-left border rounded-[6px] p-4 transition-colors ${
            activeTab === 'opcional'
              ? 'border-[#1e5641] bg-[#f4faf7] dark:border-[#6fd1a6] dark:bg-[#13241d]'
              : 'border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] hover:bg-[#fafbfc] dark:hover:bg-[#19202a]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
              <Sparkles className="w-3.5 h-3.5" />
              Sugestões opcionais
            </span>
            <span className="font-mono-num text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              {pending.optionalCount}
            </span>
          </div>
          <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-1">
            Capa, medidas físicas, biografia e diversidade. Não geram pendência obrigatória.
          </p>
        </button>
      </div>

      {/* Abas de visualização */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#e3e6ea] dark:border-[#26303d] pb-2.5">
        {(
          [
            { id: 'correcao', label: `Correções (${pending.mandatoryCount})` },
            { id: 'bibliografico', label: `Bibliográficos (${pending.bibliographicCount})` },
            { id: 'opcional', label: `Opcionais (${pending.optionalCount})` },
            { id: 'todos', label: `Todos os exemplares (${pending.groupedCopies.length})` },
          ] as Array<{ id: PendingTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`h-8 px-3 rounded-[5px] text-[12.5px] font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-[#1e5641] text-white'
                : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1e2632]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!hasAnyItem ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-12 text-center">
          <p className="font-display text-[20px] text-[#1e5641] dark:text-[#6fd1a6]">
            Tudo organizado
          </p>
          <p className="text-[13px] text-[#6e7887] mt-1">
            Nenhuma pendência ou sugestão aberta no acervo neste momento.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Lista unificada: 1 linha por exemplar */}
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#eef0f3] dark:border-[#222b36] flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                {activeTab === 'correcao' && 'Exemplares que precisam de correção'}
                {activeTab === 'bibliografico' && 'Exemplares com dados bibliográficos incompletos'}
                {activeTab === 'opcional' && 'Exemplares com sugestões opcionais de enriquecimento'}
                {activeTab === 'todos' && 'Todos os exemplares com observações'}
              </h3>
              <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] font-mono-num">
                {visibleRows.length} exemplar(es)
              </span>
            </div>

            {visibleRows.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-[13.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6]">
                  {activeTab === 'correcao'
                    ? 'Nenhuma correção obrigatória pendente.'
                    : activeTab === 'bibliografico'
                      ? 'Nenhum exemplar com lacunas bibliográficas.'
                      : 'Nenhum exemplar listado nesta categoria.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {visibleRows.map((row) => {
                  const { book } = row;
                  const reasonsToShow =
                    activeTab === 'correcao'
                      ? [
                          ...row.corrections,
                          ...row.bibliographicGaps,
                          ...row.optionalSuggestions,
                        ]
                      : activeTab === 'bibliografico'
                        ? [
                            ...row.bibliographicGaps,
                            ...row.corrections,
                            ...row.optionalSuggestions,
                          ]
                        : activeTab === 'opcional'
                          ? [
                              ...row.optionalSuggestions,
                              ...row.bibliographicGaps,
                              ...row.corrections,
                            ]
                          : row.allReasons;

                  const needsLocation = row.corrections.some(
                    (r) => r.code === 'missing_location'
                  );
                  const needsReview = row.corrections.some(
                    (r) => r.code === 'awaiting_review'
                  );
                  const needsGenre = row.bibliographicGaps.some(
                    (r) => r.code === 'missing_classification'
                  );
                  const missingCoverOnly = row.optionalSuggestions.some(
                    (r) => r.code === 'missing_cover'
                  );

                  return (
                    <li
                      key={book.id}
                      data-pending-copy-id={book.id}
                      className="px-5 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 hover:bg-[#fafbfc] dark:hover:bg-[#19202a] transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <button
                            type="button"
                            onClick={() => onSelectBook(book)}
                            className="text-left text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] truncate max-w-full"
                          >
                            {book.title || 'Sem título'}
                          </button>
                          <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                            {getAuthorNames(book, authorsById)}
                          </span>
                          {book.isbn && (
                            <span className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                              ISBN {book.isbn}
                            </span>
                          )}
                          {bookcases.length > 0 && (
                            <span className="font-mono-num text-[11px] text-[#4e5968] dark:text-[#9aa6b5]">
                              {getShelfLocationLabel(book, bookcases)}
                            </span>
                          )}
                        </div>

                        {/* Motivos agrupados na mesma linha do exemplar */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {reasonsToShow.map((reason) => (
                            <span
                              key={`${book.id}-${reason.code}`}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border text-[11px] font-medium ${TIER_BADGE_CLASSES[reason.tier]}`}
                            >
                              <span className="opacity-70">{TIER_LABEL[reason.tier]}:</span>
                              <span>{reason.label}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Ações contextuais na mesma linha */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {needsLocation && (
                          <button
                            type="button"
                            onClick={() => onOpenRelocate([book.id])}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[4px] border border-[#1e5641]/30 bg-[#edf5f1] dark:bg-[#142c22] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#e1efe8]"
                          >
                            <MapPin className="w-3 h-3" />
                            Definir local
                          </button>
                        )}

                        {needsGenre && (
                          <select
                            aria-label={`Classificar ${book.title}`}
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                onPatchBook(
                                  book.id,
                                  { genre: e.target.value },
                                  `Classificado como ${e.target.value}.`
                                );
                              }
                            }}
                            className="h-7 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[11.5px] text-[#121820] dark:text-[#e8edf3]"
                          >
                            <option value="">Definir gênero...</option>
                            <option value="Romance">Romance</option>
                            <option value="Não Ficção">Não Ficção</option>
                            <option value="Contos">Contos</option>
                            <option value="Poesia">Poesia</option>
                            <option value="Fantasia">Fantasia</option>
                            <option value="Ficção Científica">Ficção Científica</option>
                            <option value="Mistério">Mistério</option>
                          </select>
                        )}

                        {missingCoverOnly && activeTab === 'opcional' && (
                          <button
                            type="button"
                            onClick={() =>
                              onPatchBook(book.id, { hasCover: true }, 'Capa tipográfica ativada.')
                            }
                            className="h-7 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[11.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641]"
                          >
                            Ativar capa tipográfica
                          </button>
                        )}

                        {onEditBook && (
                          <button
                            type="button"
                            onClick={() => onEditBook(book)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#2e5a88] dark:text-[#7db0e0] hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b]"
                          >
                            <Pencil className="w-3 h-3" />
                            Editar
                          </button>
                        )}

                        {needsReview && (
                          <button
                            type="button"
                            onClick={() =>
                              onPatchBook(
                                book.id,
                                { awaitingReview: false },
                                'Cadastro revisado e aprovado.'
                              )
                            }
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[4px] bg-[#1e5641] text-white text-[12px] font-medium hover:bg-[#174433]"
                          >
                            <Check className="w-3 h-3" />
                            Aprovar
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Enriquecimento opcional de autores (biografia e diversidade) — somente em Opcionais/Todos */}
          {(activeTab === 'opcional' || activeTab === 'todos') &&
            pending.optionalAuthors.length > 0 && (
              <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
                  <div>
                    <h3 className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                      <UserCheck className="w-4 h-4 text-[#4e5968] dark:text-[#a7b1bf]" />
                      Enriquecimento opcional de autores ({pending.optionalAuthors.length})
                    </h3>
                    <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                      Dados biográficos e de diversidade são opcionais e não geram pendências obrigatórias.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('autores')}
                    className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                  >
                    Abrir autores
                  </button>
                </div>
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] mt-1">
                  {pending.optionalAuthors.map((author) => (
                    <li
                      key={author.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <span className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                        {author.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('autores')}
                        className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                      >
                        Completar opcionalmente
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
        </div>
      )}
    </div>
  );
}

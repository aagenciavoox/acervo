import { Check } from 'lucide-react';
import { Author, Book, ViewId } from '../../types/library';
import { CollectionAnalytics, getAuthorNames } from '../../lib/analytics';

interface PendingViewProps {
  analytics: CollectionAnalytics;
  authorsById: Map<string, Author>;
  onSelectBook: (book: Book) => void;
  onPatchBook: (bookId: string, partial: Partial<Book>, message?: string) => void;
  onOpenRelocate: (bookIds: string[]) => void;
  onNavigate: (view: ViewId) => void;
}

export function PendingView({
  analytics,
  authorsById,
  onSelectBook,
  onPatchBook,
  onOpenRelocate,
  onNavigate,
}: PendingViewProps) {
  const { pending } = analytics;

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
          Pendências de organização
        </h2>
        <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
          {pending.totalPendingItems} item(ns) aguardando revisão ou preenchimento.
        </p>
      </div>

      {pending.totalPendingItems === 0 ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-12 text-center">
          <p className="font-display text-[20px] text-[#1e5641] dark:text-[#6fd1a6]">
            Tudo organizado
          </p>
          <p className="text-[13px] text-[#6e7887] mt-1">
            Nenhuma pendência aberta no acervo neste momento.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Sem localização */}
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
              <h3 className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Livros sem localização ({pending.missingLocation.length})
              </h3>
              {pending.missingLocation.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenRelocate(pending.missingLocation.map((b) => b.id))}
                  className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                >
                  Realocar todos
                </button>
              )}
            </div>
            {pending.missingLocation.length === 0 ? (
              <p className="text-[13px] text-[#6e7887] py-4">Nenhum livro sem estante.</p>
            ) : (
              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {pending.missingLocation.map((book) => (
                  <li key={book.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="text-left min-w-0"
                    >
                      <div className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] truncate hover:text-[#1e5641]">
                        {book.title}
                      </div>
                      <div className="text-[11.5px] text-[#6e7887] truncate">
                        {getAuthorNames(book, authorsById)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenRelocate([book.id])}
                      className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] hover:underline shrink-0"
                    >
                      Definir local
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 2. Sem capa */}
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
              <h3 className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Livros sem capa ({pending.missingCover.length})
              </h3>
            </div>
            {pending.missingCover.length === 0 ? (
              <p className="text-[13px] text-[#6e7887] py-4">Todos os livros têm capa definida.</p>
            ) : (
              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {pending.missingCover.map((book) => (
                  <li key={book.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="text-left min-w-0"
                    >
                      <div className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] truncate hover:text-[#1e5641]">
                        {book.title}
                      </div>
                      <div className="text-[11.5px] text-[#6e7887] truncate">
                        {getAuthorNames(book, authorsById)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onPatchBook(book.id, { hasCover: true }, 'Capa tipográfica ativada.')
                      }
                      className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] hover:underline shrink-0"
                    >
                      Gerar capa
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 3. Sem classificação */}
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
              <h3 className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Livros sem classificação ({pending.missingClassification.length})
              </h3>
            </div>
            {pending.missingClassification.length === 0 ? (
              <p className="text-[13px] text-[#6e7887] py-4">Todos os livros estão classificados.</p>
            ) : (
              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {pending.missingClassification.map((book) => (
                  <li key={book.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="text-left min-w-0"
                    >
                      <div className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] truncate hover:text-[#1e5641]">
                        {book.title}
                      </div>
                      <div className="text-[11.5px] text-[#6e7887] truncate">
                        {getAuthorNames(book, authorsById)}
                      </div>
                    </button>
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
                      className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12px]"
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
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 4. Autores incompletos */}
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
              <h3 className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Autores incompletos ({pending.incompleteAuthors.length})
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('autores')}
                className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
              >
                Abrir autores
              </button>
            </div>
            {pending.incompleteAuthors.length === 0 ? (
              <p className="text-[13px] text-[#6e7887] py-4">Todos os autores estão completos.</p>
            ) : (
              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {pending.incompleteAuthors.map((author) => (
                  <li key={author.id} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                      {author.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('autores')}
                      className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                    >
                      Completar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 5. Possíveis duplicidades */}
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
              <h3 className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Possíveis duplicidades ({pending.possibleDuplicates.length})
              </h3>
            </div>
            {pending.possibleDuplicates.length === 0 ? (
              <p className="text-[13px] text-[#6e7887] py-4">Nenhuma duplicidade detectada.</p>
            ) : (
              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {pending.possibleDuplicates.map((group) => (
                  <li key={group.workKey} className="py-2.5 space-y-1">
                    <div className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                      {group.title}{' '}
                      <span className="font-mono-num text-[11.5px] text-[#8b2635] dark:text-[#f08b97]">
                        ({group.books.length} exemplares)
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-[12px]">
                      {group.books.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onSelectBook(b)}
                          className="text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                        >
                          {b.publisher} {b.publicationYear ? `(${b.publicationYear})` : ''}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 6. Cadastros aguardando revisão */}
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
              <h3 className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Aguardando revisão ({pending.awaitingReview.length})
              </h3>
            </div>
            {pending.awaitingReview.length === 0 ? (
              <p className="text-[13px] text-[#6e7887] py-4">Nenhum cadastro pendente.</p>
            ) : (
              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {pending.awaitingReview.map((book) => (
                  <li key={book.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="text-left min-w-0"
                    >
                      <div className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] truncate hover:text-[#1e5641]">
                        {book.title}
                      </div>
                      <div className="text-[11.5px] text-[#6e7887] truncate">
                        {getAuthorNames(book, authorsById)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onPatchBook(book.id, { awaitingReview: false }, 'Cadastro revisado.')
                      }
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Aprovar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { Author, Bookcase, TrashedBookItem } from '../../types/library';
import { getAuthorNames, getShelfLocationLabel } from '../../lib/analytics';
import { BookCover } from '../BookCover';

interface TrashViewProps {
  items: TrashedBookItem[];
  authorsById: Map<string, Author>;
  bookcases: Bookcase[];
  onRestore: (bookId: string) => void;
  onPermanentDelete: (bookId: string) => void;
  onEmptyTrash: () => void;
  onNavigateLibrary: () => void;
}

export function TrashView({
  items,
  authorsById,
  bookcases,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
  onNavigateLibrary,
}: TrashViewProps) {
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="space-y-6 pb-12 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div>
          <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
            Lixeira
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
            {items.length === 0
              ? 'Nenhum exemplar removido no momento.'
              : `${items.length} exemplar${items.length > 1 ? 'es' : ''} aguardando restauração ou exclusão definitiva.`}
          </p>
        </div>

        {items.length > 0 && (
          <div className="shrink-0">
            {!confirmEmpty ? (
              <button
                type="button"
                onClick={() => setConfirmEmpty(true)}
                className="h-9 px-3.5 rounded-[5px] border border-[#8b2635]/40 text-[#8b2635] dark:text-[#f08b97] hover:bg-[#8b2635]/10 text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Esvaziar lixeira
              </button>
            ) : (
              <div className="flex items-center gap-2 text-[12.5px]">
                <span className="text-[#8b2635] dark:text-[#f08b97] font-medium">
                  Excluir tudo definitivamente?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onEmptyTrash();
                    setConfirmEmpty(false);
                  }}
                  className="h-8 px-3 rounded-[4px] bg-[#8b2635] text-white font-medium hover:opacity-90"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEmpty(false)}
                  className="h-8 px-3 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-12 text-center">
          <div className="w-10 h-10 mx-auto rounded-[6px] bg-[#f1f3f5] dark:bg-[#1c2430] text-[#6e7887] dark:text-[#8b98a8] flex items-center justify-center mb-3">
            <Trash2 className="w-5 h-5" strokeWidth={1.7} />
          </div>
          <p className="font-display text-[18px] text-[#121820] dark:text-[#e8edf3]">
            Sua lixeira está vazia
          </p>
          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] mt-1 mb-5 max-w-md mx-auto">
            Livros excluídos da ficha de detalhes ficam guardados aqui primeiro para que possam ser restaurados antes da remoção definitiva.
          </p>
          <button
            type="button"
            onClick={onNavigateLibrary}
            className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors"
          >
            Voltar para a Biblioteca
          </button>
        </div>
      ) : (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] divide-y divide-[#eef0f3] dark:divide-[#222b36]">
          {items.map(({ book, deletedAt }) => {
            const authorName = getAuthorNames(book, authorsById);
            const locationLabel = getShelfLocationLabel(book, bookcases);
            const isConfirming = confirmDeleteId === book.id;

            return (
              <div
                key={book.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f9fafb] dark:hover:bg-[#19202b] transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <BookCover book={book} authorName={authorName} size="xs" />
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                      {book.title}
                    </div>
                    <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] truncate">
                      {authorName} · {book.publisher}
                    </div>
                    <div className="text-[11.5px] text-[#6e7887] dark:text-[#7f8b9b] mt-1 tabular-nums">
                      Localização anterior: {locationLabel} · Removido em{' '}
                      {new Date(deletedAt).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {!isConfirming ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onRestore(book.id)}
                        className="h-8 px-3 rounded-[5px] border border-[#1e5641]/35 text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/20 text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restaurar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(book.id)}
                        aria-label={`Excluir permanentemente ${book.title}`}
                        className="h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#f9ecee] dark:hover:bg-[#8b2635]/15 text-[12.5px] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Excluir
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 text-[12px]">
                      <span className="text-[#8b2635] dark:text-[#f08b97]">Confirmar?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onPermanentDelete(book.id);
                          setConfirmDeleteId(null);
                        }}
                        className="h-8 px-2.5 rounded-[4px] bg-[#8b2635] text-white font-medium"
                      >
                        Excluir
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441]"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

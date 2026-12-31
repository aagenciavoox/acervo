import { useState } from 'react';
import { ArrowRightLeft, ScanBarcode } from 'lucide-react';
import { Author, Book, Bookcase, READING_STATUS_SINGULAR } from '../../types/library';
import { CollectionAnalytics, formatNumberBR, getAuthorNames } from '../../lib/analytics';
import { BookCover } from '../BookCover';
import { ShelfMap } from '../ShelfMap';

interface ShelvesViewProps {
  analytics: CollectionAnalytics;
  books: Book[];
  bookcases: Bookcase[];
  authorsById: Map<string, Author>;
  initialBookcaseId?: string | null;
  initialShelfId?: string | null;
  onSelectBook: (book: Book) => void;
  onRelocateBooks: (bookIds: string[], bookcaseId: string | null, shelfId: string | null) => void;
  onOpenRelocateModal: (bookIds?: string[]) => void;
  onOpenReaderForShelf?: (bookcaseCode: string, shelfNumber: number) => void;
}

export function ShelvesView({
  analytics,
  books,
  bookcases,
  authorsById,
  initialBookcaseId,
  initialShelfId,
  onSelectBook,
  onRelocateBooks,
  onOpenRelocateModal,
  onOpenReaderForShelf,
}: ShelvesViewProps) {
  const [selectedBookcaseId, setSelectedBookcaseId] = useState<string>(
    initialBookcaseId || bookcases[0]?.id || ''
  );
  const [selectedShelfId, setSelectedShelfId] = useState<string>(
    initialShelfId || bookcases[0]?.shelves[0]?.id || ''
  );

  const selectedBookcase = bookcases.find((b) => b.id === selectedBookcaseId);
  const selectedShelf = selectedBookcase?.shelves.find((s) => s.id === selectedShelfId);
  const shelfBooks = selectedShelf
    ? books.filter((b) => b.shelfId === selectedShelf.id)
    : [];
  const unassigned = analytics.shelves.unassignedBooks;

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
            Minhas estantes
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
            {analytics.shelves.totalBookcases} estantes · {analytics.shelves.totalShelves}{' '}
            prateleiras · {formatNumberBR(analytics.shelves.totalPlaced)} livros alocados ·{' '}
            {formatNumberBR(analytics.shelves.availableSpace)} vagas livres
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenRelocateModal(unassigned.map((b) => b.id))}
          className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
        >
          <ArrowRightLeft className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
          Realocar livros
        </button>
      </div>

      {/* Interactive map */}
      <ShelfMap
        summaries={analytics.shelves.summaries}
        selectedShelfId={selectedShelfId}
        onSelectShelf={(bcId, shId) => {
          setSelectedBookcaseId(bcId);
          setSelectedShelfId(shId);
        }}
      />

      {/* Selected shelf inspector + Unassigned tray */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5">
          {selectedBookcase && selectedShelf ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#eef0f3] dark:border-[#222b36]">
                <div>
                  <div className="font-mono-num text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                    {selectedBookcase.code} · {selectedBookcase.room}
                  </div>
                  <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    {selectedBookcase.name} — Prateleira {selectedShelf.number}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="font-mono-num text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
                    {shelfBooks.length} / {selectedShelf.capacity} exemplares
                  </div>
                  {onOpenReaderForShelf && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenReaderForShelf(selectedBookcase.code, selectedShelf.number)
                      }
                      className="min-h-[36px] px-3 rounded-[5px] border border-[#1e5641]/40 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/25 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/35 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <ScanBarcode className="w-3.5 h-3.5" />
                      Ler nesta prateleira
                    </button>
                  )}
                </div>
              </div>

              {shelfBooks.length === 0 ? (
                <p className="text-[13.5px] text-[#6e7887] dark:text-[#8b98a8] py-8">
                  Nenhum livro está alocado nesta prateleira no momento. Use o botão ao lado dos
                  livros sem localização para movê-los para cá.
                </p>
              ) : (
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] mt-2">
                  {shelfBooks.map((book) => (
                    <li
                      key={book.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="flex items-center gap-3 text-left min-w-0 group"
                      >
                        <BookCover
                          book={book}
                          authorName={getAuthorNames(book, authorsById)}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6] truncate">
                            {book.title}
                          </div>
                          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                            {getAuthorNames(book, authorsById)} ·{' '}
                            {READING_STATUS_SINGULAR[book.status]}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRelocateModal([book.id])}
                        className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] whitespace-nowrap shrink-0"
                      >
                        Mover
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="text-[13.5px] text-[#6e7887] py-6">
              Selecione uma prateleira no mapa acima para consultar os livros alocados.
            </p>
          )}
        </div>

        {/* Sem localização tray */}
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5">
          <div className="pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
            <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Livros sem localização ({unassigned.length})
            </h3>
            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
              {selectedBookcase && selectedShelf
                ? `Clique em "Alocar aqui" para mover para ${selectedBookcase.code} · P${selectedShelf.number}.`
                : 'Selecione uma prateleira para alocar rapidamente.'}
            </p>
          </div>

          {unassigned.length === 0 ? (
            <p className="text-[13px] text-[#1e5641] dark:text-[#6fd1a6] py-6">
              Todos os exemplares possuem estante e prateleira definidas.
            </p>
          ) : (
            <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] mt-1">
              {unassigned.map((book) => (
                <li key={book.id} className="py-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectBook(book)}
                    className="text-left min-w-0"
                  >
                    <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate hover:text-[#1e5641]">
                      {book.title}
                    </div>
                    <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                      {getAuthorNames(book, authorsById)}
                    </div>
                  </button>
                  {selectedBookcase && selectedShelf && (
                    <button
                      type="button"
                      onClick={() =>
                        onRelocateBooks([book.id], selectedBookcase.id, selectedShelf.id)
                      }
                      className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                    >
                      Alocar aqui
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

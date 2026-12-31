import { useMemo, useState } from 'react';
import { Dices, X } from 'lucide-react';
import { Author, Book, Bookcase } from '../../types/library';
import {
  filterBooksForDraw,
  formatNumberBR,
  getAuthorNames,
  getShelfLocationLabel,
  RandomDrawCriteria,
} from '../../lib/analytics';
import { BookCover } from '../BookCover';

interface RandomDrawModalProps {
  open: boolean;
  books: Book[];
  bookcases: Bookcase[];
  authorsById: Map<string, Author>;
  availableGenres: string[];
  onClose: () => void;
  onStartReading: (bookId: string) => void;
  onOpenBook: (book: Book) => void;
}

export function RandomDrawModal({
  open,
  books,
  bookcases,
  authorsById,
  availableGenres,
  onClose,
  onStartReading,
  onOpenBook,
}: RandomDrawModalProps) {
  const [criteria, setCriteria] = useState<RandomDrawCriteria>({
    unreadOnly: true,
    genre: '',
    maxPages: null,
    partnershipOnly: false,
    bookcaseId: '',
    format: 'todos',
  });
  const [picked, setPicked] = useState<Book | null>(null);

  const candidates = useMemo(() => filterBooksForDraw(books, criteria), [books, criteria]);

  if (!open) return null;

  const draw = () => {
    if (!candidates.length) {
      setPicked(null);
      return;
    }
    const pool =
      picked && candidates.length > 1
        ? candidates.filter((c) => c.id !== picked.id)
        : candidates;
    const idx = Math.floor(Math.random() * pool.length);
    setPicked(pool[idx]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sortear próxima leitura"
        className="w-full max-w-lg rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Sortear próxima leitura
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="p-1 rounded hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-[13px]">
          <div>
            <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
              Gênero
            </label>
            <select
              value={criteria.genre}
              onChange={(e) => setCriteria({ ...criteria, genre: e.target.value })}
              className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
            >
              <option value="">Qualquer gênero</option>
              {availableGenres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
              Máximo de páginas
            </label>
            <select
              value={criteria.maxPages ?? ''}
              onChange={(e) =>
                setCriteria({
                  ...criteria,
                  maxPages: e.target.value ? parseInt(e.target.value, 10) : null,
                })
              }
              className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
            >
              <option value="">Sem limite</option>
              <option value="200">Até 200 páginas</option>
              <option value="350">Até 350 páginas</option>
              <option value="500">Até 500 páginas</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
              Formato
            </label>
            <select
              value={criteria.format}
              onChange={(e) =>
                setCriteria({
                  ...criteria,
                  format: e.target.value as RandomDrawCriteria['format'],
                })
              }
              className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
            >
              <option value="todos">Únicos e séries</option>
              <option value="unicos">Apenas livros únicos</option>
              <option value="series">Apenas séries</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
              Estante
            </label>
            <select
              value={criteria.bookcaseId}
              onChange={(e) => setCriteria({ ...criteria, bookcaseId: e.target.value })}
              className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
            >
              <option value="">Todas as estantes</option>
              {bookcases.map((bc) => (
                <option key={bc.id} value={bc.id}>
                  {bc.code} — {bc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 text-[12.5px]">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={criteria.unreadOnly}
              onChange={(e) => setCriteria({ ...criteria, unreadOnly: e.target.checked })}
              className="accent-[#1e5641]"
            />
            Apenas não lidos
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={criteria.partnershipOnly}
              onChange={(e) => setCriteria({ ...criteria, partnershipOnly: e.target.checked })}
              className="accent-[#1e5641]"
            />
            Apenas parcerias
          </label>
        </div>

        <div className="text-[12px] font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
          {candidates.length} livro(s) elegível(is) neste filtro (desapegos excluídos).
        </div>

        {picked && (
          <div className="p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] flex gap-4 items-center">
            <BookCover book={picked} authorName={getAuthorNames(picked, authorsById)} size="sm" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-tight">
                {picked.title}
              </div>
              <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                {getAuthorNames(picked, authorsById)}
              </div>
              <div className="text-[11.5px] text-[#6e7887] tabular-nums">
                {picked.genre || 'Sem gênero'} · {formatNumberBR(picked.pages)} pág. ·{' '}
                {getShelfLocationLabel(picked, bookcases)}
              </div>
              <div className="flex gap-3 pt-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    onStartReading(picked.id);
                    onClose();
                  }}
                  className="font-semibold text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                >
                  Começar leitura agora
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenBook(picked);
                    onClose();
                  }}
                  className="text-[#4e5968] dark:text-[#a7b1bf] hover:underline"
                >
                  Ver ficha
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441]"
          >
            Fechar
          </button>
          <button
            type="button"
            disabled={candidates.length === 0}
            onClick={draw}
            className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] disabled:opacity-40 text-white font-medium inline-flex items-center gap-1.5"
          >
            <Dices className="w-4 h-4" />
            {picked ? 'Sortear outro' : 'Sortear livro'}
          </button>
        </div>
      </div>
    </div>
  );
}

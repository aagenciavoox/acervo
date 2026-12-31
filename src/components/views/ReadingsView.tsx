import { useState } from 'react';
import { Check, Dices } from 'lucide-react';
import {
  Author,
  Book,
  READING_STATUS_LABELS,
  READING_STATUS_SINGULAR,
  ReadingStatus,
} from '../../types/library';
import { formatNumberBR, getAuthorNames } from '../../lib/analytics';
import { BookCover } from '../BookCover';

interface ReadingsViewProps {
  books: Book[];
  readingRecords?: import('../../types/library').ReadingRecord[];
  authorsById: Map<string, Author>;
  yearlyGoal: number;
  onSelectBook: (book: Book) => void;
  onUpdateStatus: (bookId: string, status: ReadingStatus, pagesRead?: number) => void;
  onOpenDraw: () => void;
}

const TABS: ReadingStatus[] = ['lendo', 'relendo', 'pausado', 'lido', 'nao_lido', 'abandonado'];

export function ReadingsView({
  books,
  readingRecords = [],
  authorsById,
  yearlyGoal,
  onSelectBook,
  onUpdateStatus,
  onOpenDraw,
}: ReadingsViewProps) {
  const [activeTab, setActiveTab] = useState<ReadingStatus>('lendo');

  const currentYear = new Date().getFullYear().toString();
  const readThisYear = books.filter(
    (b) => b.status === 'lido' && b.finishedAt?.startsWith(currentYear)
  ).length;
  const goalPct = Math.min(100, Math.round((readThisYear / Math.max(1, yearlyGoal)) * 100));

  const list = books.filter((b) => b.status === activeTab);
  const inProgress = books.filter((b) => b.status === 'lendo' || b.status === 'relendo');
  const readingsById = new Map(readingRecords.map((r) => [r.id, r]));

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
            Leituras
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
            {inProgress.length} em andamento · {readThisYear} concluída(s) em {currentYear} (meta: {yearlyGoal}) · {readingRecords.length} registro(s)
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenDraw}
          className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
        >
          <Dices className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
          Sortear próxima leitura
        </button>
      </div>

      {/* Annual reading goal strip */}
      <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
        <div className="flex items-baseline justify-between gap-4 mb-2">
          <span className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Meta anual de leitura ({currentYear})
          </span>
          <span className="font-mono-num text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
            {readThisYear} / {yearlyGoal} livros ({goalPct}%)
          </span>
        </div>
        <div className="h-2.5 w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
          <div className="h-full bg-[#1e5641] transition-all" style={{ width: `${goalPct}%` }} />
        </div>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#e3e6ea] dark:border-[#26303d] pb-3">
        {TABS.map((s) => {
          const count = books.filter((b) => b.status === s).length;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setActiveTab(s)}
              className={`px-3 py-1.5 rounded-[5px] text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                activeTab === s
                  ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                  : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]'
              }`}
            >
              {READING_STATUS_LABELS[s]} <span className="font-mono-num ml-1">{count}</span>
            </button>
          );
        })}
      </div>

      {list.length === 0 ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 text-center text-[13.5px] text-[#6e7887]">
          Nenhum livro com status "{READING_STATUS_LABELS[activeTab]}".
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((book) => {
            const pct = book.pages > 0 ? Math.round((book.pagesRead / book.pages) * 100) : 0;
            const authorName = getAuthorNames(book, authorsById);
            const rec = book.readingRecordId ? readingsById.get(book.readingRecordId) : undefined;
            const readNumLabel = rec && rec.readingNumber > 1 ? `Releitura #${rec.readingNumber}` : 'Leitura #1';
            return (
              <div
                key={book.id}
                className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-4 flex gap-4"
              >
                <button
                  type="button"
                  onClick={() => onSelectBook(book)}
                  className="shrink-0"
                >
                  <BookCover book={book} authorName={authorName} size="sm" />
                </button>
                <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="font-semibold text-[14.5px] text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] truncate block text-left w-full"
                    >
                      {book.title}
                    </button>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                      {authorName} · {READING_STATUS_SINGULAR[book.status]} · {readNumLabel}
                    </div>
                  </div>

                  {(book.status === 'lendo' || book.status === 'relendo' || book.status === 'pausado') && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11.5px] font-mono-num text-[#4e5968] dark:text-[#a7b1bf]">
                        <span>
                          {formatNumberBR(book.pagesRead)} / {formatNumberBR(book.pages)} pág.
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <input
                        type="range"
                        aria-label={`Progresso de páginas de ${book.title}`}
                        min={0}
                        max={Math.max(1, book.pages)}
                        value={book.pagesRead}
                        onChange={(e) =>
                          onUpdateStatus(book.id, book.status, parseInt(e.target.value, 10))
                        }
                        className="w-full accent-[#1e5641]"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[12px]">
                    {book.status !== 'lido' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(book.id, 'lido', book.pages)}
                        className="inline-flex items-center gap-1 font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Concluir leitura
                      </button>
                    )}
                    {book.status === 'nao_lido' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(book.id, 'lendo', 0)}
                        className="text-[#2e5a88] dark:text-[#7fb1e5] hover:underline"
                      >
                        Iniciar agora
                      </button>
                    )}
                    {book.status === 'lendo' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(book.id, 'pausado', book.pagesRead)}
                        className="text-[#b47b1e] dark:text-[#e0a749] hover:underline"
                      >
                        Pausar
                      </button>
                    )}
                    {book.status === 'lido' && book.finishedAt && (
                      <span className="font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                        Concluído em {book.finishedAt.split('-').reverse().join('/')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

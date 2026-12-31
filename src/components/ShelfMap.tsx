import { BookcaseSummary } from '../lib/analytics';
import { formatNumberBR } from '../lib/analytics';

interface ShelfMapProps {
  summaries: BookcaseSummary[];
  selectedShelfId: string | null;
  onSelectShelf: (bookcaseId: string, shelfId: string) => void;
  compact?: boolean;
}

function occupancyColor(count: number, capacity: number): string {
  if (count === 0) return 'bg-[#f1f3f5] dark:bg-[#1c2430] border-[#e3e6ea] dark:border-[#2a3441]';
  const ratio = count / Math.max(1, capacity);
  if (ratio >= 0.9) return 'bg-[#8b2635]/85 border-[#8b2635] text-white';
  if (ratio >= 0.65) return 'bg-[#b47b1e]/80 border-[#b47b1e] text-white';
  if (ratio >= 0.35) return 'bg-[#1e5641]/75 border-[#1e5641] text-white';
  return 'bg-[#1e5641]/25 border-[#1e5641]/40 text-[#121820] dark:text-[#e8edf3]';
}

export function ShelfMap({
  summaries,
  selectedShelfId,
  onSelectShelf,
  compact = false,
}: ShelfMapProps) {
  return (
    <div className="space-y-4">
      <div
        className={`grid gap-3 ${
          compact
            ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
            : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
        }`}
      >
        {summaries.map(({ bookcase, bookCount, totalCapacity, availableSpace, shelfCounts }) => (
          <div
            key={bookcase.id}
            className="min-w-0 border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-3 flex flex-col"
          >
            <div className="flex items-baseline justify-between gap-2 mb-0.5">
              <span className="font-mono-num text-[12px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                {bookcase.code}
              </span>
              <span className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                {formatNumberBR(bookCount)}/{formatNumberBR(totalCapacity)}
              </span>
            </div>
            <div
              className="text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf] truncate mb-2.5"
              title={bookcase.name}
            >
              {bookcase.name}
            </div>

            <div className="flex flex-col gap-1 flex-1 justify-start">
              {bookcase.shelves.map((shelf) => {
                const count = shelfCounts[shelf.id] ?? 0;
                const isSelected = selectedShelfId === shelf.id;
                return (
                  <button
                    key={shelf.id}
                    type="button"
                    onClick={() => onSelectShelf(bookcase.id, shelf.id)}
                    aria-label={`Estante ${bookcase.code} ${bookcase.name}, Prateleira ${shelf.number}: ${count} livros de ${shelf.capacity}`}
                    className={`w-full flex items-center justify-between px-1.5 rounded-[3px] border text-[10px] font-mono-num transition-transform active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641] ${
                      compact ? 'h-[19px]' : 'h-[24px]'
                    } ${occupancyColor(count, shelf.capacity)} ${
                      isSelected ? 'ring-2 ring-[#1e5641] ring-offset-1 dark:ring-offset-[#151b23]' : ''
                    }`}
                  >
                    <span>P{shelf.number}</span>
                    <span>{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 pt-2 border-t border-[#eef0f3] dark:border-[#222b36] text-[10.5px] text-[#6e7887] dark:text-[#8b98a8] flex justify-between font-mono-num">
              <span>{bookcase.shelves.length} prat.</span>
              <span>{availableSpace} vagas</span>
            </div>
          </div>
        ))}
      </div>

      {/* Clean legend without pill boxes */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-[2px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f1f3f5] dark:bg-[#1c2430]" />
          Vazia
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-[2px] bg-[#1e5641]/25 border border-[#1e5641]/40" />
          Baixa (&lt;35%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-[2px] bg-[#1e5641]/75" />
          Equilibrada (35–64%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-[2px] bg-[#b47b1e]/80" />
          Quase cheia (65–89%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-[2px] bg-[#8b2635]/85" />
          Lotada (&ge;90%)
        </span>
      </div>
    </div>
  );
}

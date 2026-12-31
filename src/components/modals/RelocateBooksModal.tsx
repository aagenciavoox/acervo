import { useEffect, useRef, useState } from 'react';
import { ScanBarcode, X } from 'lucide-react';
import { Author, Book, Bookcase } from '../../types/library';
import { getAuthorNames, getShelfLocationLabel, normalizeIsbn } from '../../lib/analytics';
import {
  classifyScanInput,
  resolveBookcaseAndShelfIds,
} from '../../lib/locationCodes';
import { playScanSound } from '../../lib/scanAudio';

interface RelocateBooksModalProps {
  open: boolean;
  books: Book[];
  bookcases: Bookcase[];
  authorsById: Map<string, Author>;
  preselectedIds?: string[];
  onClose: () => void;
  onConfirm: (bookIds: string[], bookcaseId: string | null, shelfId: string | null) => void;
}

export function RelocateBooksModal({
  open,
  books,
  bookcases,
  authorsById,
  preselectedIds,
  onClose,
  onConfirm,
}: RelocateBooksModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetBookcaseId, setTargetBookcaseId] = useState(bookcases[0]?.id ?? '');
  const [targetShelfId, setTargetShelfId] = useState(bookcases[0]?.shelves[0]?.id ?? '');
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [scanCode, setScanCode] = useState('');
  const [scanFeedback, setScanFeedback] = useState<{
    tone: 'ok' | 'warn' | 'error';
    text: string;
  } | null>(null);
  const scanRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedIds(preselectedIds && preselectedIds.length ? preselectedIds : []);
    setOnlyUnassigned(!(preselectedIds && preselectedIds.length));
    setTargetBookcaseId(bookcases[0]?.id ?? '');
    setTargetShelfId(bookcases[0]?.shelves[0]?.id ?? '');
    setScanCode('');
    setScanFeedback(null);
    requestAnimationFrame(() => scanRef.current?.focus());
  }, [bookcases, open, preselectedIds]);

  const handleSmartScan = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const smart = classifyScanInput(trimmed);
    setScanCode('');

    if (smart.kind === 'estante') {
      const ids = resolveBookcaseAndShelfIds(bookcases, smart.bookcaseCode, null);
      if (ids.bookcaseId) setTargetBookcaseId(ids.bookcaseId);
      setTargetShelfId('');
      playScanSound('awaiting_shelf');
      setScanFeedback({
        tone: 'warn',
        text: `Destino: estante ${smart.bookcaseCode} (${smart.temaImpresso}). Leia agora a etiqueta da prateleira.`,
      });
      return;
    }

    if (smart.kind === 'prateleira') {
      const ids = resolveBookcaseAndShelfIds(
        bookcases,
        smart.bookcaseCode,
        smart.shelfNumber
      );
      if (ids.bookcaseId) setTargetBookcaseId(ids.bookcaseId);
      if (ids.shelfId) setTargetShelfId(ids.shelfId);
      playScanSound('location');
      setScanFeedback({
        tone: 'ok',
        text: `Destino definido: ${smart.code} (${smart.temaImpresso}).`,
      });
      return;
    }

    if (smart.kind === 'endereco_invalido') {
      playScanSound('error');
      setScanFeedback({
        tone: 'error',
        text: `Etiqueta inválida (${smart.normalizedCode}): ${smart.reason}`,
      });
      return;
    }

    if (smart.kind === 'isbn') {
      const matched = books.filter(
        (b) => b.isbn && normalizeIsbn(b.isbn) === normalizeIsbn(smart.isbn)
      );
      if (matched.length === 0) {
        playScanSound('error');
        setScanFeedback({
          tone: 'error',
          text: `Nenhum livro com ISBN ${smart.isbn} encontrado no acervo.`,
        });
        return;
      }
      setOnlyUnassigned(false);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        matched.forEach((b) => next.add(b.id));
        return Array.from(next);
      });
      playScanSound('success');
      setScanFeedback({
        tone: 'ok',
        text: `${matched.map((b) => `"${b.title}"`).join(', ')} selecionado para realocar.`,
      });
      return;
    }

    playScanSound('error');
    setScanFeedback({
      tone: 'error',
      text: smart.reason,
    });
  };

  if (!open) return null;

  const targetBookcase = bookcases.find((bc) => bc.id === targetBookcaseId);
  const targetShelf = targetBookcase?.shelves.find((s) => s.id === targetShelfId);
  const currentInShelf = targetShelf
    ? books.filter((b) => b.shelfId === targetShelf.id && !selectedIds.includes(b.id)).length
    : 0;
  const availableAfter = targetShelf
    ? targetShelf.capacity - currentInShelf - selectedIds.length
    : 0;

  const visibleBooks = onlyUnassigned
    ? books.filter((b) => !b.shelfId || selectedIds.includes(b.id))
    : books;

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Realocar livros"
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Realocar livros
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

        <div className="overflow-y-auto px-6 py-5 space-y-4 text-[13px]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSmartScan(scanCode);
            }}
            className="space-y-1.5"
          >
            <label
              htmlFor="relocate-barcode-input"
              className="flex items-center gap-1.5 text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
            >
              <ScanBarcode className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
              Leitor USB: etiqueta de destino (ex.: E02-P05) ou ISBN do livro
            </label>
            <div className="flex gap-2">
              <input
                ref={scanRef}
                id="relocate-barcode-input"
                type="text"
                autoComplete="off"
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value)}
                placeholder="Passe E02-P05 para o destino ou o ISBN do livro..."
                className="flex-1 h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] font-mono-num text-[13px]"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
              >
                Ler
              </button>
            </div>
            {scanFeedback && (
              <div
                role="status"
                className={`text-[12px] px-2.5 py-1.5 rounded-[4px] border ${
                  scanFeedback.tone === 'ok'
                    ? 'border-[#1e5641]/30 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[#1e5641] dark:text-[#6fd1a6]'
                    : scanFeedback.tone === 'warn'
                      ? 'border-[#b47b1e]/35 bg-[#fef6e4] dark:bg-[#5e4200]/20 text-[#9a6700] dark:text-[#e8b454]'
                      : 'border-[#8b2635]/30 bg-[#fdf2f4] dark:bg-[#4a1821]/25 text-[#8b2635] dark:text-[#f08b97]'
                }`}
              >
                {scanFeedback.text}
              </div>
            )}
          </form>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Estante de destino
              </label>
              <select
                value={targetBookcaseId}
                onChange={(e) => {
                  const id = e.target.value;
                  setTargetBookcaseId(id);
                  const found = bookcases.find((bc) => bc.id === id);
                  setTargetShelfId(found?.shelves[0]?.id ?? '');
                }}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              >
                <option value="">Sem localização</option>
                {bookcases.map((bc) => (
                  <option key={bc.id} value={bc.id}>
                    {bc.code} — {bc.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Prateleira
              </label>
              <select
                disabled={!targetBookcase}
                value={targetShelfId}
                onChange={(e) => setTargetShelfId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] disabled:opacity-50"
              >
                {targetBookcase?.shelves.map((s) => (
                  <option key={s.id} value={s.id}>
                    Prateleira {s.number} (cap. {s.capacity})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {targetShelf && (
            <div
              className={`text-[12px] font-mono-num ${
                availableAfter < 0
                  ? 'text-[#8b2635] dark:text-[#f08b97]'
                  : 'text-[#4e5968] dark:text-[#a7b1bf]'
              }`}
            >
              Ocupação atual: {currentInShelf}/{targetShelf.capacity} · Após mover{' '}
              {selectedIds.length}:{' '}
              {availableAfter < 0
                ? `${Math.abs(availableAfter)} acima da capacidade`
                : `${availableAfter} vaga(s) livre(s)`}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
            <label className="inline-flex items-center gap-2 text-[12.5px]">
              <input
                type="checkbox"
                checked={onlyUnassigned}
                onChange={(e) => setOnlyUnassigned(e.target.checked)}
                className="accent-[#1e5641]"
              />
              Mostrar apenas sem localização
            </label>
            <span className="font-mono-num text-[12px] text-[#6e7887]">
              {selectedIds.length} selecionado(s)
            </span>
          </div>

          <div className="max-h-60 overflow-y-auto border border-[#e3e6ea] dark:border-[#26303d] rounded-[5px] divide-y divide-[#eef0f3] dark:divide-[#222b36]">
            {visibleBooks.length === 0 ? (
              <div className="p-4 text-center text-[12.5px] text-[#6e7887]">
                Nenhum livro disponível neste filtro.
              </div>
            ) : (
              visibleBooks.map((book) => (
                <label
                  key={book.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(book.id)}
                      onChange={() => toggle(book.id)}
                      className="accent-[#1e5641]"
                    />
                    <span className="min-w-0">
                      <span className="block font-medium truncate">{book.title}</span>
                      <span className="block text-[11px] text-[#6e7887] truncate">
                        {getAuthorNames(book, authorsById)}
                      </span>
                    </span>
                  </span>
                  <span className="font-mono-num text-[11px] text-[#6e7887] shrink-0">
                    {getShelfLocationLabel(book, bookcases)}
                  </span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#e3e6ea] dark:border-[#26303d] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => {
              onConfirm(
                selectedIds,
                targetBookcaseId || null,
                targetBookcaseId ? targetShelfId || null : null
              );
              onClose();
            }}
            className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] disabled:opacity-40 text-white font-medium"
          >
            Mover {selectedIds.length} livro(s)
          </button>
        </div>
      </div>
    </div>
  );
}

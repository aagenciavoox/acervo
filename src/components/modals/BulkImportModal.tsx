import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Book, ReadingStatus } from '../../types/library';
import { parseBulkCsv } from '../../lib/analytics';

interface BulkImportModalProps {
  open: boolean;
  existingBooks: Book[];
  onClose: () => void;
  onImport: (
    rows: Array<{
      title: string;
      authorName: string;
      isbn?: string;
      publisher: string;
      publicationYear: number | null;
      pages: number;
      genre: string;
      status: ReadingStatus;
      acquisitionType: 'comprado' | 'recebido' | 'presente';
    }>
  ) => void;
}

const SAMPLE_LINES = `Vidas Secas; Graciliano Ramos; 9788535920420; Record; 1938; 176; Romance; Não lido; Comprado
Capitães da Areia; Jorge Amado; 9788535914849; Companhia das Letras; 1937; 280; Romance; Não lido; Presente`;

export function BulkImportModal({
  open,
  existingBooks,
  onClose,
  onImport,
}: BulkImportModalProps) {
  const [text, setText] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  const parsedRows = useMemo(
    () => (text.trim() ? parseBulkCsv(text, existingBooks) : []),
    [existingBooks, text]
  );

  const validRows = parsedRows.filter(
    (r) => !r.error && (!skipDuplicates || !r.isDuplicate)
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cadastro em massa"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Cadastro em massa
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
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
            <span>
              Cole uma linha por livro:{' '}
              <code className="font-mono-num">
                Título; Autor; ISBN; Editora; Ano; Páginas; Gênero; Status; Aquisição
              </code>
            </span>
            <button
              type="button"
              onClick={() => setText(SAMPLE_LINES)}
              className="text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap"
            >
              Inserir exemplo
            </button>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder={SAMPLE_LINES}
            className="w-full p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] font-mono-num text-[12px]"
          />

          <label className="inline-flex items-center gap-2 text-[12.5px]">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
              className="accent-[#1e5641]"
            />
            Ignorar possíveis duplicidades automaticamente
          </label>

          {parsedRows.length > 0 && (
            <div className="border border-[#e3e6ea] dark:border-[#26303d] rounded-[5px] overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[#6e7887]">
                    <th className="py-2 px-3">Título</th>
                    <th className="py-2 px-3">Autor</th>
                    <th className="py-2 px-3">Pág.</th>
                    <th className="py-2 px-3">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                  {parsedRows.map((row) => (
                    <tr key={row.lineNumber}>
                      <td className="py-2 px-3 font-medium">{row.title || '—'}</td>
                      <td className="py-2 px-3">{row.authorName}</td>
                      <td className="py-2 px-3 font-mono-num">{row.pages || '—'}</td>
                      <td className="py-2 px-3">
                        {row.error ? (
                          <span className="text-[#8b2635]">{row.error}</span>
                        ) : row.isDuplicate ? (
                          <span className="text-[#b47b1e]">Possível duplicidade</span>
                        ) : (
                          <span className="text-[#1e5641] dark:text-[#6fd1a6]">Pronto</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between gap-2">
          <span className="text-[12px] font-mono-num text-[#6e7887]">
            {validRows.length} livro(s) pronto(s) para importar
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={validRows.length === 0}
              onClick={() => {
                onImport(validRows);
                setText('');
                onClose();
              }}
              className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] disabled:opacity-40 text-white font-medium"
            >
              Importar {validRows.length}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

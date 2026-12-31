import { useEffect, useRef } from 'react';
import { Trash2, X } from 'lucide-react';
import { READING_STATUS_SINGULAR } from '../../types/library';
import { PreviewCatalogItem } from '../../data/libraryPreview';

interface TrashConfirmDialogProps {
  item: PreviewCatalogItem | null;
  editionIndex: number;
  editionTotal: number;
  onCancel: () => void;
  onConfirm: (itemId: string) => void;
}

export function TrashConfirmDialog({
  item,
  editionIndex,
  editionTotal,
  onCancel,
  onConfirm,
}: TrashConfirmDialogProps) {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!item) return;
    cancelBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onCancel]);

  if (!item) return null;

  const hasMultipleEditions = editionTotal > 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="trash-confirm-title"
        aria-describedby="trash-confirm-description"
        className="w-full max-w-[460px] rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] shadow-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#eef0f3] dark:border-[#222b36] flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span
              className="mt-0.5 w-8 h-8 rounded-[5px] bg-[#f9ecee] dark:bg-[#8b2635]/20 text-[#8b2635] dark:text-[#f08b97] inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Trash2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3
                id="trash-confirm-title"
                className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug"
              >
                Mover exemplar para a lixeira?
              </h3>
              <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                O exemplar será movido para a Lixeira neste aparelho
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Fechar confirmação"
            className="min-h-[36px] min-w-[36px] -mr-1.5 -mt-1 inline-flex items-center justify-center rounded-[5px] text-[#6e7887] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div id="trash-confirm-description" className="px-5 py-4 space-y-3.5">
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
            Confira abaixo o exemplar exato que será movido para a Lixeira:
          </p>

          <dl className="rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#10151c] px-4 py-3 space-y-2 text-[13px]">
            <div>
              <dt className="sr-only">Obra</dt>
              <dd className="font-display text-[16px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug">
                {item.title}
              </dd>
              <dd className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">{item.author}</dd>
            </div>

            <div className="pt-2 border-t border-[#e3e6ea] dark:border-[#26303d] grid grid-cols-2 gap-x-3 gap-y-2 text-[12px]">
              <div>
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Exemplar</dt>
                <dd className="font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3]">
                  {item.copyCode}
                  {hasMultipleEditions ? ` (Ed. ${editionIndex} de ${editionTotal})` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Localização</dt>
                <dd
                  className={`font-mono-num font-semibold ${
                    item.locationCode
                      ? 'text-[#121820] dark:text-[#e8edf3]'
                      : 'text-[#8b2635] dark:text-[#f08b97]'
                  }`}
                >
                  {item.locationCode ?? 'Sem local'}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Edição</dt>
                <dd className="text-[#121820] dark:text-[#e8edf3]">
                  {item.publisher}, {item.publicationYear} · {item.binding} · {item.pages} pág.
                </dd>
              </div>
              <div>
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">ISBN</dt>
                <dd className="font-mono-num text-[#4e5968] dark:text-[#a7b1bf]">{item.isbn}</dd>
              </div>
              <div>
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Status</dt>
                <dd className="text-[#4e5968] dark:text-[#a7b1bf]">
                  {READING_STATUS_SINGULAR[item.status]}
                </dd>
              </div>
            </div>
          </dl>

          {hasMultipleEditions && (
            <p className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
              Apenas o exemplar{' '}
              <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                {item.copyCode}
              </strong>{' '}
              será movido para a Lixeira. As demais edições desta obra permanecem no catálogo.
            </p>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#eef0f3] dark:border-[#222b36] bg-[#fafbfc] dark:bg-[#121820] flex flex-wrap items-center justify-end gap-2.5">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="min-h-[40px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirm(item.id)}
            className="min-h-[40px] px-4 rounded-[5px] bg-[#8b2635] hover:bg-[#731e2b] dark:bg-[#a63042] dark:hover:bg-[#bf3a4e] text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]/50"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            Mover para a Lixeira ({item.copyCode})
          </button>
        </div>
      </div>
    </div>
  );
}

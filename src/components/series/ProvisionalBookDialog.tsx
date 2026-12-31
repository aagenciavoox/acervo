import { useEffect, useState } from 'react';
import { ArrowLeft, Link2, X } from 'lucide-react';
import { READING_STATUS_SINGULAR, type ReadingStatus } from '../../types/library';
import {
  BookDraftState,
  OWNERSHIP_LABELS,
  PreviewCatalogWork,
  SeriesProvisionalReturn,
  toPreviewCoverBookFromWork,
} from '../../data/seriesPreview';
import { BookCover } from '../BookCover';

interface ProvisionalBookDialogProps {
  target: SeriesProvisionalReturn;
  work: PreviewCatalogWork | undefined;
  draft: BookDraftState | undefined;
  onUpdateDraft: (draft: BookDraftState) => void;
  onClose: () => void;
  onOpenSeriesFormFromDraft: (workId: string) => void;
}

export function ProvisionalBookDialog({
  target,
  work,
  draft,
  onUpdateDraft,
  onClose,
  onOpenSeriesFormFromDraft,
}: ProvisionalBookDialogProps) {
  const [title, setTitle] = useState(draft?.title ?? work?.title ?? '');
  const [editionNote, setEditionNote] = useState(draft?.editionNote ?? work?.editionLabel ?? '');
  const [shelfLocation, setShelfLocation] = useState(
    draft?.shelfLocation ?? work?.shelfLocation ?? ''
  );
  const [readingStatus, setReadingStatus] = useState<ReadingStatus>(
    draft?.readingStatus ?? work?.readingStatus ?? 'nao_lido'
  );
  const [personalNote, setPersonalNote] = useState(draft?.personalNote ?? work?.shortNote ?? '');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const syncDraft = (next: Partial<BookDraftState>) => {
    if (!work) return;
    onUpdateDraft({
      workId: work.id,
      title: next.title ?? title,
      editionNote: next.editionNote ?? editionNote,
      shelfLocation: next.shelfLocation ?? shelfLocation,
      readingStatus: next.readingStatus ?? readingStatus,
      personalNote: next.personalNote ?? personalNote,
      linkedSeriesLabel: draft?.linkedSeriesLabel,
    });
  };

  if (!work) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Retorno provisório"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      >
        <div className="w-full max-w-md rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] p-6 space-y-4">
          <p className="text-[14px] text-[#121820] dark:text-[#e8edf3]">
            Esta etapa ainda não está vinculada a uma obra cadastrada na prévia.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] text-white text-[13px] font-medium"
          >
            Voltar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha provisória de ${work.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl">
        <div className="px-5 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
              Retorno provisório · prévia em memória
            </div>
            <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug mt-0.5">
              {target.editingDraft ? 'Ficha de livro em edição' : work.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ficha e voltar"
            className="w-10 h-10 inline-flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
            {target.contextLabel} Ao fechar, você retorna exatamente ao ponto anterior sem perder a
            ordem, os filtros nem o percurso aberto.
          </p>

          <div className="flex gap-4 pb-4 border-b border-[#eef0f3] dark:border-[#222b36]">
            <BookCover
              book={toPreviewCoverBookFromWork(work)}
              authorName={work.author}
              size="md"
            />
            <div className="min-w-0 flex-1 space-y-1.5 text-[13px]">
              <div className="font-semibold text-[15px] text-[#121820] dark:text-[#e8edf3]">
                {work.author}
              </div>
              <div className="text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
                Publicado em {work.publicationYear} · {work.pages} páginas
              </div>
              <div className="text-[#4e5968] dark:text-[#a7b1bf]">
                Posse: {OWNERSHIP_LABELS[work.ownership]}
              </div>
              <div className="text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
                Local físico:{' '}
                <span className="font-mono-num">
                  {work.shelfLocation ?? 'Ausente da estante'}
                </span>
              </div>
              <div className="text-[#4e5968] dark:text-[#a7b1bf]">
                Leitura: {READING_STATUS_SINGULAR[work.readingStatus]}
                {work.readViaLoan ? ' (via empréstimo)' : ''}
              </div>
              {draft?.linkedSeriesLabel && (
                <div className="text-[#1e5641] dark:text-[#6fd1a6] font-medium pt-1">
                  Vínculo registrado na prévia: {draft.linkedSeriesLabel}
                </div>
              )}
            </div>
          </div>

          {target.editingDraft ? (
            <div className="space-y-3.5 text-[13px]">
              <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                Edite os campos abaixo e depois abra o formulário de série ou universo. Ao voltar,
                os valores preenchidos continuarão preservados.
              </p>

              <div>
                <label
                  htmlFor="draft-book-title"
                  className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                >
                  Título na ficha
                </label>
                <input
                  id="draft-book-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    syncDraft({ title: e.target.value });
                  }}
                  className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="draft-book-edition"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Edição
                  </label>
                  <input
                    id="draft-book-edition"
                    type="text"
                    value={editionNote}
                    onChange={(e) => {
                      setEditionNote(e.target.value);
                      syncDraft({ editionNote: e.target.value });
                    }}
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                  />
                </div>
                <div>
                  <label
                    htmlFor="draft-book-location"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Localização física
                  </label>
                  <input
                    id="draft-book-location"
                    type="text"
                    value={shelfLocation}
                    onChange={(e) => {
                      setShelfLocation(e.target.value);
                      syncDraft({ shelfLocation: e.target.value });
                    }}
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] font-mono-num focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="draft-book-status"
                  className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                >
                  Situação da leitura
                </label>
                <select
                  id="draft-book-status"
                  value={readingStatus}
                  onChange={(e) => {
                    const next = e.target.value as ReadingStatus;
                    setReadingStatus(next);
                    syncDraft({ readingStatus: next });
                  }}
                  className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  {(Object.keys(READING_STATUS_SINGULAR) as ReadingStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {READING_STATUS_SINGULAR[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="draft-book-note"
                  className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                >
                  Nota pessoal (rascunho)
                </label>
                <textarea
                  id="draft-book-note"
                  rows={3}
                  value={personalNote}
                  onChange={(e) => {
                    setPersonalNote(e.target.value);
                    syncDraft({ personalNote: e.target.value });
                  }}
                  className="w-full p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2 text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
              <p>{work.shortNote || 'Ficha resumida em prévia para consulta sem sair da tela atual.'}</p>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#e3e6ea] dark:border-[#26303d] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              syncDraft({});
              onOpenSeriesFormFromDraft(work.id);
            }}
            className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] inline-flex items-center justify-center gap-1.5"
          >
            <Link2 className="w-4 h-4 shrink-0" />
            <span>Vincular a série ou universo</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {target.fromRoute.kind === 'universo'
                ? 'Voltar ao percurso'
                : 'Voltar ao ponto anterior'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

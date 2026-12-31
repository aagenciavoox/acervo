import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  ImagePlus,
  ListChecks,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react';
import { READING_STATUS_SINGULAR, ReadingStatus } from '../../types/library';
import {
  COVER_TONE_PRESETS,
  INTAKE_BOOKCASES,
  IntakeQueueItem,
  IntakeSessionDefaults,
  ManualFormState,
  PUBLICATION_KIND_LABELS,
  PublicationKind,
  RealLibraryBookSummary,
  createInitialManualForm,
  findManualMatch,
  formatLocationCode,
  getBookcaseByCode,
  getNextShelfPosition,
  getShelfTheme,
  isValidBarcodeFormat,
  normalizeBarcodePreservingZeros,
  resetManualFormForNext,
  validateManualForm,
} from '../../data/intakePreview';
import { compressImageToDataUrl, lookupBookByIsbn } from '../../lib/bookLookup';
import { IntakeCoverThumb, PreviewNoticeLine } from './IntakeSessionBar';

interface ManualEntryPreviewViewProps {
  defaults: IntakeSessionDefaults;
  queue: IntakeQueueItem[];
  realBooks?: RealLibraryBookSummary[];
  baseCountsByLocation?: Record<string, number>;
  savedCount: number;
  onUpdateDefaults: (next: IntakeSessionDefaults) => void;
  onSaveItem: (
    item: Omit<IntakeQueueItem, 'id' | 'order' | 'createdAtLabel'>
  ) => void;
  onBack: () => void;
  onOpenQueue: () => void;
  onOpenLegacyForm: () => void;
}

const STATUS_OPTIONS: ReadingStatus[] = [
  'nao_lido',
  'lendo',
  'lido',
  'relendo',
  'pausado',
  'abandonado',
];

const KIND_OPTIONS: PublicationKind[] = ['livro', 'gibi', 'revista', 'outro'];

export function ManualEntryPreviewView({
  defaults,
  queue,
  realBooks,
  baseCountsByLocation,
  savedCount,
  onUpdateDefaults,
  onSaveItem,
  onBack,
  onOpenQueue,
  onOpenLegacyForm,
}: ManualEntryPreviewViewProps) {
  const [form, setForm] = useState<ManualFormState>(() => createInitialManualForm(defaults));
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; issueNumber?: string; isbn?: string }>({});
  const [matchOpen, setMatchOpen] = useState(false);
  const [viewingExisting, setViewingExisting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lookingUpIsbn, setLookingUpIsbn] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentBookcase = useMemo(
    () => getBookcaseByCode(form.bookcaseCode),
    [form.bookcaseCode]
  );

  const locationCode = formatLocationCode(form.bookcaseCode, form.shelfNumber);
  const shelfTheme = getShelfTheme(form.bookcaseCode, form.shelfNumber);
  const nextPosition = useMemo(
    () =>
      getNextShelfPosition(
        queue,
        form.bookcaseCode,
        form.shelfNumber,
        baseCountsByLocation ?? {}
      ),
    [baseCountsByLocation, form.bookcaseCode, form.shelfNumber, queue]
  );

  const matchedRecord = useMemo(
    () => findManualMatch(form, queue, realBooks),
    [form.isbn, form.title, form.issueNumber, form.author, queue, realBooks]
  );

  const setField = <K extends keyof ManualFormState>(key: K, value: ManualFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'title' || key === 'issueNumber' || key === 'isbn') {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    setFeedback(null);
  };

  const handleBookcaseChange = (newCode: string) => {
    const bc = getBookcaseByCode(newCode);
    const validShelf = bc.shelves.some((s) => s.number === form.shelfNumber)
      ? form.shelfNumber
      : 1;
    setForm((prev) => ({ ...prev, bookcaseCode: bc.code, shelfNumber: validShelf }));
    onUpdateDefaults({
      ...defaults,
      bookcaseCode: bc.code,
      shelfNumber: validShelf,
    });
  };

  const handleShelfChange = (newShelf: number) => {
    setForm((prev) => ({ ...prev, shelfNumber: newShelf }));
    onUpdateDefaults({
      ...defaults,
      bookcaseCode: form.bookcaseCode,
      shelfNumber: newShelf,
    });
  };

  const handleStatusChange = (newStatus: ReadingStatus) => {
    setForm((prev) => ({ ...prev, status: newStatus }));
    onUpdateDefaults({
      ...defaults,
      status: newStatus,
    });
  };

  const handleKeepDefaultsChange = (checked: boolean) => {
    setForm((prev) => ({ ...prev, keepDefaultsOnNext: checked }));
    onUpdateDefaults({
      ...defaults,
      keepDefaultsOnNext: checked,
    });
  };

  const handleLocalCoverUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm((prev) => ({
        ...prev,
        coverMode: 'arquivo',
        coverUrl: dataUrl,
        coverFileName: file.name,
      }));
    } catch {
      setFeedback('Não foi possível processar a imagem selecionada.');
    }
  };

  const handleLookupIsbn = async () => {
    const clean = normalizeBarcodePreservingZeros(form.isbn);
    if (!clean || !isValidBarcodeFormat(clean)) {
      setErrors((prev) => ({
        ...prev,
        isbn: 'Informe um ISBN-10 ou ISBN-13 válido para buscar.',
      }));
      return;
    }
    setLookingUpIsbn(true);
    setFeedback(null);
    const result = await lookupBookByIsbn(clean);
    setLookingUpIsbn(false);
    if (!result) {
      setFeedback('ISBN não encontrado automaticamente. Você pode preencher os campos manualmente.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      title: result.title || prev.title,
      author: result.authorName || prev.author,
      publisher: result.publisher || prev.publisher,
      year: result.publicationYear != null ? String(result.publicationYear) : prev.year,
      pages: result.pages > 0 ? String(result.pages) : prev.pages,
      language: result.originalLanguage || prev.language,
      coverMode: result.coverUrl ? 'arquivo' : prev.coverMode,
      coverUrl: result.coverUrl ?? prev.coverUrl,
      coverFileName: result.coverUrl ? 'Capa obtida pelo ISBN' : prev.coverFileName,
    }));
    setFeedback(`Dados bibliográficos preenchidos para ISBN ${clean}.`);
  };

  const commitSave = (asExtraCopy: boolean) => {
    const normCode = normalizeBarcodePreservingZeros(form.isbn);
    const savedLabel = form.issueNumber.trim()
      ? `${form.title.trim()} (${form.issueNumber.trim()})`
      : form.title.trim();

    onSaveItem({
      origin: 'manual',
      rawCode: form.isbn.trim(),
      code: normCode,
      publicationKind: form.publicationKind,
      title: form.title.trim(),
      issueNumber: form.issueNumber.trim() || undefined,
      author: form.author.trim(),
      publisher: form.publisher.trim() || undefined,
      year: form.year.trim() || undefined,
      pages: form.pages.trim() || undefined,
      language: form.language.trim() || undefined,
      notes: form.notes.trim() || undefined,
      coverUrl: form.coverMode === 'nenhuma' ? null : form.coverUrl,
      coverTone: form.coverTone,
      hasCover: form.coverMode !== 'nenhuma',
      bookcaseCode: form.bookcaseCode,
      shelfNumber: form.shelfNumber,
      locationCode,
      positionOnShelf: nextPosition,
      readingStatus: form.status,
      status: asExtraCopy ? 'repetido' : 'pronto',
      duplicateKind: asExtraCopy ? matchedRecord?.duplicateKind ?? 'na_biblioteca' : undefined,
      duplicateResolution: asExtraCopy ? 'outro_exemplar' : 'pular',
      duplicateRefTitle: asExtraCopy ? matchedRecord?.title : undefined,
      duplicateRefLocation: asExtraCopy ? matchedRecord?.locationCode : undefined,
      isTestCode: false,
    });

    const nextDefaults: IntakeSessionDefaults = form.keepDefaultsOnNext
      ? {
          bookcaseCode: form.bookcaseCode,
          shelfNumber: form.shelfNumber,
          status: form.status,
          keepDefaultsOnNext: true,
        }
      : {
          ...defaults,
          keepDefaultsOnNext: false,
        };
    onUpdateDefaults(nextDefaults);

    setForm((prev) => resetManualFormForNext(prev, defaults));
    setErrors({});
    setMatchOpen(false);
    setViewingExisting(false);
    setPreviewOpen(false);
    setDetailsOpen(false);

    const posTag = `#${String(nextPosition).padStart(2, '0')}`;
    setFeedback(
      form.keepDefaultsOnNext
        ? `“${savedLabel}” salvo no acervo em ${locationCode} · ${posTag}. Próxima ficha manteve ${locationCode} e ${READING_STATUS_SINGULAR[form.status]}.`
        : `“${savedLabel}” salvo no acervo em ${locationCode} · ${posTag}. Campos e padrões reiniciados.`
    );

    requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateManualForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      setPreviewOpen(false);
      return;
    }

    if (matchedRecord) {
      setMatchOpen(true);
      setViewingExisting(false);
      return;
    }

    commitSave(false);
  };

  return (
    <div className="space-y-6 pb-12 max-w-[980px] mx-auto">
      {/* Header */}
      <div className="space-y-2 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <PreviewNoticeLine
          rightSlot={
            <button
              type="button"
              onClick={onOpenLegacyForm}
              className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[3px]"
            >
              Abrir ficha completa atual
            </button>
          }
        />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] mb-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[3px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar
            </button>
            <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
              Cadastrar um livro
            </h2>
            <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf]">
              Ficha curta para registrar rápido na prateleira — inclusive obras sem ISBN.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="font-mono-num text-[12.5px] text-[#1e5641] dark:text-[#6fd1a6] font-medium">
              {locationCode} · #{String(nextPosition).padStart(2, '0')} · {READING_STATUS_SINGULAR[form.status]}
            </span>
            {savedCount > 0 && (
              <button
                type="button"
                onClick={onOpenQueue}
                className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <ListChecks className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
                Ver fila ({queue.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Inline session feedback */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2.5 px-4 py-3 rounded-[6px] border border-[#1e5641]/30 dark:border-[#3b9c76]/40 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[13px] text-[#121820] dark:text-[#e8edf3]"
        >
          <Check className="w-4 h-4 mt-0.5 shrink-0 text-[#1e5641] dark:text-[#6fd1a6]" />
          <span className="flex-1">{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dispensar aviso"
            className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Existing edition view */}
      {viewingExisting && matchedRecord && (
        <section
          aria-label="Edição existente encontrada no acervo"
          className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
            <button
              type="button"
              onClick={() => setViewingExisting(false)}
              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para a ficha
            </button>
            <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
              Registro existente no acervo
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <IntakeCoverThumb
              title={matchedRecord.title}
              author={matchedRecord.author}
              coverUrl={matchedRecord.coverUrl}
              coverTone={matchedRecord.coverTone}
              hasCover={matchedRecord.hasCover}
              size="md"
            />
            <div className="space-y-1.5 min-w-0">
              <div className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] font-medium">
                {matchedRecord.source === 'biblioteca'
                  ? 'Edição já existente na biblioteca'
                  : 'Registro já adicionado nesta fila'}
              </div>
              <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                {matchedRecord.title}
                {matchedRecord.issueNumber ? ` · ${matchedRecord.issueNumber}` : ''}
              </h3>
              <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                {matchedRecord.author || 'Autor não informado'}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] font-mono-num pt-1">
                <span>{matchedRecord.isbn || 'Sem ISBN'}</span>
                <span aria-hidden="true">·</span>
                <span>Local: {matchedRecord.locationCode}</span>
              </div>
              <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] pt-2">
                Volte para a ficha se quiser apenas conferir ou escolher “Adicionar outro exemplar”.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Match warning dialog inline */}
      {matchOpen && matchedRecord && !viewingExisting && (
        <section
          role="alert"
          aria-label="Correspondência encontrada"
          className="border border-[#b47b1e]/50 dark:border-[#d49a3a]/50 bg-[#fdf8ef] dark:bg-[#2a2114] rounded-[6px] p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-[#9a6700] dark:text-[#e8b454]" />
            <div className="space-y-1 min-w-0">
              <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Possível correspondência encontrada
              </h3>
              <p className="text-[13px] text-[#4e5968] dark:text-[#d0c4b2]">
                <strong className="text-[#121820] dark:text-[#e8edf3]">
                  {matchedRecord.title}
                  {matchedRecord.issueNumber ? ` (${matchedRecord.issueNumber})` : ''}
                </strong>{' '}
                {matchedRecord.author ? `— ${matchedRecord.author}` : ''} ·{' '}
                <span className="font-mono-num">
                  {matchedRecord.isbn || 'Sem ISBN'} · {matchedRecord.locationCode}
                </span>{' '}
                (
                {matchedRecord.source === 'biblioteca'
                  ? 'já existe na biblioteca'
                  : 'já está na fila desta sessão'}
                ).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setViewingExisting(true)}
              className="min-h-[40px] px-3.5 rounded-[5px] border border-[#d6c29d] dark:border-[#634b25] bg-white dark:bg-[#1c2430] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f7f4ee] dark:hover:bg-[#252f3e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Ver edição existente
            </button>
            <button
              type="button"
              onClick={() => commitSave(true)}
              className="min-h-[40px] px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
            >
              Adicionar outro exemplar
            </button>
            <button
              type="button"
              onClick={() => setMatchOpen(false)}
              className="min-h-[40px] px-3.5 rounded-[5px] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-black/5 dark:hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Voltar
            </button>
          </div>
        </section>
      )}

      {/* Main form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
      >
        <div className="lg:col-span-2 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-4 sm:p-5 space-y-4">
          {/* Publication kind */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#eef0f3] dark:border-[#222b36]">
            <div role="radiogroup" aria-label="Tipo de publicação" className="inline-flex flex-wrap gap-1 p-1 rounded-[6px] bg-[#f1f3f5] dark:bg-[#1c2430]">
              {KIND_OPTIONS.map((kind) => {
                const active = form.publicationKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setField('publicationKind', kind)}
                    className={`min-h-[34px] px-3 rounded-[4px] text-[12.5px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                      active
                        ? 'bg-white dark:bg-[#151b23] text-[#1e5641] dark:text-[#6fd1a6] shadow-xs'
                        : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                    }`}
                  >
                    {PUBLICATION_KIND_LABELS[kind]}
                  </button>
                );
              })}
            </div>

            <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
              ISBN opcional — aceita livros, gibis e revistas sem código
            </span>
          </div>

          {/* Core short fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="manual-title"
                className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1.5"
              >
                Título <span className="text-[#8b2635] dark:text-[#f08b97]">*</span>
              </label>
              <input
                ref={titleInputRef}
                id="manual-title"
                type="text"
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
                placeholder={
                  form.publicationKind === 'gibi'
                    ? 'Ex.: Nome da edição ou revista'
                    : 'Ex.: Título do livro'
                }
                aria-invalid={Boolean(errors.title)}
                className="w-full min-h-[42px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[14px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#8a94a3] dark:placeholder:text-[#5e6a7a] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
              />
              {errors.title && (
                <p className="mt-1 text-[12px] text-[#8b2635] dark:text-[#f08b97]">{errors.title}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="manual-isbn"
                className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1.5"
              >
                ISBN <span className="font-normal text-[#6e7887] dark:text-[#8b98a8]">(opcional)</span>
              </label>
              <div className="flex items-stretch gap-1.5">
                <input
                  id="manual-isbn"
                  type="text"
                  inputMode="numeric"
                  value={form.isbn}
                  onChange={(e) => setField('isbn', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && form.isbn.trim() && !form.title.trim()) {
                      e.preventDefault();
                      void handleLookupIsbn();
                    }
                  }}
                  placeholder="Deixe vazio se não houver"
                  aria-invalid={Boolean(errors.isbn)}
                  className="flex-1 min-w-0 min-h-[42px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] font-mono-num text-[13.5px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#8a94a3] dark:placeholder:text-[#5e6a7a] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
                />
                <button
                  type="button"
                  disabled={lookingUpIsbn || !form.isbn.trim()}
                  onClick={() => void handleLookupIsbn()}
                  title="Buscar título, autor e capa automaticamente pelo ISBN"
                  className="min-h-[42px] px-2.5 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-[#f7f8f9] dark:bg-[#1c2430] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/25 inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {lookingUpIsbn ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  Buscar
                </button>
              </div>
              {errors.isbn && (
                <p className="mt-1 text-[12px] text-[#8b2635] dark:text-[#f08b97]">{errors.isbn}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="manual-issue"
                className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1.5"
              >
                Número / edição{' '}
                <span className="font-normal text-[#6e7887] dark:text-[#8b98a8]">
                  {!form.isbn.trim() && (form.publicationKind === 'gibi' || form.publicationKind === 'revista')
                    ? '(obrigatório sem ISBN)'
                    : '(opcional)'}
                </span>
              </label>
              <input
                id="manual-issue"
                type="text"
                value={form.issueNumber}
                onChange={(e) => setField('issueNumber', e.target.value)}
                placeholder="Ex.: Nº 42 ou Ed. especial"
                aria-invalid={Boolean(errors.issueNumber)}
                className="w-full min-h-[42px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[14px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#8a94a3] dark:placeholder:text-[#5e6a7a] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
              />
              {errors.issueNumber && (
                <p className="mt-1 text-[12px] text-[#8b2635] dark:text-[#f08b97]">
                  {errors.issueNumber}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="manual-author"
                className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1.5"
              >
                Autor(a) / estúdio
              </label>
              <input
                id="manual-author"
                type="text"
                value={form.author}
                onChange={(e) => setField('author', e.target.value)}
                placeholder="Ex.: Beatriz Linhares"
                className="w-full min-h-[42px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[14px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#8a94a3] dark:placeholder:text-[#5e6a7a] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
              />
            </div>
          </div>

          {/* Shelf address and reading status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#eef0f3] dark:border-[#222b36]">
            <div>
              <label
                htmlFor="manual-bookcase"
                className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1.5"
              >
                Estante
              </label>
              <select
                id="manual-bookcase"
                value={form.bookcaseCode}
                onChange={(e) => handleBookcaseChange(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
              >
                {INTAKE_BOOKCASES.map((bc) => (
                  <option key={bc.code} value={bc.code}>
                    {bc.code} — {bc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="manual-shelf"
                className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1.5"
              >
                Prateleira
              </label>
              <select
                id="manual-shelf"
                value={form.shelfNumber}
                onChange={(e) => handleShelfChange(Number(e.target.value))}
                className="w-full min-h-[42px] px-2.5 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13.5px] font-mono-num text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
              >
                {currentBookcase.shelves.map((shelf) => (
                  <option key={shelf.id} value={shelf.number}>
                    {shelf.code} (prateleira {shelf.number})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="manual-status"
                className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1.5"
              >
                Status
              </label>
              <select
                id="manual-status"
                value={form.status}
                onChange={(e) => handleStatusChange(e.target.value as ReadingStatus)}
                className="w-full min-h-[42px] px-2.5 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {READING_STATUS_SINGULAR[status]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={form.keepDefaultsOnNext}
              onChange={(e) => handleKeepDefaultsChange(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#1e5641] rounded-[3px]"
            />
            <span className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
              Manter estante (<strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">{locationCode}</strong>) e status (
              <strong className="text-[#121820] dark:text-[#e8edf3]">{READING_STATUS_SINGULAR[form.status]}</strong>) na próxima ficha. A classificação completa fica para depois.
            </span>
          </label>

          {/* Compact cover picker */}
          <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
                Capa
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLocalCoverUpload}
                className="sr-only"
                aria-label="Selecionar imagem de capa neste aparelho"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
                Escolher arquivo local
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    coverMode: 'nenhuma',
                    coverUrl: null,
                    coverFileName: null,
                  }))
                }
                className={`min-h-[34px] px-2.5 rounded-[4px] border text-[12px] font-medium transition-colors ${
                  form.coverMode === 'nenhuma'
                    ? 'border-[#1e5641] bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                    : 'border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]'
                }`}
              >
                Sem capa
              </button>

              {COVER_TONE_PRESETS.map((preset) => {
                const selected = form.coverMode === 'cor' && form.coverTone === preset.hex;
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    aria-label={`Cor de capa ${preset.label}`}
                    title={preset.label}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        coverMode: 'cor',
                        coverTone: preset.hex,
                        coverUrl: null,
                        coverFileName: null,
                      }))
                    }
                    className={`w-7 h-7 rounded-[4px] border transition-transform active:scale-95 ${
                      selected
                        ? 'ring-2 ring-[#1e5641] ring-offset-2 dark:ring-offset-[#151b23] border-black/20'
                        : 'border-black/15'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                );
              })}
            </div>

            {form.coverFileName && (
              <div className="flex items-center gap-2 text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
                <span className="truncate">Arquivo local: {form.coverFileName}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      coverMode: 'cor',
                      coverUrl: null,
                      coverFileName: null,
                    }))
                  }
                  aria-label="Remover capa local"
                  className="text-[#8b2635] dark:text-[#f08b97] inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remover
                </button>
              </div>
            )}
          </div>

          {/* Optional expandable details */}
          <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
            <button
              type="button"
              onClick={() => setDetailsOpen((v) => !v)}
              aria-expanded={detailsOpen}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[3px]"
            >
              {detailsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              Adicionar detalhes
            </button>

            {detailsOpen && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="manual-publisher"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Editora / selo
                  </label>
                  <input
                    id="manual-publisher"
                    type="text"
                    value={form.publisher}
                    onChange={(e) => setField('publisher', e.target.value)}
                    placeholder="Opcional"
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-year"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Ano
                  </label>
                  <input
                    id="manual-year"
                    type="text"
                    inputMode="numeric"
                    value={form.year}
                    onChange={(e) => setField('year', e.target.value)}
                    placeholder="2024"
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] font-mono-num text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-pages"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Páginas
                  </label>
                  <input
                    id="manual-pages"
                    type="text"
                    inputMode="numeric"
                    value={form.pages}
                    onChange={(e) => setField('pages', e.target.value)}
                    placeholder="64"
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] font-mono-num text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="manual-language"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Idioma
                  </label>
                  <input
                    id="manual-language"
                    type="text"
                    value={form.language}
                    onChange={(e) => setField('language', e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="manual-notes"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Observação rápida
                  </label>
                  <textarea
                    id="manual-notes"
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setField('notes', e.target.value)}
                    placeholder="Ex.: estado de conservação, autógrafo ou lote"
                    className="w-full px-3 py-2 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#eef0f3] dark:border-[#222b36]">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[42px] px-4 rounded-[5px] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Cancelar
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen((v) => !v)}
                className="min-h-[42px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <Eye className="w-4 h-4 text-[#4e5968] dark:text-[#a7b1bf]" />
                Pré-visualizar
              </button>

              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
              >
                Salvar e cadastrar outro
              </button>
            </div>
          </div>
        </div>

        {/* Right column: live summary / preview card */}
        <aside className="space-y-4">
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
            <div className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
              {previewOpen ? 'Pré-visualização da ficha' : 'Resumo desta ficha'}
            </div>

            <div className="flex gap-3.5 items-start">
              <IntakeCoverThumb
                title={form.title || 'Sem título'}
                author={form.author}
                coverUrl={form.coverMode === 'nenhuma' ? null : form.coverUrl}
                coverTone={form.coverTone}
                hasCover={form.coverMode !== 'nenhuma'}
                size={previewOpen ? 'md' : 'sm'}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                  {PUBLICATION_KIND_LABELS[form.publicationKind]}
                </div>
                <div className="font-display text-[17px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug break-words text-balance">
                  {form.title.trim() || 'Título em branco'}
                  {form.issueNumber.trim() ? (
                    <span className="whitespace-nowrap">{` · ${form.issueNumber.trim()}`}</span>
                  ) : null}
                </div>
                <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] truncate">
                  {form.author.trim() || 'Autor(a) não informado'}
                </div>
              </div>
            </div>

            <dl className="divide-y divide-[#eef0f3] dark:divide-[#222b36] text-[12.5px]">
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Identificador</dt>
                <dd className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                  {normalizeBarcodePreservingZeros(form.isbn) || 'Sem ISBN'}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Endereço</dt>
                <dd className="font-mono-num font-medium text-[#1e5641] dark:text-[#6fd1a6]">
                  {locationCode}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Tema da estante</dt>
                <dd className="text-[#121820] dark:text-[#e8edf3] text-right truncate max-w-[160px]">
                  {shelfTheme}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Status</dt>
                <dd className="text-[#121820] dark:text-[#e8edf3]">
                  {READING_STATUS_SINGULAR[form.status]}
                </dd>
              </div>
              {previewOpen && (form.publisher || form.year || form.pages) && (
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-[#6e7887] dark:text-[#8b98a8]">Detalhes</dt>
                  <dd className="text-[#121820] dark:text-[#e8edf3] text-right font-mono-num">
                    {[form.publisher, form.year, form.pages ? `${form.pages} p.` : '']
                      .filter(Boolean)
                      .join(' · ')}
                  </dd>
                </div>
              )}
            </dl>

            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed pt-1 border-t border-[#eef0f3] dark:border-[#222b36]">
              Salvo diretamente no acervo local deste aparelho.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

import { useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Camera,
  Compass,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACQUISITION_SINGULAR,
  ArcoCategory,
  Author,
  BINDING_TYPE_LABELS,
  Book,
  Bookcase,
  CONTENT_POTENTIAL_LABELS,
  COPY_CONDITION_LABELS,
  Copy,
  EDITION_FORMAT_LABELS,
  Edition,
  READING_STATUS_SINGULAR,
  ReadingRecord,
  ReadingStatus,
  REVIEW_STATUS_LABELS,
  Series,
  Work,
} from '../../types/library';
import { formatNumberBR, getAuthorNames, getShelfLocationLabel } from '../../lib/analytics';
import { compressImageToDataUrl, lookupBookByIsbn } from '../../lib/bookLookup';
import { getEditionPrimaryIsbn } from '../../lib/dataModel';
import { BookCover } from '../BookCover';

interface BookDetailDrawerProps {
  book: Book | null;
  works: Work[];
  editions: Edition[];
  copies: Copy[];
  readingRecords: ReadingRecord[];
  authorsById: Map<string, Author>;
  seriesById: Map<string, Series>;
  bookcases: Bookcase[];
  arcoCategories: ArcoCategory[];
  onClose: () => void;
  onEdit: (book: Book) => void;
  onDelete: (bookId: string) => void;
  onRelocate: (bookId: string) => void;
  onUpdateStatus: (bookId: string, status: ReadingStatus, pagesRead?: number) => void;
  onPatchBook: (bookId: string, partial: Partial<Book>, message?: string) => void;
  onAddAdditionalCopy: (editionId: string) => void;
  onAddNewEdition: (book: Book, workId: string) => void;
  onSaveReadingRecord: (record: ReadingRecord) => void;
  onAddProgressEntry: (readingRecordId: string, page: number, note?: string) => void;
  onShowToast: (message: string, tone?: 'info' | 'error') => void;
  onExploreBook: (bookId: string) => void;
}

export function BookDetailDrawer({
  book,
  works,
  editions,
  copies,
  readingRecords,
  authorsById,
  seriesById,
  bookcases,
  arcoCategories,
  onClose,
  onEdit,
  onDelete,
  onRelocate,
  onUpdateStatus,
  onPatchBook,
  onAddAdditionalCopy,
  onAddNewEdition,
  onSaveReadingRecord,
  onAddProgressEntry,
  onShowToast,
  onExploreBook,
}: BookDetailDrawerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'photo' | 'lookup' | null>(null);
  const [addingReading, setAddingReading] = useState(false);
  const [newReadStatus, setNewReadStatus] = useState<ReadingStatus>('relendo');
  const [newReadNote, setNewReadNote] = useState('');
  const [newReadReason, setNewReadReason] = useState('');
  const [newReadExperience, setNewReadExperience] = useState('');
  const [newReadTags, setNewReadTags] = useState('');
  const [progressPage, setProgressPage] = useState('');

  if (!book) return null;

  const authorName = getAuthorNames(book, authorsById);
  const series = book.seriesId ? seriesById.get(book.seriesId) : null;
  const pct = book.pages > 0 ? Math.round((book.pagesRead / book.pages) * 100) : 0;

  const work = book.workId ? works.find((w) => w.id === book.workId) : undefined;
  const edition = book.editionId ? editions.find((e) => e.id === book.editionId) : undefined;
  const copy = book.copyId ? copies.find((c) => c.id === book.copyId) : undefined;

  const workEditions = work ? editions.filter((e) => e.workId === work.id) : edition ? [edition] : [];
  const workCopies = copies.filter((c) => workEditions.some((e) => e.id === c.editionId));
  const workReadings = work
    ? readingRecords
        .filter((r) => r.workId === work.id)
        .sort((a, b) => b.readingNumber - a.readingNumber)
    : [];
  const primaryReading =
    (book.readingRecordId && workReadings.find((r) => r.id === book.readingRecordId)) ||
    workReadings[0];

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy('photo');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onPatchBook(book.id, { coverUrl: dataUrl, hasCover: true }, 'Capa atualizada com foto.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Erro ao atualizar a foto.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleFetchCover = async () => {
    if (!book.isbn) return;
    setBusy('lookup');
    const result = await lookupBookByIsbn(book.isbn);
    setBusy(null);
    if (result?.coverUrl) {
      onPatchBook(
        book.id,
        { coverUrl: result.coverUrl, hasCover: true },
        'Capa encontrada automaticamente pelo ISBN.'
      );
    } else {
      onShowToast('Capa não encontrada online para este ISBN. Envie uma foto.', 'error');
    }
  };

  const handleCreateReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!work || !edition) return;
    const today = new Date().toISOString().slice(0, 10);
    const nextNumber =
      workReadings.reduce((max, r) => Math.max(max, r.readingNumber), 0) + 1;
    onSaveReadingRecord({
      id: `read-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      workId: work.id,
      editionId: edition.id,
      copyId: copy?.id ?? book.id,
      status: newReadStatus,
      startedAt: today,
      finishedAt: newReadStatus === 'lido' ? today : null,
      currentPage: newReadStatus === 'lido' ? edition.pages : 0,
      progressHistory:
        newReadStatus === 'lido' && edition.pages > 0
          ? [{ date: today, page: edition.pages }]
          : [],
      rating: null,
      readingNumber: nextNumber,
      abandonmentReason: newReadReason.trim() || undefined,
      notes: newReadNote.trim() || undefined,
      personalExperience: newReadExperience.trim() || undefined,
      experienceTags: newReadTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setAddingReading(false);
    setNewReadNote('');
    setNewReadReason('');
    setNewReadExperience('');
    setNewReadTags('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <button
        type="button"
        aria-label="Fechar detalhes"
        onClick={onClose}
        className="flex-1"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes de ${book.title}`}
        className="w-full max-w-md h-full bg-white dark:bg-[#151b23] border-l border-[#e3e6ea] dark:border-[#26303d] shadow-2xl flex flex-col"
      >
        <div className="px-6 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between">
          <span className="text-[12.5px] font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
            {getShelfLocationLabel(book, bookcases)}
            {copy?.shelfPosition ? ` · Pos. ${copy.shelfPosition}` : ''}
          </span>
          <button
            type="button"
            aria-label="Fechar painel"
            onClick={onClose}
            className="p-1.5 rounded-[4px] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <div className="flex gap-5">
            <div className="shrink-0 space-y-2">
              <BookCover book={book} authorName={authorName} size="md" />
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => fileRef.current?.click()}
                  className="w-24 h-7 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[11px] font-medium inline-flex items-center justify-center gap-1 hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                >
                  {busy === 'photo' ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Camera className="w-3 h-3" />
                  )}
                  Trocar foto
                </button>
                {book.isbn && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={handleFetchCover}
                    className="w-24 h-7 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[11px] font-medium inline-flex items-center justify-center gap-1 text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/20"
                  >
                    {busy === 'lookup' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Search className="w-3 h-3" />
                    )}
                    Buscar capa
                  </button>
                )}
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <h2 className="font-display text-[22px] font-semibold leading-tight text-[#121820] dark:text-[#e8edf3]">
                {book.title}
              </h2>
              {work?.originalTitle && work.originalTitle !== book.title && (
                <p className="text-[12px] italic text-[#6e7887] dark:text-[#8b98a8]">
                  {work.originalTitle}
                </p>
              )}
              <p className="text-[14px] text-[#4e5968] dark:text-[#a7b1bf]">{authorName}</p>
              <p className="text-[12px] text-[#6e7887] dark:text-[#7f8b9b] tabular-nums">
                {book.publisher}
                {edition?.imprint ? ` (${edition.imprint})` : ''}
                {book.publicationYear ? ` · ${book.publicationYear}` : ''}
                {book.pages ? ` · ${formatNumberBR(book.pages)} pág.` : ''}
              </p>
              {series && (
                <p className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] font-medium">
                  {series.name}
                  {book.seriesVolume ? ` · Volume ${book.seriesVolume}` : ''}
                </p>
              )}
              {work?.literaryUniverse && (
                <p className="text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                  Universo: {work.literaryUniverse}
                </p>
              )}
            </div>
          </div>

          {/* Reading status control */}
          <div className="border-t border-b border-[#eef0f3] dark:border-[#222b36] py-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <label className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Status de leitura
              </label>
              <select
                value={book.status}
                onChange={(e) =>
                  onUpdateStatus(book.id, e.target.value as ReadingStatus, book.pagesRead)
                }
                className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px]"
              >
                {(Object.keys(READING_STATUS_SINGULAR) as ReadingStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {READING_STATUS_SINGULAR[s]}
                  </option>
                ))}
              </select>
            </div>

            {book.pages > 0 && (book.status === 'lendo' || book.status === 'relendo' || book.status === 'pausado') && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px] font-mono-num text-[#6e7887]">
                  <span>Progresso: {book.pagesRead} / {book.pages} pág.</span>
                  <span>{pct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={book.pages}
                  value={book.pagesRead}
                  onChange={(e) =>
                    onUpdateStatus(book.id, book.status, parseInt(e.target.value, 10))
                  }
                  className="w-full accent-[#1e5641]"
                />
                {primaryReading && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const pg = parseInt(progressPage, 10);
                      if (!Number.isFinite(pg)) return;
                      onAddProgressEntry(primaryReading.id, pg);
                      setProgressPage('');
                    }}
                    className="flex gap-2 pt-1"
                  >
                    <input
                      type="number"
                      min={0}
                      max={book.pages}
                      value={progressPage}
                      onChange={(e) => setProgressPage(e.target.value)}
                      placeholder="Registrar página..."
                      className="flex-1 h-7 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px] font-mono-num"
                    />
                    <button
                      type="submit"
                      className="h-7 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[11.5px] font-medium hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                    >
                      Anotar
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* ARCO quick assignment + explore trigger */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#eef0f3] dark:border-[#222b36]">
            <div className="flex items-center gap-2">
              <label
                htmlFor="drawer-arco-select"
                className="text-[12px] font-semibold text-[#121820] dark:text-[#e8edf3]"
              >
                ARCO manual
              </label>
              <select
                id="drawer-arco-select"
                value={book.arcoCode ?? ''}
                onChange={(e) => {
                  const val = e.target.value || null;
                  onPatchBook(
                    book.id,
                    { arcoCode: val },
                    val ? `Atribuído ao código ARCO ${val}.` : 'Código ARCO manual removido.'
                  );
                }}
                className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12px]"
              >
                <option value="">Automático / nenhum</option>
                {arcoCategories.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => onExploreBook(book.id)}
              className="h-8 px-2.5 rounded-[4px] border border-[#1e5641]/30 bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] text-[12px] font-medium inline-flex items-center gap-1.5 hover:opacity-90"
            >
              <Compass className="w-3.5 h-3.5" />
              Explorar conexões
            </button>
          </div>

          {/* Metadata rows */}
          <dl className="space-y-2.5 text-[13px]">
            {[
              ['ISBN-10', edition?.isbn10 || '—'],
              ['ISBN-13', edition?.isbn13 || book.isbn || 'Não informado'],
              ['Gênero', book.genre || 'Sem classificação'],
              ['Subgênero', book.subgenre || '—'],
              ['Idioma original', book.originalLanguage],
              ['Idioma da edição', edition?.language || book.originalLanguage],
              ['Formato / Acabamento', edition ? `${EDITION_FORMAT_LABELS[edition.format]} · ${BINDING_TYPE_LABELS[edition.bindingType]}` : '—'],
              ['Temáticas / Tags', book.themes.length ? book.themes.join(', ') : '—'],
              ...(work?.bibliographicClassifications.length
                ? [['Classificação bibl.', work.bibliographicClassifications.join(', ')]]
                : []),
              ...(work?.narrativeRepresentations.length
                ? [['Representações', work.narrativeRepresentations.join(', ')]]
                : []),
              ...(edition?.translators.length
                ? [['Tradutores', edition.translators.join(', ')]]
                : []),
              ...(edition?.illustrators.length
                ? [['Ilustradores', edition.illustrators.join(', ')]]
                : []),
              ['Aquisição', `${ACQUISITION_SINGULAR[book.acquisitionType]} (${book.acquisitionDate.split('-').reverse().join('/')})`],
              ...(copy?.pricePaid != null
                ? [['Valor pago', `R$ ${copy.pricePaid.toFixed(2).replace('.', ',')}`]]
                : []),
              ...(copy ? [['Conservação', COPY_CONDITION_LABELS[copy.condition]]] : []),
              ...(copy?.autographed ? [['Autografado', copy.dedication ? `Sim (${copy.dedication})` : 'Sim']] : []),
              ...(copy?.loaned ? [['Emprestado', copy.loanedTo ? `Sim (${copy.loanedTo})` : 'Sim']] : []),
              ['Parceria de editora', book.isPartnership ? 'Sim' : 'Não'],
              ['Resenha', REVIEW_STATUS_LABELS[book.reviewStatus]],
              ...(book.reviewUrl ? [['Link da resenha', book.reviewUrl]] : []),
              ['Potencial de conteúdo', CONTENT_POTENTIAL_LABELS[book.contentPotential]],
              ['Desapego', book.forDeclutter ? 'Marcado para desapego' : 'Não'],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-[#6e7887] dark:text-[#8b98a8] shrink-0">{label}</dt>
                <dd className="text-right text-[#121820] dark:text-[#e8edf3] font-medium break-words">
                  {val}
                </dd>
              </div>
            ))}
          </dl>

          {work?.synopsis && (
            <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
              <div className="text-[12px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-1">
                Sinopse
              </div>
              <p>{work.synopsis}</p>
            </div>
          )}

          {/* Relational summary: Editions & Copies */}
          {work && (
            <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2.5 text-[12.5px]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Edições ({workEditions.length}) · Exemplares ({workCopies.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAddNewEdition(book, work.id);
                  }}
                  className="text-[11.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Nova edição
                </button>
              </div>
              <div className="space-y-2">
                {workEditions.map((ed) => {
                  const edCopies = copies.filter((c) => c.editionId === ed.id);
                  const isbnLabel = getEditionPrimaryIsbn(ed);
                  return (
                    <div
                      key={ed.id}
                      className="p-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#0e1217] space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-medium text-[#121820] dark:text-[#e8edf3]">
                            {ed.publisher}
                            {ed.publicationYear ? ` · ${ed.publicationYear}` : ''}
                          </div>
                          <div className="text-[11px] font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                            {isbnLabel ? `ISBN ${isbnLabel} · ` : ''}
                            {ed.pages} pág. · {edCopies.length} ex.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddAdditionalCopy(ed.id)}
                          className="text-[11px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline shrink-0"
                        >
                          + Exemplar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reading history */}
          {work && (
            <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2.5 text-[12.5px]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Registros de leitura ({workReadings.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setAddingReading((v) => !v)}
                  className="text-[11.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Nova leitura / releitura
                </button>
              </div>

              {addingReading && (
                <form
                  onSubmit={handleCreateReading}
                  className="p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#0e1217] space-y-2"
                >
                  <select
                    value={newReadStatus}
                    onChange={(e) => setNewReadStatus(e.target.value as ReadingStatus)}
                    className="w-full h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                  >
                    {(Object.keys(READING_STATUS_SINGULAR) as ReadingStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {READING_STATUS_SINGULAR[s]}
                      </option>
                    ))}
                  </select>
                  {newReadStatus === 'abandonado' && (
                    <input
                      type="text"
                      value={newReadReason}
                      onChange={(e) => setNewReadReason(e.target.value)}
                      placeholder="Motivo de abandono"
                      className="w-full h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                    />
                  )}
                  <textarea
                    rows={2}
                    value={newReadExperience}
                    onChange={(e) => setNewReadExperience(e.target.value)}
                    placeholder="Experiência pessoal..."
                    className="w-full p-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                  />
                  <input
                    type="text"
                    value={newReadTags}
                    onChange={(e) => setNewReadTags(e.target.value)}
                    placeholder="Tags de experiência (ex.: marcante, fluido)"
                    className="w-full h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddingReading(false)}
                      className="h-7 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[11.5px]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="h-7 px-3 rounded-[4px] bg-[#1e5641] text-white text-[11.5px] font-medium"
                    >
                      Registrar
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {workReadings.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] text-[12px] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#121820] dark:text-[#e8edf3]">
                        {rec.readingNumber > 1 ? `Releitura #${rec.readingNumber}` : 'Leitura #1'} ·{' '}
                        {READING_STATUS_SINGULAR[rec.status]}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                        {rec.finishedAt
                          ? rec.finishedAt.split('-').reverse().join('/')
                          : `${rec.currentPage} pág.`}
                      </span>
                    </div>
                    {rec.abandonmentReason && (
                      <div className="text-[#8b2635] dark:text-[#f08b97]">
                        Motivo: {rec.abandonmentReason}
                      </div>
                    )}
                    {rec.personalExperience && (
                      <div className="text-[#4e5968] dark:text-[#a7b1bf]">
                        {rec.personalExperience}
                      </div>
                    )}
                    {rec.experienceTags.length > 0 && (
                      <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                        {rec.experienceTags.join(' · ')}
                      </div>
                    )}
                    {rec.progressHistory.length > 1 && (
                      <div className="text-[11px] font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                        Histórico: {rec.progressHistory.slice(-4).map((p) => `p.${p.page}`).join(' → ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {book.notes && (
            <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
              <div className="text-[12px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-1">
                Observações
              </div>
              <p>{book.notes}</p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onDelete(book.id);
              onClose();
            }}
            className="h-9 px-3 rounded-[5px] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#8b2635]/10 inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            Mover para lixeira
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onRelocate(book.id);
              }}
              className="h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] inline-flex items-center gap-1.5 text-[12.5px] font-medium"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Mover
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(book);
              }}
              className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] text-white inline-flex items-center gap-1.5 text-[12.5px] font-medium"
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

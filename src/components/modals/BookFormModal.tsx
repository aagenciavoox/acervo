import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  Link2,
  Loader2,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACQUISITION_SINGULAR,
  AcquisitionType,
  ArcoCategory,
  Author,
  BINDING_TYPE_LABELS,
  BindingType,
  Book,
  Bookcase,
  CONTENT_POTENTIAL_LABELS,
  COPY_CONDITION_LABELS,
  ContentPotential,
  Copy,
  CopyCondition,
  EDITION_FORMAT_LABELS,
  Edition,
  EditionFormat,
  READING_STATUS_SINGULAR,
  ReadingRecord,
  ReadingStatus,
  REVIEW_STATUS_LABELS,
  ReviewStatus,
  Series,
  Work,
} from '../../types/library';
import { getShelfLocationLabel, normalizeIsbn } from '../../lib/analytics';
import {
  compressImageToDataUrl,
  findExistingDuplicates,
  lookupBookByIsbn,
} from '../../lib/bookLookup';
import { findEditionByIsbn } from '../../lib/dataModel';
import { RelationalBookPayload } from '../../hooks/useLibrary';
import { BookCover } from '../BookCover';

export interface BookFormInitial {
  book?: Book | null;
  linkToWorkId?: string | null;
  prefill?: {
    title?: string;
    authorName?: string;
    isbn?: string;
    publisher?: string;
    publicationYear?: number | null;
    pages?: number;
    genre?: string;
    subgenre?: string;
    originalLanguage?: string;
    coverUrl?: string | null;
    bookcaseId?: string | null;
    shelfId?: string | null;
    status?: ReadingStatus;
  } | null;
}

interface BookFormModalProps {
  open: boolean;
  initial: BookFormInitial | null;
  existingBooks: Book[];
  works: Work[];
  editions: Edition[];
  copies: Copy[];
  readingRecords: ReadingRecord[];
  authors: Author[];
  authorsById: Map<string, Author>;
  seriesList: Series[];
  bookcases: Bookcase[];
  availableGenres: string[];
  arcoCategories: ArcoCategory[];
  onClose: () => void;
  onSubmit: (payload: RelationalBookPayload) => void;
}

const COVER_TONES = [
  { hex: '#1e5641', label: 'Verde mata' },
  { hex: '#243447', label: 'Azul noite' },
  { hex: '#6b2f26', label: 'Vinho tijolo' },
  { hex: '#4a3b52', label: 'Ameixa' },
  { hex: '#7c5321', label: 'Ocre' },
  { hex: '#235963', label: 'Petróleo' },
  { hex: '#3c4d3e', label: 'Musgo' },
  { hex: '#2c302e', label: 'Carvão' },
];

function splitComma(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function BookFormModal({
  open,
  initial,
  existingBooks,
  works,
  editions,
  copies,
  readingRecords,
  authors,
  authorsById,
  seriesList,
  bookcases,
  availableGenres,
  arcoCategories,
  onClose,
  onSubmit,
}: BookFormModalProps) {
  const existing = initial?.book ?? null;
  const prefill = initial?.prefill ?? null;
  const initialWorkLink = initial?.linkToWorkId ?? null;

  const [title, setTitle] = useState('');
  const [originalTitle, setOriginalTitle] = useState('');
  const [selectedAuthorIds, setSelectedAuthorIds] = useState<string[]>([]);
  const [authorPickerId, setAuthorPickerId] = useState('');
  const [newAuthorName, setNewAuthorName] = useState('');
  const [isbn, setIsbn] = useState('');
  const [isbn10, setIsbn10] = useState('');
  const [isbn13, setIsbn13] = useState('');
  const [publisher, setPublisher] = useState('');
  const [imprint, setImprint] = useState('');
  const [publicationYear, setPublicationYear] = useState('');
  const [editionNumber, setEditionNumber] = useState('');
  const [translatorsText, setTranslatorsText] = useState('');
  const [illustratorsText, setIllustratorsText] = useState('');
  const [editionLanguage, setEditionLanguage] = useState('Português');
  const [format, setFormat] = useState<EditionFormat>('impresso');
  const [bindingType, setBindingType] = useState<BindingType>('nao_informado');
  const [dimensions, setDimensions] = useState('');
  const [barcode, setBarcode] = useState('');
  const [pages, setPages] = useState('');
  const [pagesRead, setPagesRead] = useState('0');
  const [genre, setGenre] = useState('');
  const [subgenre, setSubgenre] = useState('');
  const [themesText, setThemesText] = useState('');
  const [originalLanguage, setOriginalLanguage] = useState('Português');
  const [synopsis, setSynopsis] = useState('');
  const [literaryUniverse, setLiteraryUniverse] = useState('');
  const [biblioClassText, setBiblioClassText] = useState('');
  const [representationsText, setRepresentationsText] = useState('');
  const [status, setStatus] = useState<ReadingStatus>('nao_lido');
  const [rating, setRating] = useState('');
  const [startedAt, setStartedAt] = useState('');
  const [abandonmentReason, setAbandonmentReason] = useState('');
  const [personalExperience, setPersonalExperience] = useState('');
  const [experienceTagsText, setExperienceTagsText] = useState('');
  const [acquisitionType, setAcquisitionType] = useState<AcquisitionType>('comprado');
  const [acquisitionDate, setAcquisitionDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [shelfPosition, setShelfPosition] = useState('');
  const [spineThicknessMm, setSpineThicknessMm] = useState('');
  const [condition, setCondition] = useState<CopyCondition>('bom');
  const [pricePaid, setPricePaid] = useState('');
  const [autographed, setAutographed] = useState(false);
  const [dedication, setDedication] = useState('');
  const [loaned, setLoaned] = useState(false);
  const [loanedTo, setLoanedTo] = useState('');
  const [physicalNotes, setPhysicalNotes] = useState('');
  const [seriesId, setSeriesId] = useState('');
  const [seriesVolume, setSeriesVolume] = useState('');
  const [bookcaseId, setBookcaseId] = useState('');
  const [shelfId, setShelfId] = useState('');
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [showCoverUrlInput, setShowCoverUrlInput] = useState(false);
  const [coverTone, setCoverTone] = useState('#1e5641');
  const [hasCover, setHasCover] = useState(true);
  const [isPartnership, setIsPartnership] = useState(false);
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>('nao_aplicavel');
  const [reviewUrl, setReviewUrl] = useState('');
  const [contentPotential, setContentPotential] = useState<ContentPotential>('nenhum');
  const [forDeclutter, setForDeclutter] = useState(false);
  const [awaitingReview, setAwaitingReview] = useState(false);
  const [arcoCode, setArcoCode] = useState('');
  const [extraArcoCodesText, setExtraArcoCodesText] = useState('');
  const [notes, setNotes] = useState('');
  const [linkToEditionId, setLinkToEditionId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupFeedback, setLookupFeedback] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setLookupFeedback('');
    setShowCoverUrlInput(false);
    setLinkToEditionId(null);

    if (existing) {
      const work = existing.workId ? works.find((w) => w.id === existing.workId) : undefined;
      const edition = existing.editionId ? editions.find((e) => e.id === existing.editionId) : undefined;
      const copy = existing.copyId ? copies.find((c) => c.id === existing.copyId) : undefined;
      const reading = existing.readingRecordId
        ? readingRecords.find((r) => r.id === existing.readingRecordId)
        : undefined;

      setTitle(existing.title);
      setOriginalTitle(work?.originalTitle ?? '');
      setSelectedAuthorIds(existing.authorIds);
      setAuthorPickerId('');
      setNewAuthorName('');
      setIsbn(existing.isbn ?? '');
      setIsbn10(edition?.isbn10 ?? '');
      setIsbn13(edition?.isbn13 ?? '');
      setPublisher(existing.publisher);
      setImprint(edition?.imprint ?? '');
      setPublicationYear(existing.publicationYear ? String(existing.publicationYear) : '');
      setEditionNumber(edition?.editionNumber ?? '');
      setTranslatorsText((edition?.translators ?? []).join(', '));
      setIllustratorsText((edition?.illustrators ?? []).join(', '));
      setEditionLanguage(edition?.language ?? existing.originalLanguage);
      setFormat(edition?.format ?? 'impresso');
      setBindingType(edition?.bindingType ?? 'nao_informado');
      setDimensions(edition?.dimensions ?? '');
      setBarcode(edition?.barcode ?? '');
      setPages(String(existing.pages));
      setPagesRead(String(existing.pagesRead));
      setGenre(existing.genre);
      setSubgenre(existing.subgenre ?? '');
      setThemesText(existing.themes.join(', '));
      setOriginalLanguage(existing.originalLanguage);
      setSynopsis(work?.synopsis ?? '');
      setLiteraryUniverse(work?.literaryUniverse ?? '');
      setBiblioClassText((work?.bibliographicClassifications ?? []).join(', '));
      setRepresentationsText((work?.narrativeRepresentations ?? []).join(', '));
      setStatus(existing.status);
      setRating(existing.rating ? String(existing.rating) : '');
      setStartedAt(reading?.startedAt ?? '');
      setAbandonmentReason(reading?.abandonmentReason ?? '');
      setPersonalExperience(reading?.personalExperience ?? '');
      setExperienceTagsText((reading?.experienceTags ?? []).join(', '));
      setAcquisitionType(existing.acquisitionType);
      setAcquisitionDate(existing.acquisitionDate);
      setShelfPosition(copy?.shelfPosition != null ? String(copy.shelfPosition) : '');
      setSpineThicknessMm(copy?.spineThicknessMm != null ? String(copy.spineThicknessMm) : '');
      setCondition(copy?.condition ?? 'bom');
      setPricePaid(copy?.pricePaid != null ? String(copy.pricePaid) : '');
      setAutographed(Boolean(copy?.autographed));
      setDedication(copy?.dedication ?? '');
      setLoaned(Boolean(copy?.loaned));
      setLoanedTo(copy?.loanedTo ?? '');
      setPhysicalNotes(copy?.physicalNotes ?? '');
      setSeriesId(existing.seriesId ?? '');
      setSeriesVolume(existing.seriesVolume ? String(existing.seriesVolume) : '');
      setBookcaseId(existing.bookcaseId ?? '');
      setShelfId(existing.shelfId ?? '');
      setCoverUrl(existing.coverUrl ?? null);
      setCoverTone(existing.coverTone);
      setHasCover(existing.hasCover);
      setIsPartnership(existing.isPartnership);
      setReviewStatus(existing.reviewStatus);
      setReviewUrl(existing.reviewUrl ?? '');
      setContentPotential(existing.contentPotential);
      setForDeclutter(existing.forDeclutter);
      setAwaitingReview(existing.awaitingReview);
      setArcoCode(existing.arcoCode ?? '');
      setExtraArcoCodesText((work?.arcoCodes.slice(1) ?? []).join(', '));
      setNotes(existing.notes ?? '');
    } else {
      const linkedWork = initialWorkLink ? works.find((w) => w.id === initialWorkLink) : undefined;
      setTitle(prefill?.title ?? linkedWork?.title ?? '');
      setOriginalTitle(linkedWork?.originalTitle ?? '');
      setSelectedAuthorIds(linkedWork?.authorIds ?? []);
      setAuthorPickerId('');
      setNewAuthorName(prefill?.authorName ?? '');
      setIsbn(prefill?.isbn ?? '');
      setIsbn10('');
      setIsbn13('');
      setPublisher(prefill?.publisher ?? '');
      setImprint('');
      setPublicationYear(prefill?.publicationYear ? String(prefill.publicationYear) : '');
      setEditionNumber('');
      setTranslatorsText('');
      setIllustratorsText('');
      setEditionLanguage(prefill?.originalLanguage ?? linkedWork?.originalLanguage ?? 'Português');
      setFormat('impresso');
      setBindingType('nao_informado');
      setDimensions('');
      setBarcode('');
      setPages(prefill?.pages ? String(prefill.pages) : '');
      setPagesRead('0');
      setGenre(prefill?.genre ?? linkedWork?.genres[0] ?? '');
      setSubgenre(prefill?.subgenre ?? linkedWork?.subgenres[0] ?? '');
      setThemesText((linkedWork?.personalTags ?? []).join(', '));
      setOriginalLanguage(prefill?.originalLanguage ?? linkedWork?.originalLanguage ?? 'Português');
      setSynopsis(linkedWork?.synopsis ?? '');
      setLiteraryUniverse(linkedWork?.literaryUniverse ?? '');
      setBiblioClassText((linkedWork?.bibliographicClassifications ?? []).join(', '));
      setRepresentationsText((linkedWork?.narrativeRepresentations ?? []).join(', '));
      setStatus(prefill?.status ?? 'nao_lido');
      setRating('');
      setStartedAt('');
      setAbandonmentReason('');
      setPersonalExperience('');
      setExperienceTagsText('');
      setAcquisitionType('comprado');
      setAcquisitionDate(new Date().toISOString().slice(0, 10));
      setShelfPosition('');
      setSpineThicknessMm('');
      setCondition('novo');
      setPricePaid('');
      setAutographed(false);
      setDedication('');
      setLoaned(false);
      setLoanedTo('');
      setPhysicalNotes('');
      setSeriesId(linkedWork?.seriesId ?? '');
      setSeriesVolume(linkedWork?.seriesVolume ? String(linkedWork.seriesVolume) : '');
      setBookcaseId(prefill?.bookcaseId ?? '');
      setShelfId(prefill?.shelfId ?? '');
      setCoverUrl(prefill?.coverUrl ?? null);
      setCoverTone('#1e5641');
      setHasCover(true);
      setIsPartnership(false);
      setReviewStatus('nao_aplicavel');
      setReviewUrl('');
      setContentPotential('nenhum');
      setForDeclutter(false);
      setAwaitingReview(false);
      setArcoCode(linkedWork?.arcoCodes[0] ?? '');
      setExtraArcoCodesText((linkedWork?.arcoCodes.slice(1) ?? []).join(', '));
      setNotes('');
    }
  }, [copies, editions, existing, initialWorkLink, open, prefill, readingRecords, works]);

  const effectiveAuthorName = useMemo(() => {
    const names = selectedAuthorIds
      .map((id) => authorsById.get(id)?.name)
      .filter((n): n is string => Boolean(n));
    if (newAuthorName.trim()) names.push(newAuthorName.trim());
    return names.join(', ');
  }, [authorsById, newAuthorName, selectedAuthorIds]);

  const matchedEdition = useMemo(() => {
    if (!open || existing) return undefined;
    const candidate = isbn13 || isbn10 || isbn;
    if (normalizeIsbn(candidate).length < 10) return undefined;
    return findEditionByIsbn(editions, candidate);
  }, [editions, existing, isbn, isbn10, isbn13, open]);

  const duplicates = useMemo(() => {
    if (!open) return [];
    const candidateIsbn = isbn13 || isbn10 || isbn;
    if (normalizeIsbn(candidateIsbn).length < 10 && title.trim().length < 3) return [];
    return findExistingDuplicates(
      existingBooks,
      { isbn: candidateIsbn, title, authorName: effectiveAuthorName },
      authorsById,
      existing?.id
    );
  }, [authorsById, effectiveAuthorName, existing?.id, existingBooks, isbn, isbn10, isbn13, open, title]);

  if (!open) return null;

  const selectedBookcase = bookcases.find((bc) => bc.id === bookcaseId);

  const previewBook: Book = {
    id: 'preview',
    workKey: 'preview',
    title: title.trim() || 'Título do livro',
    authorIds: [],
    publisher: publisher || 'Editora',
    publicationYear: null,
    pages: 0,
    pagesRead: 0,
    genre,
    themes: [],
    originalLanguage,
    status,
    acquisitionType,
    acquisitionDate,
    registeredAt: '',
    coverUrl,
    coverTone,
    hasCover,
    isPartnership,
    reviewStatus,
    contentPotential,
    forDeclutter,
    awaitingReview,
  };

  const handleIsbnLookup = async () => {
    const clean = normalizeIsbn(isbn);
    if (clean.length < 10) {
      setLookupFeedback('Informe um ISBN de 10 ou 13 dígitos para buscar.');
      return;
    }
    setLookupLoading(true);
    setLookupFeedback('');
    const result = await lookupBookByIsbn(clean);
    setLookupLoading(false);

    if (!result) {
      setLookupFeedback('Não encontramos este ISBN automaticamente. Preencha manualmente ou envie a foto da capa.');
      return;
    }

    setIsbn(result.isbn);
    if (result.isbn.length === 10) setIsbn10(result.isbn);
    if (result.isbn.length === 13) setIsbn13(result.isbn);
    if (result.title) setTitle(result.title);
    if (result.authorName && selectedAuthorIds.length === 0) {
      const matched = authors.find(
        (a) => a.name.toLowerCase() === result.authorName.toLowerCase()
      );
      if (matched) {
        setSelectedAuthorIds([matched.id]);
        setNewAuthorName('');
      } else {
        setNewAuthorName(result.authorName);
      }
    }
    if (result.publisher) setPublisher(result.publisher);
    if (result.publicationYear) setPublicationYear(String(result.publicationYear));
    if (result.pages > 0) setPages(String(result.pages));
    if (result.genre) setGenre(result.genre);
    if (result.subgenre) setSubgenre(result.subgenre);
    if (result.originalLanguage) {
      setOriginalLanguage(result.originalLanguage);
      setEditionLanguage(result.originalLanguage);
    }
    if (result.coverUrl) {
      setCoverUrl(result.coverUrl);
      setHasCover(true);
    }
    setLookupFeedback(
      result.coverUrl
        ? 'Ficha técnica e capa preenchidas automaticamente.'
        : 'Ficha técnica preenchida. Envie uma foto para adicionar a capa.'
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoLoading(true);
    setError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setCoverUrl(dataUrl);
      setHasCover(true);
      setLookupFeedback('Foto da capa adicionada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar a foto.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Informe o título do livro.');
      return;
    }
    if (selectedAuthorIds.length === 0 && !newAuthorName.trim()) {
      setError('Selecione ao menos um autor cadastrado ou informe o nome de um novo autor.');
      return;
    }

    const parsedPages = parseInt(pages, 10);
    const parsedYear = parseInt(publicationYear, 10);
    const parsedRead = parseInt(pagesRead, 10);
    const parsedVol = parseInt(seriesVolume, 10);
    const parsedRating = parseInt(rating, 10);
    const parsedPos = parseInt(shelfPosition, 10);
    const parsedSpine = parseFloat(spineThicknessMm.replace(',', '.'));
    const parsedPrice = parseFloat(pricePaid.replace(',', '.'));
    const arcoCodes = [arcoCode.trim(), ...splitComma(extraArcoCodesText)].filter(Boolean);

    onSubmit({
      id: existing?.id,
      linkToWorkId: initialWorkLink ?? undefined,
      linkToEditionId: linkToEditionId ?? undefined,
      title: title.trim(),
      originalTitle: originalTitle.trim() || undefined,
      authorIds: selectedAuthorIds,
      newAuthorName: newAuthorName.trim() || undefined,
      isbn: isbn.trim() || isbn13.trim() || isbn10.trim() || undefined,
      isbn10: isbn10.trim() || undefined,
      isbn13: isbn13.trim() || undefined,
      publisher: publisher.trim() || 'Não informada',
      imprint: imprint.trim() || undefined,
      publicationYear: Number.isFinite(parsedYear) && parsedYear > 0 ? parsedYear : null,
      editionNumber: editionNumber.trim() || undefined,
      translators: splitComma(translatorsText),
      illustrators: splitComma(illustratorsText),
      editionLanguage: editionLanguage.trim() || originalLanguage.trim() || 'Português',
      format,
      bindingType,
      dimensions: dimensions.trim() || undefined,
      barcode: barcode.trim() || undefined,
      pages: Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : 0,
      pagesRead: Number.isFinite(parsedRead) && parsedRead >= 0 ? parsedRead : 0,
      genre: genre.trim(),
      subgenre: subgenre.trim() || undefined,
      themes: splitComma(themesText),
      originalLanguage: originalLanguage.trim() || 'Português',
      synopsis: synopsis.trim() || undefined,
      literaryUniverse: literaryUniverse.trim() || undefined,
      bibliographicClassifications: splitComma(biblioClassText),
      narrativeRepresentations: splitComma(representationsText),
      seriesId: seriesId || null,
      seriesVolume: seriesId && Number.isFinite(parsedVol) && parsedVol > 0 ? parsedVol : null,
      status,
      rating:
        Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 5
          ? parsedRating
          : null,
      startedAt: startedAt.trim() || null,
      abandonmentReason: abandonmentReason.trim() || undefined,
      personalExperience: personalExperience.trim() || undefined,
      experienceTags: splitComma(experienceTagsText),
      acquisitionType,
      acquisitionDate,
      shelfPosition: Number.isFinite(parsedPos) && parsedPos > 0 ? parsedPos : null,
      spineThicknessMm: Number.isFinite(parsedSpine) && parsedSpine > 0 ? parsedSpine : null,
      condition,
      pricePaid: Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : null,
      autographed,
      dedication: dedication.trim() || undefined,
      loaned,
      loanedTo: loanedTo.trim() || undefined,
      physicalNotes: physicalNotes.trim() || undefined,
      finishedAt: existing?.finishedAt ?? null,
      bookcaseId: bookcaseId || null,
      shelfId: bookcaseId && shelfId ? shelfId : null,
      coverUrl: hasCover ? coverUrl : null,
      coverTone,
      hasCover,
      isPartnership,
      reviewStatus,
      reviewUrl: reviewUrl.trim() || undefined,
      contentPotential,
      forDeclutter,
      awaitingReview,
      arcoCode: arcoCodes[0] ?? null,
      arcoCodes,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  const modalTitle = existing
    ? 'Editar livro'
    : initialWorkLink
    ? 'Cadastrar nova edição'
    : 'Cadastrar livro';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={modalTitle}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between shrink-0">
          <h2 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            {modalTitle}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="p-1.5 rounded-[4px] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5 text-[13px]">
          {error && (
            <div className="p-3 rounded-[5px] border border-[#8b2635]/40 bg-[#8b2635]/10 text-[#8b2635] dark:text-[#f08b97] text-[12.5px]">
              {error}
            </div>
          )}

          {duplicates.length > 0 && (
            <div className="p-3 rounded-[5px] border border-[#b47b1e]/40 bg-[#b47b1e]/10 text-[#7d520b] dark:text-[#e8b968] text-[12.5px] space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">
                    {matchedEdition
                      ? 'Edição já cadastrada para este ISBN.'
                      : 'Atenção: possível duplicidade de obra.'}
                  </span>{' '}
                  {duplicates
                    .slice(0, 2)
                    .map((d) => `${d.title} (${getShelfLocationLabel(d, bookcases)})`)
                    .join('; ')}
                </div>
              </div>
              {matchedEdition && (
                <label className="inline-flex items-center gap-2 text-[12px] font-medium cursor-pointer pl-6">
                  <input
                    type="checkbox"
                    checked={linkToEditionId === matchedEdition.id}
                    onChange={(e) =>
                      setLinkToEditionId(e.target.checked ? matchedEdition.id : null)
                    }
                    className="accent-[#1e5641]"
                  />
                  Cadastrar intencionalmente como exemplar adicional desta edição
                </label>
              )}
            </div>
          )}

          {/* Capa + ISBN rápido */}
          <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-[6px] border border-[#eef0f3] dark:border-[#222b36] bg-[#f7f8f9] dark:bg-[#0e1217]">
            <BookCover book={previewBook} authorName={effectiveAuthorName} size="md" />
            <div className="min-w-0 flex-1 space-y-2.5">
              <div>
                <div className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Capa do livro
                </div>
                <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                  Busque automaticamente pelo ISBN, envie uma foto do celular ou use a capa tipográfica.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={photoLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px] font-medium inline-flex items-center gap-1.5 hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                >
                  {photoLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Enviar imagem
                </button>
                <button
                  type="button"
                  disabled={photoLoading}
                  onClick={() => cameraInputRef.current?.click()}
                  className="h-8 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px] font-medium inline-flex items-center gap-1.5 hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Tirar foto
                </button>
                <button
                  type="button"
                  onClick={() => setShowCoverUrlInput((v) => !v)}
                  className="h-8 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px] font-medium inline-flex items-center gap-1.5 hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  URL
                </button>
                {coverUrl && (
                  <button
                    type="button"
                    onClick={() => setCoverUrl(null)}
                    className="h-8 px-2.5 rounded-[5px] text-[12px] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#8b2635]/10 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Usar tipográfica
                  </button>
                )}
              </div>

              {showCoverUrlInput && (
                <input
                  type="url"
                  value={coverUrl?.startsWith('data:') ? '' : coverUrl ?? ''}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    setCoverUrl(val || null);
                    if (val) setHasCover(true);
                  }}
                  placeholder="https://exemplo.com/capa.jpg"
                  className="w-full h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
              )}

              {lookupFeedback && (
                <p className="text-[11.5px] text-[#1e5641] dark:text-[#6fd1a6] font-medium">
                  {lookupFeedback}
                </p>
              )}
            </div>
          </div>

          {/* Básico */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                ISBN-10 / ISBN-13 (identifica a edição)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="9788501114785"
                  className="flex-1 h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num"
                />
                <button
                  type="button"
                  disabled={lookupLoading}
                  onClick={handleIsbnLookup}
                  className="h-9 px-3.5 rounded-[5px] border border-[#1e5641]/40 bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 shrink-0"
                >
                  {lookupLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  {lookupLoading ? 'Buscando...' : 'Buscar dados'}
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Título *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Vidas Secas"
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              />
            </div>

            {/* Multiple authors selector */}
            <div className="sm:col-span-2 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Adicionar autor(es) cadastrado(s)
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      value={authorPickerId}
                      onChange={(e) => setAuthorPickerId(e.target.value)}
                      className="flex-1 h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                    >
                      <option value="">Selecionar autor...</option>
                      {[...authors]
                        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (!authorPickerId) return;
                        setSelectedAuthorIds((prev) =>
                          prev.includes(authorPickerId) ? prev : [...prev, authorPickerId]
                        );
                        setAuthorPickerId('');
                      }}
                      className="h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                    >
                      Incluir
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Ou novo autor
                  </label>
                  <input
                    type="text"
                    value={newAuthorName}
                    onChange={(e) => setNewAuthorName(e.target.value)}
                    placeholder="Ex.: Graciliano Ramos"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
              </div>
              {selectedAuthorIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 text-[12px]">
                  {selectedAuthorIds.map((aid) => (
                    <span
                      key={aid}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
                    >
                      {authorsById.get(aid)?.name ?? aid}
                      <button
                        type="button"
                        aria-label="Remover autor"
                        onClick={() =>
                          setSelectedAuthorIds((prev) => prev.filter((id) => id !== aid))
                        }
                        className="text-[#6e7887] hover:text-[#8b2635]"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Editora
              </label>
              <input
                type="text"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="Companhia das Letras"
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                  Ano
                </label>
                <input
                  type="number"
                  min={1400}
                  max={2035}
                  value={publicationYear}
                  onChange={(e) => setPublicationYear(e.target.value)}
                  className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                  Páginas
                </label>
                <input
                  type="number"
                  min={0}
                  value={pages}
                  onChange={(e) => setPages(e.target.value)}
                  className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Gênero literário
              </label>
              <input
                list="genre-options"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="Romance, Não Ficção..."
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              />
              <datalist id="genre-options">
                {availableGenres.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Subgênero
              </label>
              <input
                type="text"
                value={subgenre}
                onChange={(e) => setSubgenre(e.target.value)}
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Temáticas / Tags pessoais (separadas por vírgula)
              </label>
              <input
                type="text"
                value={themesText}
                onChange={(e) => setThemesText(e.target.value)}
                placeholder="Memória, Ancestralidade, Família"
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              />
            </div>
          </div>

          {/* Leitura e localização */}
          <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Status de leitura
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ReadingStatus)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              >
                {(Object.keys(READING_STATUS_SINGULAR) as ReadingStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {READING_STATUS_SINGULAR[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Páginas lidas
              </label>
              <input
                type="number"
                min={0}
                value={pagesRead}
                onChange={(e) => setPagesRead(e.target.value)}
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Nota (1 a 5)
              </label>
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              >
                <option value="">Sem nota</option>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Estante
              </label>
              <select
                value={bookcaseId}
                onChange={(e) => {
                  const nextBc = e.target.value;
                  setBookcaseId(nextBc);
                  const found = bookcases.find((bc) => bc.id === nextBc);
                  setShelfId(found?.shelves[0]?.id ?? '');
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
                disabled={!selectedBookcase}
                value={shelfId}
                onChange={(e) => setShelfId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] disabled:opacity-50"
              >
                <option value="">—</option>
                {selectedBookcase?.shelves.map((sh) => (
                  <option key={sh.id} value={sh.id}>
                    Prateleira {sh.number}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Aquisição
              </label>
              <select
                value={acquisitionType}
                onChange={(e) => setAcquisitionType(e.target.value as AcquisitionType)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              >
                {(Object.keys(ACQUISITION_SINGULAR) as AcquisitionType[]).map((a) => (
                  <option key={a} value={a}>
                    {ACQUISITION_SINGULAR[a]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Série, ARCO & Preservação */}
          <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Série / Coleção
              </label>
              <select
                value={seriesId}
                onChange={(e) => setSeriesId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              >
                <option value="">Livro único</option>
                {seriesList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Volume
              </label>
              <input
                type="number"
                min={1}
                disabled={!seriesId}
                value={seriesVolume}
                onChange={(e) => setSeriesVolume(e.target.value)}
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Data de aquisição
              </label>
              <input
                type="date"
                value={acquisitionDate}
                onChange={(e) => setAcquisitionDate(e.target.value)}
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              />
            </div>

            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Status da resenha
              </label>
              <select
                value={reviewStatus}
                onChange={(e) => setReviewStatus(e.target.value as ReviewStatus)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              >
                {(Object.keys(REVIEW_STATUS_LABELS) as ReviewStatus[]).map((r) => (
                  <option key={r} value={r}>
                    {REVIEW_STATUS_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Potencial de conteúdo
              </label>
              <select
                value={contentPotential}
                onChange={(e) => setContentPotential(e.target.value as ContentPotential)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              >
                {(Object.keys(CONTENT_POTENTIAL_LABELS) as ContentPotential[]).map((c) => (
                  <option key={c} value={c}>
                    {CONTENT_POTENTIAL_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Cor da capa tipográfica
              </label>
              <div className="flex items-center gap-1.5 h-9">
                {COVER_TONES.map((t) => (
                  <button
                    key={t.hex}
                    type="button"
                    aria-label={t.label}
                    onClick={() => setCoverTone(t.hex)}
                    className={`w-6 h-6 rounded-[3px] border ${
                      coverTone === t.hex ? 'ring-2 ring-offset-1 ring-[#1e5641]' : 'border-black/15'
                    }`}
                    style={{ backgroundColor: t.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Link da resenha (preservado)
              </label>
              <input
                type="url"
                value={reviewUrl}
                onChange={(e) => setReviewUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              />
            </div>

            <div>
              <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                Código ARCO (manual)
              </label>
              <select
                value={arcoCode}
                onChange={(e) => setArcoCode(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              >
                <option value="">Automático / nenhum</option>
                {arcoCategories.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Structured v3 details collapsible */}
          <details className="group border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] bg-[#f7f8f9] dark:bg-[#0e1217]">
            <summary className="px-4 py-3 text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3] cursor-pointer flex items-center justify-between list-none">
              <span>Dados completos (Obra, Edição, Exemplar e Leitura)</span>
              <ChevronDown className="w-4 h-4 text-[#6e7887] group-open:rotate-180 transition-transform" />
            </summary>
            <div className="px-4 pb-4 pt-2 space-y-4 border-t border-[#e3e6ea] dark:border-[#26303d]">
              {/* Obra */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2 text-[11.5px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
                  Obra
                </div>
                <input
                  type="text"
                  placeholder="Título original"
                  value={originalTitle}
                  onChange={(e) => setOriginalTitle(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px]"
                />
                <input
                  type="text"
                  placeholder="Universo literário"
                  value={literaryUniverse}
                  onChange={(e) => setLiteraryUniverse(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px]"
                />
                <input
                  type="text"
                  placeholder="Classificações bibliográficas (CDD, CDU...)"
                  value={biblioClassText}
                  onChange={(e) => setBiblioClassText(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px]"
                />
                <input
                  type="text"
                  placeholder="Representações narrativas (vírgula)"
                  value={representationsText}
                  onChange={(e) => setRepresentationsText(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px]"
                />
                <input
                  type="text"
                  placeholder="Códigos ARCO adicionais (vírgula)"
                  value={extraArcoCodesText}
                  onChange={(e) => setExtraArcoCodesText(e.target.value)}
                  className="sm:col-span-2 h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px]"
                />
                <textarea
                  rows={2}
                  placeholder="Sinopse da obra..."
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  className="sm:col-span-2 p-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px]"
                />
              </div>

              {/* Edição */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#e3e6ea] dark:border-[#26303d]">
                <div className="sm:col-span-3 text-[11.5px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
                  Edição
                </div>
                <input
                  type="text"
                  placeholder="ISBN-10"
                  value={isbn10}
                  onChange={(e) => setIsbn10(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] font-mono-num text-[12px]"
                />
                <input
                  type="text"
                  placeholder="ISBN-13"
                  value={isbn13}
                  onChange={(e) => setIsbn13(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] font-mono-num text-[12px]"
                />
                <input
                  type="text"
                  placeholder="Código de barras"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] font-mono-num text-[12px]"
                />
                <input
                  type="text"
                  placeholder="Selo editorial"
                  value={imprint}
                  onChange={(e) => setImprint(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
                <input
                  type="text"
                  placeholder="Nº da edição (ex.: 2ª)"
                  value={editionNumber}
                  onChange={(e) => setEditionNumber(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
                <input
                  type="text"
                  placeholder="Idioma da edição"
                  value={editionLanguage}
                  onChange={(e) => setEditionLanguage(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as EditionFormat)}
                  className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                >
                  {(Object.keys(EDITION_FORMAT_LABELS) as EditionFormat[]).map((f) => (
                    <option key={f} value={f}>
                      {EDITION_FORMAT_LABELS[f]}
                    </option>
                  ))}
                </select>
                <select
                  value={bindingType}
                  onChange={(e) => setBindingType(e.target.value as BindingType)}
                  className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                >
                  {(Object.keys(BINDING_TYPE_LABELS) as BindingType[]).map((b) => (
                    <option key={b} value={b}>
                      {BINDING_TYPE_LABELS[b]}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Dimensões (ex.: 21×14×2 cm)"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
                <input
                  type="text"
                  placeholder="Tradutores (vírgula)"
                  value={translatorsText}
                  onChange={(e) => setTranslatorsText(e.target.value)}
                  className="sm:col-span-2 h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
                <input
                  type="text"
                  placeholder="Ilustradores (vírgula)"
                  value={illustratorsText}
                  onChange={(e) => setIllustratorsText(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
              </div>

              {/* Exemplar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#e3e6ea] dark:border-[#26303d]">
                <div className="sm:col-span-3 text-[11.5px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
                  Exemplar físico
                </div>
                <input
                  type="number"
                  min={1}
                  placeholder="Posição na prateleira"
                  value={shelfPosition}
                  onChange={(e) => setShelfPosition(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] font-mono-num text-[12px]"
                />
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  placeholder="Lombada (mm)"
                  value={spineThicknessMm}
                  onChange={(e) => setSpineThicknessMm(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] font-mono-num text-[12px]"
                />
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as CopyCondition)}
                  className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                >
                  {(Object.keys(COPY_CONDITION_LABELS) as CopyCondition[]).map((c) => (
                    <option key={c} value={c}>
                      {COPY_CONDITION_LABELS[c]}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Valor pago (R$)"
                  value={pricePaid}
                  onChange={(e) => setPricePaid(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] font-mono-num text-[12px]"
                />
                <input
                  type="text"
                  placeholder="Dedicatória"
                  value={dedication}
                  onChange={(e) => setDedication(e.target.value)}
                  className="sm:col-span-2 h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
                <div className="sm:col-span-3 flex flex-wrap gap-4 text-[12px]">
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={autographed}
                      onChange={(e) => setAutographed(e.target.checked)}
                      className="accent-[#1e5641]"
                    />
                    Autografado
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={loaned}
                      onChange={(e) => setLoaned(e.target.checked)}
                      className="accent-[#1e5641]"
                    />
                    Emprestado
                  </label>
                  {loaned && (
                    <input
                      type="text"
                      placeholder="Para quem?"
                      value={loanedTo}
                      onChange={(e) => setLoanedTo(e.target.value)}
                      className="h-7 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                    />
                  )}
                </div>
                <textarea
                  rows={2}
                  placeholder="Observações físicas do exemplar..."
                  value={physicalNotes}
                  onChange={(e) => setPhysicalNotes(e.target.value)}
                  className="sm:col-span-3 p-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
              </div>

              {/* Leitura */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#e3e6ea] dark:border-[#26303d]">
                <div className="sm:col-span-2 text-[11.5px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
                  Registro de leitura
                </div>
                <div>
                  <label className="block text-[11px] text-[#6e7887] mb-0.5">Data de início</label>
                  <input
                    type="date"
                    value={startedAt}
                    onChange={(e) => setStartedAt(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Motivo de abandono (se aplicável)"
                  value={abandonmentReason}
                  onChange={(e) => setAbandonmentReason(e.target.value)}
                  className="self-end h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
                <input
                  type="text"
                  placeholder="Tags de experiência (vírgula)"
                  value={experienceTagsText}
                  onChange={(e) => setExperienceTagsText(e.target.value)}
                  className="sm:col-span-2 h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
                <textarea
                  rows={2}
                  placeholder="Experiência pessoal de leitura..."
                  value={personalExperience}
                  onChange={(e) => setPersonalExperience(e.target.value)}
                  className="sm:col-span-2 p-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
                <textarea
                  rows={2}
                  placeholder="Anotações gerais..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="sm:col-span-2 p-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
                />
              </div>
            </div>
          </details>

          {/* Flags */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-[12.5px]">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={hasCover}
                onChange={(e) => setHasCover(e.target.checked)}
                className="accent-[#1e5641]"
              />
              Possui capa definida
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPartnership}
                onChange={(e) => setIsPartnership(e.target.checked)}
                className="accent-[#1e5641]"
              />
              Parceria de editora
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={forDeclutter}
                onChange={(e) => setForDeclutter(e.target.checked)}
                className="accent-[#1e5641]"
              />
              Destinado ao desapego
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={awaitingReview}
                onChange={(e) => setAwaitingReview(e.target.checked)}
                className="accent-[#1e5641]"
              />
              Aguardando revisão
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-[#e3e6ea] dark:border-[#26303d]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] text-white font-medium"
            >
              {existing ? 'Salvar alterações' : linkToEditionId ? 'Salvar exemplar adicional' : 'Salvar livro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

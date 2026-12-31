import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  Author,
  Book,
  Bookcase,
  Edition,
  READING_STATUS_SINGULAR,
  ReadingStatus,
} from '../../types/library';
import { SAMPLE_ISBN_CATALOG } from '../../data/repository';
import {
  getShelfLocationLabel,
  normalizeIsbn,
} from '../../lib/analytics';
import {
  BookLookupResult,
  findExistingDuplicates,
  lookupBookByIsbn,
  searchBooksByQuery,
} from '../../lib/bookLookup';
import { findEditionByIsbn } from '../../lib/dataModel';
import {
  classifyScanInput,
  resolveBookcaseAndShelfIds,
} from '../../lib/locationCodes';
import { playScanSound } from '../../lib/scanAudio';

interface QuickSavePayload {
  title: string;
  authorName: string;
  isbn?: string;
  publisher: string;
  publicationYear: number | null;
  pages: number;
  genre: string;
  subgenre?: string;
  originalLanguage: string;
  coverUrl?: string | null;
  bookcaseId: string | null;
  shelfId: string | null;
  status: ReadingStatus;
}

interface BarcodeScannerModalProps {
  open: boolean;
  existingBooks: Book[];
  editions: Edition[];
  authorsById: Map<string, Author>;
  bookcases: Bookcase[];
  onClose: () => void;
  onFoundBook: (prefill: {
    title: string;
    authorName: string;
    isbn: string;
    publisher: string;
    publicationYear: number | null;
    pages: number;
    genre: string;
    subgenre?: string;
    originalLanguage: string;
    coverUrl?: string | null;
    bookcaseId?: string | null;
    shelfId?: string | null;
    status?: ReadingStatus;
  }) => void;
  onQuickSave: (payload: QuickSavePayload) => void;
  onAddAdditionalCopy: (editionId: string, bookcaseId: string | null, shelfId: string | null) => void;
  onSelectExistingBook: (book: Book) => void;
}

const SOURCE_LABELS: Record<BookLookupResult['source'], string> = {
  local: 'Catálogo local',
  bookinfo: 'Bookinfo Metadados',
  brasil_api: 'BrasilAPI',
  google_books: 'Google Books',
  isbnlab: 'ISBNLab',
  open_library: 'Open Library',
  cache: 'Cache local',
};

export function BarcodeScannerModal({
  open,
  existingBooks,
  editions,
  authorsById,
  bookcases,
  onClose,
  onFoundBook,
  onQuickSave,
  onAddAdditionalCopy,
  onSelectExistingBook,
}: BarcodeScannerModalProps) {
  const [mode, setMode] = useState<'isbn' | 'titulo'>('isbn');
  const [isbnInput, setIsbnInput] = useState('');
  const [titleQuery, setTitleQuery] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedResult, setSelectedResult] = useState<BookLookupResult | null>(null);
  const [titleResults, setTitleResults] = useState<BookLookupResult[]>([]);
  const [coverFailed, setCoverFailed] = useState(false);
  const [quickBookcaseId, setQuickBookcaseId] = useState('');
  const [quickShelfId, setQuickShelfId] = useState('');
  const [quickStatus, setQuickStatus] = useState<ReadingStatus>('nao_lido');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [locationBanner, setLocationBanner] = useState<string | null>(null);
  const [awaitingShelfCode, setAwaitingShelfCode] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setMessage('');
      setIsbnInput('');
      setTitleQuery('');
      setSelectedResult(null);
      setTitleResults([]);
      setCoverFailed(false);
      setQuickBookcaseId('');
      setQuickShelfId('');
      setQuickStatus('nao_lido');
      setSavedBanner(null);
      setLocationBanner(null);
      setAwaitingShelfCode(null);
    }
    return () => stopCamera();
  }, [open]);

  useEffect(() => {
    setCoverFailed(false);
  }, [selectedResult?.coverUrl]);

  if (!open) return null;

  const selectedBookcase = bookcases.find((bc) => bc.id === quickBookcaseId);

  const matchedEdition = selectedResult
    ? findEditionByIsbn(editions, selectedResult.isbn)
    : undefined;

  const duplicates = selectedResult
    ? findExistingDuplicates(
        existingBooks,
        {
          isbn: selectedResult.isbn,
          title: selectedResult.title,
          authorName: selectedResult.authorName,
        },
        authorsById
      )
    : [];

  const lookupIsbn = async (raw: string) => {
    // Prioridade 1: reconhece etiquetas CODE_128 antes de validar ISBN
    const smart = classifyScanInput(raw);

    if (smart.kind === 'estante') {
      const ids = resolveBookcaseAndShelfIds(bookcases, smart.bookcaseCode, null);
      setQuickBookcaseId(ids.bookcaseId ?? '');
      setQuickShelfId('');
      setAwaitingShelfCode(smart.bookcaseCode);
      setLocationBanner(
        `Estante ${smart.bookcaseCode} selecionada (${smart.temaImpresso}). Passe agora a etiqueta da prateleira.`
      );
      setMessage('');
      setIsbnInput('');
      playScanSound('awaiting_shelf');
      return;
    }

    if (smart.kind === 'prateleira') {
      const ids = resolveBookcaseAndShelfIds(
        bookcases,
        smart.bookcaseCode,
        smart.shelfNumber
      );
      setQuickBookcaseId(ids.bookcaseId ?? '');
      setQuickShelfId(ids.shelfId ?? '');
      setAwaitingShelfCode(null);
      setLocationBanner(
        `Endereço ativo: ${smart.code} (${smart.temaImpresso}). Os próximos livros serão cadastrados aqui.`
      );
      setMessage('');
      setIsbnInput('');
      playScanSound('location');
      return;
    }

    if (smart.kind === 'endereco_invalido') {
      setLocationBanner(null);
      setMessage(`Etiqueta inválida (${smart.normalizedCode}): ${smart.reason}`);
      setIsbnInput('');
      playScanSound('error');
      return;
    }

    const clean = normalizeIsbn(raw);
    if (clean.length < 10) {
      playScanSound('error');
      setMessage('Informe uma etiqueta oficial (E01-P01) ou um ISBN válido (10 ou 13 dígitos).');
      return;
    }
    if (awaitingShelfCode) {
      playScanSound('error');
      setMessage(
        `A estante ${awaitingShelfCode} está selecionada. Leia ou escolha uma prateleira antes de cadastrar o livro.`
      );
      return;
    }
    setLoading(true);
    setMessage('');
    setSavedBanner(null);
    setTitleResults([]);
    setSelectedResult(null);

    const result = await lookupBookByIsbn(clean);
    setLoading(false);
    stopCamera();

    if (result) {
      playScanSound('success');
      setIsbnInput(clean);
      setSelectedResult(result);
    } else {
      playScanSound('error');
      setIsbnInput(clean);
      setMessage(
        'ISBN não encontrado automaticamente. Você pode abrir o cadastro já com este código preenchido.'
      );
    }
  };

  const handleTitleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (titleQuery.trim().length < 2) {
      setMessage('Digite pelo menos 2 letras do título ou autor.');
      return;
    }
    setLoading(true);
    setMessage('');
    setSavedBanner(null);
    setSelectedResult(null);
    const results = await searchBooksByQuery(titleQuery);
    setLoading(false);
    setTitleResults(results);
    if (results.length === 0) {
      setMessage('Nenhum livro encontrado. Tente buscar pelo ISBN ou abrir o cadastro manual.');
    }
  };

  const startCamera = async () => {
    setMessage('');
    setSelectedResult(null);
    setSavedBanner(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage('Câmera não disponível neste navegador. Digite o ISBN abaixo.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (el: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
          };
        }
      ).BarcodeDetector;

      if (BarcodeDetectorCtor) {
        const detector = new BarcodeDetectorCtor({
          formats: ['code_128', 'ean_13', 'ean_8'],
        });
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) {
              setIsbnInput(codes[0].rawValue);
              await lookupIsbn(codes[0].rawValue);
              return;
            }
          } catch {
            // Keep scanning
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      } else {
        setMessage(
          'Câmera ativa. Se seu navegador não detectar o código automaticamente, digite o ISBN abaixo.'
        );
      }
    } catch {
      setMessage('Permissão de câmera negada ou indisponível. Digite o ISBN abaixo.');
    }
  };

  const handleQuickSave = () => {
    if (!selectedResult) return;
    onQuickSave({
      title: selectedResult.title,
      authorName: selectedResult.authorName || 'Autor não informado',
      isbn: selectedResult.isbn || undefined,
      publisher: selectedResult.publisher || 'Não informada',
      publicationYear: selectedResult.publicationYear,
      pages: selectedResult.pages,
      genre: selectedResult.genre,
      subgenre: selectedResult.subgenre,
      originalLanguage: selectedResult.originalLanguage,
      coverUrl: coverFailed ? null : selectedResult.coverUrl ?? null,
      bookcaseId: quickBookcaseId || null,
      shelfId: quickBookcaseId && quickShelfId ? quickShelfId : null,
      status: quickStatus,
    });
    setSavedBanner(`"${selectedResult.title}" salvo no acervo.`);
    setSelectedResult(null);
    setIsbnInput('');
    setTitleQuery('');
    setTitleResults([]);
  };

  const handleOpenPrefilled = () => {
    if (!selectedResult) return;
    stopCamera();
    onClose();
    onFoundBook({
      title: selectedResult.title,
      authorName: selectedResult.authorName,
      isbn: selectedResult.isbn,
      publisher: selectedResult.publisher,
      publicationYear: selectedResult.publicationYear,
      pages: selectedResult.pages,
      genre: selectedResult.genre,
      subgenre: selectedResult.subgenre,
      originalLanguage: selectedResult.originalLanguage,
      coverUrl: coverFailed ? null : selectedResult.coverUrl ?? null,
      bookcaseId: quickBookcaseId || null,
      shelfId: quickBookcaseId && quickShelfId ? quickShelfId : null,
      status: quickStatus,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cadastro rápido por ISBN ou título"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Cadastro rápido
            </h2>
            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
              Busque capa e ficha técnica por código de barras, ISBN ou título.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="p-1.5 rounded-[4px] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-4">
          {/* Mode toggle */}
          <div className="inline-flex rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] p-0.5 bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px]">
            <button
              type="button"
              onClick={() => {
                setMode('isbn');
                setMessage('');
                setTitleResults([]);
              }}
              className={`px-3 py-1 rounded-[4px] font-medium transition-colors ${
                mode === 'isbn'
                  ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-xs'
                  : 'text-[#6e7887] dark:text-[#8b98a8]'
              }`}
            >
              Código de barras / ISBN
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setMode('titulo');
                setMessage('');
              }}
              className={`px-3 py-1 rounded-[4px] font-medium transition-colors ${
                mode === 'titulo'
                  ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-xs'
                  : 'text-[#6e7887] dark:text-[#8b98a8]'
              }`}
            >
              Buscar por título
            </button>
          </div>

          {locationBanner && (
            <div className="p-3 rounded-[5px] border border-[#1e5641]/30 bg-[#eaf2ee]/80 dark:bg-[#1e5641]/20 text-[#1e5641] dark:text-[#6fd1a6] text-[12.5px] flex items-center justify-between gap-2">
              <span>{locationBanner}</span>
              <button
                type="button"
                aria-label="Fechar aviso de endereço"
                onClick={() => setLocationBanner(null)}
                className="p-0.5 rounded hover:bg-black/5 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {savedBanner && (
            <div className="p-3 rounded-[5px] border border-[#1e5641]/30 bg-[#eaf2ee] dark:bg-[#1e5641]/20 text-[#1e5641] dark:text-[#6fd1a6] text-[12.5px] flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{savedBanner} Você já pode buscar o próximo livro.</span>
            </div>
          )}

          {mode === 'isbn' && !selectedResult && (
            <>
              <div className="rounded-[6px] border border-dashed border-[#c7cdd6] dark:border-[#394454] bg-[#f7f8f9] dark:bg-[#0e1217] aspect-[16/8] overflow-hidden flex flex-col items-center justify-center text-center p-4">
                {cameraActive ? (
                  <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                ) : (
                  <>
                    <Camera className="w-6 h-6 text-[#6e7887] mb-1.5" />
                    <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] mb-2.5">
                      Aponte a câmera para o código EAN-13 no verso do livro.
                    </p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="h-8 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                    >
                      Ativar câmera
                    </button>
                  </>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  lookupIsbn(isbnInput);
                }}
                className="space-y-2"
              >
                <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
                  Ou leia/digite uma etiqueta (E01-P01) ou ISBN
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={isbnInput}
                    onChange={(e) => setIsbnInput(e.target.value)}
                    placeholder="Ex.: E01-P01 ou 9788535914061"
                    className="flex-1 h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num text-[13px]"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="h-9 px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] disabled:opacity-60 text-white text-[13px] font-medium inline-flex items-center gap-1.5 shrink-0"
                  >
                    {loading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    {loading ? 'Buscando...' : 'Buscar'}
                  </button>
                </div>
              </form>

              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Exemplos rápidos:{' '}
                {Object.entries(SAMPLE_ISBN_CATALOG)
                  .slice(0, 4)
                  .map(([code, item], idx) => (
                    <span key={code}>
                      {idx > 0 && ' · '}
                      <button
                        type="button"
                        onClick={() => lookupIsbn(code)}
                        className="text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                      >
                        {item.title}
                      </button>
                    </span>
                  ))}
              </div>
            </>
          )}

          {mode === 'titulo' && !selectedResult && (
            <div className="space-y-3">
              <form onSubmit={handleTitleSearch} className="flex gap-2">
                <input
                  type="text"
                  value={titleQuery}
                  onChange={(e) => setTitleQuery(e.target.value)}
                  placeholder="Título ou autor (ex.: Vidas Secas)"
                  className="flex-1 h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px]"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="h-9 px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] disabled:opacity-60 text-white text-[13px] font-medium inline-flex items-center gap-1.5 shrink-0"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  Buscar
                </button>
              </form>

              {titleResults.length > 0 && (
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
                  {titleResults.map((item, idx) => (
                    <li key={`${item.isbn}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => setSelectedResult(item)}
                        className="w-full p-3 flex items-center gap-3 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors"
                      >
                        <div className="w-10 h-[58px] rounded-[3px] bg-[#eef0f3] dark:bg-[#1c2430] border border-black/10 overflow-hidden shrink-0 flex items-center justify-center text-[9px] text-[#6e7887]">
                          {item.coverUrl ? (
                            <img
                              src={item.coverUrl}
                              alt={`Capa de ${item.title}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            'Sem'
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                            {item.title}
                          </div>
                          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                            {item.authorName || 'Autor não informado'}
                            {item.publisher ? ` · ${item.publisher}` : ''}
                            {item.publicationYear ? ` · ${item.publicationYear}` : ''}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Selected Book Preview + Duplicate Check + Quick Shelve */}
          {selectedResult && (
            <div className="space-y-4">
              {duplicates.length > 0 && (
                <div className="p-3 rounded-[6px] border border-[#b47b1e]/40 bg-[#b47b1e]/10 text-[#7d520b] dark:text-[#e8b968] text-[12.5px] space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {matchedEdition
                        ? `Edição já cadastrada (ISBN ${selectedResult.isbn})`
                        : 'Possível obra já no acervo'}
                    </span>
                  </div>
                  <p>
                    {duplicates.length === 1 ? 'Encontrado:' : `${duplicates.length} encontrados:`}{' '}
                    {duplicates
                      .slice(0, 2)
                      .map(
                        (d) =>
                          `${d.title} (${getShelfLocationLabel(d, bookcases)} · ${READING_STATUS_SINGULAR[d.status]})`
                      )
                      .join('; ')}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectExistingBook(duplicates[0]);
                      }}
                      className="font-medium underline hover:opacity-80"
                    >
                      Abrir exemplar existente
                    </button>
                    {matchedEdition && (
                      <button
                        type="button"
                        onClick={() => {
                          onAddAdditionalCopy(
                            matchedEdition.id,
                            quickBookcaseId || null,
                            quickBookcaseId && quickShelfId ? quickShelfId : null
                          );
                          setSavedBanner(
                            `Exemplar adicional vinculado à edição de "${selectedResult.title}".`
                          );
                          setSelectedResult(null);
                          setIsbnInput('');
                        }}
                        className="font-medium underline text-[#1e5641] dark:text-[#6fd1a6] hover:opacity-80"
                      >
                        Cadastrar exemplar adicional desta edição
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-4 p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#0e1217]">
                <div className="w-20 h-[118px] rounded-[3px] border border-black/10 dark:border-white/10 bg-[#e9ecee] dark:bg-[#1f2937] overflow-hidden shrink-0 flex items-center justify-center text-center p-1">
                  {selectedResult.coverUrl && !coverFailed ? (
                    <img
                      src={selectedResult.coverUrl}
                      alt={`Capa de ${selectedResult.title}`}
                      referrerPolicy="no-referrer"
                      onError={() => setCoverFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[10px] text-[#6e7887] dark:text-[#8b98a8]">
                      Sem capa online
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[11px] font-medium text-[#1e5641] dark:text-[#6fd1a6]">
                    {SOURCE_LABELS[selectedResult.source]}
                  </div>
                  <h3 className="font-display text-[18px] font-semibold leading-snug text-[#121820] dark:text-[#e8edf3]">
                    {selectedResult.title}
                  </h3>
                  <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
                    {selectedResult.authorName || 'Autor não informado'}
                  </p>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                    {[
                      selectedResult.publisher,
                      selectedResult.publicationYear,
                      selectedResult.pages > 0 ? `${selectedResult.pages} pág.` : '',
                      selectedResult.genre,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {selectedResult.isbn && (
                    <p className="text-[11.5px] font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                      ISBN {selectedResult.isbn}
                    </p>
                  )}
                </div>
              </div>

              {/* Quick shelf + status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[12.5px]">
                <div>
                  <label className="block text-[11.5px] text-[#6e7887] mb-1">Status</label>
                  <select
                    value={quickStatus}
                    onChange={(e) => setQuickStatus(e.target.value as ReadingStatus)}
                    className="w-full h-9 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  >
                    {(Object.keys(READING_STATUS_SINGULAR) as ReadingStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {READING_STATUS_SINGULAR[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11.5px] text-[#6e7887] mb-1">Estante</label>
                  <select
                    value={quickBookcaseId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setQuickBookcaseId(nextId);
                      const found = bookcases.find((bc) => bc.id === nextId);
                      setQuickShelfId(found?.shelves[0]?.id ?? '');
                    }}
                    className="w-full h-9 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  >
                    <option value="">Sem local</option>
                    {bookcases.map((bc) => (
                      <option key={bc.id} value={bc.id}>
                        {bc.code} — {bc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11.5px] text-[#6e7887] mb-1">Prateleira</label>
                  <select
                    disabled={!selectedBookcase}
                    value={quickShelfId}
                    onChange={(e) => setQuickShelfId(e.target.value)}
                    className="w-full h-9 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] disabled:opacity-50"
                  >
                    <option value="">—</option>
                    {selectedBookcase?.shelves.map((sh) => (
                      <option key={sh.id} value={sh.id}>
                        Prateleira {sh.number}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
                <button
                  type="button"
                  onClick={() => setSelectedResult(null)}
                  className="h-9 px-3 rounded-[5px] text-[12.5px] text-[#6e7887] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                >
                  Voltar à busca
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenPrefilled}
                    className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Ajustar / foto
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickSave}
                    className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    Cadastrar agora
                  </button>
                </div>
              </div>
            </div>
          )}

          {message && (
            <div className="p-3 rounded-[5px] bg-[#f7f8f9] dark:bg-[#1c2430] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] space-y-2">
              <p>{message}</p>
              {mode === 'isbn' && normalizeIsbn(isbnInput).length >= 10 && (
                <button
                  type="button"
                  onClick={() => {
                    const code = normalizeIsbn(isbnInput);
                    stopCamera();
                    onClose();
                    onFoundBook({
                      title: '',
                      authorName: '',
                      isbn: code,
                      publisher: '',
                      publicationYear: null,
                      pages: 0,
                      genre: '',
                      originalLanguage: 'Português',
                      coverUrl: null,
                    });
                  }}
                  className="font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                >
                  Abrir cadastro com ISBN {normalizeIsbn(isbnInput)}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

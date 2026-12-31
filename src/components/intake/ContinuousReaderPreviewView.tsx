import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ListChecks,
  Loader2,
  MapPin,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Save,
  ScanBarcode,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { READING_STATUS_SINGULAR, ReadingStatus } from '../../types/library';
import {
  INTAKE_BOOKCASES,
  IntakeQueueItem,
  IntakeSessionDefaults,
  ScanEventEntry,
  TEST_LOCATION_LABELS,
  formatLocationCode,
  getBookcaseByCode,
  getNextShelfPosition,
  getShelfTheme,
} from '../../data/intakePreview';
import { IntakeCoverThumb, PreviewNoticeLine } from './IntakeSessionBar';

interface ContinuousReaderPreviewViewProps {
  defaults: IntakeSessionDefaults;
  queue: IntakeQueueItem[];
  scanEvents: ScanEventEntry[];
  baseCountsByLocation: Record<string, number>;
  paused: boolean;
  soundEnabled: boolean;
  anyModalOpen: boolean;
  onUpdateDefaults: (next: IntakeSessionDefaults) => void;
  onTogglePaused: () => void;
  onToggleSound: () => void;
  onScanCode: (rawCode: string, isTestCode?: boolean) => void;
  onUndoLast: () => void;
  onSaveReadyToLibrary: () => void;
  onToggleDuplicateResolution?: (itemId: string) => void;
  onSavePendingToLibrary?: () => void;
  onSaveSinglePending?: (itemId: string) => void;
  onAddManualBookInSequence?: (input: { title: string; author?: string }) => void;
  onRetryFailedLookups?: () => void;
  onOpenManualEntry?: () => void;
  onOpenQueue: () => void;
  onBack: () => void;
  onOpenLegacyScanner: () => void;
}

const STATUS_OPTIONS: ReadingStatus[] = [
  'nao_lido',
  'lendo',
  'lido',
  'relendo',
  'pausado',
  'abandonado',
];

function renderOutcomeLabel(item: IntakeQueueItem) {
  if (item.lookupStatus === 'loading') {
    return {
      text: 'Consultando ficha...',
      cls: 'text-[#2e5a88] dark:text-[#7db0e0]',
      Icon: Loader2,
      spin: true,
    };
  }
  if (item.lookupStatus === 'service_unavailable') {
    return {
      text: 'Serviço indisponível (reprocessar)',
      cls: 'text-[#9a6700] dark:text-[#e8b454]',
      Icon: AlertCircle,
      spin: false,
    };
  }
  if (item.status === 'pronto') {
    return {
      text: item.code ? 'Aceito' : 'Aceito (sem ISBN)',
      cls: 'text-[#1e5641] dark:text-[#6fd1a6]',
      Icon: CheckCircle2,
      spin: false,
    };
  }
  if (item.status === 'repetido') {
    return {
      text:
        item.duplicateKind === 'na_fila'
          ? 'Repetido na fila'
          : 'Já na biblioteca',
      cls: 'text-[#9a6700] dark:text-[#e8b454]',
      Icon: Repeat,
      spin: false,
    };
  }
  if (item.status === 'preencher') {
    return {
      text:
        item.lookupStatus === 'not_found'
          ? 'ISBN não encontrado'
          : 'Pendente (sem título)',
      cls: 'text-[#2e5a88] dark:text-[#7db0e0]',
      Icon: AlertCircle,
      spin: false,
    };
  }
  return {
    text: 'Erro / incompleto',
    cls: 'text-[#8b2635] dark:text-[#f08b97]',
    Icon: AlertCircle,
    spin: false,
  };
}

function getEventTone(kind: ScanEventEntry['kind']): string {
  switch (kind) {
    case 'prateleira':
      return 'text-[#1e5641] dark:text-[#6fd1a6] bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 border-[#1e5641]/25';
    case 'estante':
      return 'text-[#9a6700] dark:text-[#e8b454] bg-[#fef6e4] dark:bg-[#5e4200]/20 border-[#b47b1e]/35';
    case 'livro_aceito':
      return 'text-[#1e5641] dark:text-[#6fd1a6] bg-[#f7f8f9] dark:bg-[#1c2430] border-[#e3e6ea] dark:border-[#2a3441]';
    case 'livro_consulta':
      return 'text-[#2e5a88] dark:text-[#7db0e0] bg-[#eef4fa] dark:bg-[#1a2b3d] border-[#2e5a88]/25';
    case 'livro_duplicado':
      return 'text-[#9a6700] dark:text-[#e8b454] bg-[#fef6e4]/70 dark:bg-[#5e4200]/15 border-[#b47b1e]/30';
    default:
      return 'text-[#8b2635] dark:text-[#f08b97] bg-[#fdf2f4] dark:bg-[#4a1821]/25 border-[#8b2635]/30';
  }
}

export function ContinuousReaderPreviewView({
  defaults,
  queue,
  scanEvents,
  baseCountsByLocation,
  paused,
  soundEnabled,
  anyModalOpen,
  onUpdateDefaults,
  onTogglePaused,
  onToggleSound,
  onScanCode,
  onUndoLast,
  onSaveReadyToLibrary,
  onToggleDuplicateResolution,
  onSavePendingToLibrary,
  onSaveSinglePending,
  onAddManualBookInSequence,
  onRetryFailedLookups,
  onOpenManualEntry,
  onOpenQueue,
  onBack,
  onOpenLegacyScanner,
}: ContinuousReaderPreviewViewProps) {
  const [inputValue, setInputValue] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [shelfSwapOpen, setShelfSwapOpen] = useState(false);
  const [inlineNoIsbnOpen, setInlineNoIsbnOpen] = useState(false);
  const [inlineNoIsbnTitle, setInlineNoIsbnTitle] = useState('');
  const [inlineNoIsbnAuthor, setInlineNoIsbnAuthor] = useState('');
  const scanInputRef = useRef<HTMLInputElement>(null);
  const bookcaseSelectRef = useRef<HTMLSelectElement>(null);
  const inlineTitleRef = useRef<HTMLInputElement>(null);

  const awaitingShelf = Boolean(defaults.awaitingShelf);

  const currentBookcase = useMemo(
    () => getBookcaseByCode(defaults.bookcaseCode),
    [defaults.bookcaseCode]
  );

  const locationCode = awaitingShelf
    ? defaults.bookcaseCode
    : formatLocationCode(defaults.bookcaseCode, defaults.shelfNumber);

  const shelfTheme = awaitingShelf
    ? currentBookcase.name
    : getShelfTheme(defaults.bookcaseCode, defaults.shelfNumber);

  const nextPosition = useMemo(
    () =>
      awaitingShelf
        ? null
        : getNextShelfPosition(
            queue,
            defaults.bookcaseCode,
            defaults.shelfNumber,
            baseCountsByLocation
          ),
    [awaitingShelf, queue, defaults.bookcaseCode, defaults.shelfNumber, baseCountsByLocation]
  );

  const readerItems = useMemo(
    () => queue.filter((item) => item.origin === 'leitor_usb'),
    [queue]
  );

  const latestReaderItem = readerItems.length > 0 ? readerItems[readerItems.length - 1] : null;

  const readyToSaveCount = useMemo(
    () =>
      readerItems.filter(
        (i) =>
          i.lookupStatus !== 'loading' &&
          (i.status === 'pronto' ||
            (i.status === 'repetido' && i.duplicateResolution === 'outro_exemplar'))
      ).length,
    [readerItems]
  );

  const failedLookupCount = useMemo(
    () =>
      readerItems.filter(
        (i) => i.lookupStatus === 'service_unavailable'
      ).length,
    [readerItems]
  );

  const lastEvent = scanEvents[0] ?? null;

  const counters = useMemo(() => {
    const aceitos = readerItems.filter((i) => i.status === 'pronto').length;
    const consultando = readerItems.filter((i) => i.lookupStatus === 'loading').length;
    const repetidos = readerItems.filter((i) => i.status === 'repetido').length;
    const pendentes = readerItems.filter(
      (i) =>
        (i.status === 'preencher' && i.lookupStatus !== 'loading') ||
        i.status === 'erro'
    ).length;
    return { aceitos, consultando, repetidos, pendentes };
  }, [readerItems]);

  // Mantém foco automático no leitor sempre que a sessão estiver ativa e nenhum modal/form inline aberto
  useEffect(() => {
    if (!anyModalOpen && !paused && !inlineNoIsbnOpen) {
      const id = requestAnimationFrame(() => {
        scanInputRef.current?.focus();
      });
      return () => cancelAnimationFrame(id);
    }
  }, [
    anyModalOpen,
    paused,
    inlineNoIsbnOpen,
    defaults.bookcaseCode,
    defaults.shelfNumber,
    awaitingShelf,
    readerItems.length,
  ]);

  // Se o foco sair do campo (ex.: clique em botão ou área vazia), redireciona automaticamente a entrada do leitor USB
  useEffect(() => {
    if (anyModalOpen || paused) return;
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        target === scanInputRef.current ||
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (event.key.length === 1) {
        scanInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [anyModalOpen, paused]);

  const keepScannerFocused = () => {
    if (!paused && !anyModalOpen) {
      requestAnimationFrame(() => {
        scanInputRef.current?.focus();
      });
    }
  };

  const refocusScanner = () => {
    if (paused) {
      onTogglePaused();
    }
    requestAnimationFrame(() => {
      scanInputRef.current?.focus();
    });
  };

  const handleSubmitCode = (raw: string, isTestCode = false) => {
    if (paused || anyModalOpen) return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    onScanCode(trimmed, isTestCode);
    setInputValue('');
    requestAnimationFrame(() => {
      scanInputRef.current?.focus();
    });
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (anyModalOpen) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSubmitCode(inputValue, false);
    }
  };

  const handleBookcaseChange = (newCode: string) => {
    const bc = getBookcaseByCode(newCode);
    const validShelf = bc.shelves.some((s) => s.number === defaults.shelfNumber)
      ? defaults.shelfNumber
      : 1;
    onUpdateDefaults({
      ...defaults,
      bookcaseCode: bc.code,
      shelfNumber: validShelf,
      awaitingShelf: false,
    });
    keepScannerFocused();
  };

  const handleShelfChange = (newShelf: number) => {
    onUpdateDefaults({
      ...defaults,
      shelfNumber: newShelf,
      awaitingShelf: false,
    });
    keepScannerFocused();
  };

  const handleStatusChange = (newStatus: ReadingStatus) => {
    onUpdateDefaults({
      ...defaults,
      status: newStatus,
    });
    keepScannerFocused();
  };

  const readyToScan = isInputFocused && !paused && !anyModalOpen;

  return (
    <div className="space-y-5 pb-12 max-w-[1160px] mx-auto">
      {/* Top context */}
      <div className="space-y-2">
        <PreviewNoticeLine
          rightSlot={
            <button
              type="button"
              onClick={onOpenLegacyScanner}
              className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[3px]"
            >
              Abrir leitor câmera / modal
            </button>
          }
        />

        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar
            </button>
            <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
              Leitor USB contínuo
            </h2>
            <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf]">
              Reconhecimento automático dos 81 endereços CODE 128 e ISBNs sem tocar no teclado.
            </p>
          </div>

          <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onToggleSound();
                keepScannerFocused();
              }}
              aria-pressed={soundEnabled}
              title={soundEnabled ? 'Silenciar sinais sonoros' : 'Ativar sinais sonoros'}
              className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
                  Som
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-[#8a94a3]" />
                  Mudo
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onTogglePaused}
              className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              {paused ? (
                <>
                  <Play className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
                  Retomar
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 text-[#4e5968] dark:text-[#a7b1bf]" />
                  Pausar
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setShelfSwapOpen((v) => !v);
                requestAnimationFrame(() => bookcaseSelectRef.current?.focus());
              }}
              className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Trocar prateleira
            </button>

            {failedLookupCount > 0 && onRetryFailedLookups && (
              <button
                type="button"
                onClick={() => {
                  onRetryFailedLookups();
                  keepScannerFocused();
                }}
                className="min-h-[38px] px-3 rounded-[5px] border border-[#b47b1e]/50 bg-[#fef6e4] dark:bg-[#5e4200]/25 text-[#9a6700] dark:text-[#e8b454] hover:opacity-90 text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b47b1e]/40"
              >
                <RefreshCw className="w-4 h-4" />
                Reprocessar falhas ({failedLookupCount})
              </button>
            )}

            {readyToSaveCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onSaveReadyToLibrary();
                  keepScannerFocused();
                }}
                className="min-h-[38px] px-3 rounded-[5px] border border-[#1e5641] bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#dcebe3] dark:hover:bg-[#1e5641]/35 text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <Save className="w-4 h-4" />
                Salvar prontos ({readyToSaveCount})
              </button>
            )}

            <button
              type="button"
              onClick={onOpenQueue}
              className="min-h-[38px] px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
            >
              <ListChecks className="w-4 h-4" />
              Revisar fila ({queue.length})
            </button>
          </div>
        </div>
      </div>

      {/* Pinned session shelf strip */}
      <section
        aria-label="Endereço e padrão ativos da sessão"
        className={`lg:sticky lg:top-14 z-10 border rounded-[6px] px-4 py-3 backdrop-blur transition-colors ${
          awaitingShelf
            ? 'border-[#b47b1e]/55 bg-[#fef6e4]/95 dark:bg-[#3d2d07]/90'
            : 'border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff]/95 dark:bg-[#151b23]/95'
        }`}
      >
        <div className="grid grid-cols-2 md:grid-cols-[1.75fr_0.8fr_1.1fr_1fr_0.85fr] gap-3 items-end">
          <div>
            <label
              htmlFor="reader-bookcase"
              className="block text-[11px] font-medium text-[#6e7887] dark:text-[#8b98a8] mb-1"
            >
              Estante
            </label>
            <select
              ref={bookcaseSelectRef}
              id="reader-bookcase"
              value={defaults.bookcaseCode}
              onChange={(e) => handleBookcaseChange(e.target.value)}
              className="w-full min-h-[38px] px-2 rounded-[4px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] font-mono-num text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
            >
              {INTAKE_BOOKCASES.map((bc) => (
                <option key={bc.code} value={bc.code}>
                  {bc.code} · {bc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="reader-shelf"
              className="block text-[11px] font-medium text-[#6e7887] dark:text-[#8b98a8] mb-1"
            >
              Prateleira
            </label>
            <select
              id="reader-shelf"
              value={awaitingShelf ? '' : String(defaults.shelfNumber)}
              onChange={(e) => {
                if (e.target.value) handleShelfChange(Number(e.target.value));
              }}
              className={`w-full min-h-[38px] px-2 rounded-[4px] border bg-white dark:bg-[#0e1217] font-mono-num text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30 ${
                awaitingShelf
                  ? 'border-[#b47b1e] text-[#9a6700] dark:text-[#e8b454]'
                  : 'border-[#d4d9e0] dark:border-[#2e3a48]'
              }`}
            >
              {awaitingShelf && <option value="">Aguardando...</option>}
              {currentBookcase.shelves.map((sh) => (
                <option key={sh.id} value={String(sh.number)}>
                  {sh.code}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#6e7887] dark:text-[#8b98a8] mb-1">
              Tema da etiqueta
            </div>
            <div
              className="min-h-[38px] flex items-center text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] truncate"
              title={shelfTheme}
            >
              {shelfTheme}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#6e7887] dark:text-[#8b98a8] mb-1">
              {awaitingShelf ? 'Endereço ativo' : 'Próxima posição'}
            </div>
            <div
              data-testid="active-location-readout"
              className={`min-h-[38px] flex items-center font-mono-num text-[14px] font-semibold whitespace-nowrap ${
                awaitingShelf
                  ? 'text-[#9a6700] dark:text-[#e8b454]'
                  : 'text-[#1e5641] dark:text-[#6fd1a6]'
              }`}
            >
              {awaitingShelf
                ? `${locationCode} · aguardando`
                : `${locationCode} · #${String(nextPosition ?? 1).padStart(2, '0')}`}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <label
              htmlFor="reader-status"
              className="block text-[11px] font-medium text-[#6e7887] dark:text-[#8b98a8] mb-1"
            >
              Status padrão
            </label>
            <select
              id="reader-status"
              value={defaults.status}
              onChange={(e) => handleStatusChange(e.target.value as ReadingStatus)}
              className="w-full min-h-[38px] px-2 rounded-[4px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {READING_STATUS_SINGULAR[st]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {awaitingShelf && (
          <div className="mt-2.5 pt-2.5 border-t border-[#b47b1e]/30 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#7d520b] dark:text-[#f0c774]">
            <span>
              Estante <strong className="font-mono-num">{defaults.bookcaseCode}</strong> selecionada. Passe uma etiqueta de prateleira (ex.:{' '}
              <strong className="font-mono-num">{defaults.bookcaseCode}-P01</strong>) antes de ler os livros.
            </span>
          </div>
        )}

        {shelfSwapOpen && !awaitingShelf && (
          <div className="mt-2.5 pt-2.5 border-t border-[#eef0f3] dark:border-[#222b36] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
            <span>
              Os códigos físicos (CODE 128) são permanentes e independentes dos temas. Trocar acima afeta{' '}
              <strong className="text-[#121820] dark:text-[#e8edf3]">apenas as próximas leituras</strong>.
            </span>
            <button
              type="button"
              onClick={() => {
                setShelfSwapOpen(false);
                refocusScanner();
              }}
              className="font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap"
            >
              Voltar ao campo de leitura
            </button>
          </div>
        )}
      </section>

      {/* Hero scan input */}
      <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="usb-barcode-input"
            className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3] inline-flex items-center gap-2"
          >
            <ScanBarcode className="w-4.5 h-4.5 text-[#1e5641] dark:text-[#6fd1a6]" />
            Passe a etiqueta (E01-P01) ou o ISBN do livro
          </label>

          <button
            type="button"
            onClick={refocusScanner}
            className={`min-h-[34px] px-3 rounded-[4px] border text-[12.5px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
              readyToScan
                ? 'border-[#1e5641]/40 bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                : 'border-[#d4d9e0] dark:border-[#2e3a48] bg-[#f7f8f9] dark:bg-[#1c2430] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
            }`}
          >
            {paused
              ? 'Pausado · Clique para retomar'
              : readyToScan
                ? 'Pronto para ler'
                : 'Clique para focar o leitor'}
          </button>
        </div>

        <input
          ref={scanInputRef}
          id="usb-barcode-input"
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          disabled={paused}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleInputKeyDown}
          onFocus={() => setIsInputFocused(true)}
          onBlur={() => setIsInputFocused(false)}
          placeholder={
            paused
              ? 'Leitura pausada — clique em Retomar para continuar'
              : awaitingShelf
                ? `Passe a prateleira (ex.: ${defaults.bookcaseCode}-P01) e pressione Enter`
                : 'Ex.: E01-P01 para mudar de prateleira ou ISBN (Enter)'
          }
          className={`w-full min-h-[54px] px-4 rounded-[6px] border font-mono-num text-[18px] tracking-[0.02em] bg-[#f7f8f9] dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] placeholder:text-[14px] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#8a94a3] dark:placeholder:text-[#5e6a7a] transition-colors focus:outline-none ${
            readyToScan
              ? awaitingShelf
                ? 'border-[#b47b1e] ring-2 ring-[#b47b1e]/25 bg-white dark:bg-[#0e1217]'
                : 'border-[#1e5641] ring-2 ring-[#1e5641]/25 bg-white dark:bg-[#0e1217]'
              : 'border-[#d4d9e0] dark:border-[#2e3a48]'
          } ${paused ? 'opacity-65 cursor-not-allowed' : ''}`}
        />

        {lastEvent && (
          <div
            role="status"
            aria-live="polite"
            className={`px-3.5 py-2.5 rounded-[5px] border flex flex-wrap items-center justify-between gap-2 text-[12.5px] ${getEventTone(
              lastEvent.kind
            )}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {lastEvent.kind === 'estante' || lastEvent.kind === 'prateleira' ? (
                <MapPin className="w-4 h-4 shrink-0" />
              ) : lastEvent.kind === 'livro_consulta' ? (
                <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
              ) : lastEvent.kind === 'livro_aceito' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : lastEvent.kind === 'livro_duplicado' ? (
                <Repeat className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="font-semibold">{lastEvent.message}</span>
              {lastEvent.detail && (
                <span className="opacity-85 truncate">{lastEvent.detail}</span>
              )}
            </div>
            <span className="font-mono-num text-[11px] opacity-75 shrink-0">
              {lastEvent.createdAtLabel}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
          <span>
            Alfanumérico CODE 128 · zeros iniciais e hífens preservados · etiquetas nunca viram livro.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {onAddManualBookInSequence && (
              <button
                type="button"
                disabled={paused || awaitingShelf}
                onClick={() => {
                  setInlineNoIsbnOpen((v) => {
                    const next = !v;
                    if (next) {
                      requestAnimationFrame(() => inlineTitleRef.current?.focus());
                    } else {
                      keepScannerFocused();
                    }
                    return next;
                  });
                }}
                className="min-h-[34px] px-2.5 inline-flex items-center gap-1.5 rounded-[4px] border border-[#1e5641]/40 bg-[#eaf2ee]/60 dark:bg-[#1e5641]/20 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#dcebe3] dark:hover:bg-[#1e5641]/30 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
                Sem ISBN nesta posição{nextPosition ? ` (#${String(nextPosition).padStart(2, '0')})` : ''}
              </button>
            )}
            {onOpenManualEntry && (
              <button
                type="button"
                onClick={onOpenManualEntry}
                className="min-h-[34px] px-2.5 inline-flex items-center gap-1.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6]"
              >
                Ficha manual completa
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onUndoLast();
                keepScannerFocused();
              }}
              disabled={readerItems.length === 0}
              className="min-h-[34px] px-2.5 inline-flex items-center gap-1.5 rounded-[4px] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Desfazer último livro
            </button>
          </div>
        </div>

        {inlineNoIsbnOpen && onAddManualBookInSequence && !awaitingShelf && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!inlineNoIsbnTitle.trim()) return;
              onAddManualBookInSequence({
                title: inlineNoIsbnTitle.trim(),
                author: inlineNoIsbnAuthor.trim() || undefined,
              });
              setInlineNoIsbnTitle('');
              setInlineNoIsbnAuthor('');
              setInlineNoIsbnOpen(false);
              keepScannerFocused();
            }}
            className="p-3.5 rounded-[5px] border border-[#1e5641]/35 bg-[#f7faf8] dark:bg-[#11211b] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <span className="font-mono-num text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] shrink-0">
              {locationCode} · #{String(nextPosition ?? 1).padStart(2, '0')}
            </span>
            <input
              ref={inlineTitleRef}
              type="text"
              value={inlineNoIsbnTitle}
              onChange={(e) => setInlineNoIsbnTitle(e.target.value)}
              placeholder="Título do livro sem ISBN *"
              aria-label="Título do livro sem ISBN"
              className="flex-1 min-w-0 min-h-[38px] px-3 rounded-[4px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
            />
            <input
              type="text"
              value={inlineNoIsbnAuthor}
              onChange={(e) => setInlineNoIsbnAuthor(e.target.value)}
              placeholder="Autor(a) (opcional)"
              aria-label="Autor do livro sem ISBN"
              className="sm:w-48 min-h-[38px] px-3 rounded-[4px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="submit"
                disabled={!inlineNoIsbnTitle.trim()}
                className="min-h-[38px] px-3 rounded-[4px] bg-[#1e5641] hover:bg-[#164231] text-white text-[12.5px] font-medium disabled:opacity-45"
              >
                Inserir na sequência
              </button>
              <button
                type="button"
                onClick={() => {
                  setInlineNoIsbnOpen(false);
                  keepScannerFocused();
                }}
                className="min-h-[38px] px-2.5 rounded-[4px] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-black/5 dark:hover:bg-white/5"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {/* Official CODE 128 quick labels */}
        <div className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2">
          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
            Etiquetas rápidas (CODE 128 oficial):
          </div>
          <div className="flex flex-wrap gap-2">
            {TEST_LOCATION_LABELS.filter((s) => !s.isInvalid).map((sample) => (
              <button
                key={sample.code}
                type="button"
                disabled={paused}
                onClick={() => handleSubmitCode(sample.code, false)}
                className="min-h-[34px] px-2.5 rounded-[4px] border border-[#1e5641]/30 bg-[#eaf2ee]/50 dark:bg-[#1e5641]/15 hover:border-[#1e5641]/70 text-left transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <span className="font-mono-num text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                  {sample.label}
                </span>
                <span className="text-[11px] text-[#6e7887] dark:text-[#8b98a8] ml-1.5">
                  {sample.note}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Highlight card of the most recently scanned book */}
      {latestReaderItem && (() => {
        const latestOutcome = renderOutcomeLabel(latestReaderItem);
        const LatestOutcomeIcon = latestOutcome.Icon;
        const latestBookcase = getBookcaseByCode(latestReaderItem.bookcaseCode);
        return (
          <section
            aria-label="Último livro lido"
            className="border border-[#1e5641]/30 dark:border-[#2b7a5b]/45 bg-white dark:bg-[#151b23] rounded-[6px] p-4 sm:p-5"
          >
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <IntakeCoverThumb
                title={latestReaderItem.title || latestReaderItem.code || 'Sem título'}
                author={latestReaderItem.author}
                coverUrl={latestReaderItem.coverUrl}
                coverTone={latestReaderItem.coverTone}
                hasCover={Boolean(latestReaderItem.coverUrl)}
                size="md"
              />
              <div className="min-w-0 flex-1 space-y-2 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="uppercase tracking-[0.06em] font-semibold text-[#6e7887] dark:text-[#8b98a8]">
                      Último livro lido
                    </span>
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] font-mono-num font-semibold">
                      Estante {latestReaderItem.bookcaseCode} · {latestBookcase.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#f4f5f7] dark:bg-[#1c2430] text-[#121820] dark:text-[#e8edf3] font-mono-num font-semibold">
                      {latestReaderItem.locationCode}
                      {latestReaderItem.positionOnShelf
                        ? ` · Pos. #${String(latestReaderItem.positionOnShelf).padStart(2, '0')}`
                        : ''}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${latestOutcome.cls}`}
                  >
                    <LatestOutcomeIcon
                      className={`w-4 h-4 shrink-0 ${latestOutcome.spin ? 'animate-spin' : ''}`}
                    />
                    {latestOutcome.text}
                  </span>
                </div>

                <div className="space-y-0.5">
                  <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug truncate">
                    {latestReaderItem.title ||
                      (latestReaderItem.lookupStatus === 'loading'
                        ? 'Buscando dados bibliográficos e capa...'
                        : 'Título não encontrado — salvo para preenchimento')}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
                    <span>{latestReaderItem.author || 'Autor pendente'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">ISBN {latestReaderItem.code}</span>
                    {latestReaderItem.publisher && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{latestReaderItem.publisher}</span>
                      </>
                    )}
                    {latestReaderItem.year && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{latestReaderItem.year}</span>
                      </>
                    )}
                  </div>
                </div>

                {latestReaderItem.status === 'repetido' && (
                  <div className="pt-1 flex flex-wrap items-center gap-3 text-[12.5px]">
                    <span className="text-[#9a6700] dark:text-[#e8b454]">
                      {latestReaderItem.duplicateKind === 'na_fila'
                        ? `Duplicidade detectada nesta fila (${latestReaderItem.duplicateRefLocation ?? latestReaderItem.locationCode}).`
                        : `Já existe na biblioteca (${latestReaderItem.duplicateRefLocation ?? 'acervo'}).`}
                    </span>
                    {onToggleDuplicateResolution && (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleDuplicateResolution(latestReaderItem.id);
                          keepScannerFocused();
                        }}
                        className="min-h-[32px] px-2.5 rounded-[4px] border border-[#1e5641]/40 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] font-medium hover:bg-[#dcebe3] dark:hover:bg-[#1e5641]/35"
                      >
                        {latestReaderItem.duplicateResolution === 'outro_exemplar'
                          ? 'Marcado como exemplar adicional'
                          : 'Cadastrar como exemplar adicional'}
                      </button>
                    )}
                  </div>
                )}

                {latestReaderItem.status === 'preencher' &&
                  latestReaderItem.lookupStatus !== 'loading' &&
                  (onSaveSinglePending || onSavePendingToLibrary) && (
                    <div className="pt-1 flex flex-wrap items-center gap-3 text-[12.5px]">
                      <span className="text-[#2e5a88] dark:text-[#7db0e0]">
                        ISBN não encontrado automaticamente. Você pode salvar como pendência e continuar lendo.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (onSaveSinglePending) {
                            onSaveSinglePending(latestReaderItem.id);
                          } else {
                            onSavePendingToLibrary?.();
                          }
                          keepScannerFocused();
                        }}
                        className="min-h-[32px] px-2.5 rounded-[4px] border border-[#2e5a88]/40 bg-[#eef4fa] dark:bg-[#1a2b3d] text-[#2e5a88] dark:text-[#7db0e0] font-medium hover:opacity-90"
                      >
                        Salvar como pendência
                      </button>
                    </div>
                  )}
              </div>
            </div>
          </section>
        );
      })()}

      {/* Counters strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-[#e3e6ea] dark:border-[#26303d] divide-x divide-y sm:divide-y-0 divide-[#e3e6ea] dark:divide-[#26303d]">
        <div className="px-4 py-3">
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Aceitos</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
            {counters.aceitos}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Consultando</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#2e5a88] dark:text-[#7db0e0]">
            {counters.consultando}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Repetidos</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#9a6700] dark:text-[#e8b454]">
            {counters.repetidos}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Pendentes / erros</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            {counters.pendentes}
          </div>
        </div>
      </div>

      {/* Queue list */}
      <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#eef0f3] dark:border-[#222b36] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Livros lidos nesta sessão ({readerItems.length})
          </h3>
          <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
            Ordem física preservada mesmo durante consultas paralelas
          </span>
        </div>

        {readerItems.length === 0 ? (
          <div className="px-5 py-10 text-center space-y-2">
            <ScanBarcode className="w-7 h-7 mx-auto text-[#8a94a3] dark:text-[#6f7b8c]" />
            <p className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
              Nenhum livro lido ainda
            </p>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] max-w-md mx-auto">
              Passe a etiqueta de prateleira (ex.: <span className="font-mono-num">E01-P01</span>) e em seguida passe os ISBNs dos livros. As etiquetas trocam o endereço ativo sem entrar nesta tabela.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead>
                <tr className="border-b border-[#eef0f3] dark:border-[#222b36] text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                  <th className="py-2.5 px-4 w-16">Ordem</th>
                  <th className="py-2.5 px-4">Capa / Título</th>
                  <th className="py-2.5 px-4">ISBN</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Endereço · Pos.</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {readerItems.map((item) => {
                  const outcome = renderOutcomeLabel(item);
                  const OutcomeIcon = outcome.Icon;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#f7f8f9] dark:hover:bg-[#1a222d] transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                        #{String(item.order).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-4 text-[#121820] dark:text-[#e8edf3] min-w-[210px]">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-11 rounded-[2px] border border-black/10 bg-[#eef0f3] dark:bg-[#1c2430] overflow-hidden shrink-0 flex items-center justify-center text-[9px] text-[#8a94a3]">
                            {item.coverUrl ? (
                              <img
                                src={item.coverUrl}
                                alt={`Capa de ${item.title || item.code}`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              '—'
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium truncate">
                              {item.title ||
                                (item.lookupStatus === 'loading'
                                  ? 'Buscando ficha bibliográfica...'
                                  : 'Sem título encontrado')}
                            </div>
                            {item.author && (
                              <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                                {item.author}
                                {item.lookupSource ? ` · ${item.lookupSource}` : ''}
                              </div>
                            )}
                            {item.status === 'repetido' && item.duplicateRefLocation && (
                              <div className="text-[11.5px] text-[#9a6700] dark:text-[#e8b454]">
                                {item.duplicateKind === 'na_fila'
                                  ? `Já lido nesta fila (${item.duplicateRefLocation})`
                                  : `Já na biblioteca em ${item.duplicateRefLocation}`}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-[#121820] dark:text-[#e8edf3] whitespace-nowrap">
                        {item.code}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num font-medium text-[#121820] dark:text-[#e8edf3] whitespace-nowrap">
                        {item.locationCode}
                        {item.positionOnShelf
                          ? ` · #${String(item.positionOnShelf).padStart(2, '0')}`
                          : ''}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 font-medium ${outcome.cls}`}
                          >
                            <OutcomeIcon
                              className={`w-3.5 h-3.5 shrink-0 ${outcome.spin ? 'animate-spin' : ''}`}
                            />
                            {outcome.text}
                          </span>
                          {item.status === 'repetido' && onToggleDuplicateResolution && (
                            <button
                              type="button"
                              onClick={() => {
                                onToggleDuplicateResolution(item.id);
                                keepScannerFocused();
                              }}
                              className="text-[11.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] underline underline-offset-2 whitespace-nowrap"
                            >
                              {item.duplicateResolution === 'outro_exemplar'
                                ? 'Marcado: outro exemplar'
                                : 'Adicionar exemplar'}
                            </button>
                          )}
                          {item.status === 'preencher' &&
                            item.lookupStatus !== 'loading' &&
                            (onSaveSinglePending || onSavePendingToLibrary) && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (onSaveSinglePending) {
                                    onSaveSinglePending(item.id);
                                  } else {
                                    onSavePendingToLibrary?.();
                                  }
                                  keepScannerFocused();
                                }}
                                className="text-[11.5px] font-medium text-[#2e5a88] dark:text-[#7db0e0] underline underline-offset-2 whitespace-nowrap"
                              >
                                Salvar pendente
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Compact recent events log (location switches + invalid labels) */}
      {scanEvents.length > 0 && (
        <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#eef0f3] dark:border-[#222b36] flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Histórico recente do leitor ({scanEvents.length})
            </h3>
            <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Trocas de endereço, duplicidades e alertas
            </span>
          </div>
          <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] max-h-56 overflow-y-auto text-[12.5px]">
            {scanEvents.slice(0, 12).map((evt) => (
              <li
                key={evt.id}
                className="px-5 py-2 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                    {evt.createdAtLabel}
                  </span>
                  <span className="font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3]">
                    {evt.code}
                  </span>
                  <span className="text-[#4e5968] dark:text-[#a7b1bf]">
                    {evt.message}
                  </span>
                  {evt.detail && (
                    <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                      · {evt.detail}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

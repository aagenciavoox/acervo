import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  ImagePlus,
  Images,
  ListChecks,
  Pencil,
  RefreshCw,
  Repeat,
  ScanBarcode,
  Trash2,
} from 'lucide-react';
import { READING_STATUS_SINGULAR, ReadingStatus } from '../../types/library';
import {
  BulkInputTab,
  BulkListLine,
  INTAKE_BOOKCASES,
  IntakePreviewState,
  IntakeSessionDefaults,
  PhotoBatchItem,
  SAMPLE_BULK_LIST,
  TEST_BARCODES_USB,
  formatLocationCode,
  getBookcaseByCode,
  getBulkListSummary,
  getShelfTheme,
  normalizeBarcodePreservingZeros,
} from '../../data/intakePreview';
import { IntakeCoverThumb, PreviewNoticeLine } from './IntakeSessionBar';

interface BulkIntakePreviewViewProps {
  state: IntakePreviewState;
  onChangeTab: (tab: BulkInputTab) => void;
  onUpdateDefaults: (next: IntakeSessionDefaults) => void;
  onChangeRawList: (raw: string) => void;
  onLoadSampleList: () => void;
  onEditListLine: (lineId: string, newRaw: string) => void;
  onRemoveListLine: (lineId: string) => void;
  onSendListToQueue: () => void;
  onAddPhotoFiles: (files: Array<{ fileName: string; previewUrl: string | null }>) => void;
  onLoadSamplePhotos: () => void;
  onFixPhotoCode: (itemId: string, rawCode: string) => void;
  onReplacePhotoFile: (itemId: string, fileName: string, previewUrl: string | null) => void;
  onRemovePhotoItem: (itemId: string) => void;
  onSendPhotosToQueue: () => void;
  onAddPhotoPlusOne: (payload: {
    source: 'camera_picker' | 'galeria' | 'manual' | 'teste';
    fileName?: string;
    previewUrl?: string | null;
    rawCode?: string;
    isTestSample?: boolean;
  }) => void;
  onOpenReader: () => void;
  onOpenQueue: () => void;
  onBack: () => void;
  onOpenLegacyBulk: () => void;
}

const STATUS_OPTIONS: ReadingStatus[] = [
  'nao_lido',
  'lendo',
  'lido',
  'relendo',
  'pausado',
  'abandonado',
];

function lineStatusMeta(line: BulkListLine) {
  switch (line.status) {
    case 'reconhecido':
      return {
        label: 'Reconhecido',
        cls: 'text-[#1e5641] dark:text-[#6fd1a6]',
        Icon: CheckCircle2,
      };
    case 'vazio':
      return {
        label: 'Linha vazia',
        cls: 'text-[#8a94a3] dark:text-[#6f7b8c]',
        Icon: null,
      };
    case 'incompleto':
      return {
        label: 'Incompleto / inválido',
        cls: 'text-[#8b2635] dark:text-[#f08b97]',
        Icon: AlertCircle,
      };
    case 'duplicado_lista':
      return {
        label: `Duplicado na lista (linha ${line.duplicateOfLine})`,
        cls: 'text-[#9a6700] dark:text-[#e8b454]',
        Icon: Repeat,
      };
    case 'duplicado_biblioteca':
      return {
        label: 'Já existe na biblioteca',
        cls: 'text-[#9a6700] dark:text-[#e8b454]',
        Icon: Repeat,
      };
    default:
      return {
        label: 'ISBN válido (sem título na prévia)',
        cls: 'text-[#2e5a88] dark:text-[#7db0e0]',
        Icon: AlertCircle,
      };
  }
}

function photoStatusMeta(item: PhotoBatchItem) {
  switch (item.status) {
    case 'lendo':
      return {
        label: 'Lendo imagem (exemplo)',
        cls: 'text-[#2e5a88] dark:text-[#7db0e0]',
        Icon: RefreshCw,
      };
    case 'encontrado':
      return {
        label: 'Código encontrado',
        cls: 'text-[#1e5641] dark:text-[#6fd1a6]',
        Icon: CheckCircle2,
      };
    case 'repetido':
      return {
        label:
          item.duplicateKind === 'na_fila'
            ? 'Repetido no lote'
            : 'Já existe na biblioteca',
        cls: 'text-[#9a6700] dark:text-[#e8b454]',
        Icon: Repeat,
      };
    default:
      return {
        label: 'Imagem ilegível',
        cls: 'text-[#8b2635] dark:text-[#f08b97]',
        Icon: AlertCircle,
      };
  }
}

export function BulkIntakePreviewView({
  state,
  onChangeTab,
  onUpdateDefaults,
  onChangeRawList,
  onLoadSampleList,
  onEditListLine,
  onRemoveListLine,
  onSendListToQueue,
  onAddPhotoFiles,
  onLoadSamplePhotos,
  onFixPhotoCode,
  onReplacePhotoFile,
  onRemovePhotoItem,
  onSendPhotosToQueue,
  onAddPhotoPlusOne,
  onOpenReader,
  onOpenQueue,
  onBack,
  onOpenLegacyBulk,
}: BulkIntakePreviewViewProps) {
  const { defaults, bulkTab, listRawText, listLines, photoItems, queue } = state;

  // Local inline edit state for Lista
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [editingLineDraft, setEditingLineDraft] = useState('');

  // Local inline edit state for Várias fotos
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [editingPhotoCode, setEditingPhotoCode] = useState('');

  // Local state for Foto +1
  const [plusOneCode, setPlusOneCode] = useState('');
  const [plusOneNotice, setPlusOneNotice] = useState<string | null>(null);
  const [listNotice, setListNotice] = useState<string | null>(null);
  const [photoNotice, setPhotoNotice] = useState<string | null>(null);

  const batchPhotoInputRef = useRef<HTMLInputElement>(null);
  const replacePhotoInputRef = useRef<HTMLInputElement>(null);
  const replacingTargetIdRef = useRef<string | null>(null);
  const cameraCaptureInputRef = useRef<HTMLInputElement>(null);
  const singleGalleryInputRef = useRef<HTMLInputElement>(null);
  const createdUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      createdUrlsRef.current = [];
    };
  }, []);

  const currentBookcase = useMemo(
    () => getBookcaseByCode(defaults.bookcaseCode),
    [defaults.bookcaseCode]
  );
  const locationCode = formatLocationCode(defaults.bookcaseCode, defaults.shelfNumber);
  const shelfTheme = getShelfTheme(defaults.bookcaseCode, defaults.shelfNumber);
  const listSummary = useMemo(() => getBulkListSummary(listLines), [listLines]);
  const unsentListCount = useMemo(
    () => listLines.filter((l) => l.status !== 'vazio' && !l.sentToQueue).length,
    [listLines]
  );
  const unsentPhotoCount = useMemo(
    () => photoItems.filter((p) => !p.sentToQueue).length,
    [photoItems]
  );
  const plusOneItems = useMemo(
    () => queue.filter((i) => i.origin === 'foto_mais_um'),
    [queue]
  );

  const handleBookcaseChange = (code: string) => {
    const bc = getBookcaseByCode(code);
    const validShelf = bc.shelves.some((s) => s.number === defaults.shelfNumber)
      ? defaults.shelfNumber
      : 1;
    onUpdateDefaults({ ...defaults, bookcaseCode: bc.code, shelfNumber: validShelf });
  };

  const trackObjectUrl = (file: File): string => {
    const url = URL.createObjectURL(file);
    createdUrlsRef.current.push(url);
    return url;
  };

  const startEditLine = (line: BulkListLine) => {
    setEditingLineId(line.id);
    setEditingLineDraft(line.raw);
  };

  const commitEditLine = (lineId: string) => {
    onEditListLine(lineId, editingLineDraft);
    setEditingLineId(null);
    setEditingLineDraft('');
    setListNotice('Linha corrigida mantendo a ordem e o restante da lista.');
  };

  const startEditPhoto = (photo: PhotoBatchItem) => {
    setEditingPhotoId(photo.id);
    setEditingPhotoCode(photo.code);
  };

  const commitEditPhoto = (photoId: string) => {
    onFixPhotoCode(photoId, editingPhotoCode);
    setEditingPhotoId(null);
    setEditingPhotoCode('');
    setPhotoNotice('ISBN atualizado apenas nesta foto, preservando o restante do lote.');
  };

  const handleBatchPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).map((file) => ({
      fileName: file.name,
      previewUrl: trackObjectUrl(file),
    }));
    onAddPhotoFiles(files);
    setPhotoNotice(`${files.length} foto(s) adicionada(s) em memória (sem envio nem OCR automático).`);
    e.target.value = '';
  };

  const handleTriggerReplacePhoto = (photoId: string) => {
    replacingTargetIdRef.current = photoId;
    replacePhotoInputRef.current?.click();
  };

  const handleReplacePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replacingTargetIdRef.current;
    if (!file || !targetId) return;
    onReplacePhotoFile(targetId, file.name, trackObjectUrl(file));
    setPhotoNotice(`Foto substituída apenas neste item (${file.name}).`);
    replacingTargetIdRef.current = null;
    e.target.value = '';
  };

  const handlePlusOneFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    source: 'camera_picker' | 'galeria'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = trackObjectUrl(file);
    onAddPhotoPlusOne({
      source,
      fileName: file.name,
      previewUrl,
      isTestSample: false,
    });
    setPlusOneNotice(
      `“${file.name}” incluída na fila (sem envio nem leitura automática). Esta aba continua aberta.`
    );
    e.target.value = '';
  };

  const handlePlusOneManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeBarcodePreservingZeros(plusOneCode);
    if (!cleaned) return;
    onAddPhotoPlusOne({
      source: 'manual',
      rawCode: plusOneCode,
      isTestSample: false,
    });
    setPlusOneNotice(`Código ${cleaned} adicionado à fila. Você pode incluir o próximo agora.`);
    setPlusOneCode('');
  };

  const handlePlusOneSample = (code: string) => {
    onAddPhotoPlusOne({
      source: 'teste',
      rawCode: code,
      fileName: `captura_teste_${code.slice(-4)}.jpg`,
      isTestSample: true,
    });
    setPlusOneNotice(`Código de teste ${code} adicionado à fila. Aba mantida aberta.`);
  };

  return (
    <div className="space-y-6 pb-12 max-w-[1160px] mx-auto">
      {/* Header */}
      <div className="space-y-2 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <PreviewNoticeLine
          rightSlot={
            <button
              type="button"
              onClick={onOpenLegacyBulk}
              className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] underline underline-offset-2"
            >
              Abrir importação atual
            </button>
          }
        />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar
            </button>
            <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
              Cadastro em massa
            </h2>
            <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf]">
              Alterne entre lista e fotos mantendo a mesma fila e o mesmo endereço padrão.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenReader}
              className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ScanBarcode className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
              Leitor contínuo
            </button>

            <button
              type="button"
              onClick={onOpenQueue}
              className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ListChecks className="w-4 h-4" />
              Revisar fila ({queue.length})
            </button>
          </div>
        </div>
      </div>

      {/* Mode tabs */}
      <div
        role="tablist"
        aria-label="Formas de entrada em massa"
        className="flex flex-wrap items-center gap-1 border-b border-[#e3e6ea] dark:border-[#26303d]"
      >
        {(
          [
            { id: 'lista', label: 'Lista de ISBNs', Icon: ClipboardList },
            { id: 'varias_fotos', label: 'Várias fotos', Icon: Images },
            { id: 'foto_mais_um', label: 'Foto +1', Icon: Camera },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = bulkTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(id)}
              className={`min-h-[44px] px-4 inline-flex items-center gap-2 text-[13.5px] font-medium border-b-2 -mb-px transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                active
                  ? 'border-[#1e5641] dark:border-[#6fd1a6] text-[#1e5641] dark:text-[#6fd1a6]'
                  : 'border-transparent text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Main layout: active tab + side context panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-5 min-w-0">
          {/* TAB 1: LISTA DE ISBNS */}
          {bulkTab === 'lista' && (
            <div className="space-y-5">
              <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="bulk-isbn-textarea"
                    className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]"
                  >
                    Cole uma coluna de ISBNs (um por linha)
                  </label>
                  <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                    Preserva ordem e zeros iniciais
                  </span>
                </div>

                <textarea
                  id="bulk-isbn-textarea"
                  rows={8}
                  value={listRawText}
                  onChange={(e) => onChangeRawList(e.target.value)}
                  placeholder={'9788535914061\n9788576573135\n9788501114785'}
                  spellCheck={false}
                  className="w-full px-3.5 py-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-[#f7f8f9] dark:bg-[#0e1217] font-mono-num text-[13.5px] leading-relaxed text-[#121820] dark:text-[#e8edf3] placeholder:text-[#8a94a3] dark:placeholder:text-[#5e6a7a] focus:outline-none focus:border-[#1e5641] focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                  <span>Aceita espaços, hífens e preserva zeros iniciais.</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {listRawText && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeRawList('');
                          setListNotice(null);
                        }}
                        className="min-h-[36px] px-3 rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
                      >
                        Limpar área
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={unsentListCount === 0}
                      onClick={() => {
                        onSendListToQueue();
                        setListNotice(
                          `${unsentListCount} linha(s) enviada(s) para a fila de revisão preservando a ordem.`
                        );
                      }}
                      className="min-h-[38px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      Enviar para revisão{unsentListCount > 0 ? ` (${unsentListCount})` : ''}
                    </button>
                  </div>
                </div>
              </div>

              {listNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-[5px] border border-[#1e5641]/30 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
                >
                  <Check className="w-4 h-4 shrink-0 text-[#1e5641] dark:text-[#6fd1a6]" />
                  <span>{listNotice}</span>
                </div>
              )}

              {/* Summary strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-[#e3e6ea] dark:border-[#26303d] divide-y sm:divide-y-0 sm:divide-x divide-[#e3e6ea] dark:divide-[#26303d]">
                <div className="px-3.5 py-3">
                  <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Reconhecidos</div>
                  <div className="font-mono-num text-[20px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                    {listSummary.reconhecidos}
                  </div>
                </div>
                <div className="px-3.5 py-3">
                  <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Linhas vazias</div>
                  <div className="font-mono-num text-[20px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
                    {listSummary.vazias}
                  </div>
                </div>
                <div className="px-3.5 py-3">
                  <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Incompletos</div>
                  <div className="font-mono-num text-[20px] font-semibold text-[#8b2635] dark:text-[#f08b97]">
                    {listSummary.incompletos}
                  </div>
                </div>
                <div className="px-3.5 py-3">
                  <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Possíveis duplicatas</div>
                  <div className="font-mono-num text-[20px] font-semibold text-[#9a6700] dark:text-[#e8b454]">
                    {listSummary.duplicatas}
                  </div>
                </div>
              </div>

              {/* Parsed lines keeping exact reading order */}
              {listLines.length > 0 && (
                <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#eef0f3] dark:border-[#222b36] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <span className="font-semibold text-[#121820] dark:text-[#e8edf3]">
                      Ordem de leitura ({listLines.length} linha{listLines.length === 1 ? '' : 's'})
                    </span>
                    <span className="text-[#6e7887] dark:text-[#8b98a8]">
                      Corrigir uma linha mantém o restante na mesma posição
                    </span>
                  </div>

                  <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                    {listLines.map((line) => {
                      const meta = lineStatusMeta(line);
                      const Icon = meta.Icon;
                      const isEditing = editingLineId === line.id;

                      return (
                        <li
                          key={line.id}
                          className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]"
                        >
                          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                            <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] w-7 shrink-0 pt-0.5 sm:pt-0">
                              L{String(line.lineNumber).padStart(2, '0')}
                            </span>

                            {isEditing ? (
                              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                                <input
                                  type="text"
                                  aria-label={`Corrigir linha ${line.lineNumber}`}
                                  value={editingLineDraft}
                                  onChange={(e) => setEditingLineDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      commitEditLine(line.id);
                                    }
                                    if (e.key === 'Escape') {
                                      setEditingLineId(null);
                                    }
                                  }}
                                  autoFocus
                                  className="min-h-[36px] px-2.5 flex-1 min-w-[160px] rounded-[4px] border border-[#1e5641] bg-white dark:bg-[#0e1217] font-mono-num text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/30"
                                />
                                <button
                                  type="button"
                                  onClick={() => commitEditLine(line.id)}
                                  className="min-h-[36px] px-3 rounded-[4px] bg-[#1e5641] text-white text-[12px] font-medium"
                                >
                                  Aplicar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingLineId(null)}
                                  className="min-h-[36px] px-2.5 rounded-[4px] text-[12px] text-[#4e5968] dark:text-[#a7b1bf]"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                                  <span
                                    className={`font-mono-num ${
                                      line.status === 'vazio'
                                        ? 'italic text-[#8a94a3] dark:text-[#6f7b8c] font-sans'
                                        : 'font-medium text-[#121820] dark:text-[#e8edf3]'
                                    }`}
                                  >
                                    {line.status === 'vazio' ? '(em branco)' : line.normalizedCode}
                                  </span>
                                  {line.matchedTitle && (
                                    <span className="text-[#4e5968] dark:text-[#a7b1bf] truncate">
                                      {line.matchedTitle}
                                    </span>
                                  )}
                                  {line.sentToQueue && (
                                    <span className="text-[11.5px] text-[#1e5641] dark:text-[#6fd1a6]">
                                      · na fila
                                    </span>
                                  )}
                                </div>
                                <div className={`text-[11.5px] inline-flex items-center gap-1 mt-0.5 ${meta.cls}`}>
                                  {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                                  <span>{meta.label}</span>
                                </div>
                              </div>
                            )}
                          </div>

                          {!isEditing && (
                            <div className="flex items-center gap-1 shrink-0 pl-10 sm:pl-0">
                              <button
                                type="button"
                                onClick={() => startEditLine(line)}
                                aria-label={`Corrigir linha ${line.lineNumber}`}
                                className="min-h-[34px] px-2.5 rounded-[4px] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Corrigir
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveListLine(line.id)}
                                aria-label={`Remover linha ${line.lineNumber}`}
                                className="min-h-[34px] px-2.5 rounded-[4px] text-[12px] font-medium text-[#8b2635] dark:text-[#f08b97] hover:bg-[#fdf2f4] dark:hover:bg-[#2f1a1f] inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remover
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: VÁRIAS FOTOS */}
          {bulkTab === 'varias_fotos' && (
            <div className="space-y-4">
              <input
                ref={batchPhotoInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleBatchPhotoChange}
                className="sr-only"
                aria-label="Selecionar várias fotos da galeria"
              />
              <input
                ref={replacePhotoInputRef}
                type="file"
                accept="image/*"
                onChange={handleReplacePhotoChange}
                className="sr-only"
                aria-label="Substituir apenas esta foto"
              />

              <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    Selecionar lote de fotos da galeria
                  </h3>
                  <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                    As imagens ficam apenas em memória neste aparelho. Nenhum envio ou reconhecimento
                    automático é executado nesta prévia, e a câmera não abre sozinha.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => batchPhotoInputRef.current?.click()}
                    className="min-h-[42px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-2"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Escolher fotos da galeria
                  </button>

                  {unsentPhotoCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onSendPhotosToQueue();
                        setPhotoNotice(
                          `${unsentPhotoCount} foto(s) enviada(s) para a fila de revisão.`
                        );
                      }}
                      className="min-h-[42px] px-3.5 rounded-[5px] border border-[#1e5641]/40 bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6]"
                    >
                      Enviar lote para fila ({unsentPhotoCount})
                    </button>
                  )}
                </div>
              </div>

              {photoNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-[5px] border border-[#1e5641]/30 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
                >
                  <Check className="w-4 h-4 shrink-0 text-[#1e5641] dark:text-[#6fd1a6]" />
                  <span>{photoNotice}</span>
                </div>
              )}

              {photoItems.length === 0 ? (
                <div className="border border-dashed border-[#c7cdd6] dark:border-[#394454] rounded-[6px] px-5 py-10 text-center space-y-2">
                  <Images className="w-7 h-7 mx-auto text-[#8a94a3] dark:text-[#6f7b8c]" />
                  <p className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
                    Nenhuma foto neste lote ainda
                  </p>
                  <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] max-w-md mx-auto">
                    Selecione imagens da galeria ou carregue o exemplo de teste com uma foto
                    ilegível entre duas reconhecidas.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {photoItems.map((photo) => {
                    const meta = photoStatusMeta(photo);
                    const Icon = meta.Icon;
                    const isEditing = editingPhotoId === photo.id;

                    return (
                      <li
                        key={photo.id}
                        className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-4 flex flex-col sm:flex-row gap-4 items-start"
                      >
                        <div className="flex items-start gap-3 shrink-0">
                          <span className="font-mono-num text-[12.5px] font-semibold text-[#6e7887] dark:text-[#8b98a8] w-6 pt-1">
                            #{photo.order}
                          </span>
                          <IntakeCoverThumb
                            title={photo.title || photo.fileName}
                            author={photo.author ?? ''}
                            coverUrl={photo.previewUrl}
                            hasCover={Boolean(photo.previewUrl)}
                            size="sm"
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5 w-full">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`text-[12.5px] font-semibold inline-flex items-center gap-1.5 ${meta.cls}`}>
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              {meta.label}
                            </span>
                            <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] font-mono-num">
                              {photo.locationCode}
                              {photo.sentToQueue ? ' · na fila' : ''}
                            </span>
                          </div>

                          <div className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3] truncate">
                            {photo.title || photo.fileName}
                          </div>

                          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-mono-num">
                              {photo.code ? `ISBN ${photo.code}` : 'Sem código lido'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{photo.sourceNote}</span>
                          </div>

                          {isEditing ? (
                            <div className="pt-2 flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                aria-label={`Corrigir ISBN da foto ${photo.order}`}
                                value={editingPhotoCode}
                                onChange={(e) => setEditingPhotoCode(e.target.value)}
                                placeholder="Ex.: 9788542218886"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    commitEditPhoto(photo.id);
                                  }
                                  if (e.key === 'Escape') {
                                    setEditingPhotoId(null);
                                  }
                                }}
                                className="min-h-[38px] px-3 flex-1 min-w-[170px] rounded-[4px] border border-[#1e5641] bg-white dark:bg-[#0e1217] font-mono-num text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => commitEditPhoto(photo.id)}
                                className="min-h-[38px] px-3.5 rounded-[4px] bg-[#1e5641] text-white text-[12.5px] font-medium"
                              >
                                Salvar ISBN
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPhotoId(null)}
                                className="min-h-[38px] px-3 rounded-[4px] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <div className="pt-1.5 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEditPhoto(photo)}
                                className="min-h-[36px] px-3 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Corrigir ISBN
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTriggerReplacePhoto(photo.id)}
                                className="min-h-[36px] px-3 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                Substituir só esta foto
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemovePhotoItem(photo.id)}
                                aria-label={`Remover foto ${photo.order}`}
                                className="min-h-[36px] px-2.5 rounded-[4px] text-[12px] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#fdf2f4] dark:hover:bg-[#2f1a1f]"
                              >
                                Remover
                              </button>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* TAB 3: FOTO +1 */}
          {bulkTab === 'foto_mais_um' && (
            <div className="space-y-4">
              <input
                ref={cameraCaptureInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handlePlusOneFile(e, 'camera_picker')}
                className="sr-only"
                aria-label="Capturar foto pelo seletor do aparelho"
              />
              <input
                ref={singleGalleryInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handlePlusOneFile(e, 'galeria')}
                className="sr-only"
                aria-label="Escolher uma foto da galeria"
              />

              <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    Capturar uma foto por vez
                  </h3>
                  <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                    Usa o seletor do aparelho somente quando você tocar no botão. A câmera nunca
                    abre automaticamente, e esta aba continua aberta após cada inclusão.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => cameraCaptureInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Capturar pelo aparelho
                  </button>

                  <button
                    type="button"
                    onClick={() => singleGalleryInputRef.current?.click()}
                    className="min-h-[44px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-2"
                  >
                    <ImagePlus className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
                    Escolher da galeria
                  </button>
                </div>

                <form
                  onSubmit={handlePlusOneManualSubmit}
                  className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2"
                >
                  <label
                    htmlFor="plus-one-isbn"
                    className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3]"
                  >
                    Ou digitar o ISBN manualmente
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      id="plus-one-isbn"
                      type="text"
                      inputMode="numeric"
                      value={plusOneCode}
                      onChange={(e) => setPlusOneCode(e.target.value)}
                      placeholder="Ex.: 9788542218886"
                      className="min-h-[42px] px-3 flex-1 min-w-[180px] rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-[#f7f8f9] dark:bg-[#0e1217] font-mono-num text-[13.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] px-4 rounded-[5px] border border-[#1e5641] text-[#1e5641] dark:text-[#6fd1a6] dark:border-[#6fd1a6] text-[13px] font-medium hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/25"
                    >
                      Incluir na fila
                    </button>
                  </div>
                </form>
              </div>

              {plusOneNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-[5px] border border-[#1e5641]/30 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
                >
                  <Check className="w-4 h-4 shrink-0 text-[#1e5641] dark:text-[#6fd1a6]" />
                  <span>{plusOneNotice}</span>
                </div>
              )}

              <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-4 space-y-2">
                <div className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="font-semibold text-[#121820] dark:text-[#e8edf3] min-w-0 truncate">
                    Incluídos via Foto +1 ({plusOneItems.length})
                  </span>
                  <button
                    type="button"
                    onClick={onOpenQueue}
                    className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                  >
                    Ver fila ({queue.length})
                  </button>
                </div>

                {plusOneItems.length === 0 ? (
                  <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] py-2">
                    Cada captura ou digitação acima aparece aqui imediatamente e também na fila
                    compartilhada.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                    {plusOneItems.map((item) => (
                      <li
                        key={item.id}
                        className="py-2 flex items-center justify-between gap-2 text-[12.5px]"
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-mono-num font-medium text-[#121820] dark:text-[#e8edf3]">
                            {item.code || 'Sem ISBN'}
                          </span>
                          <span className="text-[#4e5968] dark:text-[#a7b1bf] ml-2">
                            {item.title || 'Pendente de ficha'}
                          </span>
                        </div>
                        <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                          {item.locationCode}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky right context: shared shelf address, status & queue count */}
        <aside className="lg:sticky lg:top-20 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
          <div className="space-y-0.5 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
            <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
              Destino padrão desta sessão
            </div>
            <div className="font-mono-num text-[20px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
              {locationCode}
            </div>
            <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">{shelfTheme}</div>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="bulk-bookcase"
                className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Estante
              </label>
              <select
                id="bulk-bookcase"
                value={defaults.bookcaseCode}
                onChange={(e) => handleBookcaseChange(e.target.value)}
                className="w-full min-h-[40px] px-2.5 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3]"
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
                htmlFor="bulk-shelf"
                className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Prateleira
              </label>
              <select
                id="bulk-shelf"
                value={defaults.shelfNumber}
                onChange={(e) =>
                  onUpdateDefaults({ ...defaults, shelfNumber: Number(e.target.value) })
                }
                className="w-full min-h-[40px] px-2.5 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] font-mono-num text-[13px] text-[#121820] dark:text-[#e8edf3]"
              >
                {currentBookcase.shelves.map((sh) => (
                  <option key={sh.id} value={sh.number}>
                    {sh.code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bulk-status"
                className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Status padrão
              </label>
              <select
                id="bulk-status"
                value={defaults.status}
                onChange={(e) =>
                  onUpdateDefaults({ ...defaults, status: e.target.value as ReadingStatus })
                }
                className="w-full min-h-[40px] px-2.5 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3]"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {READING_STATUS_SINGULAR[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2 text-[12.5px]">
            <div className="flex justify-between">
              <span className="text-[#6e7887] dark:text-[#8b98a8]">Fila compartilhada</span>
              <span className="font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3]">
                {queue.length} item{queue.length === 1 ? '' : 's'}
              </span>
            </div>
            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
              Trocar de aba nunca apaga itens já adicionados. Alterar o local aqui vale apenas para
              próximas inclusões.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

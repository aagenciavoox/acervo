import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Repeat,
  ScanBarcode,
  Trash2,
  X,
} from 'lucide-react';
import { READING_STATUS_SINGULAR, ReadingStatus } from '../../types/library';
import {
  INTAKE_BOOKCASES,
  IntakeQueueItem,
  QUEUE_FILTER_LABELS,
  QUEUE_ORIGIN_LABELS,
  QueueFilter,
  computeSimulationSummary,
  filterQueueItems,
  findCatalogRecordByCode,
  formatLocationCode,
  getBookcaseByCode,
  getQueueCounts,
  isValidBarcodeFormat,
  normalizeBarcodePreservingZeros,
  resolveSimulationOutcome,
} from '../../data/intakePreview';
import { PreviewNoticeLine } from './IntakeSessionBar';

interface IntakeQueueReviewViewProps {
  queue: IntakeQueueItem[];
  activeFilter: QueueFilter;
  onChangeFilter: (filter: QueueFilter) => void;
  onToggleDuplicateResolution: (itemId: string) => void;
  onUpdateItem: (
    itemId: string,
    patch: Partial<IntakeQueueItem>
  ) => void;
  onRemoveItem: (itemId: string) => void;
  onCommitReadyToLibrary: () => { added: number; extraCopies: number; pendingSaved: number };
  onSaveItemAsPending: (itemId: string) => void;
  onClearQueue: () => void;
  onOpenReader: () => void;
  onOpenBulk: () => void;
  onBack: () => void;
}

type CommitPhase = 'idle' | 'confirm' | 'done';

const FILTER_ORDER: QueueFilter[] = ['todos', 'prontos', 'repetidos', 'preencher', 'erros'];
const STATUS_OPTIONS: ReadingStatus[] = [
  'nao_lido',
  'lendo',
  'lido',
  'relendo',
  'pausado',
  'abandonado',
];

function statusInfo(item: IntakeQueueItem) {
  if (item.status === 'pronto') {
    return {
      label: 'Pronto',
      sublabel: 'Pronto para salvar no acervo',
      cls: 'text-[#1e5641] dark:text-[#6fd1a6]',
      Icon: CheckCircle2,
    };
  }
  if (item.status === 'repetido') {
    const kindLabel =
      item.duplicateKind === 'na_fila'
        ? 'Repetido na fila'
        : 'Já existe na biblioteca';
    const actionLabel =
      item.duplicateResolution === 'outro_exemplar'
        ? 'Adicionar outro exemplar'
        : 'Pular duplicado (padrão)';
    return {
      label: kindLabel,
      sublabel: item.duplicateRefLocation
        ? `${actionLabel} · ref. ${item.duplicateRefLocation}`
        : actionLabel,
      cls: 'text-[#9a6700] dark:text-[#e8b454]',
      Icon: Repeat,
    };
  }
  if (item.status === 'preencher') {
    return {
      label: 'Preencher',
      sublabel: 'Sem título — fica pendente sem bloquear os demais',
      cls: 'text-[#2e5a88] dark:text-[#7db0e0]',
      Icon: AlertCircle,
    };
  }
  return {
    label: 'Erro',
    sublabel: item.errorReason || 'Código inválido — corrija ou remova',
    cls: 'text-[#8b2635] dark:text-[#f08b97]',
    Icon: AlertCircle,
  };
}

function simulationResultLabel(result: NonNullable<IntakeQueueItem['simulationResult']>) {
  switch (result) {
    case 'cadastrado':
      return { text: 'Cadastrado (simulado)', cls: 'text-[#1e5641] dark:text-[#6fd1a6]' };
    case 'outro_exemplar':
      return { text: 'Outro exemplar (simulado)', cls: 'text-[#1e5641] dark:text-[#6fd1a6]' };
    case 'pulado_duplicado':
      return { text: 'Duplicado pulado', cls: 'text-[#9a6700] dark:text-[#e8b454]' };
    case 'pendente_sem_ficha':
      return { text: 'Mantido pendente (sem ficha)', cls: 'text-[#2e5a88] dark:text-[#7db0e0]' };
    case 'erro':
      return { text: 'Mantido pendente (erro)', cls: 'text-[#8b2635] dark:text-[#f08b97]' };
  }
}

export function IntakeQueueReviewView({
  queue,
  activeFilter,
  onChangeFilter,
  onToggleDuplicateResolution,
  onUpdateItem,
  onRemoveItem,
  onCommitReadyToLibrary,
  onSaveItemAsPending,
  onClearQueue,
  onOpenReader,
  onOpenBulk,
  onBack,
}: IntakeQueueReviewViewProps) {
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [draftCode, setDraftCode] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftIssue, setDraftIssue] = useState('');
  const [draftAuthor, setDraftAuthor] = useState('');
  const [draftBookcase, setDraftBookcase] = useState('E10');
  const [draftShelf, setDraftShelf] = useState(1);
  const [draftStatus, setDraftStatus] = useState<ReadingStatus>('nao_lido');
  const [draftError, setDraftError] = useState<string | null>(null);

  const [simPhase, setSimPhase] = useState<CommitPhase>('idle');
  const [lastCommitResult, setLastCommitResult] = useState<{
    added: number;
    extraCopies: number;
    pendingSaved: number;
  } | null>(null);

  const counts = useMemo(() => getQueueCounts(queue), [queue]);
  const filteredItems = useMemo(
    () => filterQueueItems(queue, activeFilter),
    [queue, activeFilter]
  );
  const simSummary = useMemo(() => computeSimulationSummary(queue), [queue]);

  const editingItem = useMemo(
    () => queue.find((i) => i.id === editingItemId) ?? null,
    [queue, editingItemId]
  );

  const openFillDrawer = (item: IntakeQueueItem) => {
    setEditingItemId(item.id);
    setDraftCode(item.code);
    setDraftTitle(item.title);
    setDraftIssue(item.issueNumber ?? '');
    setDraftAuthor(item.author);
    setDraftBookcase(item.bookcaseCode);
    setDraftShelf(item.shelfNumber);
    setDraftStatus(item.readingStatus);
    setDraftError(null);
  };

  const closeFillDrawer = () => {
    setEditingItemId(null);
    setDraftError(null);
  };

  const handleSaveFill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const normCode = normalizeBarcodePreservingZeros(draftCode);
    if (normCode && !isValidBarcodeFormat(normCode)) {
      setDraftError('Informe um ISBN de 10 ou 13 dígitos ou deixe em branco para obra sem ISBN.');
      return;
    }

    if (!draftTitle.trim()) {
      setDraftError('Informe o título para tornar este item pronto.');
      return;
    }

    const catalogHit = normCode ? findCatalogRecordByCode(normCode) : null;
    const isDuplicateInQueue =
      Boolean(normCode) &&
      queue.some(
        (other) =>
          other.id !== editingItem.id &&
          other.code &&
          normalizeBarcodePreservingZeros(other.code).toUpperCase() === normCode.toUpperCase()
      );
    const isDuplicateInLibrary = Boolean(catalogHit?.inExistingLibrary);

    const nextStatus =
      isDuplicateInQueue || isDuplicateInLibrary ? 'repetido' : 'pronto';
    const locationCode = formatLocationCode(draftBookcase, draftShelf);

    onUpdateItem(editingItem.id, {
      code: normCode,
      rawCode: draftCode.trim(),
      title: draftTitle.trim(),
      issueNumber: draftIssue.trim() || undefined,
      author: draftAuthor.trim() || catalogHit?.author || '',
      bookcaseCode: draftBookcase,
      shelfNumber: draftShelf,
      locationCode,
      readingStatus: draftStatus,
      status: nextStatus,
      duplicateKind: isDuplicateInQueue
        ? 'na_fila'
        : isDuplicateInLibrary
          ? 'na_biblioteca'
          : undefined,
      duplicateRefTitle: isDuplicateInLibrary ? catalogHit?.title : undefined,
      duplicateRefLocation: isDuplicateInLibrary ? catalogHit?.locationCode : undefined,
      errorReason: undefined,
    });

    if (simPhase === 'done') {
      setSimPhase('idle');
    }

    closeFillDrawer();
  };

  const handleCommitQueue = () => {
    if (queue.length === 0) return;
    const res = onCommitReadyToLibrary();
    setLastCommitResult(res);
    setSimPhase('done');
  };

  const handleCancelCommit = () => {
    setSimPhase('idle');
  };

  return (
    <div className="space-y-6 pb-12 max-w-[1160px] mx-auto">
      {/* Header */}
      <div className="space-y-2 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <PreviewNoticeLine />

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
              Fila e duplicidades
            </h2>
            <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf]">
              Revise itens de todas as entradas. Duplicados são pulados por padrão; pendências não bloqueiam os demais.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenReader}
              className="min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5"
            >
              <ScanBarcode className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
              Leitor
            </button>
            <button
              type="button"
              onClick={onOpenBulk}
              className="min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5"
            >
              <ClipboardList className="w-4 h-4 text-[#4e5968] dark:text-[#a7b1bf]" />
              Em massa
            </button>
            <button
              type="button"
              disabled={queue.length === 0}
              onClick={() => setSimPhase('confirm')}
              className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              Salvar fila no acervo
            </button>
          </div>
        </div>
      </div>

      {/* Commit confirmation / result panel */}
      {simPhase === 'confirm' && (
        <section
          aria-label="Revisão de totais antes de salvar no acervo"
          className="border border-[#1e5641]/40 dark:border-[#3b9c76]/50 bg-[#eaf2ee]/50 dark:bg-[#162720] rounded-[6px] p-5 space-y-4"
        >
          <div className="space-y-1">
            <h3 className="text-[16px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Confirmar cadastro no acervo local
            </h3>
            <p className="text-[13px] text-[#4e5968] dark:text-[#b6c2cf]">
              Itens prontos e exemplares adicionais serão salvos no acervo preservando a ordem física.
              ISBNs não encontrados ficam salvos como pendências para preenchimento posterior.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-[12.5px] border-y border-[#1e5641]/20 dark:border-[#3b9c76]/25 py-3">
            <div>
              <div className="text-[#4e5968] dark:text-[#a7b1bf]">Novos prontos</div>
              <div className="font-mono-num text-[20px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                {simSummary.toRegisterNew}
              </div>
            </div>
            <div>
              <div className="text-[#4e5968] dark:text-[#a7b1bf]">Outro exemplar</div>
              <div className="font-mono-num text-[20px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                {simSummary.toRegisterExtraCopy}
              </div>
            </div>
            <div>
              <div className="text-[#4e5968] dark:text-[#a7b1bf]">Duplicados pulados</div>
              <div className="font-mono-num text-[20px] font-semibold text-[#9a6700] dark:text-[#e8b454]">
                {simSummary.skippedDuplicates}
              </div>
            </div>
            <div>
              <div className="text-[#4e5968] dark:text-[#a7b1bf]">Pendentes (sem ficha)</div>
              <div className="font-mono-num text-[20px] font-semibold text-[#2e5a88] dark:text-[#7db0e0]">
                {simSummary.pendingIncomplete}
              </div>
            </div>
            <div>
              <div className="text-[#4e5968] dark:text-[#a7b1bf]">Erros (pendentes)</div>
              <div className="font-mono-num text-[20px] font-semibold text-[#8b2635] dark:text-[#f08b97]">
                {simSummary.errors}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCommitQueue}
              className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium"
            >
              Confirmar cadastro ({simSummary.toRegisterNew + simSummary.toRegisterExtraCopy + simSummary.pendingIncomplete})
            </button>
            <button
              type="button"
              onClick={handleCancelCommit}
              className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
            >
              Voltar à revisão
            </button>
          </div>
        </section>
      )}

      {simPhase === 'done' && lastCommitResult && (
        <section
          aria-label="Resultado do cadastro da fila"
          className="border border-[#1e5641]/40 dark:border-[#3b9c76]/40 bg-[#eaf2ee]/50 dark:bg-[#162720] rounded-[6px] p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Fila gravada no acervo
              </h3>
              <p className="text-[12.5px] text-[#4e5968] dark:text-[#b6c2cf]">
                {lastCommitResult.added} novo(s) · {lastCommitResult.extraCopies} exemplar(es) adicional(is) · {lastCommitResult.pendingSaved} pendente(s) salvo(s) para revisão.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCancelCommit}
              className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
            >
              Fechar resumo
            </button>
          </div>
        </section>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filtrar itens da fila"
          className="flex flex-wrap items-center gap-1 p-1 rounded-[6px] bg-[#f1f3f5] dark:bg-[#1c2430]"
        >
          {FILTER_ORDER.map((filter) => {
            const active = activeFilter === filter;
            const count = counts[filter];
            return (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeFilter(filter)}
                className={`min-h-[36px] px-3 rounded-[4px] text-[12.5px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                  active
                    ? 'bg-white dark:bg-[#151b23] text-[#1e5641] dark:text-[#6fd1a6] shadow-xs'
                    : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                }`}
              >
                {QUEUE_FILTER_LABELS[filter]}{' '}
                <span className="font-mono-num opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[12px]">
          {queue.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClearQueue();
                handleCancelCommit();
              }}
              className="text-[#6e7887] dark:text-[#8b98a8] hover:text-[#8b2635] dark:hover:text-[#f08b97] whitespace-nowrap"
            >
              Limpar fila
            </button>
          )}
        </div>
      </div>

      {/* Breakdown note when duplicates exist */}
      {counts.repetidos > 0 && (activeFilter === 'todos' || activeFilter === 'repetidos') && (
        <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
          Duplicidades separadas:{' '}
          <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
            {counts.repetidosFila}
          </strong>{' '}
          repetida(s) dentro da fila ·{' '}
          <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
            {counts.repetidosBiblioteca}
          </strong>{' '}
          já existente(s) na biblioteca.
        </div>
      )}

      {/* Queue table / list */}
      <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden">
        {queue.length === 0 ? (
          <div className="px-5 py-12 text-center space-y-3">
            <ClipboardList className="w-8 h-8 mx-auto text-[#8a94a3] dark:text-[#6f7b8c]" />
            <div className="space-y-1">
              <p className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                A fila está vazia
              </p>
              <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] max-w-md mx-auto">
                Escaneie códigos de barras no Leitor USB contínuo ou cole ISBNs em Entrada em massa.
                A fila permanece salva mesmo se você recarregar a página.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenReader}
                className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium"
              >
                Abrir leitor contínuo
              </button>
              <button
                type="button"
                onClick={onOpenBulk}
                className="min-h-[40px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
              >
                Entrada em massa
              </button>
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="px-5 py-10 text-center space-y-2">
            <p className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
              Nenhum item no filtro “{QUEUE_FILTER_LABELS[activeFilter]}”
            </p>
            <button
              type="button"
              onClick={() => onChangeFilter('todos')}
              className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
            >
              Mostrar todos ({queue.length})
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead>
                <tr className="border-b border-[#eef0f3] dark:border-[#222b36] text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                  <th className="py-2.5 px-4 w-14">#</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Origem</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">ISBN / Código</th>
                  <th className="py-2.5 px-4">Título</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Destino</th>
                  <th className="py-2.5 px-4">Situação</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {filteredItems.map((item) => {
                  const info = statusInfo(item);
                  const Icon = info.Icon;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#f7f8f9] dark:hover:bg-[#1a222d] transition-colors align-top"
                    >
                      <td className="py-3 px-4 font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                        {String(item.order).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-4 text-[12px] text-[#4e5968] dark:text-[#a7b1bf] whitespace-nowrap">
                        {QUEUE_ORIGIN_LABELS[item.origin]}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-[#121820] dark:text-[#e8edf3] whitespace-nowrap">
                        {item.code || 'Sem ISBN'}
                      </td>
                      <td className="py-3 px-4 min-w-[170px]">
                        <div className="font-medium text-[#121820] dark:text-[#e8edf3]">
                          {item.title || 'Sem título'}
                          {item.issueNumber ? ` · ${item.issueNumber}` : ''}
                        </div>
                        {item.author && (
                          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                            {item.author}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-[#121820] dark:text-[#e8edf3] whitespace-nowrap">
                        <div>{item.locationCode}</div>
                        <div className="text-[11px] font-sans text-[#6e7887] dark:text-[#8b98a8]">
                          {READING_STATUS_SINGULAR[item.readingStatus]}
                        </div>
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
                        <div className={`inline-flex items-center gap-1.5 font-medium ${info.cls}`}>
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{info.label}</span>
                        </div>
                        <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                          {info.sublabel}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex flex-nowrap justify-end items-center gap-1.5">
                          {item.status === 'repetido' && (
                            <button
                              type="button"
                              onClick={() => onToggleDuplicateResolution(item.id)}
                              className="min-h-[34px] px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] whitespace-nowrap"
                            >
                              {item.duplicateResolution === 'pular'
                                ? 'Outro exemplar'
                                : 'Pular duplicado'}
                            </button>
                          )}
                          {item.status === 'preencher' && (
                            <button
                              type="button"
                              onClick={() => onSaveItemAsPending(item.id)}
                              className="min-h-[34px] px-2.5 rounded-[4px] border border-[#2e5a88]/40 text-[#2e5a88] dark:text-[#7db0e0] hover:bg-[#eef4fa] dark:hover:bg-[#1a2b3d] text-[12px] font-medium whitespace-nowrap"
                            >
                              Salvar pendente
                            </button>
                          )}
                          {(item.status === 'preencher' || item.status === 'erro') && (
                            <button
                              type="button"
                              onClick={() => openFillDrawer(item)}
                              className="min-h-[34px] px-3 rounded-[4px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12px] font-medium whitespace-nowrap"
                            >
                              {item.status === 'erro' ? 'Corrigir' : 'Preencher'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            aria-label={`Remover item ${item.order} da fila`}
                            className="min-h-[34px] w-[34px] shrink-0 inline-flex items-center justify-center rounded-[4px] text-[#6e7887] dark:text-[#8b98a8] hover:text-[#8b2635] dark:hover:text-[#f08b97] hover:bg-[#fdf2f4] dark:hover:bg-[#2f1a1f]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Short fill drawer/modal for a single item */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preencher ficha curta do item"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
        >
          <form
            onSubmit={handleSaveFill}
            className="w-full max-w-[500px] rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#eef0f3] dark:border-[#222b36] flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  {editingItem.status === 'erro'
                    ? 'Corrigir item da fila'
                    : 'Preencher ficha curta'}
                </h3>
                <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                  Item #{String(editingItem.order).padStart(2, '0')} · {QUEUE_ORIGIN_LABELS[editingItem.origin]} · mantém o filtro “{QUEUE_FILTER_LABELS[activeFilter]}” ao voltar
                </p>
              </div>
              <button
                type="button"
                onClick={closeFillDrawer}
                aria-label="Fechar ficha curta"
                className="w-8 h-8 inline-flex items-center justify-center rounded-[4px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {draftError && (
                <div className="px-3 py-2 rounded-[4px] bg-[#fdf2f4] dark:bg-[#2f1a1f] border border-[#8b2635]/30 text-[12.5px] text-[#8b2635] dark:text-[#f08b97]">
                  {draftError}
                </div>
              )}

              <div>
                <label
                  htmlFor="fill-code"
                  className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1"
                >
                  ISBN / Código (opcional)
                </label>
                <input
                  id="fill-code"
                  type="text"
                  inputMode="numeric"
                  value={draftCode}
                  onChange={(e) => {
                    setDraftCode(e.target.value);
                    setDraftError(null);
                  }}
                  placeholder="Deixe vazio para obra sem ISBN"
                  className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] font-mono-num text-[13.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="fill-title"
                    className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1"
                  >
                    Título <span className="text-[#8b2635] dark:text-[#f08b97]">*</span>
                  </label>
                  <input
                    id="fill-title"
                    type="text"
                    value={draftTitle}
                    onChange={(e) => {
                      setDraftTitle(e.target.value);
                      setDraftError(null);
                    }}
                    placeholder="Ex.: Manual de Encadernação"
                    autoFocus
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="fill-issue"
                    className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1"
                  >
                    Número
                  </label>
                  <input
                    id="fill-issue"
                    type="text"
                    value={draftIssue}
                    onChange={(e) => setDraftIssue(e.target.value)}
                    placeholder="Opcional"
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="fill-author"
                  className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] mb-1"
                >
                  Autor(a)
                </label>
                <input
                  id="fill-author"
                  type="text"
                  value={draftAuthor}
                  onChange={(e) => setDraftAuthor(e.target.value)}
                  placeholder="Opcional"
                  className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:border-[#1e5641]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="fill-bookcase"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Estante
                  </label>
                  <select
                    id="fill-bookcase"
                    value={draftBookcase}
                    onChange={(e) => {
                      const bc = getBookcaseByCode(e.target.value);
                      setDraftBookcase(bc.code);
                      if (!bc.shelves.some((s) => s.number === draftShelf)) {
                        setDraftShelf(1);
                      }
                    }}
                    className="w-full min-h-[40px] px-2 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] font-mono-num text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
                  >
                    {INTAKE_BOOKCASES.map((bc) => (
                      <option key={bc.code} value={bc.code}>
                        {bc.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="fill-shelf"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Prateleira
                  </label>
                  <select
                    id="fill-shelf"
                    value={draftShelf}
                    onChange={(e) => setDraftShelf(Number(e.target.value))}
                    className="w-full min-h-[40px] px-2 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] font-mono-num text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
                  >
                    {getBookcaseByCode(draftBookcase).shelves.map((sh) => (
                      <option key={sh.id} value={sh.number}>
                        {sh.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="fill-status"
                    className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Status
                  </label>
                  <select
                    id="fill-status"
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as ReadingStatus)}
                    className="w-full min-h-[40px] px-2 rounded-[5px] border border-[#d4d9e0] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {READING_STATUS_SINGULAR[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#eef0f3] dark:border-[#222b36] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closeFillDrawer}
                className="min-h-[40px] px-4 rounded-[5px] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
              >
                Voltar
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium"
              >
                Salvar item na fila
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

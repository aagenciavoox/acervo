import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  EyeOff,
  GitCompareArrows,
  Layers,
  X,
} from 'lucide-react';
import {
  AVAILABLE_SHELF_SLOTS,
  DuplicateCandidateSnapshot,
  DuplicateDecision,
  MERGE_FIELD_LABELS,
  MergeFieldKey,
  PendingItem,
  getDuplicateDifferences,
} from '../../data/pendingTrashPreview';

interface PendingReviewDrawerProps {
  item: PendingItem | null;
  queueIndex: number;
  queueTotal: number;
  mode: 'padrao' | 'mesclar';
  onChangeMode: (mode: 'padrao' | 'mesclar') => void;
  onClose: () => void;
  onNavigateQueue: (direction: 'prev' | 'next') => void;
  onApplyField: (itemId: string, value: string, advanceToNext: boolean) => void;
  onSnooze: (itemId: string, advanceToNext: boolean) => void;
  onIgnore: (itemId: string, advanceToNext: boolean) => void;
  onResolveDuplicate: (
    itemId: string,
    decision: DuplicateDecision,
    mergeChoices?: Partial<Record<MergeFieldKey, 'a' | 'b'>>
  ) => void;
}

const COMPARE_KEYS: MergeFieldKey[] = [
  'title',
  'author',
  'isbn',
  'publisher',
  'edition',
  'language',
  'location',
  'history',
];

function getFieldVal(snap: DuplicateCandidateSnapshot, key: MergeFieldKey): string {
  return snap[key];
}

export function PendingReviewDrawer({
  item,
  queueIndex,
  queueTotal,
  mode,
  onChangeMode,
  onClose,
  onNavigateQueue,
  onApplyField,
  onSnooze,
  onIgnore,
  onResolveDuplicate,
}: PendingReviewDrawerProps) {
  const [draftValue, setDraftValue] = useState('');
  const [mergeChoices, setMergeChoices] = useState<Record<MergeFieldKey, 'a' | 'b'>>({
    title: 'a',
    author: 'a',
    isbn: 'a',
    publisher: 'a',
    edition: 'a',
    language: 'a',
    location: 'a',
    history: 'a',
  });

  useEffect(() => {
    if (!item) return;
    setDraftValue(item.suggestedValue ?? item.currentValue ?? '');
    setMergeChoices({
      title: 'a',
      author: 'a',
      isbn: 'a',
      publisher: 'a',
      edition: 'a',
      language: 'a',
      location: 'a',
      history: 'a',
    });
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const isDuplicate = item.reason === 'duplicidade_possivel' && Boolean(item.duplicatePair);
  const diffMap = item.duplicatePair ? getDuplicateDifferences(item.duplicatePair) : null;
  const hasPrev = queueIndex > 0;
  const hasNext = queueIndex >= 0 && queueIndex < queueTotal - 1;

  const groupLabel =
    item.group === 'organizacao'
      ? 'Organização'
      : item.group === 'catalogo'
        ? 'Catálogo'
        : 'Classificação';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-drawer-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Fechar painel de revisão"
        onClick={onClose}
        className="absolute inset-0 bg-[#0d1218]/40 dark:bg-black/60"
      />

      {/* Drawer */}
      <div
        className={`relative z-10 flex flex-col w-full h-full bg-white dark:bg-[#151b23] border-l border-[#e3e6ea] dark:border-[#26303d] shadow-2xl ${
          isDuplicate ? 'max-w-4xl' : 'max-w-xl'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              <span>{groupLabel}</span>
              <span>·</span>
              <span>{item.reasonLabel}</span>
              {item.optional && (
                <>
                  <span>·</span>
                  <span>Opcional</span>
                </>
              )}
              {queueTotal > 0 && queueIndex >= 0 && (
                <>
                  <span>·</span>
                  <span className="font-mono-num">
                    {queueIndex + 1} de {queueTotal} na fila
                  </span>
                </>
              )}
            </div>
            <h3
              id="review-drawer-title"
              className="font-display text-[22px] font-semibold tracking-[-0.015em] text-[#121820] dark:text-[#e8edf3] mt-0.5 leading-snug"
            >
              {item.title}
            </h3>
            <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5">
              {item.author}
              {item.copyCode ? ` · ${item.copyCode}` : ''}
              {' · '}
              <span className="text-[#6e7887] dark:text-[#8b98a8]">{item.batchCode}</span>
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {queueTotal > 1 && (
              <>
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={() => onNavigateQueue('prev')}
                  aria-label="Item anterior na fila"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => onNavigateQueue('next')}
                  aria-label="Próximo item na fila"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar revisão"
              className="h-8 w-8 inline-flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Origin, reason & context */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pb-4 border-b border-[#eef0f3] dark:border-[#222b36] text-[12.5px]">
            <div>
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Origem</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3] font-medium mt-0.5">
                {item.origin}
              </dd>
            </div>
            <div>
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Motivo</dt>
              <dd className="text-[#121820] dark:text-[#e8edf3] font-medium mt-0.5">
                {item.reasonLabel}
                {item.optional ? ' (opcional)' : ''}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[#6e7887] dark:text-[#8b98a8]">Contexto</dt>
              <dd className="text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 leading-relaxed">
                {item.context}
              </dd>
            </div>
          </dl>

          {/* Standard minimal inline editor */}
          {!isDuplicate && (
            <div className="space-y-4">
              {item.reason === 'sem_local' && (
                <div className="space-y-2.5">
                  <label
                    htmlFor="pending-location-select"
                    className="block text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]"
                  >
                    Escolha um endereço disponível (simulação em memória)
                  </label>
                  <select
                    id="pending-location-select"
                    value={draftValue}
                    onChange={(e) => setDraftValue(e.target.value)}
                    className="w-full h-10 px-3 rounded-[5px] border border-[#d6dae0] dark:border-[#2e3947] bg-white dark:bg-[#0e1217] text-[13.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/35"
                  >
                    {AVAILABLE_SHELF_SLOTS.map((slot) => (
                      <option key={slot.code} value={slot.code}>
                        {slot.code} — {slot.label} ({slot.freeSpaceHint})
                      </option>
                    ))}
                  </select>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                    Somente a pendência de localização deste item será concluída; eventuais outras
                    pendências (como capa opcional) permanecerão na fila.
                  </p>
                </div>
              )}

              {item.reason === 'conflito_classificacao' && item.conflictValues && (
                <div className="space-y-2.5">
                  <p className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                    Qual classificação deve prevalecer como principal?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {item.conflictValues.map((option) => {
                      const active = draftValue === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setDraftValue(option)}
                          className={`text-left px-3.5 py-2.5 rounded-[5px] border text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                            active
                              ? 'border-[#1e5641] dark:border-[#6fd1a6] bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                              : 'border-[#e3e6ea] dark:border-[#2a3441] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f7f8f9] dark:hover:bg-[#1b232e]'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {item.reason !== 'sem_local' && item.reason !== 'conflito_classificacao' && (
                <div className="space-y-2">
                  <label
                    htmlFor="pending-field-input"
                    className="block text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]"
                  >
                    {item.editableFieldLabel ?? 'Valor revisado'}
                  </label>
                  <input
                    id="pending-field-input"
                    type="text"
                    value={draftValue}
                    onChange={(e) => setDraftValue(e.target.value)}
                    placeholder={item.suggestedValue ?? 'Informe o ajuste'}
                    className="w-full h-10 px-3 rounded-[5px] border border-[#d6dae0] dark:border-[#2e3947] bg-white dark:bg-[#0e1217] text-[13.5px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/35"
                  />
                  {item.currentValue && (
                    <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                      Registro atual: <span className="font-mono-num">{item.currentValue}</span>
                      {item.suggestedValue ? (
                        <>
                          {' · '}Sugestão:{' '}
                          <button
                            type="button"
                            onClick={() => setDraftValue(item.suggestedValue ?? '')}
                            className="text-[#1e5641] dark:text-[#6fd1a6] hover:underline font-medium"
                          >
                            {item.suggestedValue}
                          </button>
                        </>
                      ) : null}
                    </p>
                  )}
                </div>
              )}

              {item.resolutionSummary && (
                <div className="px-3.5 py-2.5 rounded-[5px] border border-[#1e5641]/25 bg-[#eaf2ee]/70 dark:bg-[#14261f] text-[12.5px] text-[#1e5641] dark:text-[#6fd1a6]">
                  {item.resolutionSummary}
                </div>
              )}
            </div>
          )}

          {/* Duplicate side-by-side comparison / stacked on mobile */}
          {isDuplicate && item.duplicatePair && diffMap && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start sm:items-center gap-2 text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                  <GitCompareArrows className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#1e5641] dark:text-[#6fd1a6]" />
                  <span>
                    {mode === 'padrao'
                      ? `${COMPARE_KEYS.filter((k) => diffMap[k]).length} campo(s) divergente(s) destacado(s). Título igual nunca decide automaticamente.`
                      : 'Selecione o valor a manter em cada campo e confira o destino dos vínculos.'}
                  </span>
                </div>
                {mode === 'mesclar' && (
                  <button
                    type="button"
                    onClick={() => onChangeMode('padrao')}
                    className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                  >
                    Voltar à comparação
                  </button>
                )}
              </div>

              {/* Cover preview strip (stacked on mobile, side-by-side on desktop) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {item.duplicatePair.map((snap, idx) => (
                  <div
                    key={snap.id}
                    className="flex items-center gap-3 p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f9fafb] dark:bg-[#19202b]"
                  >
                    <div
                      className={`w-11 h-16 rounded-[3px] shrink-0 flex items-center justify-center text-[9px] font-medium text-white/90 text-center px-1 leading-tight ${snap.coverTone}`}
                      aria-hidden="true"
                    >
                      {snap.copyCode}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6e7887] dark:text-[#8b98a8]">
                        Registro {idx === 0 ? 'A' : 'B'} ·{' '}
                        <span className="font-mono-num">{snap.copyCode}</span>
                      </div>
                      <div className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                        {snap.title}
                      </div>
                      <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] truncate">
                        {snap.coverLabel ?? 'Sem capa'} · Adquirido em {snap.acquiredAt}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Comparison rows: stacked with clear labels on mobile, aligned table-like on desktop */}
              <div className="border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {COMPARE_KEYS.map((key) => {
                  const valA = getFieldVal(item.duplicatePair![0], key);
                  const valB = getFieldVal(item.duplicatePair![1], key);
                  const differs = diffMap[key];
                  const chosen = mergeChoices[key];

                  return (
                    <div
                      key={key}
                      className={`p-3 grid grid-cols-1 md:grid-cols-[120px_1fr_1fr] gap-2 md:gap-4 text-[12.5px] ${
                        differs ? 'bg-[#fdf8ee] dark:bg-[#231d12]' : ''
                      }`}
                    >
                      <div className="flex items-center md:flex-col md:items-start justify-between gap-1">
                        <span className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">
                          {MERGE_FIELD_LABELS[key]}
                        </span>
                        {differs ? (
                          <span className="text-[10.5px] font-medium text-[#925812] dark:text-[#f0b96b]">
                            Divergente
                          </span>
                        ) : (
                          <span className="text-[10.5px] text-[#6e7887] dark:text-[#7f8b9b]">
                            Igual
                          </span>
                        )}
                      </div>

                      {mode === 'mesclar' && differs ? (
                        <>
                          <label
                            className={`flex items-start gap-2 rounded-[4px] border px-2.5 py-2 cursor-pointer transition-colors ${
                              chosen === 'a'
                                ? 'border-[#1e5641] dark:border-[#6fd1a6] bg-[#eaf2ee]/80 dark:bg-[#14261f]'
                                : 'border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`merge-${key}`}
                              checked={chosen === 'a'}
                              onChange={() =>
                                setMergeChoices((prev) => ({ ...prev, [key]: 'a' }))
                              }
                              className="mt-0.5 accent-[#1e5641]"
                            />
                            <span className="min-w-0">
                              <span className="block md:hidden text-[10.5px] text-[#6e7887] dark:text-[#8b98a8]">
                                Registro A ({item.duplicatePair![0].copyCode})
                              </span>
                              <span className="text-[#121820] dark:text-[#e8edf3] break-words">
                                {valA}
                              </span>
                            </span>
                          </label>
                          <label
                            className={`flex items-start gap-2 rounded-[4px] border px-2.5 py-2 cursor-pointer transition-colors ${
                              chosen === 'b'
                                ? 'border-[#1e5641] dark:border-[#6fd1a6] bg-[#eaf2ee]/80 dark:bg-[#14261f]'
                                : 'border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`merge-${key}`}
                              checked={chosen === 'b'}
                              onChange={() =>
                                setMergeChoices((prev) => ({ ...prev, [key]: 'b' }))
                              }
                              className="mt-0.5 accent-[#1e5641]"
                            />
                            <span className="min-w-0">
                              <span className="block md:hidden text-[10.5px] text-[#6e7887] dark:text-[#8b98a8]">
                                Registro B ({item.duplicatePair![1].copyCode})
                              </span>
                              <span className="text-[#121820] dark:text-[#e8edf3] break-words">
                                {valB}
                              </span>
                            </span>
                          </label>
                        </>
                      ) : (
                        <>
                          <div className="min-w-0">
                            <span className="block md:hidden text-[10.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                              Registro A ({item.duplicatePair![0].copyCode})
                            </span>
                            <span className="text-[#121820] dark:text-[#e8edf3] break-words font-mono-num">
                              {valA}
                            </span>
                          </div>
                          <div className="min-w-0 pt-1.5 md:pt-0 border-t md:border-t-0 border-[#e3e6ea]/60 dark:border-[#26303d]">
                            <span className="block md:hidden text-[10.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                              Registro B ({item.duplicatePair![1].copyCode})
                            </span>
                            <span className="text-[#121820] dark:text-[#e8edf3] break-words font-mono-num">
                              {valB}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Link destination preview in merge mode */}
              {mode === 'mesclar' && (
                <div className="p-4 rounded-[6px] border border-[#1e5641]/25 bg-[#f4f8f6] dark:bg-[#11201a] space-y-2 text-[12.5px]">
                  <div className="flex items-center gap-2 font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                    <Layers className="w-4 h-4" />
                    <span>Destino dos vínculos na prévia de mesclagem</span>
                  </div>
                  <ul className="space-y-1 text-[#2c3a35] dark:text-[#c7d9d1]">
                    <li>
                      • Endereço final:{' '}
                      <strong className="font-mono-num">
                        {mergeChoices.location === 'a'
                          ? item.duplicatePair[0].location
                          : item.duplicatePair[1].location}
                      </strong>
                    </li>
                    <li>
                      • Leituras reunidas:{' '}
                      <strong className="font-mono-num">
                        {item.duplicatePair[0].readingCount + item.duplicatePair[1].readingCount}
                      </strong>{' '}
                      (preserva histórico dos dois registros)
                    </li>
                    <li>
                      • Notas pessoais:{' '}
                      <strong className="font-mono-num">
                        {item.duplicatePair[0].notesCount + item.duplicatePair[1].notesCount}
                      </strong>{' '}
                      mantidas sem descarte
                    </li>
                    <li>
                      • Registro resultante:{' '}
                      <strong className="font-mono-num">{item.duplicatePair[0].copyCode}</strong>{' '}
                      (simulação — nenhum registro real será removido)
                    </li>
                  </ul>
                </div>
              )}

              {/* Duplicate decision buttons */}
              {mode === 'padrao' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onResolveDuplicate(item.id, 'exemplares_diferentes')}
                    className="h-10 px-3.5 rounded-[5px] bg-[#1e5641] dark:bg-[#2b7a5b] text-white text-[13px] font-medium hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
                  >
                    São exemplares diferentes
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveDuplicate(item.id, 'edicoes_diferentes')}
                    className="h-10 px-3.5 rounded-[5px] border border-[#1e5641]/40 dark:border-[#6fd1a6]/40 text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                  >
                    São edições diferentes
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeMode('mesclar')}
                    className="h-10 px-3.5 rounded-[5px] border border-[#d6dae0] dark:border-[#2e3947] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                  >
                    Comparar para mesclar
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveDuplicate(item.id, 'decidir_depois')}
                    className="h-10 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                  >
                    Decidir depois
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onResolveDuplicate(item.id, 'mesclar', mergeChoices)}
                    className="h-10 px-4 rounded-[5px] bg-[#1e5641] dark:bg-[#2b7a5b] text-white text-[13px] font-medium hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
                  >
                    Simular mesclagem
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeMode('padrao')}
                    className="h-10 px-4 rounded-[5px] border border-[#d6dae0] dark:border-[#2e3947] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
                  >
                    Cancelar mesclagem
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer for standard items */}
        {!isDuplicate && (
          <div className="px-5 py-3.5 border-t border-[#e3e6ea] dark:border-[#26303d] bg-[#f9fafb] dark:bg-[#11161d] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSnooze(item.id, true)}
                className="h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <Clock className="w-3.5 h-3.5" />
                Adiar
              </button>
              <button
                type="button"
                onClick={() => onIgnore(item.id, true)}
                className="h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <EyeOff className="w-3.5 h-3.5" />
                Ignorar
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onApplyField(item.id, draftValue, false)}
                className="h-9 px-3 rounded-[5px] border border-[#1e5641]/40 dark:border-[#6fd1a6]/40 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                Aplicar
              </button>
              <button
                type="button"
                onClick={() => onApplyField(item.id, draftValue, true)}
                className="h-9 px-3.5 rounded-[5px] bg-[#1e5641] dark:bg-[#2b7a5b] text-white text-[12.5px] font-medium hover:opacity-95 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
              >
                <Check className="w-3.5 h-3.5" />
                Aplicar e ir ao próximo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

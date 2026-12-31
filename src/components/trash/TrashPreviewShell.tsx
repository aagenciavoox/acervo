import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  AVAILABLE_SHELF_SLOTS,
  ActiveCopyPreview,
  PendingTrashPreviewState,
  TrashPreviewItem,
  getTrashPositionConflict,
} from '../../data/pendingTrashPreview';

interface TrashPreviewShellProps {
  state: PendingTrashPreviewState;
  onChangeState: (updater: (prev: PendingTrashPreviewState) => PendingTrashPreviewState) => void;
  onOpenLegacyTrash: () => void;
  onRestore: (
    trashId: string,
    mode: 'original' | 'reposicionar' | 'sem_local',
    newLocation?: string
  ) => void;
  onSimulatePermanentDelete: (trashId: string) => void;
  onNavigateLibrary: () => void;
  onResetPreview: () => void;
}

export function TrashPreviewShell({
  state,
  onChangeState,
  onOpenLegacyTrash,
  onRestore,
  onSimulatePermanentDelete,
  onNavigateLibrary,
  onResetPreview,
}: TrashPreviewShellProps) {
  const [conflictModal, setConflictModal] = useState<{
    item: TrashPreviewItem;
    occupant: ActiveCopyPreview;
  } | null>(null);
  const [selectedNewSlot, setSelectedNewSlot] = useState(AVAILABLE_SHELF_SLOTS[0].code);
  const [deleteModalItem, setDeleteModalItem] = useState<TrashPreviewItem | null>(null);
  const [confirmWord, setConfirmWord] = useState('');
  const [ackChecked, setAckChecked] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConflictModal(null);
        setDeleteModalItem(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleRequestRestore = (item: TrashPreviewItem) => {
    const occupant = getTrashPositionConflict(state, item.id);
    if (occupant) {
      setSelectedNewSlot(
        AVAILABLE_SHELF_SLOTS.find((s) => s.code !== occupant.location)?.code ??
          AVAILABLE_SHELF_SLOTS[0].code
      );
      setConflictModal({ item, occupant });
      return;
    }
    onRestore(item.id, 'original');
  };

  const openDeleteModal = (item: TrashPreviewItem) => {
    setConfirmWord('');
    setAckChecked(false);
    setDeleteModalItem(item);
  };

  const canConfirmDelete = ackChecked && confirmWord.trim().toUpperCase() === 'EXCLUIR';
  const showReset = state.trashItems.length < 4 || state.simulatedDeleteLog.length > 0;

  return (
    <div className="space-y-5 pb-12 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col gap-3 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
              Lixeira
            </h2>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
              Prévia em memória · {state.trashItems.length} registro(s) simulado(s) · exclusões não
              atingem o catálogo real
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            {showReset && (
              <button
                type="button"
                onClick={onResetPreview}
                className="text-[12.5px] font-medium text-[#6e7887] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar prévia
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLegacyTrash}
              className="text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
            >
              Ver fluxo atual
            </button>
          </div>
        </div>

        {state.trashNotice && (
          <div
            role="status"
            className={`px-3.5 py-2.5 rounded-[5px] border flex items-start justify-between gap-3 text-[12.5px] ${
              state.trashNotice.tone === 'warning'
                ? 'border-[#8b2635]/30 bg-[#f9ecee] dark:bg-[#2a1519] text-[#8b2635] dark:text-[#f08b97]'
                : state.trashNotice.tone === 'success'
                  ? 'border-[#1e5641]/25 bg-[#eaf2ee]/70 dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                  : 'border-[#d6dae0] dark:border-[#2e3947] bg-[#f7f8f9] dark:bg-[#19202b] text-[#35404f] dark:text-[#c7d0dc]'
            }`}
          >
            <div className="min-w-0 space-y-0.5">
              <div className="font-medium">{state.trashNotice.message}</div>
              {state.trashNotice.detail && (
                <div className="text-[12px] opacity-90">{state.trashNotice.detail}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onChangeState((prev) => ({ ...prev, trashNotice: null }))}
              aria-label="Fechar aviso"
              className="shrink-0 p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Trash list */}
      {state.trashItems.length === 0 ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 text-center space-y-3">
          <div className="w-10 h-10 mx-auto rounded-[6px] bg-[#f1f3f5] dark:bg-[#1c2430] text-[#6e7887] dark:text-[#8b98a8] flex items-center justify-center">
            <Trash2 className="w-5 h-5" strokeWidth={1.7} />
          </div>
          <p className="font-display text-[20px] text-[#121820] dark:text-[#e8edf3]">
            Lixeira simulada vazia
          </p>
          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] max-w-md mx-auto">
            Todos os registros de exemplo foram restaurados ou tiveram exclusão simulada. Nenhum
            dado real foi modificado.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onResetPreview}
              className="h-9 px-4 rounded-[5px] bg-[#1e5641] dark:bg-[#2b7a5b] text-white text-[13px] font-medium hover:opacity-95"
            >
              Recarregar exemplos
            </button>
            <button
              type="button"
              onClick={onNavigateLibrary}
              className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
            >
              Ir para a Biblioteca
            </button>
          </div>
        </div>
      ) : (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden divide-y divide-[#eef0f3] dark:divide-[#222b36]">
          {/* Column headers on desktop */}
          <div className="hidden md:grid md:grid-cols-[80px_minmax(0,1fr)_116px_170px_236px] gap-3 px-4 py-2.5 bg-[#f9fafb] dark:bg-[#11161d] text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
            <span>Tipo</span>
            <span>Registro</span>
            <span>Remoção</span>
            <span>Endereço anterior</span>
            <span className="text-right">Ações</span>
          </div>

          {state.trashItems.map((item) => {
            const expanded = state.expandedTrashId === item.id;
            const conflict = getTrashPositionConflict(state, item.id);
            const dateLabel = new Date(item.deletedAt).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            });

            return (
              <div key={item.id} className="transition-colors">
                <div className="px-4 py-3.5 grid grid-cols-1 md:grid-cols-[80px_minmax(0,1fr)_116px_170px_236px] gap-2.5 md:gap-3 md:items-center">
                  {/* Tipo */}
                  <div className="flex items-center justify-between md:block">
                    <span className="text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf]">
                      {item.recordTypeLabel}
                    </span>
                    <span className="md:hidden font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                      {dateLabel}
                    </span>
                  </div>

                  {/* Nome */}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                        {item.name}
                      </span>
                      {item.copyCode && (
                        <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                          {item.copyCode}
                        </span>
                      )}
                    </div>
                    <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] truncate">
                      {item.subtitle}
                    </div>
                  </div>

                  {/* Data de remoção */}
                  <div className="hidden md:block font-mono-num text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
                    {dateLabel}
                  </div>

                  {/* Endereço anterior */}
                  <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
                    <span className="md:hidden text-[#6e7887] dark:text-[#8b98a8]">
                      Endereço anterior:{' '}
                    </span>
                    <span className="font-mono-num">
                      {item.previousLocation ?? 'Sem endereço'}
                    </span>
                    {conflict && (
                      <div className="text-[11px] font-medium text-[#925812] dark:text-[#f0b96b] mt-0.5">
                        Posição ocupada por {conflict.copyCode}
                      </div>
                    )}
                  </div>

                  {/* Ações */}
                  <div className="flex flex-wrap md:flex-nowrap items-center md:justify-end gap-1.5 pt-1 md:pt-0">
                    <button
                      type="button"
                      onClick={() => handleRequestRestore(item)}
                      className="h-8 px-2.5 rounded-[5px] border border-[#1e5641]/35 dark:border-[#6fd1a6]/35 text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] text-[12px] font-medium inline-flex items-center gap-1 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restaurar
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteModal(item)}
                      aria-label={`Simular exclusão definitiva de ${item.name}`}
                      className="h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#f9ecee] dark:hover:bg-[#8b2635]/15 text-[12px] font-medium inline-flex items-center gap-1 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir
                    </button>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-label={
                        expanded
                          ? `Recolher prévia de ${item.name}`
                          : `Ver prévia de restauração de ${item.name}`
                      }
                      onClick={() =>
                        onChangeState((prev) => ({
                          ...prev,
                          expandedTrashId: expanded ? null : item.id,
                        }))
                      }
                      className="h-8 w-8 inline-flex items-center justify-center rounded-[5px] text-[#6e7887] dark:text-[#8b98a8] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                    >
                      {expanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable restore preview */}
                {expanded && (
                  <div className="px-4 py-3.5 bg-[#f9fafb] dark:bg-[#11161d] border-t border-[#eef0f3] dark:border-[#222b36] grid grid-cols-1 lg:grid-cols-2 gap-4 text-[12.5px]">
                    <div className="space-y-1.5">
                      <h4 className="text-[12px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                        Prévia do que seria restaurado (vínculos preservados)
                      </h4>
                      <dl className="space-y-1">
                        {item.links.map((link) => (
                          <div key={link.label} className="flex flex-wrap gap-x-2">
                            <dt className="text-[#6e7887] dark:text-[#8b98a8]">{link.label}:</dt>
                            <dd className="text-[#121820] dark:text-[#e8edf3] font-medium">
                              {link.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-[12px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                        Impacto se houvesse exclusão definitiva
                      </h4>
                      <ul className="space-y-1 text-[#4e5968] dark:text-[#a7b1bf]">
                        <li>• <strong>Obra:</strong> {item.impacts.workEffect}</li>
                        <li>• <strong>Edições:</strong> {item.impacts.editionsEffect}</li>
                        <li>• <strong>Outros exemplares:</strong> {item.impacts.otherCopiesEffect}</li>
                        <li>• <strong>Leituras:</strong> {item.impacts.readingsEffect}</li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Active reference copies in preview so user can confirm sibling copies stay untouched */}
      <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-4 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
          <h3 className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Cópias ativas de referência na prévia
          </h3>
          <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
            Use esta lista para confirmar que posições existentes não são sobrescritas.
          </span>
        </div>
        <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] text-[12.5px]">
          {state.activeCopies.map((copy) => (
            <li
              key={copy.copyId}
              className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
            >
              <div className="min-w-0">
                <span className="font-semibold text-[#121820] dark:text-[#e8edf3]">
                  {copy.title}
                </span>{' '}
                <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                  {copy.copyCode}
                </span>
                <span className="text-[#6e7887] dark:text-[#8b98a8]"> · {copy.note}</span>
              </div>
              <span className="font-mono-num text-[12px] text-[#1e5641] dark:text-[#6fd1a6] shrink-0">
                {copy.location ?? 'Sem local'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {state.simulatedDeleteLog.length > 0 && (
        <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
          Exclusões simuladas nesta sessão (nenhum dado real atingido):{' '}
          {state.simulatedDeleteLog.map((entry) => `${entry.name} (${entry.recordTypeLabel})`).join(', ')}.
        </p>
      )}

      {/* Position conflict modal on Restore */}
      {conflictModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="restore-conflict-title"
        >
          <button
            type="button"
            aria-label="Fechar aviso de conflito"
            onClick={() => setConflictModal(null)}
            className="absolute inset-0 bg-[#0d1218]/45 dark:bg-black/65"
          />
          <div className="relative z-10 w-full max-w-lg rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#fdf4e3] dark:bg-[#2a2011] text-[#925812] dark:text-[#f0b96b] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3
                  id="restore-conflict-title"
                  className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug"
                >
                  Posição original ocupada
                </h3>
                <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] mt-1">
                  O endereço anterior{' '}
                  <strong className="font-mono-num">
                    {conflictModal.item.previousLocation}
                  </strong>{' '}
                  está ocupado atualmente por{' '}
                  <strong>
                    {conflictModal.occupant.title} ({conflictModal.occupant.copyCode})
                  </strong>
                  . Cancelar mantém ambos como estão.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label
                htmlFor="restore-new-slot"
                className="block text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3]"
              >
                Reposicionar ao restaurar
              </label>
              <select
                id="restore-new-slot"
                value={selectedNewSlot}
                onChange={(e) => setSelectedNewSlot(e.target.value)}
                className="w-full h-10 px-3 rounded-[5px] border border-[#d6dae0] dark:border-[#2e3947] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3]"
              >
                {AVAILABLE_SHELF_SLOTS.filter(
                  (slot) => slot.code !== conflictModal.occupant.location
                ).map((slot) => (
                  <option key={slot.code} value={slot.code}>
                    {slot.code} — {slot.label} ({slot.freeSpaceHint})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
              <button
                type="button"
                onClick={() => setConflictModal(null)}
                className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onRestore(conflictModal.item.id, 'sem_local');
                  setConflictModal(null);
                }}
                className="h-9 px-3.5 rounded-[5px] border border-[#1e5641]/40 dark:border-[#6fd1a6]/40 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f]"
              >
                Deixar sem local
              </button>
              <button
                type="button"
                onClick={() => {
                  onRestore(conflictModal.item.id, 'reposicionar', selectedNewSlot);
                  setConflictModal(null);
                }}
                className="h-9 px-3.5 rounded-[5px] bg-[#1e5641] dark:bg-[#2b7a5b] text-white text-[12.5px] font-medium hover:opacity-95"
              >
                Reposicionar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reinforced permanent deletion simulation modal */}
      {deleteModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="permanent-delete-title"
        >
          <button
            type="button"
            aria-label="Cancelar exclusão simulada"
            onClick={() => setDeleteModalItem(null)}
            className="absolute inset-0 bg-[#0d1218]/45 dark:bg-black/65"
          />
          <div className="relative z-10 w-full max-w-lg rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] shadow-2xl p-5 space-y-4">
            <div className="space-y-1">
              <h3
                id="permanent-delete-title"
                className="font-display text-[20px] font-semibold text-[#8b2635] dark:text-[#f08b97] leading-snug"
              >
                Simular exclusão definitiva
              </h3>
              <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
                Confirmação reforçada para <strong>{deleteModalItem.name}</strong>
                {deleteModalItem.copyCode ? ` (${deleteModalItem.copyCode})` : ''}. Esta ação é
                apenas uma simulação em memória e <strong>não atinge registros reais</strong>.
              </p>
            </div>

            <div className="rounded-[5px] border border-[#8b2635]/25 bg-[#f9ecee]/60 dark:bg-[#2a1519] p-3.5 text-[12.5px] space-y-1.5 text-[#3c1a20] dark:text-[#f4ccd1]">
              <div className="font-semibold">Impactos previstos sobre o catálogo:</div>
              <ul className="space-y-1">
                <li>• <strong>Obra:</strong> {deleteModalItem.impacts.workEffect}</li>
                <li>• <strong>Edições:</strong> {deleteModalItem.impacts.editionsEffect}</li>
                <li>• <strong>Outros exemplares:</strong> {deleteModalItem.impacts.otherCopiesEffect}</li>
                <li>• <strong>Leituras:</strong> {deleteModalItem.impacts.readingsEffect}</li>
              </ul>
            </div>

            <div className="space-y-3">
              <label className="flex items-start gap-2.5 text-[12.5px] text-[#121820] dark:text-[#e8edf3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ackChecked}
                  onChange={(e) => setAckChecked(e.target.checked)}
                  className="mt-0.5 accent-[#8b2635]"
                />
                <span>
                  Entendi os impactos acima e confirmo que desejo simular esta remoção definitiva.
                </span>
              </label>

              <div className="space-y-1">
                <label
                  htmlFor="delete-confirm-word"
                  className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
                >
                  Digite <strong className="font-mono-num">EXCLUIR</strong> para liberar o botão
                </label>
                <input
                  id="delete-confirm-word"
                  type="text"
                  value={confirmWord}
                  onChange={(e) => setConfirmWord(e.target.value)}
                  placeholder="EXCLUIR"
                  className="w-full h-9 px-3 rounded-[5px] border border-[#d6dae0] dark:border-[#2e3947] bg-white dark:bg-[#0e1217] text-[13px] font-mono-num text-[#121820] dark:text-[#e8edf3]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
              <button
                type="button"
                onClick={() => setDeleteModalItem(null)}
                className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!canConfirmDelete}
                onClick={() => {
                  onSimulatePermanentDelete(deleteModalItem.id);
                  setDeleteModalItem(null);
                }}
                className="h-9 px-3.5 rounded-[5px] bg-[#8b2635] text-white text-[12.5px] font-medium disabled:opacity-40 hover:opacity-95"
              >
                Simular exclusão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

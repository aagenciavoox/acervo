import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  DashboardLayoutConfig,
  PREVIEW_SECTIONS,
  PreviewSectionId,
  areLayoutConfigsEqual,
  createDefaultLayoutConfig,
  moveSectionInOrder,
  reorderSectionByDrag,
} from '../../data/dashboardPreview';

interface CustomizePanelDrawerProps {
  draftLayout: DashboardLayoutConfig;
  committedLayout: DashboardLayoutConfig;
  isEmptyScenario: boolean;
  onChangeDraft: (updater: (prev: DashboardLayoutConfig) => DashboardLayoutConfig) => void;
  onApply: () => void;
  onCancel: () => void;
  onResetDefault: () => void;
}

const SECTION_BY_ID = new Map(PREVIEW_SECTIONS.map((section) => [section.id, section]));
const DEFAULT_LAYOUT = createDefaultLayoutConfig();

export function CustomizePanelDrawer({
  draftLayout,
  committedLayout,
  isEmptyScenario,
  onChangeDraft,
  onApply,
  onCancel,
  onResetDefault,
}: CustomizePanelDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [draggingId, setDraggingId] = useState<PreviewSectionId | null>(null);
  const [dragOverId, setDragOverId] = useState<PreviewSectionId | null>(null);

  const visibleCount = draftLayout.order.filter((id) => draftLayout.visible[id]).length;
  const hasUnsavedChanges = !areLayoutConfigsEqual(draftLayout, committedLayout);
  const isDefault = areLayoutConfigsEqual(draftLayout, DEFAULT_LAYOUT);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  const handleToggleVisibility = (sectionId: PreviewSectionId) => {
    onChangeDraft((prev) => ({
      order: prev.order,
      visible: {
        ...prev.visible,
        [sectionId]: !prev.visible[sectionId],
      },
    }));
  };

  const handleMove = (sectionId: PreviewSectionId, direction: 'up' | 'down') => {
    onChangeDraft((prev) => {
      const nextOrder = moveSectionInOrder(prev.order, sectionId, direction);
      if (nextOrder === prev.order) return prev;
      return {
        order: nextOrder,
        visible: prev.visible,
      };
    });
  };

  const handleDropOn = (targetId: PreviewSectionId) => {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }
    const source = draggingId;
    onChangeDraft((prev) => ({
      order: reorderSectionByDrag(prev.order, source, targetId),
      visible: prev.visible,
    }));
    setDraggingId(null);
    setDragOverId(null);
  };

  return (
    <aside
      id="personalizar-painel-gaveta"
      role="dialog"
      aria-modal="false"
      aria-labelledby="personalizar-painel-titulo"
      className="fixed top-14 right-0 bottom-[56px] lg:bottom-0 w-full sm:w-[392px] z-30 flex flex-col bg-[#ffffff] dark:bg-[#151b23] border-l border-[#d5dbe2] dark:border-[#2a3441] shadow-[-12px_0_32px_-16px_rgba(18,24,32,0.2)] dark:shadow-[-14px_0_36px_-16px_rgba(0,0,0,0.55)]"
    >
      {/* Sticky Drawer Header */}
      <div className="px-5 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-start justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h2
            id="personalizar-painel-titulo"
            className="font-display text-[20px] font-semibold tracking-[-0.015em] text-[#121820] dark:text-[#e8edf3] leading-tight"
          >
            Personalizar painel
          </h2>
          <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-1">
            {visibleCount} de {draftLayout.order.length} blocos visíveis · prévia em tempo real ao fundo
          </p>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onCancel}
          aria-label="Fechar e cancelar personalização"
          className="min-h-[36px] min-w-[36px] -mr-1 inline-flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Empty scenario contextual hint */}
      {isEmptyScenario && (
        <div className="px-5 py-2.5 bg-[#f7f8f9] dark:bg-[#18202a] border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#4e5968] dark:text-[#a7b1bf] shrink-0">
          O cenário atual está vazio. A ordem e os blocos escolhidos ficam guardados na prévia para
          quando houver livros no acervo.
        </div>
      )}

      {/* Scrollable ordered list of all blocks */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-2">
        <div className="px-1 pb-1 flex items-center justify-between text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
          <span>Arraste pela alça ou use Subir e Descer</span>
          <span className="font-mono-num">
            {visibleCount}/{draftLayout.order.length}
          </span>
        </div>

        <ul aria-label="Blocos do painel" className="space-y-2">
          {draftLayout.order.map((sectionId, index) => {
            const section = SECTION_BY_ID.get(sectionId);
            if (!section) return null;

            const isVisible = draftLayout.visible[sectionId];
            const isFirst = index === 0;
            const isLast = index === draftLayout.order.length - 1;
            const isDragging = draggingId === sectionId;
            const isDragTarget = dragOverId === sectionId && draggingId !== sectionId;

            return (
              <li
                key={sectionId}
                draggable
                onDragStart={(event) => {
                  setDraggingId(sectionId);
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', sectionId);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'move';
                  if (dragOverId !== sectionId) {
                    setDragOverId(sectionId);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverId === sectionId) {
                    setDragOverId(null);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  handleDropOn(sectionId);
                }}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDragOverId(null);
                }}
                className={`rounded-[6px] border transition-colors p-3 space-y-2 ${
                  isDragTarget
                    ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#f2f7f4] dark:bg-[#14261f]'
                    : isVisible
                    ? 'border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#18202a]'
                    : 'border-[#e9ecef] dark:border-[#222b36] bg-[#f8f9fa] dark:bg-[#12171e]'
                } ${isDragging ? 'opacity-50' : ''}`}
              >
                <div className="flex items-start gap-2.5">
                  {/* Drag handle */}
                  <span
                    aria-hidden="true"
                    title="Arrastar para reordenar"
                    className="mt-0.5 p-1 -ml-1 rounded text-[#8b96a4] dark:text-[#6e7b8c] hover:text-[#121820] dark:hover:text-[#e8edf3] cursor-grab active:cursor-grabbing shrink-0"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>

                  {/* Label + description */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span
                        className={`text-[13.5px] font-semibold leading-snug ${
                          isVisible
                            ? 'text-[#121820] dark:text-[#e8edf3]'
                            : 'text-[#6e7887] dark:text-[#8b98a8]'
                        }`}
                      >
                        {section.label}
                      </span>
                      {section.optional && (
                        <span className="text-[11px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                          Opcional
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] leading-snug mt-0.5">
                      {section.description}
                    </p>
                  </div>

                  {/* Visibility switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isVisible}
                    aria-label={`${isVisible ? 'Ocultar' : 'Mostrar'} ${section.label}`}
                    onClick={() => handleToggleVisibility(sectionId)}
                    className={`min-h-[34px] px-2.5 rounded-[5px] border inline-flex items-center gap-1.5 text-[11.5px] font-medium transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50 ${
                      isVisible
                        ? 'border-[#cfe0d8] dark:border-[#2a5442] bg-[#eaf2ee] dark:bg-[#1e5641]/30 text-[#1e5641] dark:text-[#6fd1a6]'
                        : 'border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[#6e7887] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                    }`}
                  >
                    {isVisible ? (
                      <>
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span>Visível</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 shrink-0" />
                        <span>Oculto</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Keyboard & touch reorder controls: Subir / Descer */}
                <div className="pl-6 pt-1 border-t border-[#eef0f3] dark:border-[#222b36] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                    Posição na grade
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isFirst}
                      onClick={() => handleMove(sectionId, 'up')}
                      aria-label={`Subir ${section.label}`}
                      className="min-h-[34px] px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
                    >
                      <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                      Subir
                    </button>
                    <button
                      type="button"
                      disabled={isLast}
                      onClick={() => handleMove(sectionId, 'down')}
                      aria-label={`Descer ${section.label}`}
                      className="min-h-[34px] px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
                    >
                      <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                      Descer
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Sticky Drawer Footer */}
      <div className="px-5 py-3.5 border-t border-[#e3e6ea] dark:border-[#26303d] bg-[#fafbfc] dark:bg-[#12171e] space-y-2.5 shrink-0">
        {hasUnsavedChanges && (
          <div className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6]">
            Alterações visíveis no painel ao fundo. Aplique para manter nesta prévia.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onApply}
            className="flex-1 min-h-[40px] px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
          >
            <Check className="w-4 h-4 shrink-0" />
            Aplicar na prévia
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] px-3.5 rounded-[5px] border border-[#d5dbe2] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#151b23] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
          >
            Cancelar
          </button>
        </div>

        <button
          type="button"
          onClick={onResetDefault}
          disabled={isDefault}
          className="w-full min-h-[36px] px-3 rounded-[5px] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#eef0f3] dark:hover:bg-[#1c2430] disabled:opacity-45 disabled:pointer-events-none inline-flex items-center justify-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          Restaurar padrão
        </button>
      </div>
    </aside>
  );
}

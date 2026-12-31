import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  MoreHorizontal,
  Trash2,
} from 'lucide-react';
import { READING_STATUS_SINGULAR, ReadingStatus } from '../../types/library';
import { PreviewCatalogItem } from '../../data/libraryPreview';
import { CoverTileVisual } from './CoverTileVisual';

interface CoverGalleryCardProps {
  item: PreviewCatalogItem;
  editionIndex: number;
  editionTotal: number;
  active?: boolean;
  selected: boolean;
  selectionMode: boolean;
  onOpenQuickRecord: (item: PreviewCatalogItem, triggerEl: HTMLElement | null) => void;
  onToggleSelect: (id: string) => void;
  onRequestTrash: (item: PreviewCatalogItem) => void;
  onQuickStatusChange: (itemId: string, status: ReadingStatus) => void;
  onOpenFullRecord: (item: PreviewCatalogItem) => void;
}

function getStatusTextClass(status: ReadingStatus): string {
  switch (status) {
    case 'lido':
      return 'text-[#1e5641] dark:text-[#6fd1a6]';
    case 'lendo':
    case 'relendo':
      return 'text-[#234e78] dark:text-[#7fb4e8]';
    case 'pausado':
      return 'text-[#8a5b14] dark:text-[#e5b567]';
    case 'abandonado':
      return 'text-[#8b2635] dark:text-[#f08b97]';
    default:
      return 'text-[#556070] dark:text-[#98a4b5]';
  }
}

export function CoverGalleryCard({
  item,
  editionIndex,
  editionTotal,
  active = false,
  selected,
  selectionMode,
  onOpenQuickRecord,
  onToggleSelect,
  onRequestTrash,
  onQuickStatusChange,
  onOpenFullRecord,
}: CoverGalleryCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const coverBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const hasMultipleEditions = editionTotal > 1;
  const locationText = item.locationCode ?? 'Sem local';
  const statusText = READING_STATUS_SINGULAR[item.status];
  const itemIdentity = `${item.title} (${item.copyCode}, ${item.publisher} ${item.publicationYear})`;

  const handleCoverClick = () => {
    if (selectionMode) {
      onToggleSelect(item.id);
      return;
    }
    onOpenQuickRecord(item, coverBtnRef.current);
  };

  const quickNextStatus: ReadingStatus =
    item.status === 'lido' ? 'nao_lido' : item.status === 'lendo' ? 'lido' : 'lendo';

  return (
    <article
      data-book-id={item.id}
      data-copy-code={item.copyCode}
      data-active={active ? 'true' : 'false'}
      data-selected={selected ? 'true' : 'false'}
      className={`group flex flex-col rounded-[6px] border transition-colors ${
        active
          ? 'border-[#1e5641] dark:border-[#6fd1a6] bg-[#eaf2ee] dark:bg-[#152921] ring-1 ring-[#1e5641]/30 dark:ring-[#6fd1a6]/35'
          : selected
          ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#f4f8f6] dark:bg-[#13221c]'
          : 'border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23]'
      }`}
    >
      {/* Cover button (2:3) */}
      <div className="p-2.5 pb-0">
        <button
          ref={coverBtnRef}
          type="button"
          data-quick-focus-id={item.id}
          aria-current={active ? 'true' : undefined}
          onClick={handleCoverClick}
          aria-label={
            selectionMode
              ? `${selected ? 'Desmarcar' : 'Selecionar'} ${itemIdentity}`
              : `Abrir ficha rápida de ${item.title}, de ${item.author}, ${locationText}, ${statusText}`
          }
          className="block w-full text-left rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#151b23]"
        >
          <CoverTileVisual
            item={item}
            size="gallery"
            className="transition-transform duration-150 ease-out group-hover:-translate-y-0.5"
          />
        </button>
      </div>

      {/* Metadata below cover: up to 2 lines title, author, short location, accessible status */}
      <div className="px-2.5 pt-2.5 pb-2 flex-1 flex flex-col gap-1.5 min-w-0">
        <div className="space-y-0.5 min-w-0">
          <button
            type="button"
            onClick={() => onOpenQuickRecord(item, coverBtnRef.current)}
            className="block w-full text-left font-display text-[14px] font-semibold leading-[1.28] text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] line-clamp-2 transition-colors focus:outline-none focus-visible:underline"
          >
            {item.title}
          </button>

          <p className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] truncate">{item.author}</p>
        </div>

        <div className="space-y-0.5 pt-0.5">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[11.5px] leading-snug">
            <span
              className={`font-mono-num font-medium whitespace-nowrap ${
                item.locationCode
                  ? 'text-[#121820] dark:text-[#d8e0ea]'
                  : 'text-[#8b2635] dark:text-[#f08b97]'
              }`}
              title={item.shelfTheme ?? 'Sem localização física'}
            >
              {locationText}
            </span>
            <span aria-hidden="true" className="text-[#b8c0cb] dark:text-[#455163]">
              ·
            </span>
            <span className={`font-medium whitespace-nowrap ${getStatusTextClass(item.status)}`}>
              {statusText}
            </span>
          </div>

          {hasMultipleEditions && (
            <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8] truncate tabular-nums">
              Ed. {editionIndex}/{editionTotal} · {item.publisher} ({item.publicationYear})
            </div>
          )}
        </div>
      </div>

      {/* Item controls strip: selection + actions menu + trash icon (always accessible by touch & keyboard) */}
      <div className="px-1 py-1 border-t border-[#eef0f3] dark:border-[#222b36] flex items-center justify-between gap-0.5">
        <button
          type="button"
          onClick={() => onToggleSelect(item.id)}
          aria-pressed={selected}
          aria-label={`${selected ? 'Remover seleção de' : 'Selecionar'} ${itemIdentity}`}
          className="min-h-[40px] px-1.5 inline-flex items-center gap-1 rounded-[4px] text-[11px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <span
            aria-hidden="true"
            className={`w-4 h-4 rounded-[3px] border inline-flex items-center justify-center shrink-0 transition-colors ${
              selected
                ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#1e5641] dark:bg-[#2b7a5b] text-white'
                : 'border-[#b9c2ce] dark:border-[#49576a] bg-[#ffffff] dark:bg-[#0e1217]'
            }`}
          >
            {selected && <Check className="w-3 h-3" strokeWidth={2.6} />}
          </span>
          <span className="font-mono-num text-[10px] text-[#6e7887] dark:text-[#8b98a8] whitespace-nowrap">
            {item.copyCode}
          </span>
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          {/* Actions menu */}
          <div ref={menuWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`Mais ações para ${itemIdentity}`}
              title="Mais ações"
              className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[4px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                menuOpen
                  ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/30 text-[#1e5641] dark:text-[#6fd1a6]'
                  : 'text-[#5b6676] dark:text-[#98a4b5] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label={`Ações de ${item.title}`}
                className="absolute right-0 bottom-full mb-1 w-52 rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#ffffff] dark:bg-[#18202a] shadow-lg py-1 z-30"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenQuickRecord(item, coverBtnRef.current);
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 text-left text-[12.5px] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#222d3b] flex items-center gap-2 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
                  Abrir ficha rápida
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onQuickStatusChange(item.id, quickNextStatus);
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 text-left text-[12.5px] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#222d3b] flex items-center gap-2 transition-colors"
                >
                  <Check className="w-3.5 h-3.5 text-[#4e5968] dark:text-[#a7b1bf] shrink-0" />
                  Marcar como {READING_STATUS_SINGULAR[quickNextStatus].toLowerCase()}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenFullRecord(item);
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 text-left text-[12.5px] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#222d3b] flex items-center gap-2 transition-colors"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#4e5968] dark:text-[#a7b1bf] shrink-0" />
                  Ficha completa (prévia)
                </button>
                <div className="my-1 border-t border-[#eef0f3] dark:border-[#242e3b]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onRequestTrash(item);
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 text-left text-[12.5px] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#f9ecee] dark:hover:bg-[#8b2635]/15 flex items-center gap-2 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  Mover para lixeira
                </button>
              </div>
            )}
          </div>

          {/* Direct trash icon accessible by touch & keyboard */}
          <button
            type="button"
            onClick={() => onRequestTrash(item)}
            aria-label={`Mover ${itemIdentity} para a lixeira`}
            title={`Mover ${item.copyCode} para a lixeira`}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[4px] text-[#5b6676] dark:text-[#98a4b5] hover:text-[#8b2635] dark:hover:text-[#f08b97] hover:bg-[#f9ecee] dark:hover:bg-[#8b2635]/15 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]/40"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

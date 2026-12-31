import { useEffect, useState } from 'react';
import { PreviewCatalogItem } from '../../data/libraryPreview';

interface CoverTileVisualProps {
  item: PreviewCatalogItem;
  size?: 'gallery' | 'drawer' | 'compact';
  className?: string;
}

function getAuthorSurname(author: string): string {
  const parts = author.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  return parts[parts.length - 1];
}

export function CoverTileVisual({
  item,
  size = 'gallery',
  className = '',
}: CoverTileVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [item.coverUrl]);

  // 1. Simple typographic spine fallback for works without cover
  if (!item.hasCover) {
    const surname = getAuthorSurname(item.author);
    const isCompact = size === 'compact';

    if (isCompact) {
      const words = item.title
        .replace(/^(o|a|os|as|um|uma)\s+/i, '')
        .split(/\s+/)
        .filter(Boolean);
      const initials = (
        (words[0]?.[0] ?? item.title[0] ?? '') + (words[1]?.[0] ?? words[0]?.[1] ?? '')
      ).toUpperCase();

      return (
        <div
          className={`relative aspect-[2/3] w-full rounded-[4px] overflow-hidden border border-[#d6dce3] dark:border-[#303c4b] bg-[#eff2f4] dark:bg-[#19212c] text-[#121820] dark:text-[#e8edf3] select-none flex ${className}`}
          data-cover-kind="lombada-tipografica"
        >
          <div
            aria-hidden="true"
            className="w-[24%] shrink-0 border-r border-[#d6dce3] dark:border-[#303c4b] bg-[#e3e8ed] dark:bg-[#141b24]"
          />
          <div className="flex-1 min-w-0 flex flex-col items-center justify-center px-0.5 gap-1">
            <span className="w-3 h-px bg-[#1e5641]/45 dark:bg-[#6fd1a6]/50" aria-hidden="true" />
            <span className="font-display text-[11px] font-semibold tracking-[0.04em] text-[#222c38] dark:text-[#e8edf3] leading-none">
              {initials}
            </span>
            <span className="w-3 h-px bg-[#cfd6de] dark:bg-[#323e4e]" aria-hidden="true" />
          </div>
        </div>
      );
    }

    return (
      <div
        className={`relative aspect-[2/3] w-full rounded-[4px] overflow-hidden border border-[#d6dce3] dark:border-[#303c4b] bg-[#eff2f4] dark:bg-[#19212c] text-[#121820] dark:text-[#e8edf3] select-none flex ${className}`}
        data-cover-kind="lombada-tipografica"
      >
        {/* Vertical book spine band on the left */}
        <div
          aria-hidden="true"
          className="w-[22%] shrink-0 border-r border-[#d6dce3] dark:border-[#303c4b] bg-[#e5eaee] dark:bg-[#141b24] flex flex-col items-center justify-between py-2.5 px-1"
        >
          <span className="w-3/5 h-px bg-[#b8c2cd] dark:bg-[#3f4d60]" />
          <span
            className="font-mono-num text-[9px] tracking-[0.08em] text-[#4e5968] dark:text-[#9aa7b8] uppercase truncate max-h-[68%]"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {item.copyCode}
          </span>
          <span className="w-3/5 h-px bg-[#b8c2cd] dark:bg-[#3f4d60]" />
        </div>

        {/* Minimal typographic plate on the front face */}
        <div
          className={`flex-1 min-w-0 flex flex-col justify-between ${
            size === 'drawer' ? 'p-2' : 'p-3'
          }`}
        >
          <div className="space-y-1">
            <div
              className={`tracking-[0.06em] uppercase text-[#5c6776] dark:text-[#96a3b5] truncate font-medium ${
                size === 'drawer' ? 'text-[8.5px]' : 'text-[10px]'
              }`}
            >
              {surname}
            </div>
            <div className="h-px w-5 bg-[#1e5641]/45 dark:bg-[#6fd1a6]/45" aria-hidden="true" />
          </div>

          <div
            className={`font-display font-semibold text-[#121820] dark:text-[#eef2f6] leading-[1.2] line-clamp-4 break-words ${
              size === 'drawer' ? 'text-[12.5px]' : 'text-[14px]'
            }`}
          >
            {item.title}
          </div>

          <div className="pt-1.5 border-t border-[#dde2e8] dark:border-[#2a3442] flex items-center justify-between gap-1 text-[9.5px] text-[#5c6776] dark:text-[#96a3b5]">
            <span className="whitespace-nowrap">Sem capa</span>
            {size !== 'drawer' && (
              <span className="font-mono-num shrink-0">{item.publicationYear}</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 2. Photographic / editorial 2:3 cover image
  if (item.coverUrl && !imgFailed) {
    return (
      <div
        className={`relative aspect-[2/3] w-full rounded-[4px] overflow-hidden border border-black/10 dark:border-white/10 bg-[#e9ecee] dark:bg-[#1c2430] ${className}`}
        data-cover-kind="imagem"
      >
        <img
          src={item.coverUrl}
          alt={`Capa de ${item.title}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover object-center ${item.coverScaleClass ?? ''}`}
        />
        {/* Subtle book spine crease */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-[6%] bg-gradient-to-r from-black/20 to-transparent pointer-events-none"
        />
      </div>
    );
  }

  // 3. Cloth-bound literary cover (2:3 proportion)
  const surname = getAuthorSurname(item.author);
  const isCompact = size === 'compact';

  return (
    <div
      className={`relative aspect-[2/3] w-full linen-cover rounded-[4px] overflow-hidden border border-black/15 dark:border-white/10 text-[#f8f6f2] select-none flex flex-col justify-between ${className}`}
      style={{ backgroundColor: item.coverTone || '#2c4a3e' }}
      data-cover-kind="tecido"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[9%] bg-gradient-to-r from-black/30 to-transparent pointer-events-none"
      />
      <div
        className={`relative z-10 flex flex-col justify-between h-full ${
          isCompact ? 'p-2 pl-2.5' : 'p-3.5 pl-4'
        }`}
      >
        {!isCompact ? (
          <div className="text-[10px] tracking-[0.09em] uppercase text-white/75 truncate font-medium">
            {surname || item.publisher}
          </div>
        ) : (
          <div />
        )}

        <div
          className={`font-display font-semibold leading-[1.16] text-white line-clamp-4 ${
            size === 'drawer'
              ? 'text-[17px]'
              : isCompact
              ? 'text-[11px]'
              : 'text-[15px]'
          }`}
        >
          {item.title}
        </div>

        <div className="space-y-1.5">
          <div className="h-px w-7 bg-white/40" aria-hidden="true" />
          {!isCompact && (
            <div className="text-[10px] text-white/70 truncate">{item.publisher}</div>
          )}
        </div>
      </div>
    </div>
  );
}

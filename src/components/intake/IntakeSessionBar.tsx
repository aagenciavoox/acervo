import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface IntakeCoverThumbProps {
  title: string;
  author?: string;
  coverUrl?: string | null;
  coverTone?: string;
  hasCover?: boolean;
  size?: 'xs' | 'sm' | 'md';
}

const THUMB_SIZES: Record<NonNullable<IntakeCoverThumbProps['size']>, string> = {
  xs: 'w-8 h-12 text-[9px]',
  sm: 'w-11 h-16 text-[10px]',
  md: 'w-24 h-36 text-[13px]',
};

export function IntakeCoverThumb({
  title,
  author = '',
  coverUrl,
  coverTone = '#1e5641',
  hasCover = true,
  size = 'sm',
}: IntakeCoverThumbProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [coverUrl]);

  if (!hasCover) {
    return (
      <div
        className={`${THUMB_SIZES[size]} shrink-0 rounded-[3px] border border-dashed border-[#c7cdd6] dark:border-[#394454] bg-[#f1f3f5] dark:bg-[#1c2430] flex flex-col items-center justify-center text-center px-1 select-none`}
        aria-label={title ? `Sem capa: ${title}` : 'Sem capa'}
      >
        <BookOpen className="w-3.5 h-3.5 text-[#8a94a3] dark:text-[#6f7b8c]" />
        {size === 'md' && (
          <span className="mt-1 text-[10.5px] text-[#6e7887] dark:text-[#8b98a8]">Sem capa</span>
        )}
      </div>
    );
  }

  if (coverUrl && !failed) {
    return (
      <div
        className={`${THUMB_SIZES[size]} shrink-0 rounded-[3px] overflow-hidden border border-black/10 dark:border-white/10 bg-[#e9ecee] dark:bg-[#1f2937]`}
      >
        <img
          src={coverUrl}
          alt={title ? `Capa de ${title}` : 'Capa selecionada'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const initials = (title || 'L')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div
      className={`${THUMB_SIZES[size]} linen-cover shrink-0 rounded-[3px] overflow-hidden relative flex flex-col justify-between text-[#f8f6f2] border border-black/15 select-none`}
      style={{ backgroundColor: coverTone || '#1e5641' }}
      aria-label={title ? `Capa tipográfica de ${title}` : 'Capa tipográfica'}
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[10%] bg-gradient-to-r from-black/25 to-transparent pointer-events-none"
      />
      {size === 'md' ? (
        <div className="relative z-10 flex flex-col justify-between h-full p-2.5 pl-3">
          <div className="text-[9px] tracking-[0.06em] text-white/80 truncate">
            {author ? author.split(' ').slice(-1)[0] : 'Acervo'}
          </div>
          <div className="font-display font-semibold leading-[1.15] text-white line-clamp-4 text-[13.5px]">
            {title || 'Sem título'}
          </div>
          <div className="h-[1px] w-6 bg-white/40" />
        </div>
      ) : (
        <div className="relative z-10 flex items-center justify-center h-full px-1 pl-1.5 text-center">
          <span className="font-display font-semibold text-white/95 leading-none">
            {initials || 'L'}
          </span>
        </div>
      )}
    </div>
  );
}

interface PreviewNoticeLineProps {
  rightSlot?: React.ReactNode;
}

export function PreviewNoticeLine({ rightSlot }: PreviewNoticeLineProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
      <span>Salvo neste aparelho · alterações e fila preservadas ao recarregar</span>
      {rightSlot}
    </div>
  );
}

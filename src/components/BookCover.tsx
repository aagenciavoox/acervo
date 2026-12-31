import { useEffect, useState } from 'react';
import { Book } from '../types/library';

interface BookCoverProps {
  book: Book;
  authorName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BookCoverProps['size']>, string> = {
  xs: 'w-9 h-[52px] text-[6px]',
  sm: 'w-12 h-[70px] text-[7px]',
  md: 'w-24 h-[142px] text-[10px]',
  lg: 'w-36 h-[212px] text-[12px]',
};

export function BookCover({ book, authorName = '', size = 'sm', className = '' }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [book.coverUrl]);

  if (!book.hasCover) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-[3px] border border-dashed border-[#c7cdd6] dark:border-[#394454] bg-[#f1f3f5] dark:bg-[#1c2430] flex flex-col items-center justify-center text-center p-1 select-none ${className}`}
        aria-label={`Sem capa: ${book.title}`}
      >
        <span className="text-[9px] leading-tight text-[#6e7887] dark:text-[#8b98a8] font-medium">
          {size === 'xs' || size === 'sm' ? '—' : 'Sem capa'}
        </span>
      </div>
    );
  }

  if (book.coverUrl && !imgFailed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-[3px] overflow-hidden border border-black/10 dark:border-white/10 bg-[#e9ecee] dark:bg-[#1f2937] ${className}`}
      >
        <img
          src={book.coverUrl}
          alt={`Capa de ${book.title}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // Crafted cloth-bound typographic literary cover
  const showFullTypography = size === 'md' || size === 'lg';
  const initials = book.title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div
      className={`${SIZE_CLASSES[size]} linen-cover shrink-0 rounded-[3px] overflow-hidden relative flex flex-col justify-between text-[#f8f6f2] border border-black/15 select-none ${className}`}
      style={{ backgroundColor: book.coverTone || '#2c4a3e' }}
      aria-label={`Capa de ${book.title}`}
    >
      {/* Subtle spine crease */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[10%] bg-gradient-to-r from-black/25 to-transparent pointer-events-none"
      />
      {showFullTypography ? (
        <div className="relative z-10 flex flex-col justify-between h-full p-3 pl-3.5">
          <div className="text-[9.5px] uppercase tracking-[0.1em] text-white/75 truncate font-medium">
            {authorName ? authorName.split(' ').slice(-1)[0] : book.publisher}
          </div>
          <div
            className={`font-display font-semibold leading-[1.14] text-white line-clamp-4 ${
              size === 'lg' ? 'text-[19px]' : 'text-[15px]'
            }`}
          >
            {book.title}
          </div>
          <div className="h-[1px] w-7 bg-white/40" />
        </div>
      ) : (
        <div className="relative z-10 flex flex-col items-center justify-center h-full px-1 pl-1.5 text-center">
          <span className="font-display font-semibold text-white/95 tracking-tight leading-none text-[11px]">
            {initials || 'L'}
          </span>
        </div>
      )}
    </div>
  );
}

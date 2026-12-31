import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Clock,
  Layers,
  Search,
  Tag,
  User,
  X,
} from 'lucide-react';
import {
  Author,
  Book,
  Bookcase,
  LibraryFilterPreset,
  Series,
  ViewId,
} from '../../types/library';
import {
  GlobalSearchHit,
  RecentSearchEntry,
  searchGlobalIndex,
} from '../../data/globalShellPreview';

interface SearchPaletteModalProps {
  open: boolean;
  books: Book[];
  authors: Author[];
  seriesList: Series[];
  bookcases: Bookcase[];
  authorsById: Map<string, Author>;
  recentSearches: RecentSearchEntry[];
  onClose: () => void;
  onSelectHit: (hit: GlobalSearchHit, query: string) => void;
  onViewAllResults: (query: string) => void;
  onNavigate?: (view: ViewId, preset?: LibraryFilterPreset) => void;
  onSelectBook?: (book: Book) => void;
}

type FlatAction =
  | { kind: 'recent'; key: string; entry: RecentSearchEntry }
  | { kind: 'hit'; key: string; hit: GlobalSearchHit }
  | { kind: 'view_all'; key: string };

function MiniCover({
  title,
  tone,
  coverUrl,
  hasCover,
}: {
  title: string;
  tone: string;
  coverUrl: string | null;
  hasCover: boolean;
}) {
  if (hasCover && coverUrl) {
    return (
      <img
        src={coverUrl}
        alt=""
        className="w-7 h-10 rounded-[3px] object-cover border border-black/10 shrink-0"
      />
    );
  }
  const initials = title
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="w-7 h-10 rounded-[3px] text-[9px] font-semibold text-white/95 inline-flex items-center justify-center shrink-0 border border-black/10"
      style={{ backgroundColor: tone || '#1e5641' }}
    >
      {initials}
    </span>
  );
}

export function SearchPaletteModal({
  open,
  books,
  authors,
  seriesList,
  bookcases,
  authorsById,
  recentSearches,
  onClose,
  onSelectHit,
  onViewAllResults,
}: SearchPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerElRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      triggerElRef.current = document.activeElement as HTMLElement | null;
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => {
        const el = triggerElRef.current;
        if (el && typeof el.focus === 'function') {
          window.setTimeout(() => el.focus(), 10);
        }
      };
    }
  }, [open]);

  const grouped = useMemo(
    () =>
      searchGlobalIndex(query, {
        books,
        authors,
        seriesList,
        bookcases,
        authorsById,
      }),
    [authors, authorsById, bookcases, books, query, seriesList]
  );

  const flatActions = useMemo<FlatAction[]>(() => {
    if (!query.trim()) {
      return recentSearches.map((entry) => ({
        kind: 'recent',
        key: `recent:${entry.id}`,
        entry,
      }));
    }
    const items: FlatAction[] = [];
    for (const h of grouped.books) items.push({ kind: 'hit', key: h.id, hit: h });
    for (const h of grouped.shelves) items.push({ kind: 'hit', key: h.id, hit: h });
    for (const h of grouped.authors) items.push({ kind: 'hit', key: h.id, hit: h });
    for (const h of grouped.series) items.push({ kind: 'hit', key: h.id, hit: h });
    for (const h of grouped.tags) items.push({ kind: 'hit', key: h.id, hit: h });
    if (items.length > 0) {
      items.push({ kind: 'view_all', key: 'action:view_all' });
    }
    return items;
  }, [grouped, query, recentSearches]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const target = listRef.current?.querySelector(`[data-option-index="${activeIndex}"]`) as
      | HTMLElement
      | null;
    target?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  if (!open) return null;

  const hasQuery = query.trim().length > 0;
  const nothingFound = hasQuery && grouped.totalMatches === 0;

  const triggerAction = (action: FlatAction) => {
    if (action.kind === 'recent') {
      if (action.entry.hit) {
        onSelectHit(action.entry.hit, action.entry.query);
      } else {
        setQuery(action.entry.query);
        inputRef.current?.focus();
      }
      return;
    }
    if (action.kind === 'view_all') {
      onViewAllResults(query.trim());
      return;
    }
    onSelectHit(action.hit, query.trim());
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key === 'ArrowDown') {
      if (flatActions.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatActions.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      if (flatActions.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatActions.length) % flatActions.length);
      return;
    }
    if (event.key === 'Enter' && flatActions.length > 0) {
      event.preventDefault();
      const chosen = flatActions[activeIndex] ?? flatActions[0];
      if (chosen) triggerAction(chosen);
    }
  };

  const optionIndexMap = new Map<string, number>();
  flatActions.forEach((a, idx) => optionIndexMap.set(a.key, idx));

  const activeClass =
    'bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#121820] dark:text-[#e8edf3]';
  const idleClass =
    'hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] text-[#121820] dark:text-[#e8edf3]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-start justify-center sm:pt-[9vh] sm:p-4 bg-black/45"
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        aria-label="Fechar busca global"
        onClick={onClose}
        className="hidden sm:block fixed inset-0"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Busca global no acervo"
        className="relative z-10 w-full h-[100dvh] sm:h-auto sm:max-h-[78vh] sm:max-w-xl sm:rounded-[8px] border-0 sm:border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Search header */}
        <div className="flex items-center gap-2.5 px-4 h-14 border-b border-[#e3e6ea] dark:border-[#26303d] shrink-0">
          <Search className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar por título, autor, ISBN, série, tag ou código de prateleira"
            placeholder="Título, autor, ISBN, série ou E02-P03..."
            className="flex-1 min-w-0 bg-transparent text-[14px] text-[#121820] dark:text-[#e8edf3] placeholder:text-[#8a94a3] focus:outline-none"
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="h-8 px-2 rounded-[5px] text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Limpar busca
            </button>
          )}
          <button
            type="button"
            aria-label="Fechar busca"
            onClick={onClose}
            className="h-8 w-8 flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results body */}
        <div
          ref={listRef}
          role="listbox"
          aria-label="Sugestões de busca"
          className="flex-1 overflow-y-auto p-3 space-y-4 text-[13px]"
        >
          {!hasQuery && (
            <section aria-label="Buscas recentes da sessão" className="space-y-1">
              <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#6e7887] dark:text-[#8b98a8]">
                Recentes nesta sessão
              </div>
              {recentSearches.length === 0 ? (
                <p className="px-2.5 py-4 text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                  Suas buscas desta sessão aparecerão aqui.
                </p>
              ) : (
                recentSearches.map((entry) => {
                  const idx = optionIndexMap.get(`recent:${entry.id}`) ?? -1;
                  const isSelected = idx === activeIndex;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-option-index={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => triggerAction({ kind: 'recent', key: `recent:${entry.id}`, entry })}
                      className={`w-full px-2.5 py-2.5 rounded-[5px] flex items-center justify-between gap-3 text-left transition-colors focus:outline-none ${
                        isSelected ? activeClass : idleClass
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Clock className="w-3.5 h-3.5 text-[#6e7887] shrink-0" />
                        <span className="font-medium truncate">{entry.label}</span>
                      </span>
                      <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                        {entry.kindLabel}
                      </span>
                    </button>
                  );
                })
              )}
            </section>
          )}

          {nothingFound && (
            <div className="py-10 px-4 text-center space-y-3">
              <p className="text-[14px] font-medium text-[#121820] dark:text-[#e8edf3]">
                Nenhum resultado para “{query.trim()}”.
              </p>
              <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Tente buscar por título, autoria, série, tag, código de prateleira (como E02-P03) ou ISBN com ou sem hífens.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430]"
              >
                Limpar busca
              </button>
            </div>
          )}

          {hasQuery && !nothingFound && (
            <>
              {grouped.books.length > 0 && (
                <section aria-label="Livros" className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#6e7887] dark:text-[#8b98a8]">
                    Livros ({grouped.books.length})
                  </div>
                  {grouped.books.map((book) => {
                    const idx = optionIndexMap.get(book.id) ?? -1;
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={book.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-option-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => onSelectHit(book, query.trim())}
                        className={`w-full px-2.5 py-2 rounded-[5px] flex items-center justify-between gap-3 text-left transition-colors focus:outline-none ${
                          isSelected ? activeClass : idleClass
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <MiniCover
                            title={book.title}
                            tone={book.coverTone}
                            coverUrl={book.coverUrl}
                            hasCover={book.hasCover}
                          />
                          <span className="min-w-0">
                            <span className="block font-medium truncate">
                              {book.title}
                            </span>
                            <span className="block text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                              {book.author}
                            </span>
                          </span>
                        </span>
                        <span className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                          {book.locationCode}
                        </span>
                      </button>
                    );
                  })}
                </section>
              )}

              {grouped.shelves.length > 0 && (
                <section aria-label="Estantes" className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#6e7887] dark:text-[#8b98a8]">
                    Estantes ({grouped.shelves.length})
                  </div>
                  {grouped.shelves.map((shelf) => {
                    const idx = optionIndexMap.get(shelf.id) ?? -1;
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={shelf.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-option-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => onSelectHit(shelf, query.trim())}
                        className={`w-full px-2.5 py-2 rounded-[5px] flex items-center justify-between gap-3 text-left transition-colors focus:outline-none ${
                          isSelected ? activeClass : idleClass
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Layers className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
                          <span className="min-w-0">
                            <span className="block font-medium truncate">{shelf.theme}</span>
                            <span className="block text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                              {shelf.room}
                            </span>
                          </span>
                        </span>
                        <span className="font-mono-num text-[11.5px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] shrink-0">
                          {shelf.code}
                        </span>
                      </button>
                    );
                  })}
                </section>
              )}

              {grouped.authors.length > 0 && (
                <section aria-label="Autores" className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#6e7887] dark:text-[#8b98a8]">
                    Autores ({grouped.authors.length})
                  </div>
                  {grouped.authors.map((author) => {
                    const idx = optionIndexMap.get(author.id) ?? -1;
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={author.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-option-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => onSelectHit(author, query.trim())}
                        className={`w-full px-2.5 py-2 rounded-[5px] flex items-center justify-between gap-3 text-left transition-colors focus:outline-none ${
                          isSelected ? activeClass : idleClass
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <User className="w-4 h-4 text-[#6e7887] shrink-0" />
                          <span className="font-medium truncate">{author.name}</span>
                        </span>
                        <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                          {author.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </section>
              )}

              {grouped.series.length > 0 && (
                <section aria-label="Séries e universos" className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#6e7887] dark:text-[#8b98a8]">
                    Séries e universos ({grouped.series.length})
                  </div>
                  {grouped.series.map((s) => {
                    const idx = optionIndexMap.get(s.id) ?? -1;
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-option-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => onSelectHit(s, query.trim())}
                        className={`w-full px-2.5 py-2 rounded-[5px] flex items-center justify-between gap-3 text-left transition-colors focus:outline-none ${
                          isSelected ? activeClass : idleClass
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <BookMarked className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
                          <span className="font-medium truncate">{s.name}</span>
                        </span>
                        <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                          {s.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </section>
              )}

              {grouped.tags.length > 0 && (
                <section aria-label="Tags e gêneros" className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#6e7887] dark:text-[#8b98a8]">
                    Tags ({grouped.tags.length})
                  </div>
                  {grouped.tags.map((tag) => {
                    const idx = optionIndexMap.get(tag.id) ?? -1;
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-option-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => onSelectHit(tag, query.trim())}
                        className={`w-full px-2.5 py-2 rounded-[5px] flex items-center justify-between gap-3 text-left transition-colors focus:outline-none ${
                          isSelected ? activeClass : idleClass
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Tag className="w-3.5 h-3.5 text-[#6e7887] shrink-0" />
                          <span className="font-medium truncate">{tag.label}</span>
                        </span>
                        <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                          {tag.count} obra(s)
                        </span>
                      </button>
                    );
                  })}
                </section>
              )}

              {/* View all results action */}
              <div className="pt-2 border-t border-[#eef0f3] dark:border-[#232d3a]">
                {(() => {
                  const idx = optionIndexMap.get('action:view_all') ?? -1;
                  const isSelected = idx === activeIndex;
                  return (
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-option-index={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => onViewAllResults(query.trim())}
                      className={`w-full px-2.5 py-2.5 rounded-[5px] flex items-center justify-between gap-2 text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] transition-colors focus:outline-none ${
                        isSelected ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/25' : 'hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]'
                      }`}
                    >
                      <span>Ver todos os resultados para “{query.trim()}”</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  );
                })()}
              </div>
            </>
          )}
        </div>

        {/* Keyboard legend footer */}
        <div className="hidden sm:flex items-center justify-between gap-3 px-4 py-2 border-t border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#11161d] text-[11px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
          <span>↑↓ navegar · Enter abrir · Esc fechar</span>
          <span>Busca global · acervo local</span>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  GitBranch,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  ArcoCategory,
  Author,
  Book,
  Bookcase,
  Continent,
  LibraryFilterPreset,
  READING_STATUS_LABELS,
  READING_STATUS_SINGULAR,
  ReadingStatus,
  Series,
} from '../../types/library';
import {
  formatNumberBR,
  formatPercentBR,
  getAuthorNames,
  getShelfLocationLabel,
  normalizeText,
} from '../../lib/analytics';
import {
  ArcoOverview,
  ConnectionAxis,
  computeBookConnections,
  computeDiscoveryPaths,
} from '../../lib/explore';
import { BookCover } from '../BookCover';

export type ExploreTab = 'conexoes' | 'tags' | 'caminhos' | 'arco';

interface ExploreViewProps {
  books: Book[];
  authorsById: Map<string, Author>;
  seriesList: Series[];
  seriesById: Map<string, Series>;
  bookcases: Bookcase[];
  availableGenres: string[];
  arcoCategories: ArcoCategory[];
  arcoOverview: ArcoOverview;
  initialTab?: ExploreTab;
  initialSeedBookId?: string | null;
  onSelectBook: (book: Book) => void;
  onPatchBook: (bookId: string, partial: Partial<Book>, message?: string) => void;
  onUpsertArcoCategory: (category: ArcoCategory) => void;
  onDeleteArcoCategory: (categoryId: string) => void;
  onLoadDefaultArcoCategories: () => void;
  onNavigateLibrary: (preset: LibraryFilterPreset) => void;
}

const AXIS_OPTIONS: Array<{ id: ConnectionAxis; label: string }> = [
  { id: 'todos', label: 'Todos os eixos' },
  { id: 'serie', label: 'Série' },
  { id: 'autor', label: 'Autoria' },
  { id: 'tematica', label: 'Temática' },
  { id: 'genero', label: 'Gênero' },
  { id: 'origem', label: 'Origem' },
  { id: 'editora', label: 'Editora' },
  { id: 'decada', label: 'Década' },
];

const CONTINENT_OPTIONS: Continent[] = [
  'América do Sul',
  'América Central',
  'América do Norte',
  'Europa',
  'África',
  'Ásia',
  'Oceania',
];

const ARCO_COLORS = [
  { hex: '#1e5641', label: 'Verde mata' },
  { hex: '#2e5a88', label: 'Azul profundo' },
  { hex: '#b47b1e', label: 'Ocre' },
  { hex: '#5e4b8b', label: 'Ameixa' },
  { hex: '#8b2635', label: 'Vinho' },
  { hex: '#235963', label: 'Petróleo' },
  { hex: '#4e5968', label: 'Ardósia' },
];

function parseCommaList(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ExploreView({
  books,
  authorsById,
  seriesList,
  seriesById,
  bookcases,
  availableGenres,
  arcoCategories,
  arcoOverview,
  initialTab = 'conexoes',
  initialSeedBookId = null,
  onSelectBook,
  onPatchBook,
  onUpsertArcoCategory,
  onDeleteArcoCategory,
  onLoadDefaultArcoCategories,
  onNavigateLibrary,
}: ExploreViewProps) {
  const [tab, setTab] = useState<ExploreTab>(initialTab);

  // Tab 1: Connections state
  const [seedBookId, setSeedBookId] = useState<string>(
    initialSeedBookId && books.some((b) => b.id === initialSeedBookId)
      ? initialSeedBookId
      : books[0]?.id ?? ''
  );
  const [seedSearch, setSeedSearch] = useState('');
  const [axis, setAxis] = useState<ConnectionAxis>('todos');

  // Tag Map state
  const [tagSearch, setTagSearch] = useState('');
  const [selectedTagKey, setSelectedTagKey] = useState<string | null>(null);

  // Tab 2: Discovery paths filters
  const [pathStatus, setPathStatus] = useState<ReadingStatus | 'todos'>('todos');
  const [pathGenre, setPathGenre] = useState('');
  const [pathContinent, setPathContinent] = useState<Continent | ''>('');
  const [pathBookcaseId, setPathBookcaseId] = useState('');
  const [expandedPaths, setExpandedPaths] = useState<Record<string, boolean>>({});

  // Tab 3: ARCO management state
  const [expandedArcoId, setExpandedArcoId] = useState<string | null>(
    arcoCategories[0]?.id ?? null
  );
  const [editingArcoId, setEditingArcoId] = useState<string | null>(null);
  const [showArcoForm, setShowArcoForm] = useState(false);
  const [confirmDeleteArcoId, setConfirmDeleteArcoId] = useState<string | null>(null);
  const [arcoCode, setArcoCode] = useState('');
  const [arcoName, setArcoName] = useState('');
  const [arcoDescription, setArcoDescription] = useState('');
  const [arcoColor, setArcoColor] = useState(ARCO_COLORS[0].hex);
  const [arcoGenres, setArcoGenres] = useState('');
  const [arcoThemes, setArcoThemes] = useState('');
  const [arcoContinents, setArcoContinents] = useState<Continent[]>([]);
  const [arcoLanguages, setArcoLanguages] = useState('');
  const [arcoError, setArcoError] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialSeedBookId && books.some((b) => b.id === initialSeedBookId)) {
      setSeedBookId(initialSeedBookId);
    }
  }, [books, initialSeedBookId]);

  useEffect(() => {
    if (!seedBookId && books.length > 0) {
      setSeedBookId(books[0].id);
    } else if (seedBookId && !books.some((b) => b.id === seedBookId)) {
      setSeedBookId(books[0]?.id ?? '');
    }
  }, [books, seedBookId]);

  const sortedBooks = useMemo(
    () => [...books].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')),
    [books]
  );

  const seedOptions = useMemo(() => {
    const q = normalizeText(seedSearch);
    if (!q) return sortedBooks;
    return sortedBooks.filter((b) => {
      const hay = normalizeText(
        `${b.title} ${getAuthorNames(b, authorsById)} ${b.genre} ${b.themes.join(' ')} ${b.publisher}`
      );
      return hay.includes(q);
    });
  }, [authorsById, seedSearch, sortedBooks]);

  const seedBook = useMemo(
    () => books.find((b) => b.id === seedBookId) ?? null,
    [books, seedBookId]
  );

  const connections = useMemo(() => {
    if (!seedBook) return [];
    return computeBookConnections(seedBook, books, authorsById, seriesById, axis, 24);
  }, [authorsById, axis, books, seedBook, seriesById]);

  const tagMap = useMemo(() => {
    const nodes = new Map<
      string,
      {
        key: string;
        label: string;
        kind: 'tema' | 'genero';
        books: Book[];
        related: Map<string, { key: string; label: string; count: number }>;
      }
    >();

    for (const book of books) {
      const bookTags: Array<{ key: string; label: string; kind: 'tema' | 'genero' }> = [];
      const seenForBook = new Set<string>();

      for (const theme of book.themes) {
        const clean = theme.trim();
        if (!clean) continue;
        const key = normalizeText(clean);
        if (!key || seenForBook.has(key)) continue;
        seenForBook.add(key);
        bookTags.push({ key, label: clean, kind: 'tema' });
      }
      if (book.genre.trim()) {
        const clean = book.genre.trim();
        const key = normalizeText(clean);
        if (key && !seenForBook.has(key)) {
          seenForBook.add(key);
          bookTags.push({ key, label: clean, kind: 'genero' });
        }
      }
      if (book.subgenre?.trim()) {
        const clean = book.subgenre.trim();
        const key = normalizeText(clean);
        if (key && !seenForBook.has(key)) {
          seenForBook.add(key);
          bookTags.push({ key, label: clean, kind: 'tema' });
        }
      }

      for (const entry of bookTags) {
        let node = nodes.get(entry.key);
        if (!node) {
          node = {
            key: entry.key,
            label: entry.label,
            kind: entry.kind,
            books: [],
            related: new Map(),
          };
          nodes.set(entry.key, node);
        }
        node.books.push(book);
      }

      for (let i = 0; i < bookTags.length; i += 1) {
        for (let j = 0; j < bookTags.length; j += 1) {
          if (i === j) continue;
          const a = nodes.get(bookTags[i].key);
          const b = bookTags[j];
          if (!a) continue;
          const prev = a.related.get(b.key);
          if (prev) {
            prev.count += 1;
          } else {
            a.related.set(b.key, { key: b.key, label: b.label, count: 1 });
          }
        }
      }
    }

    return Array.from(nodes.values())
      .map((n) => ({
        key: n.key,
        label: n.label,
        kind: n.kind,
        books: n.books,
        count: n.books.length,
        related: Array.from(n.related.values()).sort(
          (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'pt-BR')
        ),
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'pt-BR'));
  }, [books]);

  const filteredTags = useMemo(() => {
    const q = normalizeText(tagSearch);
    if (!q) return tagMap;
    return tagMap.filter((t) => normalizeText(t.label).includes(q));
  }, [tagMap, tagSearch]);

  const activeTagNode = useMemo(() => {
    if (selectedTagKey) {
      const exact = tagMap.find((t) => t.key === selectedTagKey);
      if (exact) return exact;
    }
    return filteredTags[0] ?? tagMap[0] ?? null;
  }, [filteredTags, selectedTagKey, tagMap]);

  const discoveryPaths = useMemo(
    () =>
      computeDiscoveryPaths(books, authorsById, seriesList, {
        status: pathStatus,
        genre: pathGenre,
        continent: pathContinent,
        bookcaseId: pathBookcaseId,
      }),
    [authorsById, books, pathBookcaseId, pathContinent, pathGenre, pathStatus, seriesList]
  );

  const hasPathFilters = Boolean(
    pathStatus !== 'todos' || pathGenre || pathContinent || pathBookcaseId
  );

  const openNewArcoForm = () => {
    setEditingArcoId(null);
    setArcoCode('');
    setArcoName('');
    setArcoDescription('');
    setArcoColor(ARCO_COLORS[arcoCategories.length % ARCO_COLORS.length].hex);
    setArcoGenres('');
    setArcoThemes('');
    setArcoContinents([]);
    setArcoLanguages('');
    setArcoError('');
    setShowArcoForm(true);
  };

  const openEditArcoForm = (category: ArcoCategory) => {
    setEditingArcoId(category.id);
    setArcoCode(category.code);
    setArcoName(category.name);
    setArcoDescription(category.description);
    setArcoColor(category.color);
    setArcoGenres(category.matchGenres.join(', '));
    setArcoThemes(category.matchThemes.join(', '));
    setArcoContinents(category.matchContinents);
    setArcoLanguages(category.matchLanguages.join(', '));
    setArcoError('');
    setShowArcoForm(true);
  };

  const handleToggleArcoContinent = (continent: Continent) => {
    setArcoContinents((prev) =>
      prev.includes(continent) ? prev.filter((c) => c !== continent) : [...prev, continent]
    );
  };

  const handleSaveArco = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = arcoCode.trim().toUpperCase();
    const cleanName = arcoName.trim();
    if (!cleanCode) {
      setArcoError('Informe um código curto para a categoria (ex.: A5).');
      return;
    }
    if (!cleanName) {
      setArcoError('Informe o nome da categoria ARCO.');
      return;
    }
    const duplicate = arcoCategories.some(
      (c) => c.code.toUpperCase() === cleanCode && c.id !== editingArcoId
    );
    if (duplicate) {
      setArcoError(`Já existe uma categoria ARCO com o código ${cleanCode}.`);
      return;
    }

    const id = editingArcoId ?? `arco-${Date.now()}`;
    onUpsertArcoCategory({
      id,
      code: cleanCode,
      name: cleanName,
      description: arcoDescription.trim(),
      color: arcoColor,
      matchGenres: parseCommaList(arcoGenres),
      matchThemes: parseCommaList(arcoThemes),
      matchContinents: arcoContinents,
      matchLanguages: parseCommaList(arcoLanguages),
    });
    setShowArcoForm(false);
    setEditingArcoId(null);
    setExpandedArcoId(id);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div>
          <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
            Explorar
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
            {formatNumberBR(books.length)} exemplares · {arcoCategories.length} categoria(s) ARCO ·{' '}
            {formatPercentBR(arcoOverview.coveragePct)} do acervo classificado no ARCO.
          </p>
        </div>

        {/* Segmented tabs */}
        <div
          role="tablist"
          aria-label="Modos de exploração"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f1f3f5] dark:bg-[#1c2430] self-start sm:self-auto"
        >
          {(
            [
              { id: 'conexoes', label: 'Conexões', icon: GitBranch },
              { id: 'tags', label: 'Mapa de tags', icon: Tag },
              { id: 'caminhos', label: 'Caminhos', icon: Compass },
              { id: 'arco', label: 'Sistema ARCO', icon: Layers },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`h-8 px-3 rounded-[4px] inline-flex items-center gap-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-sm'
                    : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty collection fallback */}
      {books.length === 0 ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-12 text-center">
          <p className="font-display text-[20px] text-[#121820] dark:text-[#e8edf3]">
            Acervo vazio
          </p>
          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] mt-1">
            Cadastre livros para mapear conexões literárias, explorar o mapa de tags e testar categorias do ARCO.
          </p>
        </div>
      ) : null}

      {/* TAB: MAPA DE TAGS */}
      {books.length > 0 && tab === 'tags' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-7 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Mapa de tags e gêneros ({tagMap.length})
                </h3>
                <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                  Derivado automaticamente dos temas, gêneros e subgêneros dos livros cadastrados.
                </p>
              </div>
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-[#6e7887] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={tagSearch}
                  onChange={(e) => setTagSearch(e.target.value)}
                  placeholder="Filtrar tags..."
                  aria-label="Filtrar tags"
                  className="w-full h-9 pl-8 pr-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/30"
                />
              </div>
            </div>

            {filteredTags.length === 0 ? (
              <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] py-8 text-center">
                {tagMap.length === 0
                  ? 'Nenhuma tag ou gênero cadastrado ainda. Edite seus livros para adicionar temas e gêneros.'
                  : 'Nenhuma tag corresponde ao filtro digitado.'}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {filteredTags.map((node) => {
                  const active = activeTagNode?.key === node.key;
                  return (
                    <button
                      key={node.key}
                      type="button"
                      onClick={() => setSelectedTagKey(node.key)}
                      className={`px-3 py-1.5 rounded-[5px] border text-[12.5px] inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'border-[#1e5641] bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] font-semibold'
                          : 'border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] hover:border-[#1e5641]/60'
                      }`}
                    >
                      <span>{node.label}</span>
                      <span className="font-mono-num text-[11px] opacity-75">({node.count})</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
            {activeTagNode ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.06em] text-[#6e7887] dark:text-[#8b98a8]">
                      {activeTagNode.kind === 'genero' ? 'Gênero' : 'Tag temática'}
                    </div>
                    <h3 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                      {activeTagNode.label}
                    </h3>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                      {activeTagNode.count} livro(s) conectado(s)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateLibrary(
                        activeTagNode.kind === 'genero'
                          ? { genre: activeTagNode.label }
                          : { query: activeTagNode.label }
                      )
                    }
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap"
                  >
                    Ver na biblioteca
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {activeTagNode.related.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                      Tags conectadas (coocorrência)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeTagNode.related.slice(0, 10).map((rel) => (
                        <button
                          key={rel.key}
                          type="button"
                          onClick={() => setSelectedTagKey(rel.key)}
                          className="px-2.5 py-1 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:border-[#1e5641]/50"
                        >
                          {rel.label}{' '}
                          <span className="font-mono-num text-[11px] opacity-75">· {rel.count}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                  {activeTagNode.books.map((book) => (
                    <li key={book.id} className="py-2.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="flex items-center gap-3 text-left min-w-0 group"
                      >
                        <BookCover
                          book={book}
                          authorName={getAuthorNames(book, authorsById)}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6] truncate">
                            {book.title}
                          </div>
                          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                            {getAuthorNames(book, authorsById)} · {getShelfLocationLabel(book, bookcases)}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSeedBookId(book.id);
                          setTab('conexoes');
                        }}
                        className="text-[11.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                      >
                        Conexões
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] py-8 text-center">
                Selecione uma tag ao lado para ver conexões e livros relacionados.
              </p>
            )}
          </section>
        </div>
      )}

      {/* TAB 1: CONEXÕES LITERÁRIAS */}
      {books.length > 0 && tab === 'conexoes' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Seed picker */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
              <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Livro de partida
              </div>

              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#6e7887] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={seedSearch}
                    onChange={(e) => setSeedSearch(e.target.value)}
                    placeholder="Filtrar lista por título, autor ou tema..."
                    aria-label="Filtrar livro de partida"
                    className="w-full h-9 pl-8 pr-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/30"
                  />
                </div>
                <select
                  aria-label="Selecionar livro de partida"
                  value={seedBookId}
                  onChange={(e) => setSeedBookId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px]"
                >
                  {seedOptions.length === 0 ? (
                    <option value="">Nenhum livro corresponde ao filtro</option>
                  ) : (
                    seedOptions.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} — {getAuthorNames(b, authorsById)}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {seedBook && (
                <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] flex gap-4">
                  <BookCover
                    book={seedBook}
                    authorName={getAuthorNames(seedBook, authorsById)}
                    size="md"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectBook(seedBook)}
                      className="font-display text-[19px] font-semibold leading-snug text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] text-left"
                    >
                      {seedBook.title}
                    </button>
                    <div className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
                      {getAuthorNames(seedBook, authorsById)}
                    </div>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                      {seedBook.genre || 'Sem gênero'}
                      {seedBook.publicationYear ? ` · ${seedBook.publicationYear}` : ''}
                      {` · ${seedBook.originalLanguage}`}
                    </div>
                    {seedBook.themes.length > 0 && (
                      <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                        {seedBook.themes.join(' · ')}
                      </div>
                    )}
                    <div className="pt-2 flex flex-wrap gap-3 text-[12px]">
                      <span className="font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                        {getShelfLocationLabel(seedBook, bookcases)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectBook(seedBook)}
                        className="font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                      >
                        Abrir ficha
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Connections list */}
            <div className="lg:col-span-7 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#eef0f3] dark:border-[#222b36]">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    Obras conectadas
                  </h3>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                    {connections.length} conexão(ões) identificada(s) no acervo local.
                  </p>
                </div>
              </div>

              {/* Axis filter controls */}
              <div className="flex flex-wrap gap-1.5 py-3 border-b border-[#eef0f3] dark:border-[#222b36]">
                {AXIS_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAxis(opt.id)}
                    className={`h-7 px-2.5 rounded-[4px] text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      axis === opt.id
                        ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/30 text-[#1e5641] dark:text-[#6fd1a6]'
                        : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {connections.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
                    Nenhuma conexão encontrada neste eixo
                  </p>
                  <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                    Experimente selecionar outro eixo ou escolher um livro com mais temáticas cadastradas.
                  </p>
                  {axis !== 'todos' && (
                    <button
                      type="button"
                      onClick={() => setAxis('todos')}
                      className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                    >
                      Mostrar todos os eixos
                    </button>
                  )}
                </div>
              ) : (
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] max-h-[540px] overflow-y-auto">
                  {connections.map(({ book, score, reasons }) => {
                    const authorName = getAuthorNames(book, authorsById);
                    return (
                      <li
                        key={book.id}
                        className="py-3.5 flex items-start justify-between gap-4"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectBook(book)}
                          className="flex items-start gap-3 text-left min-w-0 group"
                        >
                          <BookCover book={book} authorName={authorName} size="xs" />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6] truncate">
                              {book.title}
                            </div>
                            <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] truncate">
                              {authorName} · {READING_STATUS_SINGULAR[book.status]} ·{' '}
                              <span className="font-mono-num">
                                {getShelfLocationLabel(book, bookcases)}
                              </span>
                            </div>
                            <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mt-1">
                              {reasons.map((r) => r.label).join(' · ')}
                            </div>
                          </div>
                        </button>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="font-mono-num text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                            Afinidade {score.toFixed(1)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSeedBookId(book.id)}
                            className="text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline whitespace-nowrap"
                          >
                            Usar como base
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CAMINHOS DE LEITURA */}
      {books.length > 0 && tab === 'caminhos' && (
        <div className="space-y-6">
          {/* Filters */}
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-4 flex flex-wrap items-center gap-3">
            <select
              aria-label="Filtrar caminhos por status"
              value={pathStatus}
              onChange={(e) => setPathStatus(e.target.value as ReadingStatus | 'todos')}
              className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px]"
            >
              <option value="todos">Todos os status</option>
              {(Object.keys(READING_STATUS_LABELS) as ReadingStatus[]).map((s) => (
                <option key={s} value={s}>
                  {READING_STATUS_LABELS[s]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar caminhos por gênero"
              value={pathGenre}
              onChange={(e) => setPathGenre(e.target.value)}
              className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px]"
            >
              <option value="">Todos os gêneros</option>
              {availableGenres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar caminhos por continente"
              value={pathContinent}
              onChange={(e) => setPathContinent(e.target.value as Continent | '')}
              className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px]"
            >
              <option value="">Todos os continentes</option>
              {CONTINENT_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar caminhos por estante"
              value={pathBookcaseId}
              onChange={(e) => setPathBookcaseId(e.target.value)}
              className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[13px]"
            >
              <option value="">Todas as estantes</option>
              {bookcases.map((bc) => (
                <option key={bc.id} value={bc.id}>
                  {bc.code} — {bc.name}
                </option>
              ))}
            </select>

            {hasPathFilters && (
              <button
                type="button"
                onClick={() => {
                  setPathStatus('todos');
                  setPathGenre('');
                  setPathContinent('');
                  setPathBookcaseId('');
                }}
                className="inline-flex items-center gap-1 text-[12.5px] text-[#8b2635] dark:text-[#f08b97] hover:underline ml-auto"
              >
                <X className="w-3.5 h-3.5" />
                Limpar filtros
              </button>
            )}
          </div>

          {/* 5 Paths */}
          <div className="space-y-5">
            {discoveryPaths.map((path) => {
              const isExpanded = Boolean(expandedPaths[path.id]);
              const visibleBooks = isExpanded ? path.books : path.books.slice(0, 6);
              return (
                <section
                  key={path.id}
                  className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
                    <div>
                      <h3 className="text-[15.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                        {path.title}{' '}
                        <span className="font-mono-num text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] ml-1.5">
                          ({path.books.length})
                        </span>
                      </h3>
                      <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                        {path.description}
                      </p>
                    </div>
                    {path.books.length > 6 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPaths((prev) => ({
                            ...prev,
                            [path.id]: !prev[path.id],
                          }))
                        }
                        className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                      >
                        {isExpanded ? 'Mostrar menos' : `Ver todos (${path.books.length})`}
                      </button>
                    )}
                  </div>

                  {path.books.length === 0 ? (
                    <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] py-2">
                      Nenhum livro corresponde a este caminho com os filtros atuais.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {visibleBooks.map((book) => {
                        const authorName = getAuthorNames(book, authorsById);
                        return (
                          <div
                            key={book.id}
                            className="flex items-start gap-3 p-2.5 rounded-[5px] hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors"
                          >
                            <BookCover book={book} authorName={authorName} size="xs" />
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={() => onSelectBook(book)}
                                className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] truncate block w-full text-left"
                              >
                                {book.title}
                              </button>
                              <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] truncate">
                                {authorName}
                              </div>
                              <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums mt-0.5">
                                {book.publicationYear ? `${book.publicationYear} · ` : ''}
                                {READING_STATUS_SINGULAR[book.status]} ·{' '}
                                <span className="font-mono-num">
                                  {getShelfLocationLabel(book, bookcases)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SISTEMA ARCO */}
      {books.length > 0 && tab === 'arco' && (
        <div className="space-y-6">
          {/* ARCO KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#e3e6ea] dark:bg-[#26303d] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
            <div className="p-4 bg-white dark:bg-[#151b23]">
              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Categorias ativas
              </div>
              <div className="font-mono-num text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
                {arcoCategories.length}
              </div>
            </div>
            <div className="p-4 bg-white dark:bg-[#151b23]">
              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Livros classificados
              </div>
              <div className="font-mono-num text-[24px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] mt-0.5">
                {formatNumberBR(arcoOverview.classifiedCount)}{' '}
                <span className="text-[13px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                  ({formatPercentBR(arcoOverview.coveragePct)})
                </span>
              </div>
            </div>
            <div className="p-4 bg-white dark:bg-[#151b23]">
              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Atribuições manuais
              </div>
              <div className="font-mono-num text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
                {formatNumberBR(arcoOverview.manualCount)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateLibrary({ arcoCode: '__unclassified__' })}
              className="p-4 bg-white dark:bg-[#151b23] text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors"
            >
              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Sem classificação ARCO
              </div>
              <div className="font-mono-num text-[24px] font-semibold text-[#b47b1e] dark:text-[#e0a749] mt-0.5">
                {formatNumberBR(arcoOverview.unclassifiedBooks.length)}
              </div>
            </button>
          </div>

          {/* Actions toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Categorias experimentais do sistema ARCO
              </h3>
              <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Combine regras automáticas (gênero, tema, continente, idioma) com atribuições manuais por exemplar.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLoadDefaultArcoCategories}
                className="h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar modelos
              </button>
              <button
                type="button"
                onClick={openNewArcoForm}
                className="h-9 px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] text-white text-[12.5px] font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Nova categoria
              </button>
            </div>
          </div>

          {/* Create / Edit form */}
          {showArcoForm && (
            <form
              onSubmit={handleSaveArco}
              className="border border-[#1e5641]/40 dark:border-[#3b9c76]/40 bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4 text-[13px]"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-[14.5px] text-[#121820] dark:text-[#e8edf3]">
                  {editingArcoId ? 'Editar categoria ARCO' : 'Nova categoria ARCO'}
                </h4>
                <button
                  type="button"
                  aria-label="Fechar formulário ARCO"
                  onClick={() => setShowArcoForm(false)}
                  className="p-1 rounded hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {arcoError && (
                <div className="p-2.5 rounded-[4px] border border-[#8b2635]/40 bg-[#8b2635]/10 text-[#8b2635] dark:text-[#f08b97] text-[12.5px]">
                  {arcoError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                <div>
                  <label
                    htmlFor="arco-code-input"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Código *
                  </label>
                  <input
                    id="arco-code-input"
                    type="text"
                    value={arcoCode}
                    onChange={(e) => setArcoCode(e.target.value)}
                    placeholder="Ex.: A5"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] font-mono-num uppercase"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="arco-name-input"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Nome *
                  </label>
                  <input
                    id="arco-name-input"
                    type="text"
                    value={arcoName}
                    onChange={(e) => setArcoName(e.target.value)}
                    placeholder="Ex.: Cartografias Urbanas"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <span className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Cor de referência
                  </span>
                  <div className="flex items-center gap-1.5 h-9">
                    {ARCO_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        aria-label={c.label}
                        onClick={() => setArcoColor(c.hex)}
                        className={`w-6 h-6 rounded-[3px] border ${
                          arcoColor === c.hex
                            ? 'ring-2 ring-offset-1 ring-[#1e5641]'
                            : 'border-black/15'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-4">
                  <label
                    htmlFor="arco-desc-input"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Descrição
                  </label>
                  <input
                    id="arco-desc-input"
                    type="text"
                    value={arcoDescription}
                    onChange={(e) => setArcoDescription(e.target.value)}
                    placeholder="Critério editorial ou conceitual desta categoria"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="arco-genres-input"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Gêneros correspondentes (vírgula)
                  </label>
                  <input
                    id="arco-genres-input"
                    type="text"
                    value={arcoGenres}
                    onChange={(e) => setArcoGenres(e.target.value)}
                    placeholder="Romance, Contos"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="arco-themes-input"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Temáticas correspondentes (vírgula)
                  </label>
                  <input
                    id="arco-themes-input"
                    type="text"
                    value={arcoThemes}
                    onChange={(e) => setArcoThemes(e.target.value)}
                    placeholder="Memória, Cidade, Identidade"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="arco-langs-input"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Idiomas originais (vírgula)
                  </label>
                  <input
                    id="arco-langs-input"
                    type="text"
                    value={arcoLanguages}
                    onChange={(e) => setArcoLanguages(e.target.value)}
                    placeholder="Português, Japonês"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1.5">
                    Continentes
                  </span>
                  <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[12px]">
                    {CONTINENT_OPTIONS.map((cont) => (
                      <label key={cont} className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={arcoContinents.includes(cont)}
                          onChange={() => handleToggleArcoContinent(cont)}
                          className="accent-[#1e5641]"
                        />
                        {cont}
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#eef0f3] dark:border-[#222b36]">
                <button
                  type="button"
                  onClick={() => setShowArcoForm(false)}
                  className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] text-white font-medium"
                >
                  Salvar categoria
                </button>
              </div>
            </form>
          )}

          {/* Category list */}
          {arcoOverview.results.length === 0 ? (
            <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 text-center space-y-3">
              <p className="text-[14px] text-[#4e5968] dark:text-[#a7b1bf]">
                Nenhuma categoria ARCO cadastrada.
              </p>
              <button
                type="button"
                onClick={onLoadDefaultArcoCategories}
                className="h-9 px-4 rounded-[5px] bg-[#1e5641] text-white text-[13px] font-medium"
              >
                Carregar modelos experimentais
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {arcoOverview.results.map(({ category, manualBooks, ruleBooks, allBooks }) => {
                const isExpanded = expandedArcoId === category.id;
                const rulesSummary = [
                  category.matchGenres.length ? `Gêneros: ${category.matchGenres.join(', ')}` : '',
                  category.matchThemes.length ? `Temas: ${category.matchThemes.join(', ')}` : '',
                  category.matchContinents.length
                    ? `Continentes: ${category.matchContinents.join(', ')}`
                    : '',
                  category.matchLanguages.length
                    ? `Idiomas: ${category.matchLanguages.join(', ')}`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <div
                    key={category.id}
                    className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden"
                  >
                    <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                            style={{ backgroundColor: category.color }}
                            aria-hidden="true"
                          />
                          <span className="font-mono-num text-[12.5px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
                            {category.code}
                          </span>
                          <h4 className="text-[15.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                            {category.name}
                          </h4>
                        </div>
                        {category.description && (
                          <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] max-w-3xl">
                            {category.description}
                          </p>
                        )}
                        <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                          {allBooks.length} obra(s) · {manualBooks.length} manual(is) ·{' '}
                          {ruleBooks.length} por regra
                          {rulesSummary ? ` · ${rulesSummary}` : ''}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onNavigateLibrary({ arcoCode: category.code })}
                          className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium inline-flex items-center gap-1 hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
                        >
                          Ver na biblioteca
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Editar categoria ${category.code}`}
                          onClick={() => openEditArcoForm(category)}
                          className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] inline-flex items-center gap-1 hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar
                        </button>
                        {confirmDeleteArcoId === category.id ? (
                          <div className="inline-flex items-center gap-1.5 text-[12px]">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteArcoCategory(category.id);
                                setConfirmDeleteArcoId(null);
                              }}
                              className="h-8 px-2.5 rounded-[4px] bg-[#8b2635] text-white font-medium"
                            >
                              Excluir
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteArcoId(null)}
                              className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441]"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Excluir categoria ${category.code}`}
                            onClick={() => setConfirmDeleteArcoId(category.id)}
                            className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#8b2635] dark:text-[#f08b97] text-[12px] inline-flex items-center hover:bg-[#8b2635]/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-label={
                            isExpanded
                              ? `Recolher livros de ${category.code}`
                              : `Expandir livros de ${category.code}`
                          }
                          onClick={() =>
                            setExpandedArcoId(isExpanded ? null : category.id)
                          }
                          className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-5 pb-5 pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-3">
                        {allBooks.length === 0 ? (
                          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                            Nenhum livro corresponde ainda a {category.code}. Ajuste as regras ou atribua exemplares manualmente.
                          </p>
                        ) : (
                          <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                            {allBooks.slice(0, 15).map((book) => {
                              const isManual = book.arcoCode === category.code;
                              return (
                                <li
                                  key={book.id}
                                  className="py-2 flex items-center justify-between gap-3 text-[13px]"
                                >
                                  <button
                                    type="button"
                                    onClick={() => onSelectBook(book)}
                                    className="text-left min-w-0 hover:text-[#1e5641] dark:hover:text-[#6fd1a6]"
                                  >
                                    <span className="font-medium text-[#121820] dark:text-[#e8edf3]">
                                      {book.title}
                                    </span>{' '}
                                    <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                                      · {getAuthorNames(book, authorsById)} ·{' '}
                                      {isManual ? 'Atribuição manual' : 'Regra automática'}
                                    </span>
                                  </button>
                                  {isManual ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onPatchBook(
                                          book.id,
                                          { arcoCode: null },
                                          `Atribuição manual ${category.code} removida.`
                                        )
                                      }
                                      className="text-[11.5px] text-[#8b2635] dark:text-[#f08b97] hover:underline shrink-0"
                                    >
                                      Remover manual
                                    </button>
                                  ) : (
                                    <span className="font-mono-num text-[11.5px] text-[#6e7887] shrink-0">
                                      {getShelfLocationLabel(book, bookcases)}
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Unclassified books manual quick assignment */}
          {arcoOverview.unclassifiedBooks.length > 0 && arcoCategories.length > 0 && (
            <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-3">
              <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
                <div>
                  <h4 className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    Sem classificação ARCO ({arcoOverview.unclassifiedBooks.length})
                  </h4>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                    Atribua um código diretamente para testar o enquadramento manual.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateLibrary({ arcoCode: '__unclassified__' })}
                  className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                >
                  Ver todos na biblioteca
                </button>
              </div>
              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {arcoOverview.unclassifiedBooks.slice(0, 12).map((book) => (
                  <li
                    key={book.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="text-left min-w-0"
                    >
                      <div className="font-medium text-[#121820] dark:text-[#e8edf3] truncate hover:text-[#1e5641] dark:hover:text-[#6fd1a6]">
                        {book.title}
                      </div>
                      <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                        {getAuthorNames(book, authorsById)} · {book.genre || 'Sem gênero'}
                      </div>
                    </button>
                    <select
                      aria-label={`Atribuir ARCO para ${book.title}`}
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          onPatchBook(
                            book.id,
                            { arcoCode: e.target.value },
                            `Livro atribuído à categoria ARCO ${e.target.value}.`
                          );
                        }
                      }}
                      className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12px] shrink-0"
                    >
                      <option value="">Atribuir ARCO...</option>
                      {arcoCategories.map((c) => (
                        <option key={c.id} value={c.code}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

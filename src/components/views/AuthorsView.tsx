import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, X } from 'lucide-react';
import {
  Author,
  AuthorGender,
  Book,
  Continent,
  ETHNIC_LABELS,
  EthnicIdentity,
  GENDER_LABELS,
  LibraryFilterPreset,
  ViewId,
} from '../../types/library';
import { isAuthorIncomplete, normalizeText } from '../../lib/analytics';

interface AuthorsViewProps {
  authors: Author[];
  books: Book[];
  onSaveAuthor: (author: Author) => void;
  onNavigate: (view: ViewId, preset?: LibraryFilterPreset) => void;
}

const CONTINENTS: Continent[] = [
  'América do Sul',
  'América Central',
  'América do Norte',
  'Europa',
  'África',
  'Ásia',
  'Oceania',
  'Desconhecido',
];

function splitCommaList(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

interface AuthorDraft {
  id: string;
  name: string;
  fullName: string;
  pseudonymsText: string;
  photoUrl: string;
  bio: string;
  birthDate: string;
  deathDate: string;
  nationalitiesText: string;
  birthCountry: string;
  writingLanguagesText: string;
  continent: Continent;
  genderIdentities: AuthorGender[];
  ethnicIdentities: EthnicIdentity[];
  sourcesText: string;
  viaf: string;
  wikidata: string;
  orcid: string;
  openLibrary: string;
  isni: string;
  notes: string;
}

function toDraft(author: Author): AuthorDraft {
  return {
    id: author.id,
    name: author.name,
    fullName: author.fullName ?? author.name,
    pseudonymsText: (author.pseudonyms ?? []).join(', '),
    photoUrl: author.photoUrl ?? '',
    bio: author.bio ?? '',
    birthDate: author.birthDate ?? '',
    deathDate: author.deathDate ?? '',
    nationalitiesText:
      author.nationalities && author.nationalities.length > 0
        ? author.nationalities.join(', ')
        : author.nationality !== 'Desconhecido'
        ? author.nationality
        : '',
    birthCountry: author.birthCountry ?? '',
    writingLanguagesText:
      author.writingLanguages && author.writingLanguages.length > 0
        ? author.writingLanguages.join(', ')
        : author.originalLanguage !== 'Desconhecido'
        ? author.originalLanguage
        : '',
    continent: author.continent,
    genderIdentities:
      author.genderIdentities && author.genderIdentities.length > 0
        ? author.genderIdentities
        : author.gender !== 'desconhecido'
        ? [author.gender]
        : [],
    ethnicIdentities:
      author.ethnicIdentities && author.ethnicIdentities.length > 0
        ? author.ethnicIdentities
        : author.ethnicIdentity !== 'desconhecido'
        ? [author.ethnicIdentity]
        : [],
    sourcesText: (author.informationSources ?? []).join(', '),
    viaf: author.externalIds?.viaf ?? '',
    wikidata: author.externalIds?.wikidata ?? '',
    orcid: author.externalIds?.orcid ?? '',
    openLibrary: author.externalIds?.openLibrary ?? '',
    isni: author.externalIds?.isni ?? '',
    notes: author.notes ?? '',
  };
}

function createEmptyDraft(): AuthorDraft {
  return {
    id: `aut-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    fullName: '',
    pseudonymsText: '',
    photoUrl: '',
    bio: '',
    birthDate: '',
    deathDate: '',
    nationalitiesText: '',
    birthCountry: '',
    writingLanguagesText: '',
    continent: 'Desconhecido',
    genderIdentities: [],
    ethnicIdentities: [],
    sourcesText: '',
    viaf: '',
    wikidata: '',
    orcid: '',
    openLibrary: '',
    isni: '',
    notes: '',
  };
}

export function AuthorsView({ authors, books, onSaveAuthor, onNavigate }: AuthorsViewProps) {
  const [query, setQuery] = useState('');
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);
  const [draft, setDraft] = useState<AuthorDraft | null>(null);
  const [isNew, setIsNew] = useState(false);

  const statsByAuthor = useMemo(() => {
    const map = new Map<string, { owned: number; read: number }>();
    for (const b of books) {
      for (const aid of b.authorIds) {
        const cur = map.get(aid) ?? { owned: 0, read: 0 };
        cur.owned += 1;
        if (b.status === 'lido' || b.status === 'relendo') cur.read += 1;
        map.set(aid, cur);
      }
    }
    return map;
  }, [books]);

  const filtered = useMemo(() => {
    return authors
      .filter((a) => {
        if (onlyIncomplete && !isAuthorIncomplete(a)) return false;
        if (query.trim()) {
          const hay = normalizeText(
            `${a.name} ${a.fullName ?? ''} ${(a.pseudonyms ?? []).join(' ')} ${(a.nationalities ?? []).join(' ')} ${a.nationality} ${a.continent} ${a.originalLanguage}`
          );
          if (!hay.includes(normalizeText(query))) return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [authors, onlyIncomplete, query]);

  const incompleteCount = authors.filter(isAuthorIncomplete).length;

  const toggleGender = (val: AuthorGender) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const exists = prev.genderIdentities.includes(val);
      return {
        ...prev,
        genderIdentities: exists
          ? prev.genderIdentities.filter((g) => g !== val)
          : [...prev.genderIdentities, val],
      };
    });
  };

  const toggleEthnic = (val: EthnicIdentity) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const exists = prev.ethnicIdentities.includes(val);
      return {
        ...prev,
        ethnicIdentities: exists
          ? prev.ethnicIdentities.filter((e) => e !== val)
          : [...prev.ethnicIdentities, val],
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !draft.name.trim()) return;
    const nationalities = splitCommaList(draft.nationalitiesText);
    const writingLanguages = splitCommaList(draft.writingLanguagesText);
    const externalIds = {
      viaf: draft.viaf.trim() || undefined,
      wikidata: draft.wikidata.trim() || undefined,
      orcid: draft.orcid.trim() || undefined,
      openLibrary: draft.openLibrary.trim() || undefined,
      isni: draft.isni.trim() || undefined,
    };
    const hasAnyExternal = Object.values(externalIds).some(Boolean);

    const author: Author = {
      id: draft.id,
      name: draft.name.trim(),
      fullName: draft.fullName.trim() || draft.name.trim(),
      pseudonyms: splitCommaList(draft.pseudonymsText),
      photoUrl: draft.photoUrl.trim() || null,
      bio: draft.bio.trim() || undefined,
      birthDate: draft.birthDate.trim() || undefined,
      deathDate: draft.deathDate.trim() || undefined,
      nationalities,
      birthCountry: draft.birthCountry.trim() || undefined,
      writingLanguages,
      continent: draft.continent,
      genderIdentities: draft.genderIdentities,
      ethnicIdentities: draft.ethnicIdentities,
      gender: draft.genderIdentities[0] ?? 'desconhecido',
      ethnicIdentity: draft.ethnicIdentities[0] ?? 'desconhecido',
      nationality: nationalities[0] ?? 'Desconhecido',
      originalLanguage: writingLanguages[0] ?? 'Desconhecido',
      informationSources: splitCommaList(draft.sourcesText),
      externalIds: hasAnyExternal ? externalIds : undefined,
      notes: draft.notes.trim() || undefined,
    };
    onSaveAuthor(author);
    setDraft(null);
    setIsNew(false);
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
            Autores
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
            {authors.length} autores catalogados ·{' '}
            <span className={incompleteCount > 0 ? 'text-[#8b2635] dark:text-[#f08b97]' : ''}>
              {incompleteCount} com informações incompletas
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6e7887] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar autor, pseudônimo ou país..."
              aria-label="Buscar autor"
              className="h-9 pl-9 pr-3 w-56 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] text-[#121820] dark:text-[#e8edf3]"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyIncomplete((v) => !v)}
            className={`h-9 px-3 rounded-[5px] border text-[12.5px] font-medium whitespace-nowrap ${
              onlyIncomplete
                ? 'border-[#8b2635] bg-[#8b2635]/10 text-[#8b2635] dark:text-[#f08b97]'
                : 'border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf]'
            }`}
          >
            Incompletos ({incompleteCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setIsNew(true);
              setDraft(createEmptyDraft());
            }}
            className="h-9 px-3 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] text-white text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo autor
          </button>
        </div>
      </div>

      {authors.length === 0 ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-12 text-center space-y-2">
          <p className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Nenhum autor cadastrado ainda
          </p>
          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] max-w-md mx-auto">
            Autores são criados automaticamente ao cadastrar livros no acervo, ou você pode
            adicionar um novo registro manualmente acima.
          </p>
        </div>
      ) : (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#6e7887] dark:text-[#8b98a8] font-medium">
                <th className="py-2.5 pl-4 pr-3">Autor</th>
                <th className="py-2.5 px-3">Identidade de gênero</th>
                <th className="py-2.5 px-3">Identidade racial/étnica</th>
                <th className="py-2.5 px-3">Nacionalidades / Continente</th>
                <th className="py-2.5 px-3">Idiomas</th>
                <th className="py-2.5 px-3 text-right">Possuídos / Lidos</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#6e7887] dark:text-[#8b98a8]">
                    Nenhum autor corresponde ao filtro atual.
                  </td>
                </tr>
              ) : (
                filtered.map((author) => {
                  const st = statsByAuthor.get(author.id) ?? { owned: 0, read: 0 };
                  const incomplete = isAuthorIncomplete(author);
                  const gendersLabel =
                    author.genderIdentities && author.genderIdentities.length > 0
                      ? author.genderIdentities.map((g) => GENDER_LABELS[g]).join(', ')
                      : GENDER_LABELS[author.gender];
                  const ethnicsLabel =
                    author.ethnicIdentities && author.ethnicIdentities.length > 0
                      ? author.ethnicIdentities.map((e) => ETHNIC_LABELS[e]).join(', ')
                      : ETHNIC_LABELS[author.ethnicIdentity];
                  const natsLabel =
                    author.nationalities && author.nationalities.length > 0
                      ? author.nationalities.join(', ')
                      : author.nationality;
                  const langsLabel =
                    author.writingLanguages && author.writingLanguages.length > 0
                      ? author.writingLanguages.join(', ')
                      : author.originalLanguage;

                  return (
                    <tr key={author.id} className="hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430]">
                      <td className="py-2.5 pl-4 pr-3">
                        <button
                          type="button"
                          onClick={() => onNavigate('biblioteca', { authorId: author.id })}
                          className="font-semibold text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] text-left"
                        >
                          {author.name}
                        </button>
                        {author.pseudonyms && author.pseudonyms.length > 0 && (
                          <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                            Pseud.: {author.pseudonyms.join(', ')}
                          </div>
                        )}
                        {incomplete && (
                          <div className="text-[11px] text-[#8b2635] dark:text-[#f08b97]">
                            Dados incompletos
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[#4e5968] dark:text-[#a7b1bf]">
                        {gendersLabel}
                      </td>
                      <td className="py-2.5 px-3 text-[#4e5968] dark:text-[#a7b1bf]">
                        {ethnicsLabel}
                      </td>
                      <td className="py-2.5 px-3 text-[#4e5968] dark:text-[#a7b1bf]">
                        {natsLabel} · {author.continent}
                      </td>
                      <td className="py-2.5 px-3 text-[#4e5968] dark:text-[#a7b1bf]">
                        {langsLabel}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[#121820] dark:text-[#e8edf3]">
                        {st.owned} / {st.read}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNew(false);
                            setDraft(toDraft(author));
                          }}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit / Create Author Modal */}
      {draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isNew ? 'Novo autor' : 'Editar autor'}
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between shrink-0">
              <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                {isNew ? 'Cadastrar autor' : 'Editar ficha do autor'}
              </h3>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setDraft(null)}
                className="p-1 rounded hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              className="overflow-y-auto px-6 py-5 space-y-4 text-[13px]"
              onSubmit={handleSave}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Nome conhecido *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Nome completo
                  </label>
                  <input
                    type="text"
                    value={draft.fullName}
                    onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Pseudônimos (separados por vírgula)
                  </label>
                  <input
                    type="text"
                    value={draft.pseudonymsText}
                    onChange={(e) => setDraft({ ...draft, pseudonymsText: e.target.value })}
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Fotografia (URL)
                  </label>
                  <input
                    type="url"
                    value={draft.photoUrl}
                    onChange={(e) => setDraft({ ...draft, photoUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Data de nascimento
                  </label>
                  <input
                    type="text"
                    value={draft.birthDate}
                    onChange={(e) => setDraft({ ...draft, birthDate: e.target.value })}
                    placeholder="Ex.: 1920-12-10 ou 1920"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Data de falecimento
                  </label>
                  <input
                    type="text"
                    value={draft.deathDate}
                    onChange={(e) => setDraft({ ...draft, deathDate: e.target.value })}
                    placeholder="Opcional"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Nacionalidades (múltiplas, por vírgula)
                  </label>
                  <input
                    type="text"
                    value={draft.nationalitiesText}
                    onChange={(e) => setDraft({ ...draft, nationalitiesText: e.target.value })}
                    placeholder="Brasil, Portugal"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    País de nascimento
                  </label>
                  <input
                    type="text"
                    value={draft.birthCountry}
                    onChange={(e) => setDraft({ ...draft, birthCountry: e.target.value })}
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Idiomas em que escreve (por vírgula)
                  </label>
                  <input
                    type="text"
                    value={draft.writingLanguagesText}
                    onChange={(e) => setDraft({ ...draft, writingLanguagesText: e.target.value })}
                    placeholder="Português, Inglês"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Continente principal
                  </label>
                  <select
                    value={draft.continent}
                    onChange={(e) =>
                      setDraft({ ...draft, continent: e.target.value as Continent })
                    }
                    className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  >
                    {CONTINENTS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Multi-value self-declared identities */}
              <div className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-3">
                <div>
                  <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1.5">
                    Identidade de gênero autodeclarada (pode selecionar mais de uma)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(GENDER_LABELS) as AuthorGender[])
                      .filter((k) => k !== 'desconhecido')
                      .map((k) => (
                        <label
                          key={k}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12px] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={draft.genderIdentities.includes(k)}
                            onChange={() => toggleGender(k)}
                            className="accent-[#1e5641]"
                          />
                          {GENDER_LABELS[k]}
                        </label>
                      ))}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1.5">
                    Identidade racial e étnica autodeclarada (pode selecionar mais de uma)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(ETHNIC_LABELS) as EthnicIdentity[])
                      .filter((k) => k !== 'desconhecido')
                      .map((k) => (
                        <label
                          key={k}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12px] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={draft.ethnicIdentities.includes(k)}
                            onChange={() => toggleEthnic(k)}
                            className="accent-[#1e5641]"
                          />
                          {ETHNIC_LABELS[k]}
                        </label>
                      ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-3">
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Biografia
                  </label>
                  <textarea
                    rows={2}
                    value={draft.bio}
                    onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                    className="w-full p-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Fontes das informações (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={draft.sourcesText}
                    onChange={(e) => setDraft({ ...draft, sourcesText: e.target.value })}
                    placeholder="Site oficial, entrevista, editora"
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Identificadores bibliográficos externos
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <input
                      type="text"
                      placeholder="VIAF"
                      value={draft.viaf}
                      onChange={(e) => setDraft({ ...draft, viaf: e.target.value })}
                      className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="Wikidata"
                      value={draft.wikidata}
                      onChange={(e) => setDraft({ ...draft, wikidata: e.target.value })}
                      className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="ORCID"
                      value={draft.orcid}
                      onChange={(e) => setDraft({ ...draft, orcid: e.target.value })}
                      className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="OpenLibrary"
                      value={draft.openLibrary}
                      onChange={(e) => setDraft({ ...draft, openLibrary: e.target.value })}
                      className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="ISNI"
                      value={draft.isni}
                      onChange={(e) => setDraft({ ...draft, isni: e.target.value })}
                      className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num text-[12px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Observações
                  </label>
                  <textarea
                    rows={2}
                    value={draft.notes}
                    onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                    className="w-full p-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#e3e6ea] dark:border-[#26303d]">
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] text-white font-medium"
                >
                  Salvar autor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

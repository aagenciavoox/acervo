import { ArrowRight } from 'lucide-react';
import { Author, Book, LibraryFilterPreset, ViewId } from '../../types/library';
import { CollectionAnalytics } from '../../lib/analytics';
import { ExploreTab } from '../views/ExploreView';

interface OptionalBlockProps {
  spanClass: string;
  orderClass?: string;
  books: Book[];
  authors: Author[];
  analytics: CollectionAnalytics;
  onNavigate: (view: ViewId, preset?: LibraryFilterPreset) => void;
  onOpenExplore: (tab?: ExploreTab, seedBookId?: string | null) => void;
}

export function AuthorshipProfileBlock({
  spanClass,
  orderClass = '',
  authors,
  analytics,
  onNavigate,
}: OptionalBlockProps) {
  const genderItems = analytics.diversity.gender.slice(0, 4);
  const totalAuthors = authors.length;
  const brCount = authors.filter((a) => {
    const nats = a.nationalities && a.nationalities.length > 0 ? a.nationalities : [a.nationality];
    return nats.some((n) => n.toLocaleLowerCase('pt-BR').includes('brasil'));
  }).length;
  const foreignCount = Math.max(0, totalAuthors - brCount);
  const brPct = totalAuthors > 0 ? Math.round((brCount / totalAuthors) * 100) : 0;
  const foreignPct = totalAuthors > 0 ? Math.round((foreignCount / totalAuthors) * 100) : 0;
  const colors = ['#1e5641', '#2e5a88', '#5e4b8b', '#b47b1e'];

  return (
    <section
      data-section-id="perfil_autoria"
      aria-label="Perfil de autoria"
      className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
    >
      <div className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.01em]">
              Perfil de autoria
            </h3>
            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
              {totalAuthors} autor(es) catalogado(s)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('autores')}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[4px]"
          >
            Autores
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {genderItems.length === 0 ? (
          <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] py-4">
            Nenhum dado de autoria disponível ainda.
          </p>
        ) : (
          <div className="space-y-3">
            {genderItems.map((group, idx) => (
              <div key={group.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                  <span className="font-medium text-[#121820] dark:text-[#e8edf3]">
                    {group.label}
                  </span>
                  <span className="font-mono-num text-[#4e5968] dark:text-[#a7b1bf]">
                    {group.count} ({Math.round(group.percentage)}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-[2px] bg-[#eef0f3] dark:bg-[#222b36] overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{ width: `${Math.min(100, Math.round(group.percentage))}%`, backgroundColor: colors[idx % colors.length] }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2.5 border-t border-[#eef0f3] dark:border-[#222b36] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6e7887] dark:text-[#8b98a8] font-mono-num">
        <span>Brasileiros: {brCount} ({brPct}%)</span>
        <span>Estrangeiros: {foreignCount} ({foreignPct}%)</span>
      </div>
    </section>
  );
}

export function GenresSummaryBlock({
  spanClass,
  orderClass = '',
  analytics,
  onNavigate,
}: OptionalBlockProps) {
  const genres = analytics.literaryProfile.genres.slice(0, 5);
  const maxCount = Math.max(...genres.map((item) => item.count), 1);

  return (
    <section
      data-section-id="generos"
      aria-label="Gêneros"
      className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
    >
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.01em]">
              Gêneros
            </h3>
            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
              Principais recortes do seu acervo
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('biblioteca', {})}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[4px]"
          >
            Biblioteca
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {genres.length === 0 ? (
          <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] py-4">
            Classifique livros com gênero para visualizar a distribuição.
          </p>
        ) : (
          <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
            {genres.map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={() => onNavigate('biblioteca', { genre: item.label })}
                  className="w-full py-2.5 -mx-2 px-2 rounded-[5px] text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors space-y-1.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="font-medium text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6]">
                      {item.label}
                    </span>
                    <span className="font-mono-num text-[12px] text-[#4e5968] dark:text-[#a7b1bf] shrink-0">
                      {item.count} · {Math.round(item.percentage)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-[2px] bg-[#eef0f3] dark:bg-[#222b36] overflow-hidden">
                    <div
                      className="h-full bg-[#1e5641] dark:bg-[#3b9c76]"
                      style={{ width: `${Math.round((item.count / maxCount) * 100)}%` }}
                    />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pt-2.5 border-t border-[#eef0f3] dark:border-[#222b36] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
        Selecione um gênero para abrir a lista filtrada.
      </div>
    </section>
  );
}

export function ThemesSummaryBlock({
  spanClass,
  orderClass = '',
  analytics,
  onOpenExplore,
}: OptionalBlockProps) {
  const themes = analytics.literaryProfile.themes.slice(0, 5);

  return (
    <section
      data-section-id="tematicas"
      aria-label="Temáticas"
      className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
    >
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.01em]">
              Temáticas
            </h3>
            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
              Assuntos recorrentes entre as estantes
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenExplore('conexoes')}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[4px]"
          >
            Explorar
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {themes.length === 0 ? (
          <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] py-4">
            Adicione temáticas nas fichas dos livros para acompanhar recorrências.
          </p>
        ) : (
          <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
            {themes.map((theme) => (
              <li
                key={theme.label}
                className="py-2.5 flex items-baseline justify-between gap-3 text-[13px]"
              >
                <span className="font-medium text-[#121820] dark:text-[#e8edf3] min-w-0 truncate">
                  {theme.label}
                </span>
                <span className="font-mono-num text-[12.5px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] shrink-0">
                  {theme.count} {theme.count === 1 ? 'obra' : 'obras'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pt-2.5 border-t border-[#eef0f3] dark:border-[#222b36] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
        Cruzamentos completos disponíveis em Explorar.
      </div>
    </section>
  );
}

export function ClassificationProgressBlock({
  spanClass,
  orderClass = '',
  books,
  analytics,
  onNavigate,
}: OptionalBlockProps) {
  const total = books.length;
  const rows: Array<{
    id: string;
    label: string;
    done: number;
    total: number;
    pct: number;
    filterPreset?: LibraryFilterPreset;
  }> = [
    {
      id: 'local',
      label: 'Com localização física',
      done: total - analytics.pending.missingLocation.length,
      total,
      pct: total > 0 ? Math.round(((total - analytics.pending.missingLocation.length) / total) * 100) : 0,
      filterPreset: { flag: 'sem_localizacao' },
    },
    {
      id: 'capa',
      label: 'Com capa definida',
      done: total - analytics.pending.missingCover.length,
      total,
      pct: total > 0 ? Math.round(((total - analytics.pending.missingCover.length) / total) * 100) : 0,
      filterPreset: { flag: 'sem_capa' },
    },
    {
      id: 'genero',
      label: 'Com gênero classificado',
      done: total - analytics.pending.missingClassification.length,
      total,
      pct:
        total > 0
          ? Math.round(((total - analytics.pending.missingClassification.length) / total) * 100)
          : 0,
      filterPreset: { flag: 'sem_classificacao' },
    },
    {
      id: 'revisao',
      label: 'Fichas revisadas',
      done: total - analytics.pending.awaitingReview.length,
      total,
      pct: total > 0 ? Math.round(((total - analytics.pending.awaitingReview.length) / total) * 100) : 0,
      filterPreset: { flag: 'revisao' },
    },
  ];

  return (
    <section
      data-section-id="progresso_classificacao"
      aria-label="Progresso da classificação"
      className={`${orderClass} ${spanClass} border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 flex flex-col justify-between gap-4`}
    >
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.01em]">
              Progresso da classificação
            </h3>
            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
              Cobertura das fichas no seu acervo
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pendencias')}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[4px]"
          >
            Pendências
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
          {rows.map((item) => {
            const missing = item.total - item.done;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() =>
                    missing > 0 && item.filterPreset
                      ? onNavigate('biblioteca', item.filterPreset)
                      : onNavigate('pendencias')
                  }
                  className="w-full py-2.5 -mx-2 px-2 rounded-[5px] text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors space-y-1.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="font-medium text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6]">
                      {item.label}
                    </span>
                    <span className="font-mono-num text-[12px] text-[#4e5968] dark:text-[#a7b1bf] shrink-0">
                      {item.done}/{item.total} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-[2px] bg-[#eef0f3] dark:bg-[#222b36] overflow-hidden">
                    <div
                      className="h-full bg-[#1e5641] dark:bg-[#3b9c76]"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                  {missing > 0 && (
                    <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                      Faltam {missing} {missing === 1 ? 'exemplar' : 'exemplares'} para concluir
                    </div>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="pt-2.5 border-t border-[#eef0f3] dark:border-[#222b36] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
        Toque em uma linha para abrir os exemplares pendentes.
      </div>
    </section>
  );
}

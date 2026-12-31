import {
  STATS_VIBE_TAGS,
  STATS_WORKS,
  StatsVibeTag,
  average,
} from '../../data/statsPreview';
import { ContextStrip, Panel, SegmentedControl } from './StatsShared';

interface StatsVibeTabProps {
  category: StatsVibeTag['category'];
  genreFilter: string;
  sortBy: 'volume' | 'nota';
  onChangeCategory: (c: StatsVibeTag['category']) => void;
  onChangeGenreFilter: (g: string) => void;
  onChangeSortBy: (s: 'volume' | 'nota') => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
}

const CAT_LABELS: Record<StatsVibeTag['category'], string> = {
  tom_emocional: 'Tom emocional',
  estetica: 'Estética',
  criaturas: 'Criaturas',
  ambientacoes: 'Ambientações',
  sistemas_magia: 'Sistemas de magia',
};

export function StatsVibeTab({
  category,
  genreFilter,
  sortBy,
  onChangeCategory,
  onChangeGenreFilter,
  onChangeSortBy,
  onOpenDrilldown,
}: StatsVibeTabProps) {
  const genres = [...new Set(STATS_WORKS.flatMap((w) => w.genres))].sort();

  const rows = STATS_VIBE_TAGS.filter((t) => t.category === category)
    .map((tag) => {
      const works = STATS_WORKS.filter(
        (w) =>
          w.vibeIds.includes(tag.id) &&
          (genreFilter === 'todos' || w.genres.includes(genreFilter))
      );
      const rated = works.map((w) => w.rating).filter((r): r is number => typeof r === 'number');
      const favorites = works.filter((w) => w.isFavorite).length;
      const abandoned = works.filter((w) => w.status === 'abandonado').length;
      return {
        tag,
        works,
        count: works.length,
        ratedCount: rated.length,
        avgRating: average(rated),
        favorites,
        abandoned,
      };
    })
    .sort((a, b) =>
      sortBy === 'nota'
        ? (b.avgRating ?? -1) - (a.avgRating ?? -1) || b.count - a.count
        : b.count - a.count || (b.avgRating ?? -1) - (a.avgRating ?? -1)
    );

  const maxCount = Math.max(1, ...rows.map((r) => r.count));

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedControl<StatsVibeTag['category']>
          label="Categoria de atmosfera"
          value={category}
          onChange={onChangeCategory}
          options={(Object.keys(CAT_LABELS) as StatsVibeTag['category'][]).map((k) => ({
            id: k,
            label: CAT_LABELS[k],
          }))}
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar por gênero"
            value={genreFilter}
            onChange={(e) => onChangeGenreFilter(e.target.value)}
            className="h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
          >
            <option value="todos">Todos os gêneros</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <SegmentedControl<'volume' | 'nota'>
            label="Ordenação"
            value={sortBy}
            onChange={onChangeSortBy}
            options={[
              { id: 'volume', label: 'Mais obras' },
              { id: 'nota', label: 'Maior nota' },
            ]}
          />
        </div>
      </div>

      <ContextStrip
        scope={`${CAT_LABELS[category]} · Gênero: ${genreFilter === 'todos' ? 'Todos' : genreFilter}`}
        unit="Obras distintas"
        basis="Nota sempre exibida ao lado de avaliações recebidas ÷ total classificado"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <Panel
          title={`Barras ordenáveis — ${CAT_LABELS[category]}`}
          subtitle="Amostras pequenas (ex.: 1 avaliação) ficam sinalizadas explicitamente."
        >
          {rows.every((r) => r.count === 0) ? (
            <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] py-4">
              Nenhum título deste gênero possui marcações em {CAT_LABELS[category].toLowerCase()}.
            </p>
          ) : (
            <ul className="space-y-3">
              {rows.map((r) => (
                <li key={r.tag.id}>
                  <button
                    type="button"
                    disabled={r.count === 0}
                    onClick={() =>
                      onOpenDrilldown(
                        `${CAT_LABELS[category]}: ${r.tag.label}`,
                        `${r.count} obra(s) classificada(s) no filtro de gênero atual.`,
                        r.works.map((w) => w.id),
                        `${r.ratedCount} avaliação(ões) em ${r.count} obra(s) classificada(s)`
                      )
                    }
                    className="w-full text-left group disabled:opacity-45 rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                  >
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <span className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6]">
                        {r.tag.label}
                      </span>
                      <span className="text-[12px] font-mono-num text-[#4e5968] dark:text-[#a7b1bf] whitespace-nowrap">
                        {r.count} {r.count === 1 ? 'obra' : 'obras'} ·{' '}
                        {r.avgRating !== null
                          ? `${r.avgRating.toFixed(1).replace('.', ',')}/5 (${r.ratedCount} ${
                              r.ratedCount === 1 ? 'avaliação' : 'avaliações'
                            } em ${r.count})`
                          : 'sem notas'}
                      </span>
                    </div>
                    <div className="h-[6px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                      <div
                        className="h-full bg-[#1e5641] dark:bg-[#3b9c76] rounded-[2px]"
                        style={{
                          width: r.count > 0 ? `${Math.max(4, (r.count / maxCount) * 100)}%` : '0%',
                        }}
                      />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Favoritos e abandonos (sem generalizar)"
          subtitle="Compara ocorrências isoladas sem tratá-las como tendência."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[#6e7887] dark:text-[#8b98a8]">
                  <th className="py-2 pr-3 font-medium">Termo</th>
                  <th className="py-2 px-2 font-medium text-right">Classif.</th>
                  <th className="py-2 px-2 font-medium text-right">Aval.</th>
                  <th className="py-2 px-2 font-medium text-right">Favoritas</th>
                  <th className="py-2 pl-2 font-medium text-right">Aband.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] tabular-nums">
                {rows.map((r) => (
                  <tr key={r.tag.id}>
                    <td className="py-2 pr-3 font-medium text-[#121820] dark:text-[#e8edf3]">
                      {r.tag.label}
                    </td>
                    <td className="py-2 px-2 text-right font-mono-num">{r.count}</td>
                    <td className="py-2 px-2 text-right font-mono-num">
                      {r.ratedCount} de {r.count}
                    </td>
                    <td className="py-2 px-2 text-right font-mono-num">{r.favorites}</td>
                    <td className="py-2 pl-2 text-right font-mono-num">{r.abandoned}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}

import {
  EXPLORE_COOCCURRENCE_IMORTALIDADE_LUTO,
  STATS_AUTHORS,
  STATS_THEME_TAGS,
  STATS_WORKS,
  StatsThemeTag,
  average,
  getSharedThemeWorks,
} from '../../data/statsPreview';
import { ContextStrip, Panel, SegmentedControl } from './StatsShared';

interface StatsThemesTabProps {
  kindFilter: StatsThemeTag['kind'];
  selectedPair: { aId: string; bId: string } | null;
  onChangeKindFilter: (k: StatsThemeTag['kind']) => void;
  onSelectPair: (pair: { aId: string; bId: string } | null) => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
  onOpenInExploreMap: (termId?: string) => void;
}

const MATRIX_THEME_IDS = ['st-imortalidade', 'st-luto', 'st-memoria', 'st-politica', 'st-familia'];

export function StatsThemesTab({
  kindFilter,
  selectedPair,
  onChangeKindFilter,
  onSelectPair,
  onOpenDrilldown,
  onOpenInExploreMap,
}: StatsThemesTabProps) {
  const tags = STATS_THEME_TAGS.filter((t) => t.kind === kindFilter);
  const unclassifiedWorks = STATS_WORKS.filter((w) => !w.hasThemeClassification);
  const matrixTags = MATRIX_THEME_IDS.map((id) => STATS_THEME_TAGS.find((t) => t.id === id)!);

  const pairWorks = selectedPair ? getSharedThemeWorks(selectedPair.aId, selectedPair.bId) : [];
  const pairLabelA = selectedPair
    ? STATS_THEME_TAGS.find((t) => t.id === selectedPair.aId)?.label ?? ''
    : '';
  const pairLabelB = selectedPair
    ? STATS_THEME_TAGS.find((t) => t.id === selectedPair.bId)?.label ?? ''
    : '';

  const underExplored = STATS_THEME_TAGS.filter((t) => t.kind === 'tema')
    .map((tag) => {
      const works = STATS_WORKS.filter((w) => w.themeIds.includes(tag.id));
      const readCount = works.filter((w) => w.status === 'lido').length;
      return { tag, total: works.length, readCount };
    })
    .filter((item) => item.total > 0 && item.readCount === 0);

  const recurringByAuthor = (() => {
    const authorsById = new Map(STATS_AUTHORS.map((a) => [a.id, a]));
    const rows: Array<{ authorName: string; themeLabel: string; count: number }> = [];
    for (const author of STATS_AUTHORS) {
      const works = STATS_WORKS.filter((w) => w.authorIds.includes(author.id));
      if (works.length < 2) continue;
      for (const theme of STATS_THEME_TAGS.filter((t) => t.kind === 'tema')) {
        const hits = works.filter((w) => w.themeIds.includes(theme.id)).length;
        if (hits >= 2) {
          rows.push({ authorName: authorsById.get(author.id)?.name ?? author.name, themeLabel: theme.label, count: hits });
        }
      }
    }
    return rows;
  })();

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl<StatsThemeTag['kind']>
          label="Separar tipo de marcação"
          value={kindFilter}
          onChange={onChangeKindFilter}
          options={[
            { id: 'tema', label: 'Temas' },
            { id: 'alerta', label: 'Alertas de conteúdo' },
            { id: 'impressao', label: 'Impressões pessoais' },
          ]}
        />
        <span className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
          Sem classificação temática:{' '}
          <button
            type="button"
            onClick={() =>
              onOpenDrilldown(
                'Obras sem classificação temática',
                'Mantidas à parte para não distorcer percentuais ou ausência de temas.',
                unclassifiedWorks.map((w) => w.id),
                `${unclassifiedWorks.length} de ${STATS_WORKS.length} obras`
              )
            }
            className="font-semibold text-[#b47b1e] dark:text-[#e0a749] hover:underline"
          >
            {unclassifiedWorks.length} obras
          </button>
        </span>
      </div>

      <ContextStrip
        scope={
          kindFilter === 'tema'
            ? 'Temas conceituais (separados de alertas e impressões)'
            : kindFilter === 'alerta'
              ? 'Alertas de conteúdo sensível'
              : 'Impressões pessoais de leitura'
        }
        unit="Obras distintas"
        basis={`${STATS_WORKS.length - unclassifiedWorks.length} obras classificadas · ${unclassifiedWorks.length} sem classificação`}
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
        <Panel
          title={
            kindFilter === 'tema'
              ? 'Tabela de temas'
              : kindFilter === 'alerta'
                ? 'Alertas de conteúdo'
                : 'Impressões pessoais'
          }
          subtitle="Média de avaliação exibida junto ao tamanho da amostra (n)."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                  <th className="py-2 pr-3 font-medium">Termo</th>
                  <th className="py-2 px-2 font-medium text-right">Obras</th>
                  <th className="py-2 px-2 font-medium text-right">Lidas</th>
                  <th className="py-2 px-2 font-medium text-right">Não lidas</th>
                  <th className="py-2 pl-2 font-medium text-right">Média (n)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] tabular-nums">
                {tags.map((tag) => {
                  const works = STATS_WORKS.filter((w) => w.themeIds.includes(tag.id));
                  const read = works.filter((w) => w.status === 'lido').length;
                  const unread = works.length - read;
                  const ratings = works
                    .map((w) => w.rating)
                    .filter((r): r is number => typeof r === 'number');
                  const avg = average(ratings);
                  return (
                    <tr key={tag.id}>
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenDrilldown(
                              tag.label,
                              `${works.length} obra(s) com a marcação “${tag.label}”.`,
                              works.map((w) => w.id),
                              `${read} lida(s) · ${unread} ainda não lida(s)`
                            )
                          }
                          className="font-medium text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline"
                        >
                          {tag.label}
                        </button>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num">{works.length}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num">{read}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num">{unread}</td>
                      <td className="py-2.5 pl-2 text-right font-mono-num text-[#4e5968] dark:text-[#a7b1bf]">
                        {avg !== null ? `${avg.toFixed(1).replace('.', ',')} (n=${ratings.length})` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          title="Matriz compacta de coocorrência"
          subtitle="Clique em uma célula para ver obras em comum e abrir no mapa."
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr>
                  <th className="p-1.5 text-left text-[#6e7887] dark:text-[#8b98a8] font-normal">
                    Tema A × B
                  </th>
                  {matrixTags.map((col) => (
                    <th
                      key={col.id}
                      className="p-1.5 text-center font-medium text-[#4e5968] dark:text-[#a7b1bf] whitespace-nowrap"
                    >
                      {col.label.split(' ')[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrixTags.map((row) => (
                  <tr key={row.id}>
                    <th className="p-1.5 text-left font-medium text-[#121820] dark:text-[#e8edf3] whitespace-nowrap">
                      {row.label}
                    </th>
                    {matrixTags.map((col) => {
                      const isDiag = row.id === col.id;
                      const count = getSharedThemeWorks(row.id, col.id).length;
                      const isSelected =
                        selectedPair &&
                        ((selectedPair.aId === row.id && selectedPair.bId === col.id) ||
                          (selectedPair.aId === col.id && selectedPair.bId === row.id));
                      return (
                        <td key={col.id} className="p-1 text-center">
                          <button
                            type="button"
                            disabled={isDiag}
                            aria-label={`${row.label} × ${col.label}: ${count} obra(s)`}
                            onClick={() => onSelectPair({ aId: row.id, bId: col.id })}
                            className={`w-10 h-9 rounded-[4px] font-mono-num text-[12px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50 ${
                              isDiag
                                ? 'bg-[#f1f3f5] dark:bg-[#1c2430] text-[#98a2b3] cursor-default'
                                : isSelected
                                  ? 'bg-[#1e5641] dark:bg-[#2b7a5b] text-white'
                                  : count > 0
                                    ? 'bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#d5e7de]'
                                    : 'bg-[#f7f8f9] dark:bg-[#1a212b] text-[#9aa3b2] hover:bg-[#eef0f3]'
                            }`}
                          >
                            {isDiag ? '—' : count}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedPair && (
            <div className="mt-4 pt-3 border-t border-[#e3e6ea] dark:border-[#26303d] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  {pairLabelA} × {pairLabelB} ({pairWorks.length}{' '}
                  {pairWorks.length === 1 ? 'obra' : 'obras'})
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenInExploreMap(
                      STATS_THEME_TAGS.find((t) => t.id === selectedPair.aId)?.exploreTermId
                    )
                  }
                  className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                >
                  Abrir no mapa
                </button>
              </div>
              {pairWorks.length === 0 ? (
                <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                  Nenhuma obra em comum nesta interseção.
                </p>
              ) : (
                <ul className="space-y-1 text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                  {pairWorks.map((w) => (
                    <li key={w.id}>
                      <strong className="text-[#121820] dark:text-[#e8edf3]">{w.title}</strong>
                      {selectedPair.aId === 'st-imortalidade' &&
                        selectedPair.bId === 'st-luto' &&
                        EXPLORE_COOCCURRENCE_IMORTALIDADE_LUTO.some(
                          (e) => e.title === w.title
                        ) && (
                          <span className="ml-1.5 text-[11.5px] text-[#1e5641] dark:text-[#6fd1a6]">
                            (mesmo conjunto exibido em Explorar)
                          </span>
                        )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Panel
          title="Temas recorrentes por autor"
          subtitle="Apenas autores com 2 ou mais obras no mesmo tema"
        >
          {recurringByAuthor.length === 0 ? (
            <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">Sem recorrências.</p>
          ) : (
            <ul className="space-y-2 text-[13px] tabular-nums">
              {recurringByAuthor.map((r) => (
                <li
                  key={`${r.authorName}-${r.themeLabel}`}
                  className="flex justify-between gap-2 pb-1.5 border-b border-[#eef0f3] dark:border-[#222b36] last:border-b-0"
                >
                  <span>
                    <strong className="font-medium text-[#121820] dark:text-[#e8edf3]">
                      {r.authorName}
                    </strong>{' '}
                    · {r.themeLabel}
                  </span>
                  <span className="font-mono-num text-[#4e5968] dark:text-[#a7b1bf]">
                    {r.count} obras
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Temas pouco explorados nas leituras"
          subtitle="Temas presentes na estante ainda sem conclusão registrada"
        >
          {underExplored.length === 0 ? (
            <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
              Todos os temas já têm leitura concluída.
            </p>
          ) : (
            <ul className="space-y-2 text-[13px] tabular-nums">
              {underExplored.map((item) => (
                <li
                  key={item.tag.id}
                  className="flex justify-between gap-2 pb-1.5 border-b border-[#eef0f3] dark:border-[#222b36] last:border-b-0"
                >
                  <span className="font-medium text-[#121820] dark:text-[#e8edf3]">
                    {item.tag.label}
                  </span>
                  <span className="font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                    0 de {item.total} lidas
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

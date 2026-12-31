import { useMemo } from 'react';
import {
  PeriodFilter,
  STATS_WORKS,
  computeGenresReport,
} from '../../data/statsPreview';
import { formatNumberBR, formatPercentBR } from '../../lib/analytics';
import {
  ContextStrip,
  PERIOD_OPTIONS,
  Panel,
  SegmentedControl,
  periodLabel,
} from './StatsShared';

interface StatsGenresTabProps {
  sortBy: 'volume' | 'percentual';
  period: PeriodFilter;
  selectedGenre: string | null;
  onChangeSortBy: (s: 'volume' | 'percentual') => void;
  onChangePeriod: (p: PeriodFilter) => void;
  onSelectGenre: (genre: string | null) => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
  onOpenLibraryPreview: (genre: string) => void;
}

export function StatsGenresTab({
  sortBy,
  period,
  selectedGenre,
  onChangeSortBy,
  onChangePeriod,
  onSelectGenre,
  onOpenDrilldown,
  onOpenLibraryPreview,
}: StatsGenresTabProps) {
  const rows = useMemo(() => computeGenresReport(period, sortBy), [period, sortBy]);
  const maxOwned = Math.max(1, ...rows.map((r) => r.ownedWorks));
  const activeDetail = selectedGenre ? rows.find((r) => r.genre === selectedGenre) ?? null : rows[0] ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SegmentedControl<'volume' | 'percentual'>
          label="Ordenação de gêneros"
          value={sortBy}
          onChange={onChangeSortBy}
          options={[
            { id: 'volume', label: 'Ordenar por volume' },
            { id: 'percentual', label: 'Ordenar por % lido' },
          ]}
        />
        <SegmentedControl<PeriodFilter>
          label="Período de leituras concluídas"
          value={period}
          onChange={onChangePeriod}
          options={PERIOD_OPTIONS}
        />
      </div>

      <ContextStrip
        period={periodLabel(period)}
        scope="Todos os gêneros atribuídos (obras multigênero entram em cada gênero)"
        unit="Obras distintas"
        basis={`${STATS_WORKS.length} obras únicas na amostra; percentual = lidas ÷ possuídas no gênero`}
      />

      <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
        Uma obra pode pertencer a mais de um gênero (ex.: <strong>O último inverno</strong> conta em
        Fantasia e Horror). Por isso, a soma das linhas ultrapassa o total de obras únicas.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Panel
          title="Tenho vs. Li por gênero"
          subtitle={`Ordenado por ${sortBy === 'volume' ? 'maior volume possuído' : 'maior proporção lida'}`}
          className="lg:col-span-2"
        >
          <ul className="space-y-3.5">
            {rows.map((row) => {
              const selected = activeDetail?.genre === row.genre;
              return (
                <li key={row.genre}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectGenre(row.genre)}
                    className={`w-full text-left p-2 -mx-2 rounded-[5px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                      selected
                        ? 'bg-[#eaf2ee]/70 dark:bg-[#14261f]/70'
                        : 'hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <span className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                        {row.genre}
                        {row.hasMultiGenreOverlap && (
                          <span className="ml-1.5 text-[11px] font-normal text-[#6e7887] dark:text-[#8b98a8]">
                            (multigênero)
                          </span>
                        )}
                      </span>
                      <span className="text-[12px] font-mono-num text-[#4e5968] dark:text-[#a7b1bf] whitespace-nowrap">
                        {row.readWorks}/{row.ownedWorks} lidas ·{' '}
                        <strong className="text-[#1e5641] dark:text-[#6fd1a6]">
                          {formatPercentBR(row.pctRead)}
                        </strong>
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-[7px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                        <div
                          className="h-full bg-[#2e5a88] dark:bg-[#5b90c6] rounded-[2px]"
                          style={{ width: `${Math.max(4, (row.ownedWorks / maxOwned) * 100)}%` }}
                        />
                      </div>
                      <div className="h-[6px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                        <div
                          className="h-full bg-[#1e5641] dark:bg-[#3b9c76] rounded-[2px]"
                          style={{
                            width:
                              row.readWorks > 0
                                ? `${Math.max(4, (row.readWorks / maxOwned) * 100)}%`
                                : '0%',
                          }}
                        />
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>

        {activeDetail && (
          <Panel
            title={`Detalhe: ${activeDetail.genre}`}
            subtitle={`${activeDetail.readWorks} de ${activeDetail.ownedWorks} obras lidas (${formatPercentBR(activeDetail.pctRead)})`}
          >
            <dl className="space-y-2.5 text-[13px] tabular-nums">
              <div className="flex justify-between gap-2 pb-2 border-b border-[#eef0f3] dark:border-[#222b36]">
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Média de páginas</dt>
                <dd className="font-mono-num font-medium">
                  {activeDetail.avgPages !== null
                    ? formatNumberBR(Math.round(activeDetail.avgPages))
                    : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 pb-2 border-b border-[#eef0f3] dark:border-[#222b36]">
                <dt className="text-[#6e7887] dark:text-[#8b98a8]">Avaliação média</dt>
                <dd className="font-mono-num font-medium">
                  {activeDetail.avgRating !== null
                    ? `${activeDetail.avgRating.toFixed(1).replace('.', ',')}/5 (n=${activeDetail.ratingCount})`
                    : 'Sem notas'}
                </dd>
              </div>
              <div className="pb-2 border-b border-[#eef0f3] dark:border-[#222b36]">
                <dt className="text-[#6e7887] dark:text-[#8b98a8] mb-0.5">Subgêneros</dt>
                <dd className="text-[#121820] dark:text-[#e8edf3]">
                  {activeDetail.subgenres.join(', ') || 'Não informado'}
                </dd>
              </div>
              <div className="pb-2 border-b border-[#eef0f3] dark:border-[#222b36]">
                <dt className="text-[#6e7887] dark:text-[#8b98a8] mb-0.5">Combinações</dt>
                <dd className="text-[#121820] dark:text-[#e8edf3]">
                  {activeDetail.combinations.length
                    ? activeDetail.combinations.join(', ')
                    : 'Apenas gênero único'}
                </dd>
              </div>
              <div>
                <dt className="text-[#6e7887] dark:text-[#8b98a8] mb-0.5">Estantes associadas</dt>
                <dd className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                  {activeDetail.shelves.join(', ') || 'Sem localização'}
                </dd>
              </div>
            </dl>

            <div className="mt-4 pt-3 border-t border-[#e3e6ea] dark:border-[#26303d] flex flex-col gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenDrilldown(
                    `Gênero: ${activeDetail.genre}`,
                    `${activeDetail.ownedWorks} obra(s) distinta(s) no recorte.`,
                    activeDetail.workIds,
                    `${activeDetail.readWorks} lida(s) de ${activeDetail.ownedWorks} em ${periodLabel(period)}`
                  )
                }
                className="h-9 w-full rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[13px] font-medium"
              >
                Ver títulos deste recorte
              </button>
              <button
                type="button"
                onClick={() => onOpenLibraryPreview(activeDetail.genre)}
                className="h-9 w-full rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
              >
                Abrir na Biblioteca (prévia)
              </button>
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}

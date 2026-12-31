import {
  PeriodFilter,
  STATS_COPIES,
  STATS_READING_EVENTS,
  STATS_WORKS,
  computeReadingBehavior,
  matchesPeriod,
} from '../../data/statsPreview';
import { formatNumberBR } from '../../lib/analytics';
import {
  ContextStrip,
  PERIOD_OPTIONS,
  Panel,
  SegmentedControl,
  periodLabel,
} from './StatsShared';

interface StatsReadingTabProps {
  period: PeriodFilter;
  onChangePeriod: (p: PeriodFilter) => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
}

const MONTHS = [
  { key: '2025-10', label: 'Out/25' },
  { key: '2025-11', label: 'Nov/25' },
  { key: '2025-12', label: 'Dez/25' },
  { key: '2026-01', label: 'Jan/26' },
  { key: '2026-02', label: 'Fev/26' },
  { key: '2026-03', label: 'Mar/26' },
];

export function StatsReadingTab({
  period,
  onChangePeriod,
  onOpenDrilldown,
}: StatsReadingTabProps) {
  const summary = computeReadingBehavior(period);

  const monthlySeries = MONTHS.map((m) => ({
    ...m,
    acquired: STATS_COPIES.filter((c) => c.acquiredAt.startsWith(m.key)).length,
    finished: STATS_READING_EVENTS.filter(
      (e) => e.status === 'lido' && e.finishedAt?.startsWith(m.key)
    ).length,
  }));
  const maxMonthVal = Math.max(1, ...monthlySeries.flatMap((m) => [m.acquired, m.finished]));

  const rereadWorkIds = [
    ...new Set(STATS_READING_EVENTS.filter((e) => e.isReread).map((e) => e.workId)),
  ];

  // Compact 12-week activity calendar (deterministic from sample dates)
  const calendarWeeks = Array.from({ length: 12 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const idx = w * 7 + d;
      const intensity =
        idx === 10 || idx === 38 || idx === 55 || idx === 62
          ? 2
          : idx % 9 === 0 || idx === 41 || idx === 44 || idx === 68
            ? 1
            : 0;
      return { id: `${w}-${d}`, intensity };
    })
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl<PeriodFilter>
          label="Período de leitura"
          value={period}
          onChange={onChangePeriod}
          options={PERIOD_OPTIONS}
        />
        <button
          type="button"
          onClick={() =>
            onOpenDrilldown(
              'Obra com releitura registrada',
              '“O último inverno” aparece concluída em 2024-07-12 (primeira leitura) e 2026-02-18 (releitura).',
              rereadWorkIds,
              '1 obra única = 2 conclusões = 1 releitura'
            )
          }
          className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline self-start sm:self-auto"
        >
          Inspecionar releitura de exemplo
        </button>
      </div>

      <ContextStrip
        period={periodLabel(period)}
        scope="Eventos de leitura separados de estoque atual"
        unit="Obras únicas, conclusões e releituras"
        basis="Tempo médio e espera usam apenas registros com datas completas (ausência ≠ zero)"
      />

      {/* Distinguishing unique works, completions and rereads */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] divide-y lg:divide-y-0 lg:divide-x divide-[#e3e6ea] dark:divide-[#26303d]">
        <div className="p-4">
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Obras únicas lidas</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {summary.uniqueReadWorks}
          </div>
          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
            Cada título conta 1 vez
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Conclusões totais</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] mt-0.5">
            {summary.totalCompletions}
          </div>
          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
            {summary.firstReadsCount} primeira(s) leitura(s)
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Releituras</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {summary.rereadsCount}
          </div>
          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
            Separadas da 1ª leitura
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Páginas registradas</div>
          <div className="font-mono-num text-[24px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {formatNumberBR(summary.registeredPagesRead)}
          </div>
          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
            Soma das conclusões
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel
          title="Adquiridos × lidos (últimos 6 meses)"
          subtitle={`No período filtrado: ${summary.acquiredInPeriod} adquirido(s) · ${summary.finishedInPeriod} concluído(s)`}
        >
          <div className="grid grid-cols-6 gap-2 items-end h-[170px] pt-4">
            {monthlySeries.map((m) => (
              <div key={m.key} className="flex flex-col items-center h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1 flex-1">
                  <div
                    className="w-3 bg-[#2e5a88] dark:bg-[#5b90c6] rounded-t-[2px]"
                    style={{ height: m.acquired > 0 ? `${Math.max(8, (m.acquired / maxMonthVal) * 100)}%` : '2px' }}
                    title={`${m.label}: ${m.acquired} adquirido(s)`}
                  />
                  <div
                    className="w-3 bg-[#1e5641] dark:bg-[#3b9c76] rounded-t-[2px]"
                    style={{ height: m.finished > 0 ? `${Math.max(8, (m.finished / maxMonthVal) * 100)}%` : '2px' }}
                    title={`${m.label}: ${m.finished} concluído(s)`}
                  />
                </div>
                <span className="text-[10.5px] font-mono-num text-[#6e7887] dark:text-[#8b98a8] mt-1.5">
                  {m.label}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 mt-3 pt-2 border-t border-[#eef0f3] dark:border-[#222b36] text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[1px] bg-[#2e5a88] dark:bg-[#5b90c6]" />
              <span>Adquiridos</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[1px] bg-[#1e5641] dark:bg-[#3b9c76]" />
              <span>Conclusões</span>
            </span>
          </div>
        </Panel>

        <Panel
          title="Calendário de atividade (ilustrativo)"
          subtitle="Semanas recentes com marcações fictícias de leitura e conclusão"
        >
          <div className="overflow-x-auto pb-1">
            <div className="inline-flex gap-1.5" role="img" aria-label="Grade ilustrativa de atividade de leitura nas últimas 12 semanas">
              {calendarWeeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5">
                  {week.map((day) => (
                    <div
                      key={day.id}
                      className={`w-4 h-4 rounded-[2px] ${
                        day.intensity === 2
                          ? 'bg-[#1e5641] dark:bg-[#3b9c76]'
                          : day.intensity === 1
                            ? 'bg-[#94bfb0] dark:bg-[#1f5642]'
                            : 'bg-[#eef0f3] dark:bg-[#222b36]'
                      }`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-3 border-t border-[#eef0f3] dark:border-[#222b36] text-[12.5px] tabular-nums">
            <div>
              <div className="text-[#6e7887] dark:text-[#8b98a8]">Tempo médio</div>
              <div className="font-mono-num font-semibold mt-0.5">
                {summary.avgDaysToFinish !== null
                  ? `${Math.round(summary.avgDaysToFinish)} dias`
                  : '—'}
              </div>
              <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                n={summary.daysSampleCount} com data inicial
              </div>
            </div>
            <div>
              <div className="text-[#6e7887] dark:text-[#8b98a8]">Espera até ler</div>
              <div className="font-mono-num font-semibold mt-0.5">
                {summary.avgWaitDays !== null ? `${Math.round(summary.avgWaitDays)} dias` : '—'}
              </div>
              <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                n={summary.waitSampleCount} com data compra
              </div>
            </div>
            <div>
              <div className="text-[#6e7887] dark:text-[#8b98a8]">Nota média</div>
              <div className="font-mono-num font-semibold mt-0.5">
                {summary.avgRating !== null
                  ? `${summary.avgRating.toFixed(1).replace('.', ',')}/5`
                  : '—'}
              </div>
              <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                n={summary.ratingsCount} avaliadas
              </div>
            </div>
            <div>
              <div className="text-[#6e7887] dark:text-[#8b98a8]">Abandonos</div>
              <div className="font-mono-num font-semibold mt-0.5">
                {summary.abandonedCount}
              </div>
              <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                {STATS_WORKS.filter((w) => matchesPeriod(null, 'tudo') && w.status === 'lendo').length} lendo agora
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

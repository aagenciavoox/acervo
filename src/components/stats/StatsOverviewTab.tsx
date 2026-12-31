import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import {
  AnalysisUnit,
  PeriodFilter,
  STATS_AUTHORS,
  STATS_BOOKCASES,
  STATS_COPIES,
  STATS_EDITIONS,
  STATS_READING_EVENTS,
  STATS_SERIES,
  STATS_WORKS,
  StatsTabId,
  computeUnitPageStats,
  formatCurrencyBRL,
  matchesPeriod,
} from '../../data/statsPreview';
import { formatNumberBR, formatPercentBR } from '../../lib/analytics';
import {
  ContextStrip,
  PERIOD_OPTIONS,
  Panel,
  SegmentedControl,
  periodLabel,
  unitLabel,
} from './StatsShared';

interface StatsOverviewTabProps {
  unit: AnalysisUnit;
  period: PeriodFilter;
  section: 'resumo' | 'distribuicao' | 'paginas' | 'atalhos';
  acquisitionsOpen: boolean;
  onChangeUnit: (unit: AnalysisUnit) => void;
  onChangePeriod: (period: PeriodFilter) => void;
  onChangeSection: (section: 'resumo' | 'distribuicao' | 'paginas' | 'atalhos') => void;
  onToggleAcquisitions: () => void;
  onOpenTab: (tab: StatsTabId) => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
}

export function StatsOverviewTab({
  unit,
  period,
  section,
  acquisitionsOpen,
  onChangeUnit,
  onChangePeriod,
  onChangeSection,
  onToggleAcquisitions,
  onOpenTab,
  onOpenDrilldown,
}: StatsOverviewTabProps) {
  const unitStats = computeUnitPageStats(unit);
  const readWorksTotal = STATS_WORKS.filter((w) => w.status === 'lido').length;
  const pctReadWorks = Math.round((readWorksTotal / STATS_WORKS.length) * 1000) / 10;
  const readInPeriod = STATS_READING_EVENTS.filter(
    (e) => e.status === 'lido' && matchesPeriod(e.finishedAt, period)
  ).length;
  const acquiredInPeriodCopies = STATS_COPIES.filter((c) => matchesPeriod(c.acquiredAt, period));
  const paidCopies = acquiredInPeriodCopies.filter((c) => c.pricePaid !== null);
  const totalPaid = paidCopies.reduce((sum, c) => sum + (c.pricePaid ?? 0), 0);

  const uiEditionsCount = STATS_EDITIONS.filter((e) => e.workId === 'sw-ultimo-inverno').length;
  const uiCopiesCount = STATS_COPIES.filter((c) => c.workId === 'sw-ultimo-inverno').length;
  const uiPages =
    unit === 'obras'
      ? STATS_EDITIONS.find((e) => e.workId === 'sw-ultimo-inverno')?.pages ?? 0
      : unit === 'edicoes'
        ? STATS_EDITIONS.filter((e) => e.workId === 'sw-ultimo-inverno').reduce((a, b) => a + (b.pages ?? 0), 0)
        : STATS_COPIES.filter((c) => c.workId === 'sw-ultimo-inverno').reduce((a, c) => {
            const ed = STATS_EDITIONS.find((e) => e.id === c.editionId);
            return a + (ed?.pages ?? 0);
          }, 0);

  const renderBarGroup = (
    title: string,
    items: Array<{ label: string; count: number; workIds: string[] }>
  ) => {
    const max = Math.max(1, ...items.map((i) => i.count));
    return (
      <Panel title={title} subtitle={`Base: ${unitStats.totalCount} ${unitLabel(unit).toLowerCase()}`}>
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                onClick={() =>
                  onOpenDrilldown(
                    `${title}: ${item.label}`,
                    `${item.workIds.length} obra(s) distinta(s) associada(s) a ${item.label}.`,
                    item.workIds,
                    `${item.count} ${unitLabel(unit).toLowerCase()} na unidade selecionada`
                  )
                }
                className="w-full text-left group rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <span className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6] truncate">
                    {item.label}
                  </span>
                  <span className="text-[12px] font-mono-num text-[#4e5968] dark:text-[#a7b1bf] whitespace-nowrap">
                    {item.count}
                  </span>
                </div>
                <div className="h-[6px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-[#1e5641] dark:bg-[#3b9c76] rounded-[2px] transition-opacity group-hover:opacity-85"
                    style={{ width: `${Math.max(4, (item.count / max) * 100)}%` }}
                  />
                </div>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
    );
  };

  return (
    <div className="space-y-5">
      {/* Compact control row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SegmentedControl<AnalysisUnit>
          label="Unidade de análise"
          value={unit}
          onChange={onChangeUnit}
          options={[
            { id: 'exemplares', label: 'Exemplares' },
            { id: 'obras', label: 'Obras' },
            { id: 'edicoes', label: 'Edições' },
          ]}
        />
        <SegmentedControl<PeriodFilter>
          label="Período de atividade"
          value={period}
          onChange={onChangePeriod}
          options={PERIOD_OPTIONS}
        />
      </div>

      <ContextStrip
        period={periodLabel(period)}
        scope="Amostra completa do acervo"
        unit={unitLabel(unit)}
        basis={`${unitStats.withPagesCount} de ${unitStats.totalCount} com páginas registradas`}
      />

      {/* Four opening indicators separating stock vs period activity */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#e3e6ea] dark:bg-[#26303d] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
        <button
          type="button"
          onClick={() =>
            onOpenDrilldown(
              'Exemplares físicos',
              'Estoque atual completo incluindo cópias e edições distintas.',
              STATS_WORKS.map((w) => w.id),
              `${STATS_COPIES.length} exemplares distribuídos em ${STATS_EDITIONS.length} edições`
            )
          }
          className="p-4 sm:p-5 bg-white dark:bg-[#151b23] text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e5641]/40"
        >
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Exemplares · estoque atual</div>
          <div className="font-mono-num text-[26px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-1">
            {formatNumberBR(STATS_COPIES.length)}
          </div>
          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
            +{acquiredInPeriodCopies.length} no período
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onOpenDrilldown(
              'Obras distintas',
              'Cada título intelectual conta uma única vez, independente de edições ou cópias.',
              STATS_WORKS.map((w) => w.id),
              `${STATS_WORKS.length} obras únicas`
            )
          }
          className="p-4 sm:p-5 bg-white dark:bg-[#151b23] text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e5641]/40"
        >
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Obras · estoque atual</div>
          <div className="font-mono-num text-[26px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-1">
            {formatNumberBR(STATS_WORKS.length)}
          </div>
          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
            {STATS_EDITIONS.length} edições registradas
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenTab('autoria')}
          className="p-4 sm:p-5 bg-white dark:bg-[#151b23] text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e5641]/40"
        >
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Autores · estoque atual</div>
          <div className="font-mono-num text-[26px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-1">
            {formatNumberBR(STATS_AUTHORS.length)}
          </div>
          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
            Ver autoria e diversidade
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenTab('leitura')}
          className="p-4 sm:p-5 bg-white dark:bg-[#151b23] text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e5641]/40"
        >
          <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">Acervo lido · obras</div>
          <div className="font-mono-num text-[26px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] mt-1">
            {formatPercentBR(pctReadWorks)}
          </div>
          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
            {readInPeriod} conclusões em {periodLabel(period).toLowerCase()}
          </div>
        </button>
      </div>

      {/* Internal subject navigation to prevent endless scrolling */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {(
          [
            { id: 'resumo', label: 'Comparar unidades' },
            { id: 'distribuicao', label: 'Editora, formato e idioma' },
            { id: 'paginas', label: 'Páginas e tabela' },
            { id: 'atalhos', label: 'Séries e espaço físico' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeSection(item.id)}
            className={`h-8 px-3 rounded-[4px] text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
              section === item.id
                ? 'bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === 'resumo' && (
        <Panel
          title="Exemplares, obras e edições"
          subtitle="Demonstração com “O último inverno”: 1 obra, 2 edições e 3 cópias físicas."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                  <th className="py-2 pr-4 font-medium">Unidade</th>
                  <th className="py-2 px-3 font-medium text-right">Total no acervo</th>
                  <th className="py-2 px-3 font-medium text-right">“O último inverno”</th>
                  <th className="py-2 px-3 font-medium text-right">Páginas (obra exemplo)</th>
                  <th className="py-2 pl-3 font-medium text-right">Páginas ausentes (total)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] tabular-nums">
                {(['exemplares', 'obras', 'edicoes'] as AnalysisUnit[]).map((u) => {
                  const s = computeUnitPageStats(u);
                  const active = u === unit;
                  const sampleCount =
                    u === 'obras' ? 1 : u === 'edicoes' ? uiEditionsCount : uiCopiesCount;
                  const samplePages =
                    u === 'obras'
                      ? 368
                      : u === 'edicoes'
                        ? 772
                        : 1140;
                  return (
                    <tr
                      key={u}
                      className={active ? 'bg-[#eaf2ee]/55 dark:bg-[#14261f]/60 font-medium' : ''}
                    >
                      <td className="py-2.5 pr-4">
                        <button
                          type="button"
                          onClick={() => onChangeUnit(u)}
                          className="text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline focus:outline-none"
                        >
                          {unitLabel(u)}
                          {active ? ' (ativa)' : ''}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num">{s.totalCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num">{sampleCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num">
                        {formatNumberBR(samplePages)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono-num text-[#b47b1e] dark:text-[#e0a749]">
                        {s.missingPagesCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-3 tabular-nums">
            Unidade selecionada (<strong>{unitLabel(unit)}</strong>): “O último inverno” soma{' '}
            <strong>{formatNumberBR(uiPages)} páginas</strong>. O cálculo ignora registros sem
            contagem de páginas ({unitStats.missingPagesCount} sinalizado nesta amostra).
          </p>
        </Panel>
      )}

      {section === 'distribuicao' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderBarGroup('Editoras', unitStats.byPublisher)}
          {renderBarGroup('Formatos', unitStats.byFormat)}
          {renderBarGroup('Idiomas', unitStats.byLanguage)}
          {renderBarGroup('Décadas', unitStats.byDecade)}
        </div>
      )}

      {section === 'paginas' && (
        <Panel
          title="Resumo compacto de páginas"
          subtitle={`Calculado somente sobre a unidade ${unitLabel(unit).toLowerCase()} · ${unitStats.missingPagesCount} registro(s) sem páginas`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                  <th className="py-2 pr-4 font-medium">Indicador</th>
                  <th className="py-2 px-3 font-medium text-right">Valor</th>
                  <th className="py-2 pl-3 font-medium">Base de cálculo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] tabular-nums">
                <tr>
                  <td className="py-2.5 pr-4">Páginas totais</td>
                  <td className="py-2.5 px-3 text-right font-mono-num font-semibold">
                    {formatNumberBR(unitStats.totalPages)}
                  </td>
                  <td className="py-2.5 pl-3 text-[#6e7887] dark:text-[#8b98a8]">
                    {unitStats.withPagesCount} de {unitStats.totalCount} registros com páginas
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Média de páginas</td>
                  <td className="py-2.5 px-3 text-right font-mono-num">
                    {unitStats.avgPages !== null ? formatNumberBR(Math.round(unitStats.avgPages)) : '—'}
                  </td>
                  <td className="py-2.5 pl-3 text-[#6e7887] dark:text-[#8b98a8]">
                    Exclui registros sem contagem
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Mediana de páginas</td>
                  <td className="py-2.5 px-3 text-right font-mono-num">
                    {unitStats.medianPages !== null
                      ? formatNumberBR(Math.round(unitStats.medianPages))
                      : '—'}
                  </td>
                  <td className="py-2.5 pl-3 text-[#6e7887] dark:text-[#8b98a8]">
                    Valor central da distribuição válida
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Páginas ausentes</td>
                  <td className="py-2.5 px-3 text-right font-mono-num text-[#b47b1e] dark:text-[#e0a749]">
                    {unitStats.missingPagesCount}
                  </td>
                  <td className="py-2.5 pl-3 text-[#6e7887] dark:text-[#8b98a8]">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenDrilldown(
                          'Registros com páginas ausentes',
                          'Títulos que não entram na soma, média ou mediana de páginas.',
                          ['sw-manual-orquideas'],
                          '1 obra/edição/exemplar sem número de páginas na amostra'
                        )
                      }
                      className="text-[#1e5641] dark:text-[#6fd1a6] hover:underline font-medium"
                    >
                      Ver registro pendente
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {section === 'atalhos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Panel
            title="Séries e universos"
            subtitle={`${STATS_SERIES.length} séries cadastradas na amostra`}
            action={
              <button
                type="button"
                onClick={() => onOpenTab('series')}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
              >
                <span>Abrir análise</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          >
            <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
              Compare volumes publicados, adquiridos e lidos, distinguindo séries em publicação de
              séries encerradas.
            </p>
          </Panel>

          <Panel
            title="Espaço físico"
            subtitle={`${STATS_BOOKCASES.length} estantes acompanhadas em centímetros`}
            action={
              <button
                type="button"
                onClick={() => onOpenTab('estantes')}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
              >
                <span>Abrir estantes</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          >
            <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
              Diferencie quantidade de lombadas de ocupação real em centímetros e simule realocações
              em memória.
            </p>
          </Panel>
        </div>
      )}

      {/* Expandable section for acquisitions & values paid */}
      <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px]">
        <button
          type="button"
          aria-expanded={acquisitionsOpen}
          onClick={onToggleAcquisitions}
          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors rounded-[6px] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e5641]/40"
        >
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Aquisições, evolução e valores pagos
            </div>
            <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
              Cobertura no período ({periodLabel(period)}): {paidCopies.length} de{' '}
              {acquiredInPeriodCopies.length} exemplares com valor informado
            </div>
          </div>
          {acquisitionsOpen ? (
            <ChevronUp className="w-4 h-4 text-[#6e7887] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6e7887] shrink-0" />
          )}
        </button>

        {acquisitionsOpen && (
          <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-[#eef0f3] dark:border-[#222b36] grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
            <div>
              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Exemplares adquiridos
              </div>
              <div className="font-mono-num text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
                {acquiredInPeriodCopies.length}
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Valor registrado (soma)
              </div>
              <div className="font-mono-num text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
                {paidCopies.length > 0 ? formatCurrencyBRL(totalPaid) : '—'}
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Exemplares sem valor pago
              </div>
              <div className="font-mono-num text-[22px] font-semibold text-[#b47b1e] dark:text-[#e0a749] mt-0.5">
                {acquiredInPeriodCopies.length - paidCopies.length}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

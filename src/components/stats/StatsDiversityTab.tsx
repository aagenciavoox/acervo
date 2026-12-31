import { useMemo } from 'react';
import {
  DiversityUnit,
  PeriodFilter,
  STATS_AUTHORS,
  computeDiversityReport,
} from '../../data/statsPreview';
import { formatPercentBR } from '../../lib/analytics';
import {
  ContextStrip,
  PERIOD_OPTIONS,
  Panel,
  SegmentedControl,
  periodLabel,
  unitLabel,
} from './StatsShared';

interface StatsDiversityTabProps {
  unit: DiversityUnit;
  period: PeriodFilter;
  showTable: boolean;
  denominator: 'disponivel' | 'elegivel';
  onChangeUnit: (u: DiversityUnit) => void;
  onChangePeriod: (p: PeriodFilter) => void;
  onToggleShowTable: () => void;
  onChangeDenominator: (d: 'disponivel' | 'elegivel') => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
}

const REGION_COORDS: Array<{ id: string; label: string; x: number; y: number; w: number; h: number }> = [
  { id: 'América do Sul', label: 'América do Sul', x: 105, y: 122, w: 68, h: 78 },
  { id: 'Europa', label: 'Europa', x: 242, y: 40, w: 72, h: 52 },
  { id: 'África', label: 'África', x: 240, y: 100, w: 74, h: 78 },
  { id: 'Ásia', label: 'Ásia', x: 324, y: 44, w: 122, h: 86 },
];

export function StatsDiversityTab({
  unit,
  period,
  showTable,
  denominator,
  onChangeUnit,
  onChangePeriod,
  onToggleShowTable,
  onChangeDenominator,
  onOpenDrilldown,
}: StatsDiversityTabProps) {
  const reports = useMemo(
    () => computeDiversityReport(unit, period, denominator),
    [unit, period, denominator]
  );

  const regionReport = reports.find((r) => r.dimension === 'regiao')!;
  const natReport = reports.find((r) => r.dimension === 'nacionalidade')!;

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedControl<DiversityUnit>
          label="Recorte de autoria"
          value={unit}
          onChange={onChangeUnit}
          options={[
            { id: 'autores', label: 'Autores únicos' },
            { id: 'obras', label: 'Obras' },
            { id: 'exemplares', label: 'Exemplares' },
            { id: 'leituras', label: 'Leituras' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<'disponivel' | 'elegivel'>
            label="Denominador do percentual"
            value={denominator}
            onChange={onChangeDenominator}
            options={[
              { id: 'disponivel', label: '% sobre com dado' },
              { id: 'elegivel', label: '% sobre total elegível' },
            ]}
          />
          <SegmentedControl<PeriodFilter>
            label="Período"
            value={period}
            onChange={onChangePeriod}
            options={PERIOD_OPTIONS}
          />
        </div>
      </div>

      <ContextStrip
        period={periodLabel(period)}
        scope="Apenas dados autodeclarados fictícios (nenhuma inferência)"
        unit={unitLabel(unit)}
        basis={
          denominator === 'disponivel'
            ? 'Percentual calculado sobre registros com dado informado'
            : 'Percentual calculado sobre o total elegível (incluindo sem registro)'
        }
      />

      <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
        Dimensões com múltiplas identidades ou dupla nacionalidade (por exemplo,{' '}
        <strong>Helena Vasconcelos</strong>: Brasil e Portugal) aparecem em cada categoria
        declarada; por isso as somas podem ultrapassar 100%. Autores sem informação ficam fora do
        cálculo da dimensão e aparecem apenas na cobertura.
      </p>

      {/* Main horizontal comparative bars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {reports
          .filter((r) => r.dimension !== 'regiao')
          .map((report) => {
            const maxVal = Math.max(1, ...report.buckets.map((b) => b.owned));
            return (
              <Panel
                key={report.dimension}
                title={report.title}
                subtitle={`Cobertura: ${report.withDataTotal} de ${report.eligibleTotal} com registro (${report.missingTotal} em branco)`}
              >
                {report.buckets.length === 0 ? (
                  <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] py-4">
                    Sem dados autodeclarados para este período.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {report.buckets.map((bucket) => (
                      <li key={bucket.key}>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenDrilldown(
                              `${report.title}: ${bucket.label}`,
                              `${bucket.authorIds.length} autor(es) único(s) · ${bucket.workIds.length} obra(s) distinta(s).`,
                              bucket.workIds,
                              `${bucket.owned} ${unitLabel(unit).toLowerCase()} em “Tenho” e ${bucket.read} em “Li”`
                            )
                          }
                          className="w-full text-left group rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                        >
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <span className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] group-hover:text-[#1e5641] dark:group-hover:text-[#6fd1a6] truncate">
                              {bucket.label}
                            </span>
                            <span className="text-[12px] font-mono-num text-[#4e5968] dark:text-[#a7b1bf] whitespace-nowrap">
                              Tenho {bucket.owned} ({formatPercentBR(bucket.pctOwned)}) · Li{' '}
                              {bucket.read}
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-[6px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                              <div
                                className="h-full bg-[#2e5a88] dark:bg-[#5b90c6] rounded-[2px]"
                                style={{ width: `${Math.max(4, (bucket.owned / maxVal) * 100)}%` }}
                              />
                            </div>
                            <div className="h-[5px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                              <div
                                className="h-full bg-[#1e5641] dark:bg-[#3b9c76] rounded-[2px]"
                                style={{
                                  width:
                                    bucket.read > 0
                                      ? `${Math.max(4, (bucket.read / maxVal) * 100)}%`
                                      : '0%',
                                }}
                              />
                            </div>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex items-center gap-4 mt-3.5 pt-2.5 border-t border-[#eef0f3] dark:border-[#222b36] text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2 rounded-[1px] bg-[#2e5a88] dark:bg-[#5b90c6]" />
                    <span>Tenho</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2 rounded-[1px] bg-[#1e5641] dark:bg-[#3b9c76]" />
                    <span>Li</span>
                  </span>
                  {report.allowMultiple && <span>Aceita múltiplas identidades</span>}
                </div>
              </Panel>
            );
          })}

        {/* Schematic geographic map with accessible table alternative */}
        <Panel
          title="Mapa geográfico esquemático"
          subtitle={`Cobertura: ${regionReport.withDataTotal} de ${regionReport.eligibleTotal} com região declarada`}
          action={
            <button
              type="button"
              onClick={onToggleShowTable}
              className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline focus:outline-none"
            >
              {showTable ? 'Ver mapa' : 'Ver em tabela'}
            </button>
          }
        >
          {showTable ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                    <th className="py-2 pr-3 font-medium">Região</th>
                    <th className="py-2 px-3 font-medium text-right">Tenho</th>
                    <th className="py-2 px-3 font-medium text-right">Li</th>
                    <th className="py-2 pl-3 font-medium text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] tabular-nums">
                  {regionReport.buckets.map((b) => (
                    <tr key={b.key}>
                      <td className="py-2 pr-3">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenDrilldown(
                              `Região: ${b.label}`,
                              `${b.authorIds.length} autor(es) · ${b.workIds.length} obra(s).`,
                              b.workIds,
                              `${b.owned} ${unitLabel(unit).toLowerCase()} na região`
                            )
                          }
                          className="text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline"
                        >
                          {b.label}
                        </button>
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num">{b.owned}</td>
                      <td className="py-2 px-3 text-right font-mono-num">{b.read}</td>
                      <td className="py-2 pl-3 text-right font-mono-num">{formatPercentBR(b.pctOwned)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-2">
              <svg
                viewBox="0 0 500 220"
                className="w-full h-auto rounded-[5px] border border-[#eef0f3] dark:border-[#222b36] bg-[#f7f8f9] dark:bg-[#0e1217]"
                role="img"
                aria-label="Mapa esquemático por região geográfica com contagens clicáveis"
              >
                {REGION_COORDS.map((reg) => {
                  const found = regionReport.buckets.find((b) => b.key === reg.id);
                  const count = found?.owned ?? 0;
                  const fill =
                    count >= 4
                      ? '#1e5641'
                      : count >= 2
                        ? '#2e6f56'
                        : count === 1
                          ? '#78a895'
                          : '#dce1e7';
                  return (
                    <g
                      key={reg.id}
                      className="cursor-pointer"
                      onClick={() => {
                        if (!found) return;
                        onOpenDrilldown(
                          `Região: ${reg.label}`,
                          `${found.authorIds.length} autor(es) · ${found.workIds.length} obra(s).`,
                          found.workIds,
                          `${found.owned} ${unitLabel(unit).toLowerCase()} na região`
                        );
                      }}
                    >
                      <rect
                        x={reg.x}
                        y={reg.y}
                        width={reg.w}
                        height={reg.h}
                        rx="6"
                        fill={fill}
                        opacity={count > 0 ? 0.92 : 0.55}
                      />
                      <text
                        x={reg.x + reg.w / 2}
                        y={reg.y + reg.h / 2 - 4}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fill={count >= 2 ? '#ffffff' : '#121820'}
                      >
                        {reg.label}
                      </text>
                      <text
                        x={reg.x + reg.w / 2}
                        y={reg.y + reg.h / 2 + 12}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill={count >= 2 ? '#eaf2ee' : '#1e5641'}
                      >
                        {count}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <p className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                Clique em uma região para listar os registros. Dupla nacionalidade soma uma
                presença em cada país (ex.: Brasil e Portugal = {natReport.buckets.find((b) => b.key === 'Portugal')?.owned ?? 0} em Portugal).
              </p>
            </div>
          )}
        </Panel>
      </div>

      {/* People coverage reference list */}
      <Panel
        title="Pessoas na amostra e cobertura"
        subtitle={`${STATS_AUTHORS.filter((a) => !a.hasPublicInfo).length} de ${STATS_AUTHORS.length} autores sem informação pública completa`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[#6e7887] dark:text-[#8b98a8]">
                <th className="py-2 pr-3 font-medium">Pessoa</th>
                <th className="py-2 px-3 font-medium">Gênero</th>
                <th className="py-2 px-3 font-medium">Identidade étnico-racial</th>
                <th className="py-2 pl-3 font-medium">Nacionalidade(s)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
              {STATS_AUTHORS.map((author) => (
                <tr key={author.id}>
                  <td className="py-2 pr-3 font-medium text-[#121820] dark:text-[#e8edf3]">
                    {author.name}
                  </td>
                  <td className="py-2 px-3 text-[#4e5968] dark:text-[#a7b1bf]">
                    {author.gender ?? 'Não informado'}
                  </td>
                  <td className="py-2 px-3 text-[#4e5968] dark:text-[#a7b1bf]">
                    {author.ethnicIdentity?.join(', ') ?? 'Não informado'}
                  </td>
                  <td className="py-2 pl-3 text-[#4e5968] dark:text-[#a7b1bf]">
                    {author.nationalities?.join(', ') ?? 'Não informado'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

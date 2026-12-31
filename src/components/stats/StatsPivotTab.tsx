import { useState } from 'react';
import { Bookmark, Download, Table2 } from 'lucide-react';
import {
  AnalysisUnit,
  PeriodFilter,
  PivotColMode,
  PivotDimension,
  PivotMetric,
  STATS_WORKS,
  SavedPivotAnalysis,
  computePivotTable,
  isPivotCombinationCompatible,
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

interface StatsPivotTabProps {
  config: {
    unit: AnalysisUnit;
    rowDim: PivotDimension;
    colMode: PivotColMode;
    metric: PivotMetric;
    period: PeriodFilter;
    genreFilter: string;
    format: 'tabela' | 'barras' | 'matriz';
    mobilePane: 'configurar' | 'resultado';
  };
  savedAnalyses: SavedPivotAnalysis[];
  onChangeConfig: (patch: Partial<StatsPivotTabProps['config']>) => void;
  onSaveAnalysis: (name: string) => void;
  onLoadAnalysis: (analysis: SavedPivotAnalysis) => void;
  onOpenExportPreview: (csvText: string) => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
}

const DIM_LABELS: Record<PivotDimension, string> = {
  genero: 'Gênero',
  autoria: 'Autoria',
  idioma: 'Idioma',
  tema: 'Tema',
  estante: 'Estante',
};

export function StatsPivotTab({
  config,
  savedAnalyses,
  onChangeConfig,
  onSaveAnalysis,
  onLoadAnalysis,
  onOpenExportPreview,
  onOpenDrilldown,
}: StatsPivotTabProps) {
  const [saveName, setSaveName] = useState('');
  const genres = [...new Set(STATS_WORKS.flatMap((w) => w.genres))].sort();
  const compatibility = isPivotCombinationCompatible(config.unit, config.colMode, config.metric);
  const rows = computePivotTable({
    unit: config.unit,
    rowDim: config.rowDim,
    period: config.period,
    genreFilter: config.genreFilter,
  });

  const maxOwned = Math.max(1, ...rows.map((r) => r.owned));

  const buildCsv = () => {
    const header = [DIM_LABELS[config.rowDim], 'Tenho', 'Li', 'Percentual lido', 'Média pág.', 'Mediana pág.', 'Soma pág.'].join(',');
    const body = rows.map((r) =>
      [
        `"${r.label}"`,
        r.owned,
        r.read,
        `${r.pctRead}%`,
        r.avgPages !== null ? Math.round(r.avgPages) : '',
        r.medianPages !== null ? Math.round(r.medianPages) : '',
        r.sumPages,
      ].join(',')
    );
    return [header, ...body].join('\n');
  };

  const metricLabel =
    config.metric === 'contagem'
      ? 'Contagem distinta'
      : config.metric === 'percentual'
        ? 'Percentual'
        : config.metric === 'media_paginas'
          ? 'Média de páginas'
          : config.metric === 'mediana_paginas'
            ? 'Mediana de páginas'
            : config.metric === 'soma_paginas'
              ? 'Soma de páginas'
              : 'Taxa lida';

  const configPanel = (
    <Panel title="Configurar relatório" subtitle="Escolha eixos, métrica e formato.">
      <div className="space-y-3.5 text-[12.5px]">
        <label className="block space-y-1">
          <span className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">Unidade de análise</span>
          <select
            value={config.unit}
            onChange={(e) => onChangeConfig({ unit: e.target.value as AnalysisUnit })}
            className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px]"
          >
            <option value="obras">Obras</option>
            <option value="exemplares">Exemplares</option>
            <option value="edicoes">Edições</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">Linhas</span>
          <select
            value={config.rowDim}
            onChange={(e) => onChangeConfig({ rowDim: e.target.value as PivotDimension })}
            className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px]"
          >
            {(Object.keys(DIM_LABELS) as PivotDimension[]).map((k) => (
              <option key={k} value={k}>
                {DIM_LABELS[k]}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">Colunas</span>
          <select
            value={config.colMode}
            onChange={(e) => onChangeConfig({ colMode: e.target.value as PivotColMode })}
            className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px]"
          >
            <option value="tenho_li_pct">Tenho, Li e % lido</option>
            <option value="status">Por estado de leitura</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">Métrica principal</span>
          <select
            value={config.metric}
            onChange={(e) => onChangeConfig({ metric: e.target.value as PivotMetric })}
            className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px]"
          >
            <option value="contagem">Contagem distinta</option>
            <option value="percentual">Percentual</option>
            <option value="taxa_lida">Taxa lida</option>
            <option value="media_paginas">Média de páginas</option>
            <option value="mediana_paginas">Mediana de páginas</option>
            <option value="soma_paginas">Soma de páginas</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">Período</span>
          <select
            value={config.period}
            onChange={(e) => onChangeConfig({ period: e.target.value as PeriodFilter })}
            className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px]"
          >
            {PERIOD_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">Filtro de gênero</span>
          <select
            value={config.genreFilter}
            onChange={(e) => onChangeConfig({ genreFilter: e.target.value })}
            className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px]"
          >
            <option value="todos">Todos os gêneros</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-1.5">
          <span className="font-medium text-[#4e5968] dark:text-[#a7b1bf]">Formato</span>
          <SegmentedControl<'tabela' | 'barras' | 'matriz'>
            label="Formato de exibição"
            value={config.format}
            onChange={(format) => onChangeConfig({ format })}
            options={[
              { id: 'tabela', label: 'Tabela' },
              { id: 'barras', label: 'Barras' },
              { id: 'matriz', label: 'Matriz' },
            ]}
          />
        </div>

        <div className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Nome da análise"
              aria-label="Nome para salvar análise"
              className="min-w-0 flex-1 h-8 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px]"
            />
            <button
              type="button"
              onClick={() => {
                onSaveAnalysis(
                  saveName.trim() || `${DIM_LABELS[config.rowDim]} · ${metricLabel}`
                );
                setSaveName('');
              }}
              className="h-8 px-2.5 inline-flex items-center gap-1 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[12px] font-medium whitespace-nowrap"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Salvar</span>
            </button>
          </div>
          {savedAnalyses.length > 0 && (
            <ul className="space-y-1 pt-1">
              {savedAnalyses.map((sa) => (
                <li key={sa.id}>
                  <button
                    type="button"
                    onClick={() => onLoadAnalysis(sa)}
                    className="w-full text-left text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline truncate"
                  >
                    {sa.name} ({sa.createdAt})
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );

  const resultPanel = (
    <Panel
      title={`${DIM_LABELS[config.rowDim]} × ${
        config.colMode === 'tenho_li_pct' ? 'Tenho, Li e % lido' : 'Estado de leitura'
      }`}
      subtitle={`Métrica: ${metricLabel} · clique em um valor para abrir os registros`}
      action={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onOpenDrilldown(
                'Registros da análise cruzada',
                `Recorte atual: ${DIM_LABELS[config.rowDim]} · ${unitLabel(config.unit)}.`,
                [...new Set(rows.flatMap((r) => r.workIds))],
                `${rows.length} linha(s) calculada(s)`
              )
            }
            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] whitespace-nowrap"
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Abrir registros</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenExportPreview(buildCsv())}
            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Prévia CSV</span>
          </button>
        </div>
      }
    >
      {!compatibility.compatible ? (
        <div
          role="alert"
          className="p-4 rounded-[5px] border border-[#b47b1e]/40 bg-[#fdf8ef] dark:bg-[#2a2216] text-[13px] text-[#7c5312] dark:text-[#f0c06c]"
        >
          <strong className="block font-semibold mb-1">Combinação indisponível</strong>
          <span>{compatibility.reason}</span>
        </div>
      ) : config.format === 'tabela' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                <th className="py-2 pr-3 font-medium">{DIM_LABELS[config.rowDim]}</th>
                {config.colMode === 'tenho_li_pct' ? (
                  <>
                    <th className="py-2 px-2 font-medium text-right">Tenho</th>
                    <th className="py-2 px-2 font-medium text-right">Li</th>
                    <th className="py-2 px-2 font-medium text-right">% lido</th>
                    <th className="py-2 pl-2 font-medium text-right">Pág. (média)</th>
                  </>
                ) : (
                  <>
                    <th className="py-2 px-2 font-medium text-right">Lidas</th>
                    <th className="py-2 px-2 font-medium text-right">Lendo</th>
                    <th className="py-2 px-2 font-medium text-right">Não lidas</th>
                    <th className="py-2 pl-2 font-medium text-right">Aband.</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] tabular-nums">
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className="py-2.5 pr-3 font-medium text-[#121820] dark:text-[#e8edf3]">
                    {r.label}
                  </td>
                  {config.colMode === 'tenho_li_pct' ? (
                    <>
                      <td className="py-2.5 px-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenDrilldown(
                              `${DIM_LABELS[config.rowDim]}: ${r.label}`,
                              `Retorne ao relatório para preservar suas colunas e filtros.`,
                              r.workIds,
                              `${r.owned} ${unitLabel(config.unit).toLowerCase()} em “Tenho”`
                            )
                          }
                          className="font-mono-num font-semibold text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                        >
                          {r.owned}
                        </button>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num">{r.read}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num font-semibold">
                        {formatPercentBR(r.pctRead)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                        {r.avgPages !== null ? formatNumberBR(Math.round(r.avgPages)) : '—'}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-2.5 px-2 text-right font-mono-num">{r.read}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num">{r.reading}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num">{r.unread}</td>
                      <td className="py-2.5 pl-2 text-right font-mono-num">{r.abandoned}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : config.format === 'barras' ? (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.key}>
              <button
                type="button"
                onClick={() =>
                  onOpenDrilldown(
                    `${DIM_LABELS[config.rowDim]}: ${r.label}`,
                    `Clique em voltar para manter o gráfico configurado.`,
                    r.workIds,
                    `Tenho ${r.owned} · Li ${r.read} (${formatPercentBR(r.pctRead)})`
                  )
                }
                className="w-full text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
              >
                <div className="flex justify-between text-[12.5px] mb-1 tabular-nums">
                  <span className="font-medium text-[#121820] dark:text-[#e8edf3]">{r.label}</span>
                  <span className="font-mono-num text-[#4e5968] dark:text-[#a7b1bf]">
                    {r.read}/{r.owned} ({formatPercentBR(r.pctRead)})
                  </span>
                </div>
                <div className="h-[7px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-[#1e5641] dark:bg-[#3b9c76] rounded-[2px]"
                    style={{ width: `${Math.max(4, (r.owned / maxOwned) * 100)}%` }}
                  />
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {rows.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() =>
                onOpenDrilldown(
                  `${DIM_LABELS[config.rowDim]}: ${r.label}`,
                  `Célula da matriz dinâmica.`,
                  r.workIds,
                  `${r.read}/${r.owned} · ${formatPercentBR(r.pctRead)} lido`
                )
              }
              className="p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] text-left hover:border-[#1e5641] transition-colors"
              style={{
                backgroundColor:
                  r.pctRead >= 80
                    ? 'rgba(30, 86, 65, 0.16)'
                    : r.pctRead >= 40
                      ? 'rgba(30, 86, 65, 0.08)'
                      : undefined,
              }}
            >
              <div className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                {r.label}
              </div>
              <div className="font-mono-num text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mt-1">
                {r.owned} · {formatPercentBR(r.pctRead)} lido
              </div>
            </button>
          ))}
        </div>
      )}
    </Panel>
  );

  return (
    <div className="space-y-5">
      <ContextStrip
        period={periodLabel(config.period)}
        scope={`Linhas: ${DIM_LABELS[config.rowDim]} · Gênero: ${config.genreFilter === 'todos' ? 'Todos' : config.genreFilter}`}
        unit={unitLabel(config.unit)}
        basis={`${rows.length} grupo(s) · salva configurações apenas em memória`}
      />

      {/* Mobile toggle between Configurar and Resultado */}
      <div className="lg:hidden">
        <SegmentedControl<'configurar' | 'resultado'>
          label="Alternar entre configuração e resultado"
          value={config.mobilePane}
          onChange={(mobilePane) => onChangeConfig({ mobilePane })}
          options={[
            { id: 'configurar', label: 'Configurar' },
            { id: 'resultado', label: 'Resultado' },
          ]}
        />
      </div>

      {/* Desktop side-by-side */}
      <div className="hidden lg:grid lg:grid-cols-[280px_minmax(0,1fr)] gap-4 items-start">
        {configPanel}
        {resultPanel}
      </div>

      {/* Mobile active pane */}
      <div className="lg:hidden">
        {config.mobilePane === 'configurar' ? configPanel : resultPanel}
      </div>
    </div>
  );
}

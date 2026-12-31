import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  STATS_SERIES,
  STATS_WORKS,
  computeSeriesHealth,
} from '../../data/statsPreview';
import { formatNumberBR } from '../../lib/analytics';
import { ContextStrip, Panel } from './StatsShared';

interface StatsSeriesTabProps {
  expandedSeriesIds: string[];
  onToggleExpand: (id: string) => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
}

export function StatsSeriesTab({
  expandedSeriesIds,
  onToggleExpand,
  onOpenDrilldown,
}: StatsSeriesTabProps) {
  const summaries = STATS_SERIES.map(computeSeriesHealth);
  const standalones = STATS_WORKS.filter((w) => w.isStandalone);
  const missingCount = summaries.filter((s) => s.missingPublishedRequiredCount > 0).length;
  const ongoingCount = summaries.filter((s) => !s.editorialClosed).length;
  const closedCount = summaries.filter((s) => s.editorialClosed).length;
  const startedCount = summaries.filter((s) => s.startedReading).length;
  const notStartedCount = summaries.filter((s) => s.notStarted).length;

  return (
    <div className="space-y-5">
      <ContextStrip
        scope="Séries editoriais e obras independentes"
        unit="Volumes obrigatórios publicados (extras separados)"
        basis="Em dia com publicados não equivale a série editorial encerrada"
      />

      {/* Quick overview strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] divide-y sm:divide-y-0 sm:divide-x divide-[#e3e6ea] dark:divide-[#26303d] tabular-nums">
        {[
          { label: 'Com faltantes', value: missingCount },
          { label: 'Em publicação', value: ongoingCount },
          { label: 'Finalizadas', value: closedCount },
          { label: 'Começadas', value: startedCount },
          { label: 'Não iniciadas', value: notStartedCount },
          { label: 'Independentes', value: standalones.length },
        ].map((kpi) => (
          <div key={kpi.label} className="p-3.5">
            <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">{kpi.label}</div>
            <div className="font-mono-num text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Column comparison: physical collection vs reading progress */}
      <Panel
        title="Coleção física × avanço de leitura"
        subtitle="Clique em uma série abaixo para expandir volumes obrigatórios e extras."
      >
        <div className="space-y-4">
          {summaries.map((item) => {
            const expanded = expandedSeriesIds.includes(item.series.id);
            const totalReq = Math.max(1, item.publishedRequiredCount);
            const ownedPct = Math.round((item.ownedPublishedRequiredCount / totalReq) * 100);
            const readPct = Math.round((item.readPublishedRequiredCount / totalReq) * 100);

            return (
              <div
                key={item.series.id}
                className="border border-[#e3e6ea] dark:border-[#26303d] rounded-[5px] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => onToggleExpand(item.series.id)}
                  className="w-full p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e5641]/40"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {expanded ? (
                      <ChevronDown className="w-4 h-4 mt-1 text-[#6e7887] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 mt-1 text-[#6e7887] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                        {item.series.name}
                      </div>
                      <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
                        {item.series.universe} ·{' '}
                        {item.editorialClosed ? 'Editorial encerrada' : 'Em publicação'} ·{' '}
                        {item.upToDateWithPublished
                          ? 'Em dia com os publicados'
                          : `${item.missingPublishedRequiredCount} faltante(s)`}{' '}
                        · {item.notStarted ? 'Não iniciada' : 'Iniciada'} ·{' '}
                        {formatNumberBR(item.remainingKnownPages)} pág. restantes conhecidas
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 pl-6 md:pl-0 tabular-nums">
                    <div className="w-28">
                      <div className="flex justify-between text-[11px] text-[#6e7887] dark:text-[#8b98a8] mb-0.5">
                        <span>Na estante</span>
                        <span className="font-mono-num">
                          {item.ownedPublishedRequiredCount}/{item.publishedRequiredCount}
                        </span>
                      </div>
                      <div className="h-[6px] bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                        <div
                          className="h-full bg-[#2e5a88] dark:bg-[#5b90c6]"
                          style={{ width: `${ownedPct}%` }}
                        />
                      </div>
                    </div>
                    <div className="w-28">
                      <div className="flex justify-between text-[11px] text-[#6e7887] dark:text-[#8b98a8] mb-0.5">
                        <span>Lidos</span>
                        <span className="font-mono-num">
                          {item.readPublishedRequiredCount}/{item.publishedRequiredCount}
                        </span>
                      </div>
                      <div className="h-[6px] bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                        <div
                          className="h-full bg-[#1e5641] dark:bg-[#3b9c76]"
                          style={{ width: `${readPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-[#eef0f3] dark:border-[#222b36] px-4 py-3 bg-[#fafbfc] dark:bg-[#12171e] overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[12.5px]">
                      <thead>
                        <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[#6e7887] dark:text-[#8b98a8]">
                          <th className="py-1.5 pr-3 font-medium">Vol.</th>
                          <th className="py-1.5 px-2 font-medium">Título</th>
                          <th className="py-1.5 px-2 font-medium">Tipo</th>
                          <th className="py-1.5 px-2 font-medium">Publicação</th>
                          <th className="py-1.5 px-2 font-medium">Estante</th>
                          <th className="py-1.5 px-2 font-medium">Leitura</th>
                          <th className="py-1.5 pl-2 font-medium text-right">Páginas</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] tabular-nums">
                        {item.series.volumes.map((v) => (
                          <tr key={`${item.series.id}-${v.number}`}>
                            <td className="py-2 pr-3 font-mono-num">{v.number}</td>
                            <td className="py-2 px-2 font-medium text-[#121820] dark:text-[#e8edf3]">
                              {v.title}
                            </td>
                            <td className="py-2 px-2 text-[#6e7887] dark:text-[#8b98a8]">
                              {v.required ? 'Obrigatório' : 'Extra'}
                            </td>
                            <td className="py-2 px-2">
                              {v.published ? 'Publicado' : 'Anunciado'}
                            </td>
                            <td className="py-2 px-2">{v.owned ? 'Na estante' : 'Faltante'}</td>
                            <td className="py-2 px-2">{v.read ? 'Lido' : 'Não lido'}</td>
                            <td className="py-2 pl-2 text-right font-mono-num">
                              {v.pages !== null ? v.pages : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            onOpenDrilldown(
              'Obras independentes',
              'Títulos sem vínculo com série editorial na amostra.',
              standalones.map((w) => w.id),
              `${standalones.length} obra(s) independente(s)`
            )
          }
          className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
        >
          Ver {standalones.length} obras independentes
        </button>
      </div>
    </div>
  );
}

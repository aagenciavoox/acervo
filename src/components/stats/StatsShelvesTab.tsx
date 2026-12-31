import { useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import {
  MeasurementStatus,
  STATS_BOOKCASES,
  STATS_COPIES,
  STATS_WORKS,
  computeShelfOccupancy,
  formatCmBR,
} from '../../data/statsPreview';
import { formatPercentBR } from '../../lib/analytics';
import { ContextStrip, Panel } from './StatsShared';

interface StatsShelvesTabProps {
  selectedBookcaseId: string | null;
  relocationApplied: Record<string, string>;
  onSelectBookcase: (id: string) => void;
  onSimulateMove: (copyId: string, targetShelfCode: string) => void;
  onResetSimulation: () => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
}

const STATUS_LABELS: Record<MeasurementStatus, string> = {
  completa: 'Medição completa',
  parcial: 'Medição parcial',
  estimativa: 'Estimativa',
  sem_medidas: 'Sem medidas',
};

const STATUS_BAR_COLORS: Record<MeasurementStatus, string> = {
  completa: 'bg-[#1e5641] dark:bg-[#3b9c76]',
  parcial: 'bg-[#b47b1e] dark:bg-[#e0a749]',
  estimativa: 'bg-[#2e5a88] dark:bg-[#5b90c6]',
  sem_medidas: 'bg-[#9aa3b2] dark:bg-[#4c5666]',
};

export function StatsShelvesTab({
  selectedBookcaseId,
  relocationApplied,
  onSelectBookcase,
  onSimulateMove,
  onResetSimulation,
  onOpenDrilldown,
}: StatsShelvesTabProps) {
  const [simOpen, setSimOpen] = useState(false);
  const [simCopyId, setSimCopyId] = useState('cp-np-1');
  const [simTargetShelf, setSimTargetShelf] = useState('E02-P01');

  const bookcaseRows = STATS_BOOKCASES.map((bc) => {
    const shelfStats = bc.shelves.map((s) => computeShelfOccupancy(s, relocationApplied));
    const totalCopies = shelfStats.reduce((sum, s) => sum + s.copies.length, 0);
    const totalMeasuredCm = Math.round(
      shelfStats.reduce((sum, s) => sum + s.measuredWidthCm, 0) * 10
    ) / 10;
    const overallStatus: MeasurementStatus = shelfStats.some((s) => s.effectiveStatus === 'sem_medidas')
      ? 'sem_medidas'
      : shelfStats.some((s) => s.effectiveStatus === 'parcial')
        ? 'parcial'
        : shelfStats.some((s) => s.effectiveStatus === 'estimativa')
          ? 'estimativa'
          : 'completa';
    return { bookcase: bc, shelfStats, totalCopies, totalMeasuredCm, overallStatus };
  });

  const maxCm = Math.max(1, ...bookcaseRows.map((b) => b.totalMeasuredCm));
  const selectedRow =
    bookcaseRows.find((b) => b.bookcase.id === selectedBookcaseId) ?? bookcaseRows[1];

  const copiesWithoutLocation = STATS_COPIES.filter(
    (c) => (relocationApplied[c.id] ?? c.shelfCode) === null
  );
  const copiesMissingMeasure = STATS_COPIES.filter((c) => c.spineWidthCm === null);
  const knownOutsideCm = Math.round(
    copiesWithoutLocation.reduce((acc, c) => acc + (c.spineWidthCm ?? 0), 0) * 10
  ) / 10;
  const allShelves = STATS_BOOKCASES.flatMap((b) => b.shelves);
  const worksById = new Map(STATS_WORKS.map((w) => [w.id, w]));
  const simulatedCount = Object.keys(relocationApplied).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
          {(Object.keys(STATUS_LABELS) as MeasurementStatus[]).map((status) => (
            <span key={status} className="inline-flex items-center gap-1.5">
              <span className={`w-2.5 h-2 rounded-[1px] ${STATUS_BAR_COLORS[status]}`} />
              <span>{STATUS_LABELS[status]}</span>
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSimOpen((v) => !v)}
          className="self-start sm:self-auto h-9 px-3 inline-flex items-center gap-1.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[12.5px] font-medium whitespace-nowrap"
        >
          <ArrowRightLeft className="w-3.5 h-3.5" />
          <span>Simular realocação</span>
        </button>
      </div>

      <ContextStrip
        scope="As 10 estantes (E01–E10) e exemplares fora das prateleiras"
        unit="Centímetros medidos (separados da contagem de lombadas)"
        basis={
          simulatedCount > 0
            ? `Simulação ativa em memória: ${simulatedCount} exemplar(es) movido(s)`
            : 'Medidas parciais não exibem vagas exatas'
        }
      />

      {simOpen && (
        <Panel
          title="Simulação de realocação (apenas em memória)"
          subtitle="Nenhuma alteração é gravada no catálogo real."
          action={
            simulatedCount > 0 ? (
              <button
                type="button"
                onClick={onResetSimulation}
                className="text-[12px] font-medium text-[#8b2635] dark:text-[#f08b97] hover:underline"
              >
                Desfazer simulação
              </button>
            ) : undefined
          }
        >
          <div className="flex flex-col md:flex-row md:items-end gap-3">
            <label className="flex-1 text-[12.5px] space-y-1">
              <span className="text-[#4e5968] dark:text-[#a7b1bf]">Exemplar</span>
              <select
                value={simCopyId}
                onChange={(e) => setSimCopyId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px]"
              >
                {STATS_COPIES.map((c) => {
                  const title = worksById.get(c.workId)?.title ?? c.id;
                  const loc = relocationApplied[c.id] ?? c.shelfCode ?? 'Sem local';
                  return (
                    <option key={c.id} value={c.id}>
                      {title} ({loc} · {c.spineWidthCm !== null ? formatCmBR(c.spineWidthCm) : 'sem medida'})
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="w-full md:w-44 text-[12.5px] space-y-1">
              <span className="text-[#4e5968] dark:text-[#a7b1bf]">Prateleira destino</span>
              <select
                value={simTargetShelf}
                onChange={(e) => setSimTargetShelf(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px]"
              >
                {allShelves.map((s) => (
                  <option key={s.id} value={s.code}>
                    {s.code}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => onSimulateMove(simCopyId, simTargetShelf)}
              className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[13px] font-medium whitespace-nowrap"
            >
              Aplicar simulação
            </button>
          </div>
        </Panel>
      )}

      {/* Summary strip for unlocated / missing measurements */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Panel title="Sem localização" subtitle="Exemplares fora das estantes">
          <div className="flex items-baseline justify-between">
            <span className="font-mono-num text-[24px] font-semibold">
              {copiesWithoutLocation.length}
            </span>
            <button
              type="button"
              onClick={() =>
                onOpenDrilldown(
                  'Exemplares sem localização',
                  'Livros atualmente fora das estantes.',
                  [...new Set(copiesWithoutLocation.map((c) => c.workId))],
                  `Espaço conhecido necessário: ${formatCmBR(knownOutsideCm)} (exclui itens sem medida)`
                )
              }
              className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
            >
              Ver lista
            </button>
          </div>
        </Panel>
        <Panel title="Medidas pendentes" subtitle="Sem largura de lombada">
          <div className="flex items-baseline justify-between">
            <span className="font-mono-num text-[24px] font-semibold text-[#b47b1e] dark:text-[#e0a749]">
              {copiesMissingMeasure.length}
            </span>
            <button
              type="button"
              onClick={() =>
                onOpenDrilldown(
                  'Exemplares com medidas pendentes',
                  'Não entram em cálculo exato de ocupação física.',
                  [...new Set(copiesMissingMeasure.map((c) => c.workId))],
                  `${copiesMissingMeasure.length} exemplar(es) sem espessura registrada`
                )
              }
              className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
            >
              Ver lista
            </button>
          </div>
        </Panel>
        <Panel title="Espaço fora das estantes" subtitle="Soma apenas de espessuras conhecidas">
          <div className="font-mono-num text-[24px] font-semibold">{formatCmBR(knownOutsideCm)}</div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <Panel title="As 10 estantes (cm medidos)" subtitle="Clique em uma estante para detalhar prateleiras.">
          <ul className="space-y-2.5">
            {bookcaseRows.map((row) => {
              const active = selectedRow.bookcase.id === row.bookcase.id;
              return (
                <li key={row.bookcase.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectBookcase(row.bookcase.id)}
                    className={`w-full text-left p-2 -mx-2 rounded-[5px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                      active
                        ? 'bg-[#eaf2ee]/70 dark:bg-[#14261f]/70'
                        : 'hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <span className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                        <span className="font-mono-num font-semibold mr-1.5">
                          {row.bookcase.code}
                        </span>
                        {row.bookcase.name}
                        {row.overallStatus === 'sem_medidas' && (
                          <span className="ml-1.5 text-[11px] font-normal text-[#6e7887] dark:text-[#8b98a8]">
                            · contém sem medidas
                          </span>
                        )}
                      </span>
                      <span className="text-[12px] font-mono-num text-[#4e5968] dark:text-[#a7b1bf] whitespace-nowrap">
                        {row.totalMeasuredCm > 0 ? formatCmBR(row.totalMeasuredCm) : '—'} ·{' '}
                        {row.totalCopies} {row.totalCopies === 1 ? 'ex.' : 'exs.'}
                      </span>
                    </div>
                    <div className="h-[7px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                      <div
                        className={`h-full rounded-[2px] ${STATUS_BAR_COLORS[row.overallStatus]}`}
                        style={{
                          width:
                            row.totalMeasuredCm > 0
                              ? `${Math.max(4, (row.totalMeasuredCm / maxCm) * 100)}%`
                              : '0%',
                        }}
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel
          title={`Prateleiras — ${selectedRow.bookcase.code} (${selectedRow.bookcase.name})`}
          subtitle={`${selectedRow.bookcase.room} · ocupação em centímetros separada da contagem`}
        >
          <div className="space-y-3">
            {selectedRow.shelfStats.map((st) => (
              <div
                key={st.shelf.id}
                className="p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] space-y-1.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono-num text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    {st.shelf.code}
                  </span>
                  <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                    {STATUS_LABELS[st.effectiveStatus]}
                  </span>
                </div>
                <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
                  {st.copies.length} {st.copies.length === 1 ? 'exemplar' : 'exemplares'} ·{' '}
                  Largura útil: {formatCmBR(st.shelf.usableWidthCm)} · Lombadas medidas:{' '}
                  <strong>{formatCmBR(st.measuredWidthCm)}</strong>
                </div>
                {st.occupancyPct !== null ? (
                  <>
                    <div className="h-[7px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                      <div
                        className={`h-full rounded-[2px] ${STATUS_BAR_COLORS[st.effectiveStatus]}`}
                        style={{ width: `${Math.min(100, Math.max(4, st.occupancyPct))}%` }}
                      />
                    </div>
                    <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                      Ocupação: <strong>{formatPercentBR(st.occupancyPct)}</strong>
                      {st.freeWidthCm !== null
                        ? ` · Folga livre: ${formatCmBR(st.freeWidthCm)}`
                        : ' · Estimativa (sem vaga exata)'}
                    </div>
                  </>
                ) : (
                  <p className="text-[11.5px] text-[#b47b1e] dark:text-[#e0a749]">
                    Sem vagas exatas: faltam medidas de largura útil ou espessura de lombada.
                  </p>
                )}
                {st.shelf.note && (
                  <p className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">{st.shelf.note}</p>
                )}
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

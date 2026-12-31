import { Eye, EyeOff } from 'lucide-react';
import {
  STATS_AUTHORS,
  STATS_REPRESENTATION,
  STATS_WORKS,
  StatsRepresentationEntry,
} from '../../data/statsPreview';
import { ContextStrip, Panel, SegmentedControl } from './StatsShared';

interface StatsRepresentationTabProps {
  axis: 'todos' | StatsRepresentationEntry['axis'];
  dimension: 'todos' | StatsRepresentationEntry['dimension'];
  revealSpoilers: boolean;
  onChangeAxis: (a: 'todos' | StatsRepresentationEntry['axis']) => void;
  onChangeDimension: (d: 'todos' | StatsRepresentationEntry['dimension']) => void;
  onToggleSpoilers: () => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
}

const AXIS_LABELS: Record<StatsRepresentationEntry['axis'], string> = {
  protagonismo: 'Protagonismo',
  secundarios: 'Secundários',
  culturas: 'Culturas',
  contextos: 'Contextos sociais',
};

const DIM_LABELS: Record<StatsRepresentationEntry['dimension'], string> = {
  racial_etnica: 'Racial e étnica',
  genero: 'Gênero',
  lgbtqia: 'LGBTQIA+',
  religiosa: 'Religiosa',
  deficiencia: 'Deficiência',
  neurodivergencia: 'Neurodivergência',
};

export function StatsRepresentationTab({
  axis,
  dimension,
  revealSpoilers,
  onChangeAxis,
  onChangeDimension,
  onToggleSpoilers,
  onOpenDrilldown,
}: StatsRepresentationTabProps) {
  const filtered = STATS_REPRESENTATION.filter((entry) => {
    if (axis !== 'todos' && entry.axis !== axis) return false;
    if (dimension !== 'todos' && entry.dimension !== dimension) return false;
    return true;
  });

  const classifiedWorkIds = new Set(filtered.map((e) => e.workId));
  const readClassifiedCount = STATS_WORKS.filter(
    (w) => classifiedWorkIds.has(w.id) && w.status === 'lido'
  ).length;
  const authorsById = new Map(STATS_AUTHORS.map((a) => [a.id, a]));

  const summaryByDimension = (Object.keys(DIM_LABELS) as StatsRepresentationEntry['dimension'][]).map(
    (dim) => {
      const entries = STATS_REPRESENTATION.filter(
        (e) => e.dimension === dim && (axis === 'todos' || e.axis === axis)
      );
      const ids = [...new Set(entries.map((e) => e.workId))];
      const readCount = STATS_WORKS.filter((w) => ids.includes(w.id) && w.status === 'lido').length;
      return {
        dimension: dim,
        label: DIM_LABELS[dim],
        classified: ids.length,
        read: readCount,
        totalSample: STATS_WORKS.length,
        workIds: ids,
      };
    }
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedControl
          label="Eixo narrativo"
          value={axis}
          onChange={onChangeAxis}
          options={[
            { id: 'todos', label: 'Todos os eixos' },
            { id: 'protagonismo', label: 'Protagonismo' },
            { id: 'secundarios', label: 'Secundários' },
            { id: 'culturas', label: 'Culturas' },
            { id: 'contextos', label: 'Contextos' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
            <span>Dimensão:</span>
            <select
              value={dimension}
              onChange={(e) =>
                onChangeDimension(e.target.value as 'todos' | StatsRepresentationEntry['dimension'])
              }
              className="h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
            >
              <option value="todos">Todas</option>
              {(Object.keys(DIM_LABELS) as StatsRepresentationEntry['dimension'][]).map((d) => (
                <option key={d} value={d}>
                  {DIM_LABELS[d]}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            aria-pressed={revealSpoilers}
            onClick={onToggleSpoilers}
            className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
          >
            {revealSpoilers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{revealSpoilers ? 'Ocultar spoilers' : 'Revelar spoilers'}</span>
          </button>
        </div>
      </div>

      <ContextStrip
        scope={`Eixo: ${axis === 'todos' ? 'Todos' : AXIS_LABELS[axis]} · Dimensão: ${
          dimension === 'todos' ? 'Todas' : DIM_LABELS[dimension]
        }`}
        unit="Obras distintas"
        basis={`${classifiedWorkIds.size} obra(s) classificada(s) (${readClassifiedCount} lida(s)) em ${STATS_WORKS.length} na amostra`}
      />

      <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
        Apenas marcações fornecidas deliberadamente. A identidade de personagens nunca é atribuída à
        autoria: <strong>Relicário de cinzas</strong> registra representação narrativa enquanto sua
        autoria permanece sem informação pública.
      </p>

      <Panel
        title="Tabela por característica"
        subtitle="Clique no número de obras para abrir os títulos correspondentes."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                <th className="py-2 pr-4 font-medium">Característica</th>
                <th className="py-2 px-3 font-medium text-right">Obras classificadas</th>
                <th className="py-2 px-3 font-medium text-right">Lidas</th>
                <th className="py-2 pl-3 font-medium text-right">Total da amostra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] tabular-nums">
              {summaryByDimension.map((row) => (
                <tr key={row.dimension}>
                  <td className="py-2.5 pr-4 font-medium text-[#121820] dark:text-[#e8edf3]">
                    {row.label}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {row.classified > 0 ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDrilldown(
                            `Representação: ${row.label}`,
                            `Obras com marcação explícita em ${row.label.toLowerCase()}.`,
                            row.workIds,
                            `${row.classified} de ${row.totalSample} obras na amostra`
                          )
                        }
                        className="font-mono-num font-semibold text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                      >
                        {row.classified}
                      </button>
                    ) : (
                      <span className="font-mono-num text-[#6e7887] dark:text-[#8b98a8]">0</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num">{row.read}</td>
                  <td className="py-2.5 pl-3 text-right font-mono-num text-[#6e7887] dark:text-[#8b98a8]">
                    {row.totalSample}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title="Cruzamento explícito: obra × autoria"
        subtitle="Cada eixo rotulado separadamente — sem inferência entre história e quem escreve."
      >
        {filtered.length === 0 ? (
          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] py-4">
            Nenhuma marcação corresponde ao filtro selecionado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[#6e7887] dark:text-[#8b98a8]">
                  <th className="py-2 pr-3 font-medium">Obra</th>
                  <th className="py-2 px-3 font-medium">Eixo narrativo</th>
                  <th className="py-2 px-3 font-medium">Representação registrada</th>
                  <th className="py-2 pl-3 font-medium">Autoria (dado público separado)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {filtered.map((entry, idx) => {
                  const work = STATS_WORKS.find((w) => w.id === entry.workId);
                  if (!work) return null;
                  const author = authorsById.get(work.authorIds[0]);
                  return (
                    <tr key={`${entry.workId}-${entry.dimension}-${idx}`}>
                      <td className="py-2.5 pr-3 font-medium text-[#121820] dark:text-[#e8edf3]">
                        {work.title}
                      </td>
                      <td className="py-2.5 px-3 text-[#4e5968] dark:text-[#a7b1bf]">
                        {AXIS_LABELS[entry.axis]} · {DIM_LABELS[entry.dimension]}
                      </td>
                      <td className="py-2.5 px-3 text-[#121820] dark:text-[#e8edf3]">
                        <div>{entry.label}</div>
                        {entry.hasSpoiler && (
                          <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                            {revealSpoilers
                              ? entry.spoilerDetail
                              : 'Detalhe protegido (spoiler) — ative “Revelar spoilers” para ler.'}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 pl-3 text-[#4e5968] dark:text-[#a7b1bf]">
                        {author?.hasPublicInfo
                          ? `${author.name} (${author.gender ?? '—'})`
                          : `${author?.name ?? '—'} — sem informação pública`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

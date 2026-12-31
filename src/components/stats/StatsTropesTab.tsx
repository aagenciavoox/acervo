import {
  STATS_AUTHORS,
  STATS_COPIES,
  STATS_TROPE_TAGS,
  STATS_WORKS,
  average,
  getSharedTropeWorks,
} from '../../data/statsPreview';
import { ContextStrip, Panel, SegmentedControl } from './StatsShared';

interface StatsTropesTabProps {
  kindFilter: 'todos' | 'recurso' | 'dinamica_romantica';
  genreFilter: string;
  authorFilter: string;
  favoritesOnly: boolean;
  selectedTropeIds: string[];
  onChangeKindFilter: (k: 'todos' | 'recurso' | 'dinamica_romantica') => void;
  onChangeGenreFilter: (g: string) => void;
  onChangeAuthorFilter: (a: string) => void;
  onToggleFavoritesOnly: () => void;
  onToggleTropeSelection: (id: string) => void;
  onOpenDrilldown: (title: string, subtitle: string, workIds: string[], basisNote: string) => void;
}

export function StatsTropesTab({
  kindFilter,
  genreFilter,
  authorFilter,
  favoritesOnly,
  selectedTropeIds,
  onChangeKindFilter,
  onChangeGenreFilter,
  onChangeAuthorFilter,
  onToggleFavoritesOnly,
  onToggleTropeSelection,
  onOpenDrilldown,
}: StatsTropesTabProps) {
  const genres = [...new Set(STATS_WORKS.flatMap((w) => w.genres))].sort();
  const visibleTropes = STATS_TROPE_TAGS.filter(
    (t) => kindFilter === 'todos' || t.kind === kindFilter
  );

  const sharedWorks =
    selectedTropeIds.length > 0
      ? getSharedTropeWorks(selectedTropeIds, genreFilter, authorFilter, favoritesOnly)
      : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <SegmentedControl<'todos' | 'recurso' | 'dinamica_romantica'>
          label="Separar recursos de dinâmicas românticas"
          value={kindFilter}
          onChange={onChangeKindFilter}
          options={[
            { id: 'todos', label: 'Todos' },
            { id: 'recurso', label: 'Recursos narrativos' },
            { id: 'dinamica_romantica', label: 'Dinâmicas românticas' },
          ]}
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

          <select
            aria-label="Filtrar por autor"
            value={authorFilter}
            onChange={(e) => onChangeAuthorFilter(e.target.value)}
            className="h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
          >
            <option value="todos">Todos os autores</option>
            {STATS_AUTHORS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-pressed={favoritesOnly}
            onClick={onToggleFavoritesOnly}
            className={`h-8 px-2.5 rounded-[5px] border text-[12.5px] font-medium transition-colors ${
              favoritesOnly
                ? 'border-[#1e5641] bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                : 'border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf]'
            }`}
          >
            Só favoritos
          </button>
        </div>
      </div>

      <ContextStrip
        scope={`Gênero: ${genreFilter === 'todos' ? 'Todos' : genreFilter}${favoritesOnly ? ' · Favoritos' : ''}`}
        unit="Obras distintas (cópias extras não duplicam contagem)"
        basis="Selecione até dois tropes na tabela para ver os títulos em comum"
      />

      <Panel
        title="Tenho, Li e Avaliei"
        subtitle="Obras com múltiplos exemplares contam apenas uma vez."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                <th className="py-2 pr-3 font-medium">Combinar</th>
                <th className="py-2 px-2 font-medium">Trope</th>
                <th className="py-2 px-2 font-medium">Tipo</th>
                <th className="py-2 px-2 font-medium text-right">Tenho</th>
                <th className="py-2 px-2 font-medium text-right">Li</th>
                <th className="py-2 px-2 font-medium text-right">Avaliei</th>
                <th className="py-2 pl-2 font-medium text-right">Nota média</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0f3] dark:divide-[#222b36] tabular-nums">
              {visibleTropes.map((trope) => {
                const works = getSharedTropeWorks(
                  [trope.id],
                  genreFilter,
                  authorFilter,
                  favoritesOnly
                );
                const readCount = works.filter((w) => w.status === 'lido').length;
                const rated = works.map((w) => w.rating).filter((r): r is number => typeof r === 'number');
                const avg = average(rated);
                const checked = selectedTropeIds.includes(trope.id);
                return (
                  <tr key={trope.id}>
                    <td className="py-2.5 pr-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        aria-label={`Selecionar trope ${trope.label}`}
                        onChange={() => onToggleTropeSelection(trope.id)}
                        className="w-4 h-4 accent-[#1e5641]"
                      />
                    </td>
                    <td className="py-2.5 px-2 font-medium text-[#121820] dark:text-[#e8edf3]">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDrilldown(
                            trope.label,
                            `${works.length} obra(s) única(s) no filtro atual.`,
                            works.map((w) => w.id),
                            `${readCount} lida(s) · ${rated.length} avaliada(s)`
                          )
                        }
                        className="hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline text-left"
                      >
                        {trope.label}
                      </button>
                    </td>
                    <td className="py-2.5 px-2 text-[#6e7887] dark:text-[#8b98a8]">
                      {trope.kind === 'recurso' ? 'Recurso narrativo' : 'Dinâmica romântica'}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-num">{works.length}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num">{readCount}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num">{rated.length}</td>
                    <td className="py-2.5 pl-2 text-right font-mono-num">
                      {avg !== null ? `${avg.toFixed(1).replace('.', ',')} (n=${rated.length})` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      {selectedTropeIds.length > 0 && (
        <Panel
          title="Combinação selecionada"
          subtitle={selectedTropeIds
            .map((id) => STATS_TROPE_TAGS.find((t) => t.id === id)?.label ?? id)
            .join(' + ')}
        >
          {sharedWorks.length === 0 ? (
            <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
              Nenhuma obra reúne todos os tropes selecionados neste filtro.
            </p>
          ) : (
            <ul className="space-y-2 text-[13px] tabular-nums">
              {sharedWorks.map((w) => {
                const copies = STATS_COPIES.filter((c) => c.workId === w.id).length;
                return (
                  <li
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#eef0f3] dark:border-[#222b36] last:border-b-0"
                  >
                    <span className="font-medium text-[#121820] dark:text-[#e8edf3]">
                      {w.title}
                    </span>
                    <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                      Conta 1 obra ({copies} {copies === 1 ? 'exemplar físico' : 'exemplares físicos'})
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Book, Series, SeriesStatus } from '../../types/library';
import { CollectionAnalytics } from '../../lib/analytics';

interface SeriesViewProps {
  analytics: CollectionAnalytics;
  onSelectBook: (book: Book) => void;
  onSaveSeries: (series: Series) => void;
}

export function SeriesView({ analytics, onSelectBook, onSaveSeries }: SeriesViewProps) {
  const [filter, setFilter] = useState<'todas' | 'completa' | 'incompleta' | 'em_andamento' | 'iniciadas'>('todas');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [totalVolumes, setTotalVolumes] = useState('3');
  const [status, setStatus] = useState<SeriesStatus>('em_andamento');

  const { series } = analytics;
  const displayed = series.allSummaries.filter((s) => {
    if (filter === 'completa') return s.isComplete;
    if (filter === 'incompleta') return s.missingVolumes.length > 0;
    if (filter === 'em_andamento') return s.isOngoing;
    if (filter === 'iniciadas') return s.isStartedNotFinished;
    return true;
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
            Séries e coleções
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
            {series.complete.length} completa(s) · {series.incomplete.length} incompleta(s) ·{' '}
            {series.ongoing.length} em andamento · {series.totalMissingVolumes} volume(s) faltante(s)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="h-9 px-3.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] text-white text-[13px] font-medium inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nova série
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#e3e6ea] dark:border-[#26303d] pb-3">
        {[
          { id: 'todas', label: `Todas (${series.allSummaries.length})` },
          { id: 'completa', label: `Completas (${series.complete.length})` },
          { id: 'incompleta', label: `Com volumes faltantes (${series.incomplete.length})` },
          { id: 'em_andamento', label: `Em andamento (${series.ongoing.length})` },
          { id: 'iniciadas', label: `Iniciadas e não finalizadas (${series.startedNotFinished.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id as typeof filter)}
            className={`px-3 py-1.5 rounded-[5px] text-[12.5px] font-medium transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {displayed.length === 0 ? (
        <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-10 text-center space-y-2">
          <p className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            {series.allSummaries.length === 0
              ? 'Nenhuma série cadastrada ainda'
              : 'Nenhuma série encontrada para este filtro'}
          </p>
          <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] max-w-md mx-auto">
            {series.allSummaries.length === 0
              ? 'Cadastre séries ou coleções acima e associe volumes aos livros para acompanhar exemplares disponíveis e faltantes.'
              : 'Tente selecionar outra aba de filtro acima.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {displayed.map((summary) => {
            const { series: s, ownedVolumes, missingVolumes, ownedBooks, readCount } = summary;
            const classificationText = summary.isComplete
              ? 'Completa'
              : summary.isOngoing
              ? 'Em andamento'
              : 'Incompleta';
            const readPct = Math.round(
              (readCount / Math.max(1, s.totalPublishedVolumes)) * 100
            );
            return (
              <div
                key={s.id}
                className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                      {s.name}
                    </h3>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
                      {classificationText} · {ownedVolumes.length} de {s.totalPublishedVolumes} vol.
                      na estante · {readCount} lido(s)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveSeries({
                        ...s,
                        status: s.status === 'em_andamento' ? 'concluida' : 'em_andamento',
                      })
                    }
                    className="text-[11.5px] text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                  >
                    Marcar {s.status === 'em_andamento' ? 'concluída' : 'em andamento'}
                  </button>
                </div>

                {/* Volume blocks */}
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: s.totalPublishedVolumes }, (_, idx) => {
                    const vol = idx + 1;
                    const book = ownedBooks.find((b) => b.seriesVolume === vol);
                    if (!book) {
                      return (
                        <div
                          key={vol}
                          title={`Volume ${vol} faltante`}
                          className="h-8 px-2.5 rounded-[4px] border border-dashed border-[#c7cdd6] dark:border-[#394454] text-[12px] font-mono-num text-[#8b2635] dark:text-[#f08b97] flex items-center"
                        >
                          V{vol} falta
                        </div>
                      );
                    }
                    const isRead = book.status === 'lido';
                    return (
                      <button
                        key={vol}
                        type="button"
                        onClick={() => onSelectBook(book)}
                        title={book.title}
                        className={`h-8 px-2.5 rounded-[4px] text-[12px] font-mono-num transition-colors ${
                          isRead
                            ? 'bg-[#1e5641] text-white hover:bg-[#164231]'
                            : 'bg-[#eef0f3] dark:bg-[#222b36] text-[#121820] dark:text-[#e8edf3] hover:bg-[#e1e5ea] dark:hover:bg-[#2d3847]'
                        }`}
                      >
                        V{vol}
                        {isRead ? ' ✓' : ''}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <div className="h-1.5 w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
                    <div className="h-full bg-[#1e5641]" style={{ width: `${Math.min(100, readPct)}%` }} />
                  </div>
                  <div className="flex justify-between text-[11.5px] text-[#6e7887] dark:text-[#7f8b9b] tabular-nums">
                    <span>Progresso de leitura: {readPct}%</span>
                    {missingVolumes.length > 0 && (
                      <span className="text-[#8b2635] dark:text-[#f08b97]">
                        Falta{missingVolumes.length > 1 ? 'm' : ''}: vol. {missingVolumes.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Nova série"
            className="w-full max-w-md rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Cadastrar série
              </h3>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setCreating(false)}
                className="p-1 rounded hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              className="space-y-3.5 text-[13px]"
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return;
                onSaveSeries({
                  id: `ser-${Date.now()}`,
                  name: name.trim(),
                  totalPublishedVolumes: Math.max(1, parseInt(totalVolumes, 10) || 1),
                  status,
                });
                setName('');
                setCreating(false);
              }}
            >
              <div>
                <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                  Nome da série ou coleção
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Volumes publicados
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={totalVolumes}
                    onChange={(e) => setTotalVolumes(e.target.value)}
                    className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Situação editorial
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as SeriesStatus)}
                    className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
                  >
                    <option value="em_andamento">Em andamento</option>
                    <option value="concluida">Concluída</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="h-9 px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-[5px] bg-[#1e5641] text-white font-medium"
                >
                  Salvar série
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

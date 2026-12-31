import { DragEvent, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Edit3,
  Eye,
  EyeOff,
  GitBranch,
  GripVertical,
  Plus,
} from 'lucide-react';
import { READING_STATUS_SINGULAR } from '../../types/library';
import {
  PreviewCatalogWork,
  PreviewSeries,
  PreviewUniverse,
  ReadingPath,
  UniverseViewMode,
  getNextBookInPath,
  toPreviewCoverBookFromWork,
} from '../../data/seriesPreview';
import { BookCover } from '../BookCover';

interface UniverseDetailPageProps {
  universe: PreviewUniverse;
  seriesList: PreviewSeries[];
  worksById: Map<string, PreviewCatalogWork>;
  viewMode: UniverseViewMode;
  revealAllSpoilers: boolean;
  revealedStepIds: string[];
  returnLabel: string;
  onBack: () => void;
  onChangeViewMode: (mode: UniverseViewMode) => void;
  onSelectPath: (pathId: string) => void;
  onCreatePath: (name: string, description: string) => void;
  onReorderSteps: (pathId: string, fromIndex: number, toIndex: number) => void;
  onToggleRevealAllSpoilers: () => void;
  onToggleStepSpoiler: (stepId: string) => void;
  onOpenSeries: (seriesId: string) => void;
  onOpenBookProvisional: (workId: string, contextLabel: string) => void;
  onEditUniverse: () => void;
}

export function UniverseDetailPage({
  universe,
  seriesList,
  worksById,
  viewMode,
  revealAllSpoilers,
  revealedStepIds,
  returnLabel,
  onBack,
  onChangeViewMode,
  onSelectPath,
  onCreatePath,
  onReorderSteps,
  onToggleRevealAllSpoilers,
  onToggleStepSpoiler,
  onOpenSeries,
  onOpenBookProvisional,
  onEditUniverse,
}: UniverseDetailPageProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const [creatingPath, setCreatingPath] = useState(false);
  const [newPathName, setNewPathName] = useState('');
  const [newPathDesc, setNewPathDesc] = useState('');

  const linkedSeries = useMemo(
    () => seriesList.filter((s) => universe.seriesIds.includes(s.id)),
    [seriesList, universe.seriesIds]
  );

  const standaloneNovels = useMemo(
    () =>
      universe.standaloneWorks
        .filter((ref) => ref.role === 'romance_independente')
        .map((ref) => ({ ref, work: worksById.get(ref.workId) }))
        .filter((item): item is { ref: typeof item.ref; work: PreviewCatalogWork } =>
          Boolean(item.work)
        ),
    [universe.standaloneWorks, worksById]
  );

  const shortTexts = useMemo(
    () =>
      universe.standaloneWorks
        .filter((ref) => ref.role === 'texto_curto')
        .map((ref) => ({ ref, work: worksById.get(ref.workId) }))
        .filter((item): item is { ref: typeof item.ref; work: PreviewCatalogWork } =>
          Boolean(item.work)
        ),
    [universe.standaloneWorks, worksById]
  );

  const allUniverseWorksChrono = useMemo(() => {
    const map = new Map<
      string,
      { work: PreviewCatalogWork; groupLabel: string; volumeLabel?: string }
    >();
    for (const s of linkedSeries) {
      for (const v of s.volumes) {
        if (!v.workId) continue;
        const w = worksById.get(v.workId);
        if (w && !map.has(w.id)) {
          map.set(w.id, {
            work: w,
            groupLabel: s.name,
            volumeLabel: `Vol. ${v.numberLabel}`,
          });
        }
      }
    }
    for (const item of standaloneNovels) {
      if (!map.has(item.work.id)) {
        map.set(item.work.id, { work: item.work, groupLabel: 'Romance independente' });
      }
    }
    for (const item of shortTexts) {
      if (!map.has(item.work.id)) {
        map.set(item.work.id, { work: item.work, groupLabel: 'Texto curto' });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => a.work.publicationYear - b.work.publicationYear
    );
  }, [linkedSeries, standaloneNovels, shortTexts, worksById]);

  const activePath: ReadingPath | undefined =
    universe.readingPaths.find((p) => p.id === universe.activePathId) ??
    universe.readingPaths[0];

  const nextInPath = useMemo(
    () => (activePath ? getNextBookInPath(activePath, worksById) : null),
    [activePath, worksById]
  );

  const handleDragStart = (index: number, e: DragEvent<HTMLLIElement>) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (index: number, e: DragEvent<HTMLLIElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTargetIndex(index);
  };

  const handleDrop = (targetIndex: number, e: DragEvent<HTMLLIElement>) => {
    e.preventDefault();
    if (activePath && dragIndex !== null && dragIndex !== targetIndex) {
      onReorderSteps(activePath.id, dragIndex, targetIndex);
    }
    setDragIndex(null);
    setDropTargetIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDropTargetIndex(null);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Top nav + Edit */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-2 -ml-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] rounded-[5px] self-start focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{returnLabel}</span>
        </button>

        <button
          type="button"
          onClick={onEditUniverse}
          className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <Edit3 className="w-4 h-4" />
          <span>Editar universo</span>
        </button>
      </div>

      {/* Heading */}
      <header className="space-y-2 pb-5 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <h2 className="font-display text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3] leading-tight">
          {universe.name}
        </h2>
        <div className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
          <span>{universe.author}</span>
          <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
            ·
          </span>
          <span>{linkedSeries.length} série(s)</span>
          <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
            ·
          </span>
          <span>{standaloneNovels.length} história(s) independente(s)</span>
          <span aria-hidden="true" className="text-[#c2c8d1] dark:text-[#3b4757]">
            ·
          </span>
          <span>{shortTexts.length} texto(s) curto(s)</span>
        </div>
        <p className="text-[13.5px] text-[#6e7887] dark:text-[#8b98a8] max-w-3xl leading-relaxed">
          {universe.description}
        </p>
      </header>

      {/* View mode switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Modo de visualização do universo"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[6px] bg-[#eceff2] dark:bg-[#1a222c] self-start"
        >
          {[
            { id: 'por_serie' as const, label: 'Por série' },
            { id: 'publicacao' as const, label: 'Publicação' },
            { id: 'personalizada' as const, label: 'Ordem personalizada' },
          ].map((mode) => {
            const active = viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeViewMode(mode.id)}
                className={`min-h-[36px] px-3 rounded-[4px] text-[13px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                  active
                    ? 'bg-white dark:bg-[#151b23] text-[#1e5641] dark:text-[#6fd1a6] shadow-xs'
                    : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
          Mudar a ordem de leitura nunca altera a posição física dos exemplares nas estantes.
        </span>
      </div>

      {/* Mode 1: Por série */}
      {viewMode === 'por_serie' && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Séries vinculadas
            </h3>
            {linkedSeries.length === 0 ? (
              <p className="text-[13.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Nenhuma série vinculada diretamente a este universo.
              </p>
            ) : (
              <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] divide-y divide-[#e3e6ea] dark:divide-[#26303d]">
                {linkedSeries.map((s) => (
                  <div
                    key={s.id}
                    className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenSeries(s.id)}
                        className="text-left font-display text-[17.5px] font-semibold text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6]"
                      >
                        {s.name}
                      </button>
                      <div className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                        {s.volumes.length} volume(s) listado(s) ·{' '}
                        {s.editorialStatus === 'em_publicacao' ? 'Em publicação' : 'Concluída'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenSeries(s.id)}
                      className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] self-start sm:self-center whitespace-nowrap"
                    >
                      Abrir série
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Histórias independentes
            </h3>
            {standaloneNovels.length === 0 ? (
              <p className="text-[13.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Nenhuma história independente vinculada.
              </p>
            ) : (
              <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] divide-y divide-[#e3e6ea] dark:divide-[#26303d]">
                {standaloneNovels.map(({ ref, work }) => (
                  <div
                    key={work.id}
                    className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BookCover
                        book={toPreviewCoverBookFromWork(work)}
                        authorName={work.author}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <div className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                          {work.title}
                        </div>
                        <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                          {work.publicationYear} · {READING_STATUS_SINGULAR[work.readingStatus]} ·{' '}
                          <span className="font-mono-num">
                            {work.shelfLocation ?? 'Sem estante'}
                          </span>
                          {ref.note ? ` · ${ref.note}` : ''}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenBookProvisional(
                          work.id,
                          `Aberto a partir do universo ${universe.name} (por série).`
                        )
                      }
                      className="min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] whitespace-nowrap shrink-0"
                    >
                      Abrir obra
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Textos curtos e novelas
            </h3>
            {shortTexts.length === 0 ? (
              <p className="text-[13.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Nenhum texto curto vinculado.
              </p>
            ) : (
              <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] divide-y divide-[#e3e6ea] dark:divide-[#26303d]">
                {shortTexts.map(({ ref, work }) => (
                  <div
                    key={work.id}
                    className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                        {work.title}
                      </div>
                      <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                        {work.publicationYear} · {work.pages} pág. ·{' '}
                        {READING_STATUS_SINGULAR[work.readingStatus]} ·{' '}
                        <span className="font-mono-num">
                          {work.shelfLocation ?? 'Sem estante'}
                        </span>
                        {ref.note ? ` · ${ref.note}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenBookProvisional(
                          work.id,
                          `Aberto a partir dos textos curtos de ${universe.name}.`
                        )
                      }
                      className="min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] whitespace-nowrap shrink-0"
                    >
                      Abrir obra
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Mode 2: Publicação */}
      {viewMode === 'publicacao' && (
        <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
          <ul className="divide-y divide-[#e3e6ea] dark:divide-[#26303d]">
            {allUniverseWorksChrono.map(({ work, groupLabel, volumeLabel }) => (
              <li
                key={work.id}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#fafbfc] dark:hover:bg-[#1a222c]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono-num text-[13.5px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] w-11 shrink-0">
                    {work.publicationYear}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                      {work.title}
                    </div>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                      {groupLabel}
                      {volumeLabel ? ` · ${volumeLabel}` : ''} ·{' '}
                      {READING_STATUS_SINGULAR[work.readingStatus]} · Estante{' '}
                      <span className="font-mono-num">
                        {work.shelfLocation ?? 'Ausente'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenBookProvisional(
                      work.id,
                      `Aberto a partir da ordem de publicação de ${universe.name}.`
                    )
                  }
                  className="min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] whitespace-nowrap shrink-0"
                >
                  Abrir obra
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Mode 3: Ordem personalizada (Editor de percurso) */}
      {viewMode === 'personalizada' && (
        <div className="space-y-5">
          {/* Path selector & actions */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Percursos de leitura salvos">
              {universe.readingPaths.map((path) => {
                const selected = activePath?.id === path.id;
                return (
                  <button
                    key={path.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectPath(path.id)}
                    className={`min-h-[38px] px-3.5 rounded-[5px] text-[13px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                      selected
                        ? 'bg-[#1e5641] dark:bg-[#2b7a5b] text-white'
                        : 'bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]'
                    }`}
                  >
                    {path.name}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setCreatingPath((v) => !v)}
                className="min-h-[38px] px-3 rounded-[5px] border border-dashed border-[#c7cdd6] dark:border-[#3b4757] text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee]/70 dark:hover:bg-[#14261f] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo percurso</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleRevealAllSpoilers}
              className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] inline-flex items-center gap-1.5 self-start lg:self-auto whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              {revealAllSpoilers ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  <span>Ocultar spoilers</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  <span>Revelar spoilers</span>
                </>
              )}
            </button>
          </div>

          {creatingPath && (
            <form
              className="p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPathName.trim()) return;
                onCreatePath(newPathName.trim(), newPathDesc.trim());
                setNewPathName('');
                setNewPathDesc('');
                setCreatingPath(false);
              }}
            >
              <div className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                Criar novo percurso pessoal (parte da lista atual de obras)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="new-path-name"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Nome do percurso
                  </label>
                  <input
                    id="new-path-name"
                    type="text"
                    required
                    value={newPathName}
                    onChange={(e) => setNewPathName(e.target.value)}
                    placeholder="Ex.: Releitura comentada"
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-path-desc"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Descrição curta
                  </label>
                  <input
                    id="new-path-desc"
                    type="text"
                    value={newPathDesc}
                    onChange={(e) => setNewPathDesc(e.target.value)}
                    placeholder="Objetivo deste roteiro de leitura"
                    className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreatingPath(false)}
                  className="min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[36px] px-3.5 rounded-[5px] bg-[#1e5641] text-white text-[12.5px] font-medium"
                >
                  Criar percurso
                </button>
              </div>
            </form>
          )}

          {activePath && (
            <div className="space-y-4">
              {/* Active path overview + next book */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#fafbfc] dark:bg-[#18202a]">
                <div className="space-y-0.5">
                  <div className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    {activePath.name}
                  </div>
                  <div className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                    {activePath.description || 'Ordem pessoal editável sem alterar estantes.'}
                  </div>
                </div>
                {nextInPath && (
                  <div className="flex items-center gap-2.5 text-[12.5px] shrink-0">
                    <BookOpen className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" aria-hidden="true" />
                    <span className="text-[#4e5968] dark:text-[#a7b1bf]">
                      Próximo livro:{' '}
                      <strong className="font-semibold text-[#121820] dark:text-[#e8edf3]">
                        {nextInPath.work.title}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Editor list */}
              <div className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
                <ul
                  aria-label={`Etapas do percurso ${activePath.name}`}
                  className="divide-y divide-[#e3e6ea] dark:divide-[#26303d]"
                >
                  {activePath.steps.map((step, index) => {
                    const work = worksById.get(step.workId);
                    if (!work) return null;
                    const isNext = nextInPath?.step.id === step.id;
                    const spoilerVisible =
                      !step.hasSpoiler ||
                      revealAllSpoilers ||
                      revealedStepIds.includes(step.id);
                    const isDropTarget = dropTargetIndex === index && dragIndex !== index;

                    return (
                      <li
                        key={step.id}
                        draggable
                        onDragStart={(e) => handleDragStart(index, e)}
                        onDragOver={(e) => handleDragOver(index, e)}
                        onDrop={(e) => handleDrop(index, e)}
                        onDragEnd={handleDragEnd}
                        onKeyDown={(e) => {
                          if (e.altKey && e.key === 'ArrowUp' && index > 0) {
                            e.preventDefault();
                            onReorderSteps(activePath.id, index, index - 1);
                          } else if (
                            e.altKey &&
                            e.key === 'ArrowDown' &&
                            index < activePath.steps.length - 1
                          ) {
                            e.preventDefault();
                            onReorderSteps(activePath.id, index, index + 1);
                          }
                        }}
                        className={`px-4 sm:px-5 py-4 transition-colors ${
                          step.isBranch ? 'pl-9 sm:pl-14 bg-[#fafbfc]/70 dark:bg-[#131921]' : ''
                        } ${
                          isDropTarget
                            ? 'ring-2 ring-inset ring-[#1e5641]/50 bg-[#eaf2ee]/40 dark:bg-[#14261f]/40'
                            : 'hover:bg-[#fafbfc] dark:hover:bg-[#1a222c]'
                        }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-start gap-3.5">
                          {/* Step handle & index */}
                          <div className="flex items-center gap-2 shrink-0 md:pt-0.5">
                            <span
                              aria-hidden="true"
                              className="text-[#8b96a5] dark:text-[#687587] cursor-grab active:cursor-grabbing"
                              title="Arraste para reordenar"
                            >
                              <GripVertical className="w-4 h-4" />
                            </span>
                            <span className="font-mono-num text-[13px] font-semibold w-6 text-[#1e5641] dark:text-[#6fd1a6]">
                              {index + 1}.
                            </span>
                            {step.isBranch && (
                              <GitBranch
                                className="w-3.5 h-3.5 text-[#6e7887] dark:text-[#8b98a8]"
                                aria-hidden="true"
                              />
                            )}
                          </div>

                          {/* Step content */}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <span className="text-[15.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                                {work.title}
                              </span>
                              {step.isBranch && (
                                <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                                  · {step.branchLabel ?? 'Ramificação opcional'}
                                </span>
                              )}
                              {isNext && (
                                <span className="text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6]">
                                  · Próximo livro do percurso
                                </span>
                              )}
                            </div>

                            <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                              {work.publicationYear} · {READING_STATUS_SINGULAR[work.readingStatus]} ·
                              Posição física:{' '}
                              <span className="font-mono-num">
                                {work.shelfLocation ?? 'Ausente da estante'}
                              </span>
                            </div>

                            {step.comment && (
                              <div className="pt-1 text-[13px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                                {spoilerVisible ? (
                                  <div className="space-y-1">
                                    <p>{step.comment}</p>
                                    {step.hasSpoiler && !revealAllSpoilers && (
                                      <button
                                        type="button"
                                        onClick={() => onToggleStepSpoiler(step.id)}
                                        className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] hover:underline"
                                      >
                                        Ocultar comentário com spoiler
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onToggleStepSpoiler(step.id)}
                                    className="min-h-[34px] px-2.5 rounded-[5px] border border-dashed border-[#c7cdd6] dark:border-[#3b4757] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Mostrar comentário (contém spoiler)</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Reorder & Open step actions */}
                          <div className="flex items-center gap-1.5 shrink-0 pl-8 md:pl-0">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => onReorderSteps(activePath.id, index, index - 1)}
                              aria-label={`Mover etapa ${index + 1} (${work.title}) para cima`}
                              className="w-9 h-9 inline-flex items-center justify-center rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={index === activePath.steps.length - 1}
                              onClick={() => onReorderSteps(activePath.id, index, index + 1)}
                              aria-label={`Mover etapa ${index + 1} (${work.title}) para baixo`}
                              className="w-9 h-9 inline-flex items-center justify-center rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenBookProvisional(
                                  work.id,
                                  `Etapa ${index + 1} do percurso “${activePath.name}” (${universe.name}).`
                                )
                              }
                              aria-label={`Abrir etapa ${work.title}`}
                              className="min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                            >
                              Abrir obra
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Dica de teclado: use os botões de seta em cada etapa ou pressione Alt + ↑ / ↓ com o
                item focado para mover a posição no percurso.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useMemo } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  PREVIEW_WORKS,
  PreviewTerm,
  computePreviewDiscoveries,
  formatWorkAuthors,
  toPreviewCoverBook,
} from '../../data/explorePreview';
import { READING_STATUS_SINGULAR } from '../../types/library';
import { BookCover } from '../BookCover';

interface ExploreDiscoveriesTabProps {
  terms: PreviewTerm[];
  disabledCriteriaById: Record<string, string[]>;
  selectedDiscoveryId: string | null;
  compareWorkAId: string;
  compareWorkBId: string;
  onSelectDiscovery: (id: string | null) => void;
  onToggleCriterion: (discoveryId: string, criterionId: string) => void;
  onRestoreCriteria: (discoveryId: string) => void;
  onChangeCompareWorks: (workAId: string, workBId: string) => void;
  onOpenWorkProvisional: (workId: string, description: string) => void;
}

export function ExploreDiscoveriesTab({
  terms,
  disabledCriteriaById,
  selectedDiscoveryId,
  compareWorkAId,
  compareWorkBId,
  onSelectDiscovery,
  onToggleCriterion,
  onRestoreCriteria,
  onChangeCompareWorks,
  onOpenWorkProvisional,
}: ExploreDiscoveriesTabProps) {
  const termById = useMemo(() => new Map(terms.map((t) => [t.id, t])), [terms]);

  const discoveries = useMemo(
    () => computePreviewDiscoveries(PREVIEW_WORKS, terms, disabledCriteriaById),
    [disabledCriteriaById, terms]
  );

  const selectedDiscovery =
    discoveries.find((d) => d.id === selectedDiscoveryId) ?? discoveries[0] ?? null;

  const workA = PREVIEW_WORKS.find((w) => w.id === compareWorkAId) ?? PREVIEW_WORKS[0];
  const workB = PREVIEW_WORKS.find((w) => w.id === compareWorkBId) ?? PREVIEW_WORKS[1];

  const sharedTermIds = workA.termIds.filter((id) => workB.termIds.includes(id));
  const onlyA = workA.termIds.filter((id) => !workB.termIds.includes(id));
  const onlyB = workB.termIds.filter((id) => !workA.termIds.includes(id));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Short curated discovery list */}
        <div className="lg:col-span-5 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] divide-y divide-[#eef0f3] dark:divide-[#222b36]">
          {discoveries.map((item) => {
            const active = selectedDiscovery?.id === item.id;
            return (
              <div
                key={item.id}
                className={`p-4 space-y-2 transition-colors ${
                  active ? 'bg-[#f4f8f6] dark:bg-[#14261f]' : ''
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                    {item.shortLabel}
                  </div>
                  <span className="font-mono-num text-[14px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] shrink-0">
                    {item.sampleSize}
                  </span>
                </div>
                <div className="text-[14.5px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug">
                  {item.question}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectDiscovery(item.id)}
                  className="text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                >
                  Ver por quê
                </button>
              </div>
            );
          })}
        </div>

        {/* Discovery explanation */}
        <section
          aria-label="Explicação da descoberta selecionada"
          className="lg:col-span-7 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4"
        >
          {selectedDiscovery && (
            <>
              <div className="pb-3 border-b border-[#eef0f3] dark:border-[#222b36] space-y-1">
                <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                  {selectedDiscovery.shortLabel} · amostra de {selectedDiscovery.sampleSize} de{' '}
                  {selectedDiscovery.totalCatalogWorks} obras da prévia
                </div>
                <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug">
                  {selectedDiscovery.question}
                </h3>
              </div>

              <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                {selectedDiscovery.rationale}
              </p>

              {/* Editable criteria */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                    Critérios aplicados (remova para atualizar a prévia)
                  </span>
                  {selectedDiscovery.criteria.some((c) => !c.active) && (
                    <button
                      type="button"
                      onClick={() => onRestoreCriteria(selectedDiscovery.id)}
                      className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] hover:underline inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restaurar critérios
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedDiscovery.criteria.map((crit) => (
                    <button
                      key={crit.id}
                      type="button"
                      onClick={() => onToggleCriterion(selectedDiscovery.id, crit.id)}
                      className={`h-8 px-2.5 rounded-[4px] border text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                        crit.active
                          ? 'border-[#1e5641]/40 dark:border-[#3b9c76]/50 bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                          : 'border-dashed border-[#c8ced7] dark:border-[#3b4757] text-[#6e7887] dark:text-[#8b98a8] line-through'
                      }`}
                    >
                      <span>{crit.label}</span>
                      {crit.active && <X className="w-3 h-3" />}
                    </button>
                  ))}
                </div>
              </div>

              {selectedDiscovery.termIds.length > 0 && (
                <div className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                  Termos usados:{' '}
                  <span className="text-[#121820] dark:text-[#e8edf3]">
                    {selectedDiscovery.termIds
                      .map((id) => termById.get(id)?.label ?? id)
                      .join(', ')}
                  </span>
                </div>
              )}

              {/* Evidence works */}
              <div className="space-y-2 pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
                <div className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                  Títulos que sustentam esta sugestão ({selectedDiscovery.workIds.length})
                </div>
                {selectedDiscovery.workIds.length === 0 ? (
                  <p className="text-[13px] text-[#8b2635] dark:text-[#f08b97] py-2">
                    Prévia invalidada: nenhum critério suficiente está ativo ou não há obras
                    correspondentes.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                    {selectedDiscovery.workIds.map((wid) => {
                      const w = PREVIEW_WORKS.find((item) => item.id === wid);
                      if (!w) return null;
                      return (
                        <li key={w.id} className="py-2.5 flex items-center gap-3">
                          <BookCover
                            book={toPreviewCoverBook(w)}
                            authorName={formatWorkAuthors(w)}
                            size="xs"
                          />
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenWorkProvisional(
                                  w.id,
                                  `Obra aberta a partir da descoberta “${selectedDiscovery.shortLabel}”.`
                                )
                              }
                              className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] text-left"
                            >
                              {w.title}
                            </button>
                            <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                              {formatWorkAuthors(w)} · {w.genre} ·{' '}
                              {READING_STATUS_SINGULAR[w.status]}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Missing classification note */}
              <div className="p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#1c2430] text-[12px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                {selectedDiscovery.missingClassificationNote}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Side-by-side work comparison */}
      <section
        aria-label="Comparar duas obras lado a lado"
        className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
          <div>
            <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Comparar duas obras lado a lado
            </h3>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Escolha uma obra de partida e outra para comparar apenas atributos cadastrados.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Obra de partida"
              value={workA.id}
              onChange={(e) => onChangeCompareWorks(e.target.value, workB.id)}
              className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px]"
            >
              {PREVIEW_WORKS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title}
                </option>
              ))}
            </select>
            <span className="text-[12px] text-[#6e7887]">vs</span>
            <select
              aria-label="Segunda obra para comparar"
              value={workB.id}
              onChange={(e) => onChangeCompareWorks(workA.id, e.target.value)}
              className="h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px]"
            >
              {PREVIEW_WORKS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-[13px]">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <BookCover
                book={toPreviewCoverBook(workA)}
                authorName={formatWorkAuthors(workA)}
                size="xs"
              />
              <div className="min-w-0">
                <div className="font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                  {workA.title}
                </div>
                <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                  {workA.genre} · {workA.year} · {workA.pages} pág.
                </div>
              </div>
            </div>
            <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
              Exclusivos:{' '}
              {onlyA.length > 0
                ? onlyA.map((id) => termById.get(id)?.label ?? id).join(', ')
                : 'nenhum'}
            </div>
          </div>

          <div className="p-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#1c2430] space-y-1.5">
            <div className="text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
              Termos em comum ({sharedTermIds.length})
            </div>
            <div className="text-[13px] text-[#121820] dark:text-[#e8edf3]">
              {sharedTermIds.length > 0
                ? sharedTermIds.map((id) => termById.get(id)?.label ?? id).join(' · ')
                : 'Nenhum termo compartilhado neste recorte.'}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <BookCover
                book={toPreviewCoverBook(workB)}
                authorName={formatWorkAuthors(workB)}
                size="xs"
              />
              <div className="min-w-0">
                <div className="font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                  {workB.title}
                </div>
                <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                  {workB.genre} · {workB.year} · {workB.pages} pág.
                </div>
              </div>
            </div>
            <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
              Exclusivos:{' '}
              {onlyB.length > 0
                ? onlyB.map((id) => termById.get(id)?.label ?? id).join(', ')
                : 'nenhum'}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import { ArrowLeft, BookOpen, Lock, X } from 'lucide-react';
import {
  PREVIEW_WORKS,
  PreviewAuthor,
  PreviewTerm,
  ProvisionalReturnTarget,
  formatWorkAuthors,
  getAuthorById,
  toPreviewCoverBook,
} from '../../data/explorePreview';
import { READING_STATUS_SINGULAR } from '../../types/library';
import { BookCover } from '../BookCover';

interface ExploreProvisionalPanelProps {
  target: ProvisionalReturnTarget;
  terms: PreviewTerm[];
  showSensitiveAuthorData: boolean;
  onClose: () => void;
  onOpenLegacyArco?: () => void;
  onSelectWorkInProvisional: (workId: string) => void;
}

export function ExploreProvisionalPanel({
  target,
  terms,
  showSensitiveAuthorData,
  onClose,
  onOpenLegacyArco,
  onSelectWorkInProvisional,
}: ExploreProvisionalPanelProps) {
  const termById = new Map(terms.map((t) => [t.id, t]));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Retorno provisório"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
              Retorno provisório · prévia em memória
            </div>
            <h3 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug mt-0.5">
              {target.kind === 'obra' &&
                (PREVIEW_WORKS.find((w) => w.id === target.workId)?.title ?? 'Obra')}
              {target.kind === 'biblioteca_termo' && `Biblioteca filtrada · ${target.label}`}
              {target.kind === 'gerenciador_arco' && 'Gerenciador de vocabulário ARCO'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar e voltar ao mesmo ponto"
            className="h-9 w-9 inline-flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {target.kind === 'obra' && (() => {
            const work = PREVIEW_WORKS.find((w) => w.id === target.workId);
            if (!work) {
              return (
                <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                  Obra fictícia não encontrada no recorte de prévia.
                </p>
              );
            }
            const authors = work.authorIds
              .map((id) => getAuthorById(id))
              .filter((a): a is PreviewAuthor => Boolean(a));
            const workTerms = work.termIds
              .map((id) => termById.get(id))
              .filter((t): t is PreviewTerm => Boolean(t));

            return (
              <div className="space-y-4">
                <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
                  {target.description} Ao fechar, você retorna exatamente ao mesmo ponto e aos
                  mesmos filtros anteriores.
                </p>

                <div className="flex gap-4">
                  <BookCover
                    book={toPreviewCoverBook(work)}
                    authorName={formatWorkAuthors(work)}
                    size="md"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                      {formatWorkAuthors(work)}
                    </div>
                    <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
                      {work.genre}
                      {work.subgenre ? ` · ${work.subgenre}` : ''} · {work.year} · {work.pages} pág.
                    </div>
                    <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
                      {READING_STATUS_SINGULAR[work.status]}
                      {work.rating ? ` · Nota ${work.rating}/5` : ''} ·{' '}
                      <span className="font-mono-num">{work.shelfCode}</span>
                    </div>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                      {work.copiesCount} exemplar(es) físico(s) — contada como 1 obra distinta
                    </div>
                    {!work.hasTropeClassification && (
                      <div className="text-[12px] text-[#8b2635] dark:text-[#f08b97]">
                        Avisos e tropos ainda sem classificação revisada.
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-[13.5px] text-[#121820] dark:text-[#e8edf3] leading-relaxed pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
                  {work.summary}
                </p>

                <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36] space-y-1.5">
                  <div className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                    Classificações e etiquetas vinculadas
                  </div>
                  <div className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                    {workTerms
                      .map(
                        (t) =>
                          `${t.label} (${t.origin === 'arco' ? `ARCO · ${t.categoryLabel}` : 'Tag pessoal'})`
                      )
                      .join(' · ')}
                  </div>
                </div>

                {showSensitiveAuthorData && (
                  <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36] space-y-1">
                    <div className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                      Dados de autoria (exibidos por escolha explícita)
                    </div>
                    <ul className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] space-y-0.5">
                      {authors.map((a) => (
                        <li key={a.id}>
                          {a.name} · {a.country} · gênero: {a.genderIdentity} · identidade:{' '}
                          {a.ethnicIdentity}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })()}

          {target.kind === 'biblioteca_termo' && (() => {
            const matching = PREVIEW_WORKS.filter((w) => target.workIds.includes(w.id));
            return (
              <div className="space-y-3">
                <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
                  Destino provisório da Biblioteca filtrado apenas no recorte em memória (sem
                  alterar os filtros reais do catálogo).
                </p>
                {matching.length === 0 ? (
                  <div className="py-6 text-center text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
                    Nenhuma obra vinculada a este termo neste recorte.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                    {matching.map((w) => (
                      <li key={w.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <BookCover
                            book={toPreviewCoverBook(w)}
                            authorName={formatWorkAuthors(w)}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                              {w.title}
                            </div>
                            <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                              {formatWorkAuthors(w)} · {w.genre} ·{' '}
                              {READING_STATUS_SINGULAR[w.status]}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectWorkInProvisional(w.id)}
                          className="h-8 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#f2f7f4] dark:hover:bg-[#1c2430] whitespace-nowrap shrink-0"
                        >
                          Ver obra
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })()}

          {target.kind === 'gerenciador_arco' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#1c2430]">
                <Lock className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0 mt-0.5" />
                <div className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                  Termos do vocabulário controlado ARCO não podem ser modificados por edições de
                  etiquetas pessoais. Alterações de taxonomia pertencem exclusivamente ao
                  gerenciador ARCO.
                </div>
              </div>
              {target.termId && termById.get(target.termId) && (
                <div className="text-[13px] space-y-1">
                  <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">
                    {termById.get(target.termId)!.label}
                  </div>
                  <div className="text-[#6e7887] dark:text-[#8b98a8]">
                    {termById.get(target.termId)!.hierarchyPath?.join(' › ')}
                  </div>
                </div>
              )}
              {onOpenLegacyArco && (
                <button
                  type="button"
                  onClick={onOpenLegacyArco}
                  className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
                  Abrir gerenciador ARCO atual (fora da prévia)
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#e3e6ea] dark:border-[#26303d] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao mesmo ponto
          </button>
        </div>
      </div>
    </div>
  );
}

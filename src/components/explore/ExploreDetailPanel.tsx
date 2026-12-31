import {
  ArrowRight,
  EyeOff,
  GitBranch,
  Link2,
  Lock,
  Pin,
  PinOff,
  Plus,
  X,
} from 'lucide-react';
import {
  ComputedGraphEdge,
  ComputedGraphNode,
  PREVIEW_WORKS,
  PreviewAuthor,
  PreviewPersonalConnection,
  PreviewReference,
  PreviewTerm,
  formatWorkAuthors,
  getAuthorById,
  toPreviewCoverBook,
} from '../../data/explorePreview';
import { READING_STATUS_SINGULAR } from '../../types/library';
import { formatPercentBR } from '../../lib/analytics';
import { BookCover } from '../BookCover';

interface ExploreDetailPanelProps {
  selectedNode: ComputedGraphNode | null;
  selectedEdge: ComputedGraphEdge | null;
  allNodes: ComputedGraphNode[];
  allEdges: ComputedGraphEdge[];
  terms: PreviewTerm[];
  references: PreviewReference[];
  personalConnections: PreviewPersonalConnection[];
  edgeMetric: 'contagem' | 'proporcao';
  hideSpoilers: boolean;
  showSensitiveAuthorData: boolean;
  pinnedNodeIds: string[];
  combinedTermIds: string[];
  onChangeEdgeMetric: (metric: 'contagem' | 'proporcao') => void;
  onSelectNode: (nodeId: string) => void;
  onSelectEdge: (edgeId: string) => void;
  onTogglePin: (nodeId: string) => void;
  onExpandNeighbors: (nodeId: string) => void;
  onCombineWithTerm: (termId: string) => void;
  onOpenLibraryForTerm: (term: PreviewTerm, workIds: string[]) => void;
  onCreatePersonalConnection: (seedTermId?: string) => void;
  onOpenWorkProvisional: (workId: string, description: string) => void;
  onEditPersonalConnection: (connectionId: string) => void;
  onCloseMobile?: () => void;
}

export function ExploreDetailPanel({
  selectedNode,
  selectedEdge,
  allNodes,
  allEdges,
  terms,
  references,
  personalConnections,
  edgeMetric,
  hideSpoilers,
  showSensitiveAuthorData,
  pinnedNodeIds,
  combinedTermIds,
  onChangeEdgeMetric,
  onSelectNode,
  onSelectEdge,
  onTogglePin,
  onExpandNeighbors,
  onCombineWithTerm,
  onOpenLibraryForTerm,
  onCreatePersonalConnection,
  onOpenWorkProvisional,
  onEditPersonalConnection,
  onCloseMobile,
}: ExploreDetailPanelProps) {
  const termById = new Map(terms.map((t) => [t.id, t]));
  const nodeById = new Map(allNodes.map((n) => [n.id, n]));
  const refById = new Map(references.map((r) => [r.id, r]));

  if (!selectedNode && !selectedEdge) {
    return (
      <div className="p-5 text-[13px] text-[#6e7887] dark:text-[#8b98a8] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-[17px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Detalhes
          </h3>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fechar painel de detalhes"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-[5px] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <p className="leading-relaxed">
          Selecione um termo, obra ou linha no mapa para consultar definição, obras distintas,
          proporção de coocorrência ou anotação pessoal.
        </p>
      </div>
    );
  }

  // EDGE DETAIL
  if (selectedEdge) {
    const sourceNode = nodeById.get(selectedEdge.source);
    const targetNode = nodeById.get(selectedEdge.target);
    const sourceLabel = sourceNode?.label ?? termById.get(selectedEdge.source)?.label ?? selectedEdge.source;
    const targetLabel = targetNode?.label ?? termById.get(selectedEdge.target)?.label ?? selectedEdge.target;
    const sharedWorks = PREVIEW_WORKS.filter((w) => selectedEdge.sharedWorkIds.includes(w.id));
    const proportionPct =
      selectedEdge.unionWorkCount > 0
        ? Math.round((selectedEdge.sharedWorkCount / selectedEdge.unionWorkCount) * 1000) / 10
        : 0;
    const conn = selectedEdge.personalConnectionId
      ? personalConnections.find((c) => c.id === selectedEdge.personalConnectionId)
      : null;
    const isSpoilerHidden = Boolean(selectedEdge.hasSpoiler && hideSpoilers);

    return (
      <div className="p-5 space-y-4 text-[13px]">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
          <div className="min-w-0 space-y-1">
            <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
              {selectedEdge.originLabel}
            </div>
            <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug">
              {sourceLabel} <span className="font-sans font-normal text-[#6e7887]">↔</span>{' '}
              {targetLabel}
            </h3>
            <div className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
              Tipo:{' '}
              {selectedEdge.kind === 'coocorrencia'
                ? 'Coocorrência'
                : selectedEdge.kind === 'hierarquia'
                ? 'Hierarquia'
                : 'Associação pessoal'}
            </div>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fechar painel de detalhes"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-[5px] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Co-occurrence details */}
        {selectedEdge.kind === 'coocorrencia' && (
          <div className="space-y-3.5">
            <div
              role="group"
              aria-label="Modo de métrica da coocorrência"
              className="inline-flex items-center gap-1 p-1 rounded-[5px] bg-[#f1f3f5] dark:bg-[#1c2430] border border-[#e3e6ea] dark:border-[#2a3441]"
            >
              <button
                type="button"
                onClick={() => onChangeEdgeMetric('contagem')}
                className={`h-7 px-2.5 rounded-[4px] text-[12px] font-medium transition-colors whitespace-nowrap ${
                  edgeMetric === 'contagem'
                    ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-sm'
                    : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                }`}
              >
                Contagem
              </button>
              <button
                type="button"
                onClick={() => onChangeEdgeMetric('proporcao')}
                className={`h-7 px-2.5 rounded-[4px] text-[12px] font-medium transition-colors whitespace-nowrap ${
                  edgeMetric === 'proporcao'
                    ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-sm'
                    : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                }`}
              >
                Proporção
              </button>
            </div>

            <div className="p-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#1c2430] space-y-1">
              {edgeMetric === 'contagem' ? (
                <>
                  <div className="font-mono-num text-[20px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                    {selectedEdge.sharedWorkCount}{' '}
                    {selectedEdge.sharedWorkCount === 1 ? 'obra em comum' : 'obras em comum'}
                  </div>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
                    Contagem de obras distintas (cópias físicas extras não alteram o número).
                  </p>
                </>
              ) : (
                <>
                  <div className="font-mono-num text-[20px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                    {selectedEdge.sharedWorkCount} de {selectedEdge.unionWorkCount} obras (
                    {formatPercentBR(proportionPct)})
                  </div>
                  <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
                    Denominador: {selectedEdge.unionWorkCount} obra(s) distinta(s) com pelo menos
                    um dos termos (“{sourceLabel}” ou “{targetLabel}”). Associações manuais não
                    alteram esta contagem.
                  </p>
                </>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                Obras que contêm ambos os termos
              </div>
              <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                {sharedWorks.map((w) => (
                  <li key={w.id} className="py-2.5 flex items-center gap-3">
                    <BookCover book={toPreviewCoverBook(w)} authorName={formatWorkAuthors(w)} size="xs" />
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenWorkProvisional(
                            w.id,
                            `Aberta a partir da coocorrência entre “${sourceLabel}” e “${targetLabel}”.`
                          )
                        }
                        className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] truncate block text-left"
                      >
                        {w.title}
                      </button>
                      <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                        {formatWorkAuthors(w)} · {READING_STATUS_SINGULAR[w.status]}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Hierarchy details */}
        {selectedEdge.kind === 'hierarquia' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#1c2430] space-y-1.5">
              <div className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8] inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
                Caminho na classificação ARCO
              </div>
              <div className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] leading-relaxed">
                {(selectedEdge.hierarchyPath ?? [sourceLabel, targetLabel]).join(' › ')}
              </div>
            </div>
            <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
              Relação taxonômica controlada. Não depende de contagem de obras nem é alterada por
              etiquetas pessoais.
            </p>
          </div>
        )}

        {/* Personal connection details */}
        {selectedEdge.kind === 'pessoal' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#1c2430] space-y-2">
              <div className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                {selectedEdge.personalTitle || 'Associação pessoal'}
              </div>
              {isSpoilerHidden ? (
                <div className="flex items-start gap-2 text-[12.5px] text-[#8b2635] dark:text-[#f08b97]">
                  <EyeOff className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Anotação marcada com spoiler (oculta). Desative “Ocultar spoilers” no topo do
                    mapa para ler.
                  </span>
                </div>
              ) : selectedEdge.personalNote ? (
                <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                  {selectedEdge.personalNote}
                </p>
              ) : (
                <p className="text-[12.5px] italic text-[#6e7887] dark:text-[#8b98a8]">
                  Motivo ainda em aberto para você escrever.
                </p>
              )}
              <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Esta ligação manual não altera contagens nem proporções de coocorrência.
              </div>
            </div>

            {conn && (
              <button
                type="button"
                onClick={() => onEditPersonalConnection(conn.id)}
                className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center justify-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
                Editar associação pessoal
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // NODE DETAIL
  const node = selectedNode!;
  const term = node.termId ? termById.get(node.termId) : undefined;
  const isPinned = pinnedNodeIds.includes(node.id);
  const isCombined = node.termId ? combinedTermIds.includes(node.termId) : false;

  // Works matching node
  const nodeWorks = term
    ? PREVIEW_WORKS.filter((w) => w.termIds.includes(term.id))
    : node.workId
    ? PREVIEW_WORKS.filter((w) => w.id === node.workId)
    : [];

  // Connected edges for strong relations
  const incidentEdges = allEdges
    .filter((e) => e.source === node.id || e.target === node.id)
    .sort((a, b) => b.sharedWorkCount - a.sharedWorkCount || b.weight - a.weight);

  const externalRef = node.referenceId ? refById.get(node.referenceId) : undefined;

  return (
    <div className="p-5 space-y-4 text-[13px]">
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
        <div className="min-w-0 space-y-1">
          <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8] inline-flex items-center gap-1.5">
            {node.origin === 'arco' && (
              <Lock className="w-3 h-3 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
            )}
            <span>{node.categoryLabel}</span>
          </div>
          <h3 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug">
            {node.label}
          </h3>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fechar painel de detalhes"
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-[5px] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {term && (
        <>
          <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
            {term.definition}
          </p>

          {term.synonyms.length > 0 && (
            <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
              Sinônimos: {term.synonyms.join(', ')}
            </div>
          )}

          {/* Counts */}
          <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-[#eef0f3] dark:border-[#222b36] tabular-nums">
            <div>
              <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Obras</div>
              <div className="font-mono-num text-[18px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                {node.workCount}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Lidas</div>
              <div className="font-mono-num text-[18px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                {node.readCount}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">Não lidas</div>
              <div className="font-mono-num text-[18px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
                {node.unreadCount}
              </div>
            </div>
          </div>

          {/* Primary actions */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() =>
                onOpenLibraryForTerm(
                  term,
                  nodeWorks.map((w) => w.id)
                )
              }
              className="w-full min-h-[38px] px-3 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5"
            >
              <span>Abrir na Biblioteca</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onCombineWithTerm(term.id)}
              className={`w-full min-h-[36px] px-3 rounded-[5px] border text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                isCombined
                  ? 'border-[#1e5641] dark:border-[#3b9c76] bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                  : 'border-[#e3e6ea] dark:border-[#2a3441] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5 shrink-0" />
              {isCombined ? 'Na combinação' : 'Combinar com'}
            </button>
            <button
              type="button"
              onClick={() => onCreatePersonalConnection(term.id)}
              className="w-full min-h-[36px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              Criar conexão pessoal
            </button>
          </div>
        </>
      )}

      {/* Node map controls */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onTogglePin(node.id)}
          className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
          {isPinned ? 'Soltar nó' : 'Fixar nó'}
        </button>
        <button
          type="button"
          onClick={() => onExpandNeighbors(node.id)}
          className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] whitespace-nowrap"
        >
          Expandir vizinhos
        </button>
      </div>

      {/* External reference info */}
      {externalRef && node.kind === 'referencia_externa' && (
        <div className="p-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#1c2430] space-y-1">
          <div className="text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
            {externalRef.subtitle}
          </div>
          <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
            Referência externa usada apenas em conexões pessoais. Nunca entra no total de livros do
            acervo.
          </p>
        </div>
      )}

      {/* Covers list */}
      {nodeWorks.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
          <div className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
            Obras vinculadas ({nodeWorks.length})
          </div>
          <div className="space-y-2">
            {nodeWorks.map((w) => {
              const authors = w.authorIds
                .map((id) => getAuthorById(id))
                .filter((a): a is PreviewAuthor => Boolean(a));
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() =>
                    onOpenWorkProvisional(
                      w.id,
                      `Aberta a partir do nó “${node.label}” no mapa de conexões.`
                    )
                  }
                  className="w-full flex items-center gap-3 p-1.5 -mx-1.5 rounded-[5px] text-left hover:bg-[#f7f8f9] dark:hover:bg-[#1c2430] transition-colors"
                >
                  <BookCover
                    book={toPreviewCoverBook(w)}
                    authorName={formatWorkAuthors(w)}
                    size="xs"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
                      {w.title}
                    </div>
                    <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] truncate tabular-nums">
                      {formatWorkAuthors(w)} · {READING_STATUS_SINGULAR[w.status]}
                      {w.copiesCount > 1 ? ` · ${w.copiesCount} ex. (1 obra)` : ''}
                    </div>
                    {showSensitiveAuthorData && (
                      <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                        {authors.map((a) => `${a.name}: ${a.genderIdentity}, ${a.ethnicIdentity}`).join(' · ')}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Strong relations */}
      {incidentEdges.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
          <div className="text-[12px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
            Relações visíveis ({incidentEdges.length})
          </div>
          <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
            {incidentEdges.slice(0, 8).map((edge) => {
              const otherId = edge.source === node.id ? edge.target : edge.source;
              const otherNode = nodeById.get(otherId);
              const otherLabel = otherNode?.label ?? otherId;
              const originHint =
                otherNode && otherNode.origin === 'pessoal'
                  ? ' · Tag pessoal'
                  : otherNode && otherNode.label === 'Luto'
                  ? ' · Tema'
                  : '';
              return (
                <li key={edge.id} className="py-1.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectEdge(edge.id)}
                    className="text-left text-[12.5px] text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] truncate min-w-0 flex-1"
                  >
                    {otherLabel}
                    <span className="text-[#6e7887] dark:text-[#8b98a8] font-normal">
                      {originHint} ·{' '}
                      {edge.kind === 'coocorrencia'
                        ? `${edge.sharedWorkCount} em comum`
                        : edge.kind === 'hierarquia'
                        ? 'hierarquia'
                        : 'pessoal'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectNode(otherId)}
                    className="text-[11.5px] text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                  >
                    Ir ao nó
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

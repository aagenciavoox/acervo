import { useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Eye,
  EyeOff,
  List,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ComputedGraphEdge,
  ComputedGraphNode,
  DEFAULT_NODE_POSITIONS,
  MapViewportState,
  PREVIEW_WORKS,
  PreviewPersonalConnection,
  PreviewReference,
  PreviewTerm,
  TERM_CATEGORY_LABELS,
  buildExploreGraph,
  formatWorkAuthors,
  getWorksMatchingAllTerms,
} from '../../data/explorePreview';
import { READING_STATUS_LABELS, READING_STATUS_SINGULAR, ReadingStatus } from '../../types/library';
import { ExploreDetailPanel } from './ExploreDetailPanel';

interface ExploreMapTabProps {
  map: MapViewportState;
  terms: PreviewTerm[];
  references: PreviewReference[];
  personalConnections: PreviewPersonalConnection[];
  onUpdateMap: (updater: (prev: MapViewportState) => MapViewportState) => void;
  onOpenLibraryForTerm: (term: PreviewTerm, workIds: string[]) => void;
  onCreatePersonalConnection: (seedTermId?: string) => void;
  onOpenWorkProvisional: (workId: string, description: string) => void;
  onEditPersonalConnection: (connectionId: string) => void;
}

const AVAILABLE_GENRES = Array.from(new Set(PREVIEW_WORKS.map((w) => w.genre))).sort((a, b) =>
  a.localeCompare(b, 'pt-BR')
);

function getNodeRadius(node: ComputedGraphNode): number {
  if (node.kind === 'obra') return 18;
  if (node.kind === 'referencia_externa') return 17;
  return 16 + Math.min(18, node.workCount * 4.5);
}

function renderNodeShape(
  node: ComputedGraphNode,
  r: number,
  isSelected: boolean,
  isPinned: boolean
) {
  const strokeColor = isSelected ? '#121820' : '#ffffff';
  const strokeWidth = isSelected ? 3 : isPinned ? 2.5 : 1.75;

  switch (node.shape) {
    case 'triangle': {
      const pts = `0,${-r} ${r * 0.95},${r * 0.78} ${-r * 0.95},${r * 0.78}`;
      return (
        <polygon
          points={pts}
          fill={node.color}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case 'diamond': {
      const d = r * 1.05;
      const pts = `0,${-d} ${d},0 0,${d} ${-d},0`;
      return (
        <polygon
          points={pts}
          fill={node.color}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case 'square': {
      const s = r * 1.55;
      return (
        <rect
          x={-s / 2}
          y={-s / 2}
          width={s}
          height={s}
          rx={4}
          fill={node.color}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
    }
    case 'hexagon': {
      const pts = Array.from({ length: 6 })
        .map((_, i) => {
          const angle = (Math.PI / 3) * i - Math.PI / 6;
          return `${Math.cos(angle) * r},${Math.sin(angle) * r}`;
        })
        .join(' ');
      return (
        <polygon
          points={pts}
          fill={node.color}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case 'octagon': {
      const pts = Array.from({ length: 8 })
        .map((_, i) => {
          const angle = (Math.PI / 4) * i + Math.PI / 8;
          return `${Math.cos(angle) * r},${Math.sin(angle) * r}`;
        })
        .join(' ');
      return (
        <polygon
          points={pts}
          fill={node.color}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case 'rect': {
      return (
        <rect
          x={-r * 0.72}
          y={-r * 0.95}
          width={r * 1.44}
          height={r * 1.9}
          rx={3}
          fill={node.color}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
    }
    case 'circle':
    default:
      return (
        <circle
          cx={0}
          cy={0}
          r={r}
          fill={node.color}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
  }
}

export function ExploreMapTab({
  map,
  terms,
  references,
  personalConnections,
  onUpdateMap,
  onOpenLibraryForTerm,
  onCreatePersonalConnection,
  onOpenWorkProvisional,
  onEditPersonalConnection,
}: ExploreMapTabProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [panning, setPanning] = useState<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const termById = useMemo(() => new Map(terms.map((t) => [t.id, t])), [terms]);

  const { nodes, edges, filteredWorks, allMatchingTermNodeIds } = useMemo(
    () =>
      buildExploreGraph({
        works: PREVIEW_WORKS,
        terms,
        references,
        personalConnections,
        map,
      }),
    [map, personalConnections, references, terms]
  );

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const selectedNode = map.selectedNodeId ? nodeById.get(map.selectedNodeId) ?? null : null;
  const selectedEdge = map.selectedEdgeId ? edges.find((e) => e.id === map.selectedEdgeId) ?? null : null;

  // Highlight neighbors of selected node
  const highlightedIds = useMemo(() => {
    const set = new Set<string>();
    if (selectedNode) {
      set.add(selectedNode.id);
      for (const e of edges) {
        if (e.source === selectedNode.id) set.add(e.target);
        if (e.target === selectedNode.id) set.add(e.source);
      }
    } else if (selectedEdge) {
      set.add(selectedEdge.source);
      set.add(selectedEdge.target);
    }
    return set;
  }, [edges, selectedEdge, selectedNode]);

  // Active combination works (e.g. Imortalidade + Luto -> 1 work)
  const combinedWorks = useMemo(
    () => getWorksMatchingAllTerms(filteredWorks, map.combinedTermIds),
    [filteredWorks, map.combinedTermIds]
  );

  const handleSelectNode = (nodeId: string, openMobile = true) => {
    onUpdateMap((prev) => ({
      ...prev,
      selectedNodeId: nodeId,
      selectedEdgeId: null,
    }));
    if (openMobile) setMobileSheetOpen(true);
  };

  const handleSelectEdge = (edgeId: string, openMobile = true) => {
    onUpdateMap((prev) => ({
      ...prev,
      selectedEdgeId: edgeId,
      selectedNodeId: null,
    }));
    if (openMobile) setMobileSheetOpen(true);
  };

  const handleTogglePin = (nodeId: string) => {
    onUpdateMap((prev) => {
      const exists = prev.pinnedNodeIds.includes(nodeId);
      return {
        ...prev,
        pinnedNodeIds: exists
          ? prev.pinnedNodeIds.filter((id) => id !== nodeId)
          : [...prev.pinnedNodeIds, nodeId],
      };
    });
  };

  const handleExpandNeighbors = (nodeId: string) => {
    onUpdateMap((prev) => ({
      ...prev,
      focusNodeId: nodeId,
      viewMode: 'local',
      depth: prev.depth < 3 ? ((prev.depth + 1) as 1 | 2 | 3) : 3,
      selectedNodeId: nodeId,
      selectedEdgeId: null,
    }));
  };

  const handleCombineWithTerm = (termId: string) => {
    onUpdateMap((prev) => {
      const already = prev.combinedTermIds.includes(termId);
      return {
        ...prev,
        combinedTermIds: already
          ? prev.combinedTermIds.filter((id) => id !== termId)
          : [...prev.combinedTermIds, termId],
      };
    });
  };

  const handleCenterView = () => {
    const focus = nodeById.get(map.selectedNodeId ?? map.focusNodeId);
    if (!focus) {
      onUpdateMap((prev) => ({ ...prev, pan: { x: 0, y: 0 }, zoom: 1 }));
      return;
    }
    onUpdateMap((prev) => ({
      ...prev,
      pan: { x: 460 - focus.x, y: 255 - focus.y },
      zoom: 1,
    }));
  };

  const handleReset = () => {
    onUpdateMap((prev) => ({
      ...prev,
      selectedNodeId: 'arco-tema-imortalidade',
      selectedEdgeId: null,
      focusNodeId: 'arco-tema-imortalidade',
      viewMode: 'local',
      depth: 1,
      searchQuery: '',
      statusFilter: 'todos',
      genreFilter: '',
      elementTypeFilter: 'todos',
      combinedTermIds: [],
      pinnedNodeIds: [],
      nodePositions: { ...DEFAULT_NODE_POSITIONS },
      pan: { x: 0, y: 0 },
      zoom: 1,
    }));
  };

  const handlePointerDownCanvas = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('[data-graph-interactive="true"]')) return;
    setPanning({
      startX: e.clientX,
      startY: e.clientY,
      origX: map.pan.x,
      origY: map.pan.y,
    });
  };

  const handlePointerMoveCanvas = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingNodeId && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const scaleX = 920 / Math.max(1, rect.width);
      const scaleY = 510 / Math.max(1, rect.height);
      const rawX = (e.clientX - rect.left) * scaleX;
      const rawY = (e.clientY - rect.top) * scaleY;
      const x = Math.round((rawX - 460) / map.zoom + 460 - map.pan.x);
      const y = Math.round((rawY - 255) / map.zoom + 255 - map.pan.y);
      onUpdateMap((prev) => ({
        ...prev,
        nodePositions: { ...prev.nodePositions, [draggingNodeId]: { x, y } },
      }));
      return;
    }

    if (panning) {
      const dx = (e.clientX - panning.startX) / map.zoom;
      const dy = (e.clientY - panning.startY) / map.zoom;
      onUpdateMap((prev) => ({
        ...prev,
        pan: { x: panning.origX + dx, y: panning.origY + dy },
      }));
    }
  };

  const handlePointerUpCanvas = () => {
    setDraggingNodeId(null);
    setPanning(null);
  };

  const handleJumpSearchResult = (nodeId: string) => {
    onUpdateMap((prev) => ({
      ...prev,
      focusNodeId: nodeId,
      selectedNodeId: nodeId,
      selectedEdgeId: null,
      viewMode: 'local',
      depth: 1,
    }));
    setMobileSheetOpen(true);
  };

  const detailContent = (onCloseMobile?: () => void) => (
    <ExploreDetailPanel
      selectedNode={selectedNode}
      selectedEdge={selectedEdge}
      allNodes={nodes}
      allEdges={edges}
      terms={terms}
      references={references}
      personalConnections={personalConnections}
      edgeMetric={map.edgeMetric}
      hideSpoilers={map.hideSpoilers}
      showSensitiveAuthorData={map.showSensitiveAuthorData}
      pinnedNodeIds={map.pinnedNodeIds}
      combinedTermIds={map.combinedTermIds}
      onChangeEdgeMetric={(edgeMetric) => onUpdateMap((prev) => ({ ...prev, edgeMetric }))}
      onSelectNode={(id) => handleSelectNode(id)}
      onSelectEdge={(id) => handleSelectEdge(id)}
      onTogglePin={handleTogglePin}
      onExpandNeighbors={handleExpandNeighbors}
      onCombineWithTerm={handleCombineWithTerm}
      onOpenLibraryForTerm={onOpenLibraryForTerm}
      onCreatePersonalConnection={onCreatePersonalConnection}
      onOpenWorkProvisional={onOpenWorkProvisional}
      onEditPersonalConnection={onEditPersonalConnection}
      onCloseMobile={onCloseMobile}
    />
  );

  const activeFilterCount =
    (map.statusFilter !== 'todos' ? 1 : 0) +
    (map.genreFilter !== '' ? 1 : 0) +
    (map.elementTypeFilter !== 'todos' ? 1 : 0) +
    (map.showSensitiveAuthorData ? 1 : 0) +
    (!map.hideSpoilers ? 1 : 0);

  return (
    <div className="space-y-3">
      {/* Compact filter & controls bar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2 pb-2.5 border-b border-[#e3e6ea] dark:border-[#26303d]">
        {/* Always-visible top row: search + Local/Global + mobile Filtros toggle */}
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-0 lg:max-w-[195px]">
            <Search className="w-3.5 h-3.5 text-[#6e7887] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={map.searchQuery}
              onChange={(e) => onUpdateMap((prev) => ({ ...prev, searchQuery: e.target.value }))}
              placeholder="Buscar palavra ou obra..."
              aria-label="Buscar palavra ou obra no mapa"
              className="w-full h-8 pl-8 pr-6 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/30"
            />
            {map.searchQuery && (
              <button
                type="button"
                onClick={() => onUpdateMap((prev) => ({ ...prev, searchQuery: '' }))}
                aria-label="Limpar busca do mapa"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Local / Global segmented */}
          <div
            role="group"
            aria-label="Escopo do mapa"
            className="inline-flex items-center p-0.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f1f3f5] dark:bg-[#1c2430] shrink-0"
          >
            <button
              type="button"
              onClick={() => onUpdateMap((prev) => ({ ...prev, viewMode: 'local' }))}
              className={`h-7 px-2 rounded-[4px] text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                map.viewMode === 'local'
                  ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-sm'
                  : 'text-[#4e5968] dark:text-[#a7b1bf]'
              }`}
            >
              Local
            </button>
            <button
              type="button"
              onClick={() => onUpdateMap((prev) => ({ ...prev, viewMode: 'global' }))}
              className={`h-7 px-2 rounded-[4px] text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                map.viewMode === 'global'
                  ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-sm'
                  : 'text-[#4e5968] dark:text-[#a7b1bf]'
              }`}
            >
              Global
            </button>
          </div>

          {/* Mobile Filters toggle */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className={`lg:hidden h-8 px-2.5 rounded-[5px] border text-[12px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              mobileFiltersOpen || activeFilterCount > 0
                ? 'border-[#1e5641]/40 dark:border-[#3b9c76]/50 bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                : 'border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filtros
            {activeFilterCount > 0 && (
              <span className="font-mono-num text-[10.5px]">{activeFilterCount}</span>
            )}
          </button>

          {/* Desktop inline selects */}
          <div className="hidden lg:flex items-center gap-1.5">
            {map.viewMode === 'local' && (
              <select
                aria-label="Profundidade da vizinhança"
                value={map.depth}
                onChange={(e) =>
                  onUpdateMap((prev) => ({ ...prev, depth: Number(e.target.value) as 1 | 2 | 3 }))
                }
                className="h-8 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
              >
                <option value={1}>Prof. 1</option>
                <option value={2}>Prof. 2</option>
                <option value={3}>Prof. 3</option>
              </select>
            )}

            <select
              aria-label="Filtrar por status de leitura"
              value={map.statusFilter}
              onChange={(e) =>
                onUpdateMap((prev) => ({
                  ...prev,
                  statusFilter: e.target.value as 'todos' | ReadingStatus,
                }))
              }
              className="h-8 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px] max-w-[116px]"
            >
              <option value="todos">Leituras</option>
              <option value="lido">{READING_STATUS_LABELS.lido}</option>
              <option value="nao_lido">{READING_STATUS_LABELS.nao_lido}</option>
              <option value="lendo">{READING_STATUS_LABELS.lendo}</option>
            </select>

            <select
              aria-label="Filtrar por gênero"
              value={map.genreFilter}
              onChange={(e) => onUpdateMap((prev) => ({ ...prev, genreFilter: e.target.value }))}
              className="h-8 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px] max-w-[118px]"
            >
              <option value="">Gêneros</option>
              {AVAILABLE_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por tipo de elemento"
              value={map.elementTypeFilter}
              onChange={(e) =>
                onUpdateMap((prev) => ({
                  ...prev,
                  elementTypeFilter: e.target.value as MapViewportState['elementTypeFilter'],
                }))
              }
              className="h-8 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px] max-w-[116px]"
            >
              <option value="todos">Tipos</option>
              {(Object.keys(TERM_CATEGORY_LABELS) as Array<keyof typeof TERM_CATEGORY_LABELS>).map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {TERM_CATEGORY_LABELS[cat]}
                  </option>
                )
              )}
              <option value="obra">Obra (livro)</option>
              <option value="referencia_externa">Referência externa</option>
            </select>
          </div>
        </div>

        {/* Collapsible mobile filters + always-visible desktop toggles */}
        <div
          className={`${
            mobileFiltersOpen ? 'flex' : 'hidden'
          } lg:flex flex-wrap lg:flex-nowrap items-center gap-1.5 lg:ml-auto`}
        >
          {/* Mobile-only selects */}
          {map.viewMode === 'local' && (
            <select
              aria-label="Profundidade da vizinhança"
              value={map.depth}
              onChange={(e) =>
                onUpdateMap((prev) => ({ ...prev, depth: Number(e.target.value) as 1 | 2 | 3 }))
              }
              className="lg:hidden h-8 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
            >
              <option value={1}>Profundidade 1</option>
              <option value={2}>Profundidade 2</option>
              <option value={3}>Profundidade 3</option>
            </select>
          )}
          <select
            aria-label="Filtrar por status de leitura"
            value={map.statusFilter}
            onChange={(e) =>
              onUpdateMap((prev) => ({
                ...prev,
                statusFilter: e.target.value as 'todos' | ReadingStatus,
              }))
            }
            className="lg:hidden h-8 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
          >
            <option value="todos">Todas as leituras</option>
            <option value="lido">{READING_STATUS_LABELS.lido}</option>
            <option value="nao_lido">{READING_STATUS_LABELS.nao_lido}</option>
            <option value="lendo">{READING_STATUS_LABELS.lendo}</option>
          </select>
          <select
            aria-label="Filtrar por gênero"
            value={map.genreFilter}
            onChange={(e) => onUpdateMap((prev) => ({ ...prev, genreFilter: e.target.value }))}
            className="lg:hidden h-8 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
          >
            <option value="">Todos os gêneros</option>
            {AVAILABLE_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por tipo de elemento"
            value={map.elementTypeFilter}
            onChange={(e) =>
              onUpdateMap((prev) => ({
                ...prev,
                elementTypeFilter: e.target.value as MapViewportState['elementTypeFilter'],
              }))
            }
            className="lg:hidden h-8 px-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px]"
          >
            <option value="todos">Todos os tipos</option>
            {(Object.keys(TERM_CATEGORY_LABELS) as Array<keyof typeof TERM_CATEGORY_LABELS>).map(
              (cat) => (
                <option key={cat} value={cat}>
                  {TERM_CATEGORY_LABELS[cat]}
                </option>
              )
            )}
            <option value="obra">Obra (livro)</option>
            <option value="referencia_externa">Referência externa</option>
          </select>

          <button
            type="button"
            onClick={() => onUpdateMap((prev) => ({ ...prev, hideSpoilers: !prev.hideSpoilers }))}
            aria-pressed={map.hideSpoilers}
            title={map.hideSpoilers ? 'Spoilers ocultos' : 'Spoilers visíveis'}
            className={`h-8 px-2 rounded-[5px] border text-[11.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap ${
              map.hideSpoilers
                ? 'border-[#1e5641]/40 dark:border-[#3b9c76]/50 bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                : 'border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf]'
            }`}
          >
            {map.hideSpoilers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Spoilers</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateMap((prev) => ({
                ...prev,
                showSensitiveAuthorData: !prev.showSensitiveAuthorData,
              }))
            }
            aria-pressed={map.showSensitiveAuthorData}
            title="Mostrar dados sensíveis de autoria"
            className={`h-8 px-2 rounded-[5px] border text-[11.5px] font-medium whitespace-nowrap ${
              map.showSensitiveAuthorData
                ? 'border-[#1e5641]/40 dark:border-[#3b9c76]/50 bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                : 'border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf]'
            }`}
          >
            Autoria
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateMap((prev) => ({ ...prev, showListAlternative: !prev.showListAlternative }))
            }
            aria-pressed={map.showListAlternative}
            title={map.showListAlternative ? 'Ver grafo' : 'Lista acessível'}
            className={`h-8 px-2 rounded-[5px] border text-[11.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap ${
              map.showListAlternative
                ? 'border-[#1e5641]/40 dark:border-[#3b9c76]/50 bg-[#eaf2ee] dark:bg-[#14261f] text-[#1e5641] dark:text-[#6fd1a6]'
                : 'border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf]'
            }`}
          >
            {map.showListAlternative ? (
              <Share2 className="w-3.5 h-3.5" />
            ) : (
              <List className="w-3.5 h-3.5" />
            )}
            <span>{map.showListAlternative ? 'Grafo' : 'Lista'}</span>
          </button>
        </div>
      </div>

      {/* Quick search hits */}
      {map.searchQuery.trim() !== '' && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px]">
          <span className="text-[#6e7887] dark:text-[#8b98a8]">
            Correspondências ({allMatchingTermNodeIds.length}):
          </span>
          {allMatchingTermNodeIds.length === 0 ? (
            <span className="text-[#6e7887] dark:text-[#8b98a8]">Nenhum termo encontrado.</span>
          ) : (
            allMatchingTermNodeIds.slice(0, 8).map((id) => {
              const t = termById.get(id);
              if (!t) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleJumpSearchResult(id)}
                  className="text-[#1e5641] dark:text-[#6fd1a6] font-medium hover:underline"
                >
                  {t.label}{' '}
                  <span className="text-[#6e7887] dark:text-[#8b98a8] font-normal">
                    ({t.categoryLabel})
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Active term combination strip (acceptance test 10.01) */}
      {map.combinedTermIds.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 rounded-[6px] border border-[#cfe0d8] dark:border-[#244739] bg-[#f4f8f6] dark:bg-[#14261f] text-[13px]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <span className="font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
              Combinação ativa:
            </span>
            {map.combinedTermIds.map((tid, idx) => {
              const t = termById.get(tid);
              return (
                <span key={tid} className="inline-flex items-center gap-1">
                  {idx > 0 && <span className="text-[#6e7887] dark:text-[#8b98a8]">E</span>}
                  <button
                    type="button"
                    onClick={() => handleCombineWithTerm(tid)}
                    aria-label={`Remover ${t?.label ?? tid} da combinação`}
                    className="inline-flex items-center gap-1 font-medium text-[#121820] dark:text-[#e8edf3] hover:text-[#8b2635] dark:hover:text-[#f08b97]"
                  >
                    {t?.label ?? tid}
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}
            <span className="text-[#6e7887] dark:text-[#8b98a8]">·</span>
            <span className="font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3]">
              {combinedWorks.length} {combinedWorks.length === 1 ? 'obra' : 'obras'}
            </span>
            {combinedWorks.length > 0 && (
              <span className="text-[#4e5968] dark:text-[#a7b1bf] truncate">
                —{' '}
                {combinedWorks.map((w, i) => (
                  <span key={w.id}>
                    {i > 0 ? ', ' : ''}
                    <button
                      type="button"
                      onClick={() =>
                        onOpenWorkProvisional(
                          w.id,
                          `Obra aberta pela combinação ${map.combinedTermIds
                            .map((id) => termById.get(id)?.label ?? id)
                            .join(' + ')}.`
                        )
                      }
                      className="font-medium text-[#1e5641] dark:text-[#6fd1a6] underline underline-offset-2"
                    >
                      {w.title}
                    </button>
                  </span>
                ))}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onUpdateMap((prev) => ({ ...prev, combinedTermIds: [] }))}
            className="text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Limpar combinação
          </button>
        </div>
      )}

      {/* Main split: Graph/List (majority) + Detail Side Panel (desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] overflow-hidden flex flex-col min-h-[430px] lg:h-[495px]">
          {map.showListAlternative ? (
            /* Accessible list alternative */
            <div className="p-5 space-y-5 flex-1 overflow-y-auto">
              <div>
                <h3 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Alternativa em lista acessível
                </h3>
                <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
                  {nodes.length} elementos visíveis · {edges.length} ligações. Navegue por teclado
                  para abrir detalhes.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Nós visíveis
                </h4>
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] border border-[#eef0f3] dark:border-[#222b36] rounded-[5px]">
                  {nodes.map((node) => (
                    <li key={node.id} className="px-3 py-2.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleSelectNode(node.id)}
                        className="text-left min-w-0 flex-1 hover:text-[#1e5641] dark:hover:text-[#6fd1a6]"
                      >
                        <span className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                          {node.label}
                        </span>
                        <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] ml-2">
                          {node.categoryLabel}
                          {node.kind === 'termo'
                            ? ` · ${node.workCount} ${node.workCount === 1 ? 'obra' : 'obras'}`
                            : ''}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExpandNeighbors(node.id)}
                        className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0"
                      >
                        Focar aqui
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Ligações visíveis
                </h4>
                <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] border border-[#eef0f3] dark:border-[#222b36] rounded-[5px]">
                  {edges.map((edge) => {
                    const s = nodeById.get(edge.source)?.label ?? edge.source;
                    const t = nodeById.get(edge.target)?.label ?? edge.target;
                    return (
                      <li key={edge.id} className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => handleSelectEdge(edge.id)}
                          className="w-full text-left flex flex-wrap items-baseline justify-between gap-2 hover:text-[#1e5641] dark:hover:text-[#6fd1a6]"
                        >
                          <span className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                            {s} ↔ {t}
                          </span>
                          <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                            {edge.kind === 'coocorrencia'
                              ? `Coocorrência · ${edge.sharedWorkCount} de ${edge.unionWorkCount} obras`
                              : edge.kind === 'hierarquia'
                              ? 'Hierarquia ARCO'
                              : 'Associação pessoal'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ) : (
            /* Interactive SVG Graph Canvas */
            <div className="relative flex-1 flex flex-col">
              {/* Top floating canvas toolbar */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#eef0f3] dark:border-[#222b36] bg-[#fafbfc] dark:bg-[#18202a]">
                <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums truncate">
                  {map.viewMode === 'local' ? 'Visão local' : 'Visão global'} · {nodes.length} nós ·{' '}
                  {edges.length} ligações
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMap((prev) => ({
                        ...prev,
                        zoom: Math.max(0.6, Math.round((prev.zoom - 0.15) * 100) / 100),
                      }))
                    }
                    aria-label="Reduzir zoom"
                    title="Reduzir zoom"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMap((prev) => ({
                        ...prev,
                        zoom: Math.min(2, Math.round((prev.zoom + 0.15) * 100) / 100),
                      }))
                    }
                    aria-label="Ampliar zoom"
                    title="Ampliar zoom"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCenterView}
                    aria-label="Centralizar mapa"
                    title="Centralizar mapa"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMap((prev) => ({
                        ...prev,
                        viewMode: prev.viewMode === 'global' ? 'local' : 'global',
                      }))
                    }
                    aria-label="Alternar visão completa"
                    title="Alternar visão global"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Redefinir mapa"
                    title="Redefinir mapa"
                    className="h-8 px-2.5 inline-flex items-center gap-1 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Redefinir</span>
                  </button>
                </div>
              </div>

              {/* SVG surface */}
              <div className="relative flex-1 bg-[#fbfcfd] dark:bg-[#10151c] min-h-[340px] select-none touch-none overflow-hidden">
                <svg
                  ref={svgRef}
                  viewBox="0 0 920 510"
                  role="img"
                  aria-label="Mapa de conexões literárias"
                  onPointerDown={handlePointerDownCanvas}
                  onPointerMove={handlePointerMoveCanvas}
                  onPointerUp={handlePointerUpCanvas}
                  onPointerLeave={handlePointerUpCanvas}
                  className="w-full h-full min-h-[340px] cursor-grab active:cursor-grabbing block"
                >
                  <defs>
                    <pattern id="acervo-dot-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                      <circle cx="2" cy="2" r="1" fill="currentColor" className="text-[#d7dce3] dark:text-[#232d3b]" />
                    </pattern>
                    <marker
                      id="arrow-hierarchy"
                      viewBox="0 0 10 10"
                      refX="22"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#6e7887" />
                    </marker>
                  </defs>

                  <rect width="920" height="510" fill="url(#acervo-dot-grid)" />

                  <g
                    transform={`translate(${460 + map.pan.x * map.zoom}, ${
                      255 + map.pan.y * map.zoom
                    }) scale(${map.zoom}) translate(-460, -255)`}
                  >
                    {/* Edges */}
                    {edges.map((edge: ComputedGraphEdge) => {
                      const s = nodeById.get(edge.source);
                      const t = nodeById.get(edge.target);
                      if (!s || !t) return null;

                      const isSelected = selectedEdge?.id === edge.id;
                      const isConnectedToSelection =
                        selectedNode &&
                        (edge.source === selectedNode.id || edge.target === selectedNode.id);
                      const dimmed = (selectedNode || selectedEdge) && !isSelected && !isConnectedToSelection;

                      const strokeColor =
                        edge.kind === 'pessoal'
                          ? '#b47b1e'
                          : edge.kind === 'hierarquia'
                          ? '#6e7887'
                          : '#1e5641';

                      const strokeDasharray =
                        edge.kind === 'pessoal'
                          ? '7 4'
                          : edge.kind === 'hierarquia'
                          ? '2 4'
                          : undefined;

                      const baseWidth =
                        edge.kind === 'coocorrencia'
                          ? 1.6 + Math.min(4.5, edge.sharedWorkCount * 1.4)
                          : 2;

                      return (
                        <g
                          key={edge.id}
                          data-graph-interactive="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectEdge(edge.id);
                          }}
                          className="cursor-pointer"
                          style={{ opacity: dimmed ? 0.2 : 1, transition: 'opacity 150ms ease' }}
                        >
                          {/* Generous hit target */}
                          <line
                            x1={s.x}
                            y1={s.y}
                            x2={t.x}
                            y2={t.y}
                            stroke="transparent"
                            strokeWidth={18}
                          />
                          <line
                            x1={s.x}
                            y1={s.y}
                            x2={t.x}
                            y2={t.y}
                            stroke={isSelected ? '#121820' : strokeColor}
                            strokeWidth={isSelected ? baseWidth + 2 : baseWidth}
                            strokeDasharray={strokeDasharray}
                            strokeLinecap="round"
                            markerEnd={edge.kind === 'hierarquia' ? 'url(#arrow-hierarchy)' : undefined}
                            opacity={edge.kind === 'coocorrencia' ? 0.65 : 0.85}
                          />
                        </g>
                      );
                    })}

                    {/* Nodes */}
                    {nodes.map((node) => {
                      const r = getNodeRadius(node);
                      const isSelected = selectedNode?.id === node.id;
                      const isPinned = map.pinnedNodeIds.includes(node.id);
                      const isCombined = node.termId ? map.combinedTermIds.includes(node.termId) : false;
                      const dimmed =
                        (selectedNode || selectedEdge) && !highlightedIds.has(node.id);

                      return (
                        <g
                          key={node.id}
                          data-graph-interactive="true"
                          transform={`translate(${node.x}, ${node.y})`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${node.label} (${node.categoryLabel}, ${node.workCount} ${node.workCount === 1 ? 'obra' : 'obras'})`}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setDraggingNodeId(node.id);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectNode(node.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectNode(node.id);
                            }
                          }}
                          className="cursor-pointer focus:outline-none"
                          style={{ opacity: dimmed ? 0.28 : 1, transition: 'opacity 150ms ease' }}
                        >
                          {isCombined && (
                            <circle
                              r={r + 7}
                              fill="none"
                              stroke="#1e5641"
                              strokeWidth={2}
                              strokeDasharray="4 3"
                            />
                          )}
                          {renderNodeShape(node, r, isSelected, isPinned)}
                          {node.kind === 'termo' && (
                            <text
                              y={4}
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize={11}
                              fontWeight={600}
                              className="font-mono-num pointer-events-none"
                            >
                              {node.workCount}
                            </text>
                          )}
                          <text
                            y={r + 16}
                            textAnchor="middle"
                            fontSize={12.5}
                            fontWeight={isSelected ? 700 : 600}
                            className="fill-[#121820] dark:fill-[#e8edf3] pointer-events-none"
                          >
                            {node.label}
                          </text>
                          <text
                            y={r + 29}
                            textAnchor="middle"
                            fontSize={10}
                            className="fill-[#6e7887] dark:fill-[#8b98a8] pointer-events-none"
                          >
                            {node.origin === 'arco'
                              ? node.category === 'aviso'
                                ? 'ARCO · Aviso'
                                : node.category === 'subgenero'
                                ? 'ARCO · Subgênero'
                                : node.category === 'genero'
                                ? 'ARCO · Gênero'
                                : 'ARCO · Tema'
                              : node.kind === 'referencia_externa'
                              ? node.categoryLabel
                              : node.kind === 'obra'
                              ? 'Livro'
                              : 'Tag pessoal'}
                            {isPinned ? ' · fixado' : ''}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </svg>

                {/* Mobile quick button to open bottom sheet */}
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(true)}
                  className="lg:hidden absolute top-3 right-3 h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white/95 dark:bg-[#151b23]/95 text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] shadow-sm"
                >
                  Detalhes
                </button>
              </div>

              {/* Compact legend footer */}
              <div className="px-4 py-2.5 border-t border-[#eef0f3] dark:border-[#222b36] bg-[#fafbfc] dark:bg-[#18202a] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-5 h-0.5 bg-[#1e5641] dark:bg-[#3b9c76] inline-block" aria-hidden="true" />
                  Coocorrência
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-5 h-0 border-t-2 border-dotted border-[#6e7887] inline-block"
                    aria-hidden="true"
                  />
                  Hierarquia
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-5 h-0 border-t-2 border-dashed border-[#b47b1e] inline-block"
                    aria-hidden="true"
                  />
                  Associação pessoal
                </span>
                <span className="text-[#6e7887] dark:text-[#8b98a8]">
                  · Tamanho = obras distintas · Forma = categoria · Espessura = força
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Desktop side detail panel */}
        <aside
          aria-label="Painel de detalhe do termo ou ligação"
          className="hidden lg:block lg:col-span-4 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] max-h-[495px] overflow-y-auto"
        >
          {detailContent()}
        </aside>
      </div>

      {/* Mobile bottom sheet (folha inferior) */}
      {mobileSheetOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end">
          <button
            type="button"
            aria-label="Fechar folha de detalhes"
            onClick={() => setMobileSheetOpen(false)}
            className="fixed inset-0 bg-black/40"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detalhes do item selecionado"
            className="relative z-10 max-h-[78vh] overflow-y-auto rounded-t-[10px] border-t border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-2xl pb-6"
          >
            <div className="w-10 h-1 rounded-full bg-[#c8ced7] dark:bg-[#3b4757] mx-auto mt-2.5 mb-1" />
            {detailContent(() => setMobileSheetOpen(false))}
          </div>
        </div>
      )}
    </div>
  );
}

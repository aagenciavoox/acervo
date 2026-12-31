import { useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  BookOpenCheck,
  ImagePlus,
  Layers,
  MapPin,
  Pencil,
  Table2,
  User,
} from 'lucide-react';
import {
  ActiveFilterChip,
  LibraryPreviewSortKey,
  LibraryPreviewViewMode,
  LibraryProvisionalDestination,
  SORT_KEY_LABELS,
  VIEW_MODE_LABELS,
} from '../../data/libraryPreview';

interface LibraryProvisionalViewProps {
  mode:
    | { kind: 'view'; viewMode: Exclude<LibraryPreviewViewMode, 'capas' | 'lista'> }
    | { kind: 'destination'; destination: LibraryProvisionalDestination };
  returnViewMode: 'capas' | 'lista';
  returnLabelOverride?: string;
  returnTabLabel?: string;
  filteredCount: number;
  totalCount: number;
  activeChips: ActiveFilterChip[];
  sortKey: LibraryPreviewSortKey;
  selectedCount: number;
  savedScrollY: number;
  onReturn: () => void;
  onFilterByAuthor?: (author: string) => void;
  onLoadSampleCatalog?: () => void;
}

export function LibraryProvisionalView({
  mode,
  returnViewMode,
  returnLabelOverride,
  returnTabLabel,
  filteredCount,
  totalCount,
  activeChips,
  sortKey,
  selectedCount,
  savedScrollY,
  onReturn,
  onFilterByAuthor,
  onLoadSampleCatalog,
}: LibraryProvisionalViewProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onReturn();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onReturn]);

  const returnLabel = returnLabelOverride ?? VIEW_MODE_LABELS[returnViewMode];

  const getHeaderMeta = () => {
    if (mode.kind === 'view') {
      const label = VIEW_MODE_LABELS[mode.viewMode];
      const Icon = mode.viewMode === 'tabela' ? Table2 : Layers;
      return {
        Icon,
        kicker: `Visualização ${label} · retorno provisório`,
        title: `Visualização em ${label} ainda não desenhada nesta etapa`,
        description: `A Biblioteca opera como uma única coleção com visualizações alternativas. Ao voltar para ${returnLabel}, sua busca, filtros, ordenação, seleção e posição de rolagem continuam preservados na sessão.`,
      };
    }

    const dest = mode.destination;
    if (dest.kind === 'ficha_completa') {
      return {
        Icon: BookOpen,
        kicker: 'Ficha completa da obra · retorno provisório',
        title: `${dest.item.title} (${dest.item.copyCode})`,
        description: `A página completa do livro ainda será desenhada na próxima etapa. Ao voltar, você retorna exatamente ao ponto anterior da Biblioteca (${returnLabel}) com filtros e rolagem preservados.`,
      };
    }
    if (dest.kind === 'ficha_autor') {
      return {
        Icon: User,
        kicker: 'Página de autor · retorno provisório',
        title: dest.author,
        description: `Na prévia fictícia, ${dest.author} reúne ${dest.worksCount} obra(s) e ${dest.copiesCount} cópia(s) na estante (acessado a partir de “${dest.fromItem.title}”). A página dedicada do autor será desenhada em outra etapa.`,
      };
    }
    if (dest.kind === 'editar_livro') {
      return {
        Icon: Pencil,
        kicker: 'Editar história, edição e cópia · retorno provisório',
        title: `Editar “${dest.item.title}” (${dest.item.copyCode})`,
        description: `O formulário de edição ainda não foi construído nesta etapa e nenhuma alteração é gravada na prévia. Volte para ${returnLabel} preservando sua posição e os filtros ativos.`,
      };
    }
    if (dest.kind === 'realocar_copia') {
      return {
        Icon: MapPin,
        kicker: 'Realocar cópia na estante · retorno provisório',
        title: `Realocar ${dest.item.copyCode} — ${dest.item.title}`,
        description: `Endereço atual da cópia na prévia: ${dest.item.locationCode ?? 'Sem local'}${dest.item.shelfTheme ? ` (${dest.item.shelfTheme})` : ''}. A troca de estante e prateleira será desenhada em outra etapa, sem alterar o catálogo real.`,
      };
    }
    if (dest.kind === 'registrar_leitura') {
      return {
        Icon: BookOpenCheck,
        kicker: 'Registrar leitura · retorno provisório',
        title: `Registrar progresso de “${dest.item.title}”`,
        description: `Acompanhamento atual na prévia: página ${dest.item.currentPage} de ${dest.item.pages}. O registro detalhado de sessões e notas de leitura será desenhado em uma etapa futura.`,
      };
    }
    if (dest.kind === 'endereco_fisico') {
      const addressLabel = dest.locationCode ?? 'Sem local definido';
      return {
        Icon: MapPin,
        kicker: 'Endereço físico na estante · retorno provisório',
        title: `${addressLabel} — ${dest.item.copyCode}`,
        description: `Exemplar “${dest.item.title}” (${dest.item.publisher}, ${dest.item.publicationYear})${dest.shelfTheme ? ` · ${dest.shelfTheme}` : ''}. O mapa detalhado da estante será desenhado em outra etapa. Ao voltar, você retorna para ${returnLabel}${returnTabLabel ? ` mantendo a aba “${returnTabLabel}”` : ''} e os filtros da pesquisa.`,
      };
    }
    if (dest.kind === 'adicionar_capa') {
      return {
        Icon: ImagePlus,
        kicker: 'Envio de capa · retorno provisório',
        title: `Adicionar capa para ${dest.item.title}`,
        description: `A captura e substituição de capa serão conectadas fora desta prévia de interface. Enquanto não houver imagem, o catálogo exibe a lombada tipográfica simples.`,
      };
    }
    if (dest.kind === 'realocar_lote') {
      return {
        Icon: Layers,
        kicker: 'Realocação em lote · retorno provisório',
        title: `Realocar ${dest.selectedItems.length} exemplar(es) selecionado(s)`,
        description: `A realocação física em lote está isolada nesta prévia e não altera o catálogo real. Sua seleção atual permanece ativa ao retornar para ${returnLabel}.`,
      };
    }
    return {
      Icon: BookOpen,
      kicker: 'Primeiro cadastro · retorno provisório',
      title: 'Cadastrar o primeiro livro',
      description:
        'Nesta etapa de interface, o cadastro está isolado em memória e não grava novos registros. Você pode retornar ao estado vazio ou restaurar o catálogo fictício de exemplo.',
    };
  };

  const { Icon, kicker, title, description } = getHeaderMeta();

  return (
    <section
      aria-label="Retorno provisório da Biblioteca"
      data-testid="provisional-return-view"
      className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#eef0f3] dark:border-[#222b36]">
        <button
          type="button"
          onClick={onReturn}
          className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          Voltar para {returnLabel}
        </button>

        <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
          Retorno provisório · prévia em memória
        </span>
      </div>

      <div className="space-y-2.5 max-w-2xl">
        <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6]">
          <Icon className="w-4 h-4 shrink-0" />
          <span>{kicker}</span>
        </div>
        <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.015em] text-balance">
          {title}
        </h3>
        <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
          {description}
        </p>
      </div>

      {/* Preserved session state summary */}
      <dl className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] grid grid-cols-2 sm:grid-cols-4 gap-4 text-[12.5px]">
        <div>
          <dt className="text-[#6e7887] dark:text-[#8b98a8]">Total filtrado</dt>
          <dd className="font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {filteredCount} de {totalCount}
          </dd>
        </div>
        <div>
          <dt className="text-[#6e7887] dark:text-[#8b98a8]">Ordenação</dt>
          <dd className="font-medium text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {SORT_KEY_LABELS[sortKey]}
          </dd>
        </div>
        <div>
          <dt className="text-[#6e7887] dark:text-[#8b98a8]">Seleção ativa</dt>
          <dd className="font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {selectedCount} exemplar(es)
          </dd>
        </div>
        <div>
          <dt className="text-[#6e7887] dark:text-[#8b98a8]">Posição salva</dt>
          <dd className="font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
            {Math.round(savedScrollY)} px
          </dd>
        </div>
      </dl>

      {activeChips.length > 0 && (
        <div className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
          <span className="font-medium text-[#121820] dark:text-[#e8edf3]">
            Filtros preservados:
          </span>{' '}
          {activeChips.map((chip) => `${chip.label}: ${chip.valueLabel}`).join(' · ')}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onReturn}
          className="min-h-[42px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
        >
          {returnLabelOverride
            ? `Retornar para ${returnLabelOverride}${returnTabLabel ? ` (${returnTabLabel})` : ''}`
            : returnViewMode === 'lista'
            ? 'Retornar para a lista compacta'
            : 'Retornar para a galeria de capas'}
        </button>

        {mode.kind === 'destination' &&
          mode.destination.kind === 'ficha_autor' &&
          onFilterByAuthor && (() => {
            const authorName = mode.destination.author;
            return (
              <button
                type="button"
                onClick={() => onFilterByAuthor(authorName)}
                className="min-h-[42px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                Filtrar biblioteca por {authorName}
              </button>
            );
          })()}

        {mode.kind === 'destination' &&
          mode.destination.kind === 'cadastrar_primeiro' &&
          onLoadSampleCatalog && (
            <button
              type="button"
              onClick={onLoadSampleCatalog}
              className="min-h-[42px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Carregar catálogo fictício (18 exemplares)
            </button>
          )}
      </div>
    </section>
  );
}

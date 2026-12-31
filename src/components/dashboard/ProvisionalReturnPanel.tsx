import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Layers, MapPin } from 'lucide-react';
import { LibraryFilterPreset, ViewId } from '../../types/library';
import {
  ProvisionalDestination,
  toPreviewCoverBook,
} from '../../data/dashboardPreview';
import { BookCover } from '../BookCover';

interface ProvisionalReturnPanelProps {
  destination: ProvisionalDestination;
  onBack: () => void;
  onNavigate: (view: ViewId, preset?: LibraryFilterPreset) => void;
  onInspectShelf: (bookcaseId: string, shelfId: string) => void;
  onFinishQueueInPreview: () => void;
  onLoadSampleInPreview: () => void;
}

export function ProvisionalReturnPanel({
  destination,
  onBack,
  onNavigate,
  onInspectShelf,
  onFinishQueueInPreview,
  onLoadSampleInPreview,
}: ProvisionalReturnPanelProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack]);

  return (
    <section
      aria-label="Retorno provisório da prévia"
      className="border border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] rounded-[6px] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#eef0f3] dark:border-[#222b36]">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          Voltar ao Painel
        </button>

        <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
          Retorno provisório · prévia em memória (sem gravação real)
        </span>
      </div>

      {destination.kind === 'retomar_fila' && (
        <div className="space-y-5">
          <div className="space-y-1">
            <div className="font-mono-num text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6]">
              Fila retomada · {destination.queue.shelfCode} · {destination.queue.wallName}
            </div>
            <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.015em] text-balance">
              Organização da prateleira {destination.queue.shelfCode}
            </h3>
            <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf]">
              {destination.queue.theme} —{' '}
              <span className="font-mono-num font-medium text-[#121820] dark:text-[#e8edf3]">
                {destination.queue.checkedCount}/{destination.queue.totalCount}
              </span>{' '}
              exemplares conferidos ({destination.queue.pausedLabel.toLowerCase()}).
            </p>
          </div>

          <div className="h-2 w-full rounded-[3px] bg-[#eef0f3] dark:bg-[#222b36] overflow-hidden">
            <div
              className="h-full bg-[#1e5641] dark:bg-[#3b9c76]"
              style={{
                width: `${Math.round(
                  (destination.queue.checkedCount / Math.max(1, destination.queue.totalCount)) * 100
                )}%`,
              }}
            />
          </div>

          <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
            <div className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-2.5">
              Últimos códigos conferidos nesta prateleira
            </div>
            <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
              {destination.queue.recentCodes.map((entry) => (
                <li
                  key={entry.code}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[13px]"
                >
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="font-mono-num text-[12px] font-semibold text-[#1e5641] dark:text-[#6fd1a6] shrink-0">
                      {entry.code}
                    </span>
                    <span className="text-[#121820] dark:text-[#e8edf3] truncate">
                      {entry.title}
                    </span>
                  </div>
                  <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] shrink-0">
                    ISBN {entry.isbn}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] leading-relaxed">
            A tela dedicada da fila de conferência será construída na próxima etapa. Este retorno
            provisório confirma que a retomada de{' '}
            <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
              {destination.queue.shelfCode}
            </strong>{' '}
            preserva o contexto sem alterar registros reais.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
            >
              Pausar e voltar ao Painel
            </button>
            <button
              type="button"
              onClick={() =>
                onInspectShelf(destination.queue.bookcaseId, destination.queue.shelfId)
              }
              className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
              Ver estante no mapa
            </button>
            <button
              type="button"
              onClick={onFinishQueueInPreview}
              className="min-h-[40px] px-3.5 rounded-[5px] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Encerrar fila na prévia
            </button>
          </div>
        </div>
      )}

      {destination.kind === 'obras' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[12px] text-[#1e5641] dark:text-[#6fd1a6] font-medium">
            <Layers className="w-4 h-4 shrink-0" />
            Destino em construção · Lista agrupada por obras
          </div>
          <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.015em]">
            Obras distintas no acervo
          </h3>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] max-w-2xl leading-relaxed">
            Nesta prévia existem{' '}
            <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
              {destination.totalObras}
            </strong>{' '}
            obras diferentes distribuídas em{' '}
            <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
              {destination.totalExemplares}
            </strong>{' '}
            exemplares físicos ({destination.duplicados} exemplares adicionais de obras já
            catalogadas). A visualização agrupada por obra será desenhada separadamente.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('biblioteca', {})}
              className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
            >
              Abrir Biblioteca completa
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('biblioteca', { flag: 'duplicados' })}
              className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Filtrar obras duplicadas
            </button>
          </div>
        </div>
      )}

      {destination.kind === 'primeiro_cadastro' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[12px] text-[#1e5641] dark:text-[#6fd1a6] font-medium">
            <BookOpen className="w-4 h-4 shrink-0" />
            Ação simulada · Primeiro cadastro
          </div>
          <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] tracking-[-0.015em]">
            Cadastrar o primeiro livro
          </h3>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] max-w-2xl leading-relaxed">
            No fluxo definitivo, este atalho abre a ficha de cadastro para registrar o primeiro
            exemplar do acervo. Como esta prévia está isolada em memória, nenhum dado real é criado
            ou gravado aqui.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onLoadSampleInPreview}
              className="min-h-[40px] px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
            >
              Visualizar Painel preenchido na prévia
            </button>
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              Continuar no estado vazio
            </button>
          </div>
        </div>
      )}

      {destination.kind === 'livro_previa' && (
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <BookCover
            book={toPreviewCoverBook(destination.book)}
            authorName={destination.book.author}
            size="md"
          />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
              Exemplo fictício da prévia · somente leitura
            </div>
            <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug">
              {destination.book.title}
            </h3>
            <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf]">
              {destination.book.author} · {destination.book.publisher}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums pt-1">
              <span>{destination.book.genre}</span>
              <span aria-hidden="true">·</span>
              <span>{destination.book.pages} páginas</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                {destination.book.shelfCode}
              </span>
              <span aria-hidden="true">·</span>
              <span>{destination.book.acquisitionLabel}</span>
            </div>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] pt-2">
              Este exemplar pertence apenas à prévia do Painel e não existe nos registros gravados
              da sua biblioteca.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

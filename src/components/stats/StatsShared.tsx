import { useEffect } from 'react';
import { ArrowLeft, Copy, X } from 'lucide-react';
import {
  PeriodFilter,
  STATS_AUTHORS,
  STATS_COPIES,
  STATS_EDITIONS,
  STATS_WORKS,
  StatsDrilldownRequest,
} from '../../data/statsPreview';
import { READING_STATUS_LABELS } from '../../types/library';

export const PERIOD_OPTIONS: Array<{ id: PeriodFilter; label: string }> = [
  { id: 'tudo', label: 'Todo o histórico' },
  { id: '2026', label: '2026' },
  { id: '12m', label: 'Últimos 12 meses' },
  { id: '2025', label: '2025' },
];

export function periodLabel(period: PeriodFilter): string {
  return PERIOD_OPTIONS.find((o) => o.id === period)?.label ?? period;
}

export function unitLabel(unit: 'exemplares' | 'obras' | 'edicoes' | 'autores' | 'leituras'): string {
  if (unit === 'exemplares') return 'Exemplares';
  if (unit === 'edicoes') return 'Edições';
  if (unit === 'autores') return 'Autores únicos';
  if (unit === 'leituras') return 'Leituras concluídas';
  return 'Obras';
}

interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  disabled?: boolean;
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<SegmentedOption<T>>;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center gap-0.5 p-0.5 rounded-[5px] bg-[#eef0f3] dark:bg-[#1c2430] border border-[#e3e6ea] dark:border-[#2a3441] max-w-full overflow-x-auto"
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            disabled={opt.disabled}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`h-8 px-2.5 rounded-[4px] text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 disabled:opacity-40 disabled:cursor-not-allowed ${
              active
                ? 'bg-white dark:bg-[#151b23] text-[#1e5641] dark:text-[#6fd1a6] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function ContextStrip({
  period,
  scope,
  unit,
  basis,
  onReturnPrevious,
  previousLabel,
}: {
  period?: string;
  scope: string;
  unit: string;
  basis: string;
  onReturnPrevious?: () => void;
  previousLabel?: string | null;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 border-y border-[#e3e6ea] dark:border-[#26303d] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
        {period && (
          <>
            <span>
              <strong className="font-semibold text-[#121820] dark:text-[#e8edf3]">Período:</strong>{' '}
              {period}
            </span>
            <span aria-hidden="true" className="text-[#b5bcc7] dark:text-[#445163]">
              ·
            </span>
          </>
        )}
        <span>
          <strong className="font-semibold text-[#121820] dark:text-[#e8edf3]">Recorte:</strong>{' '}
          {scope}
        </span>
        <span aria-hidden="true" className="text-[#b5bcc7] dark:text-[#445163]">
          ·
        </span>
        <span>
          <strong className="font-semibold text-[#121820] dark:text-[#e8edf3]">Unidade:</strong>{' '}
          {unit}
        </span>
        <span aria-hidden="true" className="text-[#b5bcc7] dark:text-[#445163]">
          ·
        </span>
        <span className="tabular-nums">
          <strong className="font-semibold text-[#121820] dark:text-[#e8edf3]">Base:</strong>{' '}
          {basis}
        </span>
      </div>

      {onReturnPrevious && previousLabel && (
        <button
          type="button"
          onClick={onReturnPrevious}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{previousLabel}</span>
        </button>
      )}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-4 sm:p-5 ${className}`}
    >
      {(title || subtitle || action) && (
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
          <div className="min-w-0">
            {title && (
              <h3 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function DrilldownDrawer({
  request,
  onClose,
  onOpenInExplore,
}: {
  request: StatsDrilldownRequest | null;
  onClose: () => void;
  onOpenInExplore?: () => void;
}) {
  useEffect(() => {
    if (!request) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [request, onClose]);

  if (!request) return null;

  const authorsById = new Map(STATS_AUTHORS.map((a) => [a.id, a]));
  const works = STATS_WORKS.filter((w) => request.workIds.includes(w.id));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <button
        type="button"
        aria-label="Fechar registros de exemplo"
        onClick={onClose}
        className="fixed inset-0"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Registros de exemplo: ${request.title}`}
        className="relative z-10 w-full max-w-lg h-full bg-white dark:bg-[#151b23] border-l border-[#e3e6ea] dark:border-[#26303d] shadow-2xl flex flex-col"
      >
        <div className="p-4 sm:p-5 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Registros de exemplo · prévia em memória
            </div>
            <h3 className="font-display text-[21px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-tight mt-0.5">
              {request.title}
            </h3>
            <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-1">
              {request.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="h-9 w-9 inline-flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-2.5 bg-[#f7f8f9] dark:bg-[#12171e] border-b border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
          Base: {request.basisNote}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {works.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-[14px] font-medium text-[#121820] dark:text-[#e8edf3]">
                Nenhum registro neste recorte.
              </p>
              <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Ajuste os filtros ou retorne à visão anterior para ampliar a amostra.
              </p>
            </div>
          ) : (
            works.map((work) => {
              const authors = work.authorIds
                .map((id) => authorsById.get(id)?.name ?? 'Autoria não informada')
                .join(', ');
              const editions = STATS_EDITIONS.filter((e) => e.workId === work.id);
              const copies = STATS_COPIES.filter((c) => c.workId === work.id);
              const pages = editions[0]?.pages;
              return (
                <article
                  key={work.id}
                  className="pb-3 border-b border-[#eef0f3] dark:border-[#222b36] last:border-b-0 flex gap-3"
                >
                  <div
                    className="w-9 h-12 rounded-[3px] shrink-0 border border-black/10"
                    style={{ backgroundColor: work.coverTone }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug">
                      {work.title}
                    </h4>
                    <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5">
                      {authors} · {work.firstPublicationYear}
                    </p>
                    <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-1 tabular-nums">
                      {READING_STATUS_LABELS[work.status]} · {work.genres.join(', ')} ·{' '}
                      {copies.length} {copies.length === 1 ? 'exemplar' : 'exemplares'} ·{' '}
                      {editions.length} {editions.length === 1 ? 'edição' : 'edições'} ·{' '}
                      {typeof pages === 'number' ? `${pages} pág.` : 'Páginas ausentes'}
                      {work.rating !== null ? ` · Nota ${work.rating}/5` : ''}
                    </p>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between gap-2">
          {onOpenInExplore ? (
            <button
              type="button"
              onClick={onOpenInExplore}
              className="h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] whitespace-nowrap"
            >
              Abrir no mapa
            </button>
          ) : (
            <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Retorno preserva filtros ativos
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium whitespace-nowrap"
          >
            Voltar à análise
          </button>
        </div>
      </div>
    </div>
  );
}

export function ExportPreviewModal({
  open,
  title,
  csvText,
  onClose,
}: {
  open: boolean;
  title: string;
  csvText: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
      <button
        type="button"
        aria-label="Fechar prévia de exportação"
        onClick={onClose}
        className="fixed inset-0"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Prévia da exportação"
        className="relative z-10 w-full max-w-2xl rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-2xl p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Simulação · nenhum arquivo real é gravado ou baixado
            </div>
            <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
              Prévia de exportação — {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="h-9 w-9 inline-flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <pre className="max-h-72 overflow-auto rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#0e1217] p-3 text-[12px] font-mono-num text-[#121820] dark:text-[#e8edf3] whitespace-pre">
          {csvText}
        </pre>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
            <Copy className="w-3.5 h-3.5" />
            <span>Apenas visualização da estrutura CSV</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[13px] font-medium"
          >
            Fechar prévia
          </button>
        </div>
      </div>
    </div>
  );
}

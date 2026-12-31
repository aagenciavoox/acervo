import { useEffect, useRef } from 'react';
import { AlertCircle, ArrowRight, Bell, CheckCheck, X } from 'lucide-react';
import {
  NotificationFilter,
  NotificationItem,
  countUnreadNotifications,
} from '../data/globalShellPreview';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  filter: NotificationFilter;
  onChangeFilter: (filter: NotificationFilter) => void;
  onMarkAllRead: () => void;
  onTriggerAction: (item: NotificationItem) => void;
  onOpenPending: () => void;
  onClose: () => void;
}

export function NotificationsDrawer({
  open,
  notifications,
  filter,
  onChangeFilter,
  onMarkAllRead,
  onTriggerAction,
  onOpenPending,
  onClose,
}: NotificationsDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    window.setTimeout(() => closeBtnRef.current?.focus(), 20);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const unreadCount = countUnreadNotifications(notifications);
  const visible =
    filter === 'nao_lidas' ? notifications.filter((n) => !n.read) : notifications;

  const todayItems = visible.filter((n) => n.period === 'hoje');
  const earlierItems = visible.filter((n) => n.period === 'anteriores');

  const renderGroup = (label: string, items: NotificationItem[]) => {
    if (items.length === 0) return null;
    return (
      <section aria-label={label} className="space-y-2">
        <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wide text-[#6e7887] dark:text-[#8b98a8]">
          {label}
        </h3>
        <ul className="divide-y divide-[#eef0f3] dark:divide-[#232d3a] border-y border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23]">
          {items.map((item) => (
            <li
              key={item.id}
              className={`px-4 py-3.5 transition-colors ${
                item.read
                  ? 'opacity-80'
                  : 'bg-[#f4f8f6]/75 dark:bg-[#1e5641]/10'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    {!item.read && (
                      <span
                        className="w-2 h-2 rounded-full bg-[#1e5641] dark:bg-[#6fd1a6] shrink-0"
                        aria-label="Não lida"
                      />
                    )}
                    <span className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                    {item.context}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                      {item.timeLabel}
                      {item.read ? ' · Lida' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onTriggerAction(item)}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[4px] py-1"
                    >
                      <span>{item.action.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Fechar notificações"
        onClick={onClose}
        className="fixed inset-0 bg-black/40"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Notificações"
        className="relative z-10 w-full max-w-[400px] h-[100dvh] bg-[#f7f8f9] dark:bg-[#0e1217] border-l border-[#e3e6ea] dark:border-[#26303d] shadow-2xl flex flex-col"
      >
        <div className="px-4 py-3.5 bg-white dark:bg-[#151b23] border-b border-[#e3e6ea] dark:border-[#26303d] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
              <h2 className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-tight">
                Notificações
              </h2>
            </div>
            <p className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
              Eventos recentes · salvo neste aparelho
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar painel de notificações"
            className="h-8 w-8 flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-white dark:bg-[#151b23] border-b border-[#e3e6ea] dark:border-[#26303d] flex items-center justify-between gap-2 shrink-0">
          <div role="tablist" aria-label="Filtrar notificações" className="flex items-center gap-1">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'todas'}
              onClick={() => onChangeFilter('todas')}
              className={`h-8 px-2.5 rounded-[5px] text-[12.5px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                filter === 'todas'
                  ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                  : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430]'
              }`}
            >
              Todas ({notifications.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'nao_lidas'}
              onClick={() => onChangeFilter('nao_lidas')}
              className={`h-8 px-2.5 rounded-[5px] text-[12.5px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                filter === 'nao_lidas'
                  ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
                  : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430]'
              }`}
            >
              Não lidas ({unreadCount})
            </button>
          </div>

          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 h-8 px-2 rounded-[5px] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <CheckCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Marcar como lidas</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {visible.length === 0 ? (
            <div className="px-4 py-12 text-center space-y-2">
              <p className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
                {filter === 'nao_lidas'
                  ? 'Nenhum aviso não lido.'
                  : 'Nenhuma notificação registrada.'}
              </p>
              <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                Eventos recentes da coleção aparecem aqui sem pedir permissão ao navegador.
              </p>
            </div>
          ) : (
            <>
              {renderGroup('Hoje', todayItems)}
              {renderGroup('Anteriores', earlierItems)}
            </>
          )}
        </div>

        <div className="px-4 py-3 bg-white dark:bg-[#151b23] border-t border-[#e3e6ea] dark:border-[#26303d] flex items-start gap-2.5 shrink-0">
          <AlertCircle className="w-4 h-4 text-[#8b2635] dark:text-[#f08b97] shrink-0 mt-0.5" />
          <div className="min-w-0 text-[12px] text-[#4e5968] dark:text-[#a7b1bf] leading-snug">
            <span className="font-medium text-[#121820] dark:text-[#e8edf3]">
              Eventos recentes ≠ tarefas abertas.
            </span>{' '}
            Ajustes pendentes do acervo ficam em{' '}
            <button
              type="button"
              onClick={onOpenPending}
              className="font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[3px]"
            >
              Pendências
            </button>
            .
          </div>
        </div>
      </aside>
    </div>
  );
}

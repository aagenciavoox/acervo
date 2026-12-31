import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BookMarked,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Filter,
  Layers,
  Pencil,
  Star,
  User,
  X,
} from 'lucide-react';
import { ViewId } from '../types/library';
import { OWNER_AVATAR_URL } from '../data/seed';
import {
  FOOTER_NAV_ITEMS,
  NAV_GROUPS,
  TOP_LEVEL_NAV_ITEM,
  type NavItem,
} from '../lib/navigation';
import { FavoriteItem, FavoriteKind } from '../data/globalShellPreview';

interface SidebarProps {
  activeView: ViewId;
  collapsed: boolean;
  onSelectView: (view: ViewId) => void;
  pendingCount: number;
  trashCount: number;
  ownerName: string;
  ownerHandle: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  favorites: FavoriteItem[];
  favoritesExpanded: boolean;
  onToggleFavoritesExpanded: () => void;
  onOpenFavorite: (fav: FavoriteItem) => void;
  onReorderFavorite: (fromIndex: number, toIndex: number) => void;
  onRenameFavorite: (id: string, newLabel: string) => void;
  onUnpinFavorite: (id: string) => void;
  onPinCurrentView: () => void;
  activeFavoriteKey: string;
  unreadNotificationsCount: number;
  onOpenNotifications: () => void;
}

function AcervoLogoMark() {
  return (
    <span
      className="w-7 h-7 rounded-[6px] bg-[#1e5641] dark:bg-[#2b7a5b] text-white inline-flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="2.25" y="2.5" width="2.5" height="11" rx="0.6" fill="currentColor" opacity="0.92" />
        <rect x="6" y="3.5" width="2.5" height="10" rx="0.6" fill="currentColor" opacity="0.72" />
        <path
          d="M10.1 2.7L12.5 2.2L14.2 13.1L11.8 13.5L10.1 2.7Z"
          fill="currentColor"
          opacity="0.96"
        />
      </svg>
    </span>
  );
}

function getFavoriteIcon(kind: FavoriteKind) {
  switch (kind) {
    case 'consulta':
      return Filter;
    case 'estante':
      return Layers;
    case 'autor':
      return User;
    case 'serie':
      return BookMarked;
    default:
      return FileText;
  }
}

interface NavRowProps {
  item: NavItem;
  isActive: boolean;
  collapsed: boolean;
  count?: number;
  countTone?: 'danger' | 'muted';
  onClick: () => void;
}

function NavRow({ item, isActive, collapsed, count, countTone = 'muted', onClick }: NavRowProps) {
  const Icon = item.icon;
  const showCount = typeof count === 'number' && count > 0;
  const accessibleName = showCount ? `${item.label} (${count})` : item.label;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      aria-label={collapsed ? accessibleName : undefined}
      title={collapsed ? accessibleName : undefined}
      className={`relative w-full h-8 flex items-center rounded-[5px] text-[13px] transition-colors duration-150 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
        collapsed ? 'justify-center px-0' : 'justify-between gap-2 px-2.5'
      } ${
        isActive
          ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6] font-semibold'
          : 'text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] hover:text-[#121820] dark:hover:text-[#e8edf3] font-medium'
      }`}
    >
      <span className={`flex items-center min-w-0 ${collapsed ? '' : 'gap-2.5'}`}>
        <Icon className="w-[16px] h-[16px] shrink-0" strokeWidth={isActive ? 2 : 1.75} />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </span>

      {!collapsed && showCount && (
        <span
          className={`font-mono-num text-[11px] font-semibold shrink-0 ${
            countTone === 'danger'
              ? 'text-[#8b2635] dark:text-[#f08b97]'
              : 'text-[#6e7887] dark:text-[#8b98a8]'
          }`}
        >
          {count}
        </span>
      )}

      {collapsed && showCount && (
        <span
          aria-hidden="true"
          className={`absolute top-0.5 right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-[4px] ring-2 ring-white dark:ring-[#151b23] font-mono-num text-[9px] font-semibold leading-[14px] text-center ${
            countTone === 'danger'
              ? 'bg-[#8b2635] text-white dark:bg-[#c24155]'
              : 'bg-[#e3e6ea] text-[#4e5968] dark:bg-[#2a3441] dark:text-[#c7d0dc]'
          }`}
        >
          {count > 99 ? '99' : count}
        </span>
      )}
    </button>
  );
}

interface SidebarContentProps extends Omit<SidebarProps, 'mobileOpen'> {
  isMobileDrawer?: boolean;
}

function SidebarContent({
  activeView,
  collapsed,
  onSelectView,
  pendingCount,
  trashCount,
  ownerName,
  ownerHandle,
  onCloseMobile,
  isMobileDrawer = false,
  favorites,
  favoritesExpanded,
  onToggleFavoritesExpanded,
  onOpenFavorite,
  onReorderFavorite,
  onRenameFavorite,
  onUnpinFavorite,
  onPinCurrentView,
  activeFavoriteKey,
  unreadNotificationsCount,
  onOpenNotifications,
}: SidebarContentProps) {
  const isRail = collapsed && !isMobileDrawer;
  const [editingFavId, setEditingFavId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [profileMenuOpen]);

  const handleSelect = (view: ViewId) => {
    onSelectView(view);
    if (isMobileDrawer) onCloseMobile();
  };

  const handleOpenFav = (fav: FavoriteItem) => {
    onOpenFavorite(fav);
    if (isMobileDrawer) onCloseMobile();
  };

  const commitRename = (id: string) => {
    if (editingDraft.trim()) {
      onRenameFavorite(id, editingDraft);
    }
    setEditingFavId(null);
    setEditingDraft('');
  };

  const trashItem = FOOTER_NAV_ITEMS.find((i) => i.id === 'lixeira')!;
  const settingsItem = FOOTER_NAV_ITEMS.find((i) => i.id === 'configuracoes')!;
  const profileItem = FOOTER_NAV_ITEMS.find((i) => i.id === 'perfil')!;

  return (
    <div className="flex flex-col h-full bg-[#ffffff] dark:bg-[#151b23] border-r border-[#e3e6ea] dark:border-[#26303d]">
      {/* Brand header */}
      <div
        className={`h-14 flex items-center border-b border-[#e3e6ea] dark:border-[#26303d] shrink-0 ${
          isRail ? 'justify-center px-0' : 'justify-between px-3.5'
        }`}
      >
        <button
          type="button"
          onClick={() => handleSelect('painel')}
          aria-label={isRail ? 'Acervo — ir ao painel' : undefined}
          title={isRail ? 'Acervo' : undefined}
          className="flex items-center gap-2.5 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[5px]"
        >
          <AcervoLogoMark />
          {!isRail && (
            <span className="font-display text-[19px] font-semibold tracking-tight text-[#121820] dark:text-[#e8edf3] whitespace-nowrap">
              Acervo
            </span>
          )}
        </button>

        {isMobileDrawer && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fechar menu"
            className="p-1.5 rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Main navigation */}
      <nav
        aria-label="Menu principal"
        className={`flex-1 overflow-y-auto py-2 ${isRail ? 'px-1.5 space-y-1.5' : 'px-2 space-y-2'}`}
      >
        {/* Top-level: Painel */}
        <div>
          <NavRow
            item={TOP_LEVEL_NAV_ITEM}
            isActive={activeView === TOP_LEVEL_NAV_ITEM.id}
            collapsed={isRail}
            onClick={() => handleSelect(TOP_LEVEL_NAV_ITEM.id)}
          />
        </div>

        {/* Favorites section (collapsible, below Painel) */}
        <div
          className={
            isRail
              ? 'pt-1.5 border-t border-[#eef0f3] dark:border-[#222b36]'
              : 'pt-1.5 border-t border-[#eef0f3] dark:border-[#222b36] space-y-0.5'
          }
        >
          {isRail ? (
            <button
              type="button"
              onClick={onToggleFavoritesExpanded}
              aria-label={`Favoritos (${favorites.length})`}
              title={`Favoritos (${favorites.length})`}
              className="w-full h-8 flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] hover:text-[#121820] dark:hover:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            >
              <Star className="w-[16px] h-[16px]" strokeWidth={1.75} />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onToggleFavoritesExpanded}
                aria-expanded={favoritesExpanded}
                className="w-full px-2 py-0.5 flex items-center justify-between text-[11px] font-medium text-[#6e7887] dark:text-[#7f8b9b] hover:text-[#121820] dark:hover:text-[#e8edf3] rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <span className="flex items-center gap-1.5">
                  <Star className="w-3 h-3" strokeWidth={1.9} />
                  <span>Favoritos</span>
                  {favorites.length > 0 && (
                    <span className="font-mono-num text-[10px] opacity-75">
                      {favorites.length}
                    </span>
                  )}
                </span>
                {favoritesExpanded ? (
                  <ChevronDown className="w-3 h-3 shrink-0" />
                ) : (
                  <ChevronRight className="w-3 h-3 shrink-0" />
                )}
              </button>

              {favoritesExpanded && (
                <div className="space-y-0.5">
                  {favorites.length === 0 ? (
                    <div className="px-2 py-2 space-y-1.5">
                      <p className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] leading-snug">
                        Nenhum atalho fixado.
                      </p>
                      <button
                        type="button"
                        onClick={onPinCurrentView}
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[4px]"
                      >
                        <Star className="w-3.5 h-3.5 shrink-0" />
                        <span>Fixar esta visualização</span>
                      </button>
                    </div>
                  ) : (
                    favorites.map((fav, index) => {
                      const FavIcon = getFavoriteIcon(fav.kind);
                      const isEditing = editingFavId === fav.id;
                      const isCurrent = fav.targetKey === activeFavoriteKey;

                      if (isEditing) {
                        return (
                          <div
                            key={fav.id}
                            className="px-1.5 py-1 flex items-center gap-1 rounded-[5px] bg-[#f4f5f7] dark:bg-[#1c2430]"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editingDraft}
                              onChange={(e) => setEditingDraft(e.target.value)}
                              aria-label="Novo nome do atalho"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  commitRename(fav.id);
                                } else if (e.key === 'Escape') {
                                  e.preventDefault();
                                  setEditingFavId(null);
                                  setEditingDraft('');
                                }
                              }}
                              className="min-w-0 flex-1 h-6 px-1.5 rounded-[4px] bg-white dark:bg-[#121820] border border-[#1e5641]/50 text-[12px] text-[#121820] dark:text-[#e8edf3] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(fav.id)}
                              aria-label="Salvar nome do atalho"
                              className="p-1 text-[#1e5641] dark:text-[#6fd1a6] hover:bg-black/5 rounded"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={fav.id}
                          className={`group flex items-center gap-1 rounded-[5px] pr-1 transition-colors ${
                            isCurrent
                              ? 'bg-[#eaf2ee]/80 dark:bg-[#1e5641]/20 text-[#1e5641] dark:text-[#6fd1a6]'
                              : 'hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] text-[#4e5968] dark:text-[#a7b1bf]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenFav(fav)}
                            title={fav.originNote ? `${fav.label} — ${fav.originNote}` : fav.label}
                            className="flex-1 min-w-0 h-7 pl-2 pr-1 flex items-center gap-2 text-left text-[12.5px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 rounded-[5px]"
                          >
                            <FavIcon className="w-3.5 h-3.5 shrink-0 opacity-80" strokeWidth={1.8} />
                            <span className="truncate">{fav.label}</span>
                          </button>
                          <div
                            className={`items-center shrink-0 ${
                              isMobileDrawer
                                ? 'flex gap-0.5'
                                : 'hidden group-hover:flex group-focus-within:flex'
                            }`}
                          >
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => onReorderFavorite(index, index - 1)}
                              aria-label={`Mover ${fav.label} para cima`}
                              title="Subir"
                              className={`${isMobileDrawer ? 'p-1.5' : 'p-0.5'} rounded text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3] disabled:opacity-30`}
                            >
                              <ArrowUp className={isMobileDrawer ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
                            </button>
                            <button
                              type="button"
                              disabled={index === favorites.length - 1}
                              onClick={() => onReorderFavorite(index, index + 1)}
                              aria-label={`Mover ${fav.label} para baixo`}
                              title="Descer"
                              className={`${isMobileDrawer ? 'p-1.5' : 'p-0.5'} rounded text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3] disabled:opacity-30`}
                            >
                              <ArrowDown className={isMobileDrawer ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingFavId(fav.id);
                                setEditingDraft(fav.label);
                              }}
                              aria-label={`Renomear atalho ${fav.label}`}
                              title="Renomear atalho"
                              className={`${isMobileDrawer ? 'p-1.5' : 'p-0.5'} rounded text-[#6e7887] hover:text-[#121820] dark:hover:text-[#e8edf3]`}
                            >
                              <Pencil className={isMobileDrawer ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUnpinFavorite(fav.id)}
                              aria-label={`Desafixar ${fav.label}`}
                              title="Desafixar sem apagar a origem"
                              className={`${isMobileDrawer ? 'p-1.5' : 'p-0.5'} rounded text-[#6e7887] hover:text-[#8b2635] dark:hover:text-[#f08b97]`}
                            >
                              <X className={isMobileDrawer ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Grouped sections */}
        {NAV_GROUPS.map((group) => (
          <div
            key={group.id}
            className={
              isRail
                ? 'pt-2 border-t border-[#eef0f3] dark:border-[#222b36] space-y-0.5'
                : 'space-y-0.5'
            }
          >
            {!isRail && (
              <div className="px-2 pb-0.5 text-[11px] font-medium text-[#6e7887] dark:text-[#7f8b9b] select-none">
                {group.label}
              </div>
            )}
            {group.items.map((item) => (
              <NavRow
                key={item.id}
                item={item}
                isActive={activeView === item.id}
                collapsed={isRail}
                count={item.id === 'pendencias' ? pendingCount : undefined}
                countTone={item.id === 'pendencias' ? 'danger' : 'muted'}
                onClick={() => handleSelect(item.id)}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* Footer navigation */}
      <div
        className={`border-t border-[#e3e6ea] dark:border-[#26303d] py-1.5 shrink-0 space-y-0.5 ${
          isRail ? 'px-1.5' : 'px-2'
        }`}
      >
        <NavRow
          item={trashItem}
          isActive={activeView === trashItem.id}
          collapsed={isRail}
          count={trashCount}
          countTone="muted"
          onClick={() => handleSelect(trashItem.id)}
        />
        <NavRow
          item={settingsItem}
          isActive={activeView === settingsItem.id}
          collapsed={isRail}
          onClick={() => handleSelect(settingsItem.id)}
        />

        {/* Profile item with upward popover menu (Perfil + Notificações) */}
        <div ref={profileMenuRef} className="relative pt-1 mt-1 border-t border-[#eef0f3] dark:border-[#222b36]">
          {profileMenuOpen && (
            <div
              role="menu"
              aria-label="Menu do perfil"
              className={`absolute bottom-full mb-1.5 z-40 rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#18202a] shadow-lg py-1 min-w-[190px] ${
                isRail ? 'left-0' : 'inset-x-0'
              }`}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileMenuOpen(false);
                  handleSelect(profileItem.id);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-[13px] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f2f4f7] dark:hover:bg-[#212b38]"
              >
                <User className="w-4 h-4 text-[#6e7887] shrink-0" />
                <span>Perfil</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onOpenNotifications();
                  if (isMobileDrawer) onCloseMobile();
                }}
                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-[13px] text-[#121820] dark:text-[#e8edf3] hover:bg-[#f2f4f7] dark:hover:bg-[#212b38]"
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
                  <span>Notificações</span>
                </span>
                {unreadNotificationsCount > 0 && (
                  <span className="font-mono-num text-[11px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
            aria-label={
              isRail
                ? `Menu do perfil — ${ownerName}${
                    unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount} notificações não lidas)` : ''
                  }`
                : undefined
            }
            title={isRail ? `${ownerName} (${ownerHandle})` : undefined}
            className={`w-full flex items-center rounded-[5px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
              isRail ? 'justify-center px-0 py-1' : 'gap-2.5 px-2 py-1.5 text-left'
            } ${
              activeView === profileItem.id || profileMenuOpen
                ? 'bg-[#eaf2ee] dark:bg-[#1e5641]/25'
                : 'hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430]'
            }`}
          >
            <div className="relative w-7 h-7 shrink-0">
              <div className="w-7 h-7 rounded-full overflow-hidden border border-[#e3e6ea] dark:border-[#26303d] bg-[#eaf2ee]">
                <img
                  src={OWNER_AVATAR_URL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              {unreadNotificationsCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#1e5641] dark:bg-[#6fd1a6] ring-2 ring-white dark:ring-[#151b23]"
                />
              )}
            </div>
            {!isRail && (
              <div className="min-w-0 flex-1">
                <div
                  className={`text-[12.5px] font-semibold truncate leading-tight ${
                    activeView === profileItem.id
                      ? 'text-[#1e5641] dark:text-[#6fd1a6]'
                      : 'text-[#121820] dark:text-[#e8edf3]'
                  }`}
                >
                  {ownerName}
                </div>
                <div className="text-[11px] text-[#6e7887] dark:text-[#7f8b9b] truncate leading-tight mt-0.5">
                  Perfil e notificações
                </div>
              </div>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  return (
    <>
      {/* Desktop persistent collapsible sidebar (~210px expanded) */}
      <aside
        data-collapsed={props.collapsed ? 'true' : 'false'}
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-150 ease-out ${
          props.collapsed ? 'w-[56px]' : 'w-[210px]'
        }`}
      >
        <SidebarContent {...props} />
      </aside>

      {/* Mobile slide-over drawer */}
      {props.mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Fechar menu lateral"
            onClick={props.onCloseMobile}
            className="fixed inset-0 bg-black/40"
          />
          <div className="relative w-[292px] max-w-[88vw] h-full z-10 shadow-xl">
            <SidebarContent {...props} isMobileDrawer />
          </div>
        </div>
      )}
    </>
  );
}

interface MobileBottomNavProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  onOpenMenu: () => void;
}

export function MobileBottomNav({ activeView, onSelectView, onOpenMenu }: MobileBottomNavProps) {
  const items: Array<{ id: ViewId | 'menu'; label: string }> = [
    { id: 'painel', label: 'Painel' },
    { id: 'biblioteca', label: 'Biblioteca' },
    { id: 'estantes', label: 'Estantes' },
    { id: 'menu', label: 'Mais' },
  ];

  const getIcon = (id: ViewId | 'menu') => {
    if (id === 'painel') return TOP_LEVEL_NAV_ITEM.icon;
    if (id === 'biblioteca') return NAV_GROUPS[0].items[0].icon;
    if (id === 'estantes') return NAV_GROUPS[0].items[1].icon;
    return FOOTER_NAV_ITEMS[1].icon;
  };

  return (
    <nav
      aria-label="Navegação móvel"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[56px] bg-[#ffffff]/95 dark:bg-[#151b23]/95 backdrop-blur border-t border-[#e3e6ea] dark:border-[#26303d] grid grid-cols-4"
    >
      {items.map((item) => {
        const Icon = getIcon(item.id);
        const active =
          item.id === activeView ||
          (item.id === 'menu' && !['painel', 'biblioteca', 'estantes'].includes(activeView));
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => (item.id === 'menu' ? onOpenMenu() : onSelectView(item.id))}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              active
                ? 'text-[#1e5641] dark:text-[#6fd1a6]'
                : 'text-[#6e7887] dark:text-[#8b98a8]'
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={1.9} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

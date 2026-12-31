import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookPlus,
  ChevronDown,
  FileUp,
  Menu,
  Moon,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ScanBarcode,
  Search,
  Star,
  Sun,
} from 'lucide-react';
import { QuickActionId, ViewId } from '../types/library';
import { getViewBreadcrumb } from '../lib/navigation';
import type { IntakePreviewScreen } from '../data/intakePreview';

interface TopBarProps {
  activeView: ViewId;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onQuickAction: (action: QuickActionId) => void;
  intakeScreen?: IntakePreviewScreen;
  onOpenIntakePreview?: (screen: IntakePreviewScreen) => void;
  canGoBack: boolean;
  onGoBack: () => void;
  onClickBreadcrumbParent: (parentLabel: string) => void;
  isCurrentPinned: boolean;
  onTogglePinCurrent: () => void;
}

const INTAKE_BREADCRUMBS: Record<
  Exclude<IntakePreviewScreen, 'none'>,
  { parent: string; current: string }
> = {
  manual: { parent: 'Cadastrar', current: 'Um livro' },
  leitor: { parent: 'Cadastrar', current: 'Leitor USB contínuo' },
  massa: { parent: 'Cadastrar', current: 'Em massa' },
  fila: { parent: 'Cadastrar', current: 'Fila e duplicidades' },
};

export function TopBar({
  activeView,
  sidebarCollapsed,
  onToggleSidebar,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onQuickAction,
  intakeScreen = 'none',
  onOpenIntakePreview,
  canGoBack,
  onGoBack,
  onClickBreadcrumbParent,
  isCurrentPinned,
  onTogglePinCurrent,
}: TopBarProps) {
  const breadcrumb =
    intakeScreen !== 'none'
      ? INTAKE_BREADCRUMBS[intakeScreen]
      : getViewBreadcrumb(activeView);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileActionsOpen, setMobileActionsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileActionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen && !mobileActionsOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
      if (mobileActionsRef.current && !mobileActionsRef.current.contains(event.target as Node)) {
        setMobileActionsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setMobileActionsOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, mobileActionsOpen]);

  const handleOpenIntake = (screen: IntakePreviewScreen) => {
    setMenuOpen(false);
    setMobileActionsOpen(false);
    if (onOpenIntakePreview) {
      onOpenIntakePreview(screen);
    } else if (screen === 'manual') {
      onQuickAction('cadastrar');
    } else if (screen === 'leitor') {
      onQuickAction('barcode');
    } else if (screen === 'massa') {
      onQuickAction('massa');
    }
  };

  return (
    <header className="h-14 sticky top-0 z-20 bg-[#ffffff]/95 dark:bg-[#151b23]/95 backdrop-blur border-b border-[#e3e6ea] dark:border-[#26303d] px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-2 sm:gap-3">
      {/* Left: menu toggle + optional back + clickable breadcrumb + pin star */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu"
          className="lg:hidden h-9 w-9 flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <Menu className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          aria-expanded={!sidebarCollapsed}
          title={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          className="hidden lg:flex h-8 w-8 items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] hover:text-[#121820] dark:hover:text-[#e8edf3] transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-[17px] h-[17px]" strokeWidth={1.75} />
          ) : (
            <PanelLeftClose className="w-[17px] h-[17px]" strokeWidth={1.75} />
          )}
        </button>

        {canGoBack && (
          <button
            type="button"
            onClick={onGoBack}
            aria-label="Voltar"
            title="Voltar para o destino anterior"
            className="h-8 px-1.5 sm:px-2 inline-flex items-center gap-1 rounded-[5px] text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] hover:text-[#121820] dark:hover:text-[#e8edf3] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline">Voltar</span>
          </button>
        )}

        <span
          className="hidden lg:block h-4 w-px bg-[#e3e6ea] dark:bg-[#26303d] shrink-0"
          aria-hidden="true"
        />

        <nav aria-label="Caminho de navegação" className="flex items-center gap-1.5 text-[13px] min-w-0">
          <button
            type="button"
            onClick={() => onClickBreadcrumbParent(breadcrumb.parent)}
            className="hidden sm:inline text-[#6e7887] dark:text-[#8b98a8] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:underline whitespace-nowrap truncate max-w-[180px] rounded-[3px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            {breadcrumb.parent}
          </button>
          <span
            className="hidden sm:inline text-[#c2c8d1] dark:text-[#3b4757] shrink-0"
            aria-hidden="true"
          >
            /
          </span>
          <h1 className="font-semibold text-[#121820] dark:text-[#e8edf3] truncate whitespace-nowrap">
            {breadcrumb.current}
          </h1>
          {intakeScreen === 'none' && (
            <button
              type="button"
              onClick={onTogglePinCurrent}
              aria-pressed={isCurrentPinned}
              aria-label={
                isCurrentPinned
                  ? `Desafixar ${breadcrumb.current} dos favoritos`
                  : `Fixar ${breadcrumb.current} nos favoritos`
              }
              title={
                isCurrentPinned
                  ? 'Desafixar dos favoritos (não apaga a origem)'
                  : 'Fixar esta visualização nos favoritos'
              }
              className={`h-7 w-7 inline-flex items-center justify-center rounded-[5px] transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                isCurrentPinned
                  ? 'text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/25'
                  : 'text-[#8a94a3] dark:text-[#7f8b9b] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430]'
              }`}
            >
              <Star
                className="w-3.5 h-3.5"
                strokeWidth={1.9}
                fill={isCurrentPinned ? 'currentColor' : 'none'}
              />
            </button>
          )}
        </nav>
      </div>

      {/* Right (desktop): search + USB reader + Cadastrar (Um livro / Em massa) + theme */}
      <div className="hidden sm:flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onQuickAction('pesquisar')}
          aria-label="Pesquisar no acervo"
          title="Pesquisar no acervo (⌘K)"
          className="h-8 px-2.5 flex items-center gap-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#1c2430] text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:border-[#c8ced7] dark:hover:border-[#3b4757] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline">Pesquisar</span>
          <kbd className="hidden xl:inline text-[10.5px] font-mono-num text-[#8a94a3] dark:text-[#6f7b8c] pl-1">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => handleOpenIntake('leitor')}
          aria-label="Leitor USB"
          title="Abrir leitor USB contínuo"
          className={`h-8 px-2.5 flex items-center gap-1.5 rounded-[5px] border text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
            intakeScreen === 'leitor'
              ? 'border-[#1e5641]/50 bg-[#eaf2ee] dark:bg-[#1e5641]/25 text-[#1e5641] dark:text-[#6fd1a6]'
              : 'border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]'
          }`}
        >
          <ScanBarcode className="w-4 h-4 shrink-0 text-[#1e5641] dark:text-[#6fd1a6]" strokeWidth={1.8} />
          <span className="hidden xl:inline">Leitor USB</span>
        </button>

        <div ref={dropdownRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Cadastrar"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="h-8 pl-3 pr-2.5 flex items-center gap-1.5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>Cadastrar</span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 opacity-90 transition-transform duration-150 ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Opções de cadastro"
              className="absolute right-0 mt-1.5 w-60 rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#18202a] shadow-lg py-1.5 z-40"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => handleOpenIntake('manual')}
                className="w-full px-3 py-2 flex items-start gap-2.5 text-left hover:bg-[#f4f5f7] dark:hover:bg-[#212b38] transition-colors"
              >
                <BookPlus className="w-4 h-4 mt-0.5 shrink-0 text-[#1e5641] dark:text-[#6fd1a6]" />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                    Um livro
                  </div>
                  <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                    Ficha rápida, com ou sem ISBN
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => handleOpenIntake('massa')}
                className="w-full px-3 py-2 flex items-start gap-2.5 text-left hover:bg-[#f4f5f7] dark:hover:bg-[#212b38] transition-colors"
              >
                <FileUp className="w-4 h-4 mt-0.5 shrink-0 text-[#1e5641] dark:text-[#6fd1a6]" />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                    Em massa
                  </div>
                  <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                    Lista de ISBNs, fotos e fila
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
          title={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
          className="h-8 w-8 flex items-center justify-center rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Right (mobile): search + compact actions menu */}
      <div className="flex sm:hidden items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onQuickAction('pesquisar')}
          aria-label="Pesquisar no acervo"
          className="h-9 w-9 flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <Search className="w-[18px] h-[18px]" />
        </button>

        <div ref={mobileActionsRef} className="relative">
          <button
            type="button"
            onClick={() => setMobileActionsOpen((v) => !v)}
            aria-label="Menu de ações"
            aria-haspopup="menu"
            aria-expanded={mobileActionsOpen}
            className="h-9 w-9 flex items-center justify-center rounded-[5px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <MoreVertical className="w-[18px] h-[18px]" />
          </button>

          {mobileActionsOpen && (
            <div
              role="menu"
              aria-label="Ações rápidas"
              className="absolute right-0 mt-1.5 w-56 rounded-[6px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#18202a] shadow-lg py-1.5 z-40"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => handleOpenIntake('manual')}
                className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#212b38]"
              >
                <BookPlus className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
                <span>Cadastrar: Um livro</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleOpenIntake('massa')}
                className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#212b38]"
              >
                <FileUp className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
                <span>Cadastrar: Em massa</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleOpenIntake('leitor')}
                className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left text-[13px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#212b38]"
              >
                <ScanBarcode className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
                <span>Leitor USB</span>
              </button>
              <div className="my-1 border-t border-[#eef0f3] dark:border-[#242e3b]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileActionsOpen(false);
                  onToggleTheme();
                }}
                className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left text-[13px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#212b38]"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4" />
                    <span>Ativar tema claro</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4" />
                    <span>Ativar tema escuro</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

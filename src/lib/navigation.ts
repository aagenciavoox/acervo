import {
  AlertCircle,
  BarChart3,
  BookMarked,
  BookOpen,
  Compass,
  Layers,
  LayoutDashboard,
  Library,
  Settings,
  Trash2,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { ViewId } from '../types/library';

export interface NavItem {
  id: ViewId;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const TOP_LEVEL_NAV_ITEM: NavItem = {
  id: 'painel',
  label: 'Painel',
  icon: LayoutDashboard,
};

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'organizacao',
    label: 'Organização',
    items: [
      { id: 'biblioteca', label: 'Biblioteca', icon: Library },
      { id: 'estantes', label: 'Estantes', icon: Layers },
      { id: 'autores', label: 'Autores', icon: Users },
      { id: 'series', label: 'Séries', icon: BookMarked },
    ],
  },
  {
    id: 'experiencia',
    label: 'Experiência de leitura',
    items: [
      { id: 'leituras', label: 'Leituras', icon: BookOpen },
      { id: 'explorar', label: 'Explorar', icon: Compass },
    ],
  },
  {
    id: 'analises',
    label: 'Análises',
    items: [
      { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
      { id: 'pendencias', label: 'Pendências', icon: AlertCircle },
    ],
  },
];

export const FOOTER_NAV_ITEMS: NavItem[] = [
  { id: 'lixeira', label: 'Lixeira', icon: Trash2 },
  { id: 'configuracoes', label: 'Configurações', icon: Settings },
  { id: 'perfil', label: 'Perfil', icon: User },
];

export const ALL_NAV_ITEMS: NavItem[] = [
  TOP_LEVEL_NAV_ITEM,
  ...NAV_GROUPS.flatMap((group) => group.items),
  ...FOOTER_NAV_ITEMS,
];

export function getViewBreadcrumb(viewId: ViewId): { parent: string; current: string } {
  if (viewId === TOP_LEVEL_NAV_ITEM.id) {
    return { parent: 'Acervo', current: TOP_LEVEL_NAV_ITEM.label };
  }
  for (const group of NAV_GROUPS) {
    const found = group.items.find((item) => item.id === viewId);
    if (found) {
      return { parent: group.label, current: found.label };
    }
  }
  const footerItem = FOOTER_NAV_ITEMS.find((item) => item.id === viewId);
  if (footerItem) {
    return { parent: 'Acervo', current: footerItem.label };
  }
  return { parent: 'Acervo', current: 'Painel' };
}

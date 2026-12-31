import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  FilterCondition,
  FilterField,
  FilterGroup,
  FilterLogicOp,
  FilterOperator,
  FilterOptions,
  PREVIEW_AUTHORS,
  PREVIEW_WORKS,
  PreviewTerm,
  SavedFilterView,
  createDefaultFilterQuery,
  describeFilterNode,
  formatWorkAuthors,
  runFilterQuery,
  toPreviewCoverBook,
} from '../../data/explorePreview';
import { READING_STATUS_SINGULAR } from '../../types/library';
import { BookCover } from '../BookCover';

interface ExploreFiltersTabProps {
  query: FilterGroup;
  options: FilterOptions;
  savedViews: SavedFilterView[];
  terms: PreviewTerm[];
  onChangeQuery: (next: FilterGroup) => void;
  onChangeOptions: (next: FilterOptions) => void;
  onSaveView: (name: string, resultCount: number) => void;
  onLoadSavedView: (view: SavedFilterView) => void;
  onDeleteSavedView: (viewId: string) => void;
  onOpenWorkProvisional: (workId: string, description: string) => void;
}

const FIELD_LABELS: Record<FilterField, string> = {
  genero: 'Gênero',
  termo: 'Termo / aviso',
  status: 'Status de leitura',
  autora_genero: 'Gênero de autoria',
  autora_pais: 'País de autoria',
  ano: 'Ano de publicação',
};

const GENRE_OPTIONS = Array.from(new Set(PREVIEW_WORKS.map((w) => w.genre))).sort((a, b) =>
  a.localeCompare(b, 'pt-BR')
);

const COUNTRY_OPTIONS = Array.from(new Set(PREVIEW_AUTHORS.map((a) => a.country))).sort((a, b) =>
  a.localeCompare(b, 'pt-BR')
);

function updateGroupById(
  root: FilterGroup,
  groupId: string,
  updater: (grp: FilterGroup) => FilterGroup
): FilterGroup {
  if (root.id === groupId) return updater(root);
  return {
    ...root,
    children: root.children.map((child) =>
      child.kind === 'group' ? updateGroupById(child, groupId, updater) : child
    ),
  };
}

function updateConditionById(
  root: FilterGroup,
  condId: string,
  updater: (cond: FilterCondition) => FilterCondition
): FilterGroup {
  return {
    ...root,
    children: root.children.map((child) => {
      if (child.kind === 'condition' && child.id === condId) return updater(child);
      if (child.kind === 'group') return updateConditionById(child, condId, updater);
      return child;
    }),
  };
}

function removeChildById(root: FilterGroup, childId: string): FilterGroup {
  return {
    ...root,
    children: root.children
      .filter((c) => c.id !== childId)
      .map((c) => (c.kind === 'group' ? removeChildById(c, childId) : c)),
  };
}

function moveChild(root: FilterGroup, groupId: string, index: number, dir: -1 | 1): FilterGroup {
  return updateGroupById(root, groupId, (grp) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= grp.children.length) return grp;
    const copy = [...grp.children];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    return { ...grp, children: copy };
  });
}

export function ExploreFiltersTab({
  query,
  options,
  savedViews,
  terms,
  onChangeQuery,
  onChangeOptions,
  onSaveView,
  onLoadSavedView,
  onDeleteSavedView,
  onOpenWorkProvisional,
}: ExploreFiltersTabProps) {
  const [mobilePane, setMobilePane] = useState<'criterios' | 'resultados'>('criterios');
  const [saveName, setSaveName] = useState('');
  const [saveFeedback, setSaveFeedback] = useState('');

  const termsById = useMemo(() => new Map(terms.map((t) => [t.id, t])), [terms]);

  const summarySentence = useMemo(
    () => describeFilterNode(query, termsById),
    [query, termsById]
  );

  const { results, unclassifiedExcludedCount } = useMemo(
    () => runFilterQuery(PREVIEW_WORKS, query, options),
    [options, query]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const label = saveName.trim() || `Visão (${results.length} obra${results.length === 1 ? '' : 's'})`;
    onSaveView(label, results.length);
    setSaveName('');
    setSaveFeedback(`Visão temporária “${label}” salva em memória.`);
    setTimeout(() => setSaveFeedback(''), 3000);
  };

  const handleApplyCoauthorshipPreset = () => {
    onChangeQuery({
      id: 'grp-root',
      kind: 'group',
      op: 'E',
      children: [
        {
          id: 'cond-aut-g',
          kind: 'condition',
          field: 'autora_genero',
          operator: 'igual',
          value: 'feminino',
        },
        {
          id: 'cond-aut-p',
          kind: 'condition',
          field: 'autora_pais',
          operator: 'igual',
          value: 'Brasil',
        },
      ],
    });
  };

  const renderConditionRow = (
    cond: FilterCondition,
    parentGroupId: string,
    index: number,
    total: number
  ) => (
    <div
      key={cond.id}
      className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 py-2 px-2.5 rounded-[5px] bg-[#fafbfc] dark:bg-[#1a222d] border border-[#e3e6ea] dark:border-[#2a3441]"
    >
      <select
        aria-label="Campo da condição"
        value={cond.field}
        onChange={(e) => {
          const nextField = e.target.value as FilterField;
          const defaultVal =
            nextField === 'genero'
              ? GENRE_OPTIONS[0]
              : nextField === 'termo'
              ? 'arco-tema-politica'
              : nextField === 'status'
              ? 'lido'
              : nextField === 'autora_genero'
              ? 'feminino'
              : nextField === 'autora_pais'
              ? 'Brasil'
              : '2020';
          onChangeQuery(
            updateConditionById(query, cond.id, (c) => ({
              ...c,
              field: nextField,
              operator: nextField === 'ano' ? 'maior_ou_igual' : 'igual',
              value: defaultVal,
            }))
          );
        }}
        className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px] shrink-0"
      >
        {(Object.keys(FIELD_LABELS) as FilterField[]).map((f) => (
          <option key={f} value={f}>
            {FIELD_LABELS[f]}
          </option>
        ))}
      </select>

      <select
        aria-label="Operador da condição"
        value={cond.operator}
        onChange={(e) =>
          onChangeQuery(
            updateConditionById(query, cond.id, (c) => ({
              ...c,
              operator: e.target.value as FilterOperator,
            }))
          )
        }
        className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px] shrink-0"
      >
        <option value="igual">é</option>
        <option value="diferente">não é</option>
        {cond.field === 'ano' && (
          <>
            <option value="maior_ou_igual">≥</option>
            <option value="menor_ou_igual">≤</option>
          </>
        )}
      </select>

      {cond.field === 'genero' ? (
        <select
          aria-label="Valor do gênero"
          value={cond.value}
          onChange={(e) =>
            onChangeQuery(updateConditionById(query, cond.id, (c) => ({ ...c, value: e.target.value })))
          }
          className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px] flex-1 min-w-[110px]"
        >
          {GENRE_OPTIONS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      ) : cond.field === 'termo' ? (
        <select
          aria-label="Valor do termo"
          value={cond.value}
          onChange={(e) =>
            onChangeQuery(updateConditionById(query, cond.id, (c) => ({ ...c, value: e.target.value })))
          }
          className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px] flex-1 min-w-[110px]"
        >
          {terms.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label} ({t.origin === 'arco' ? t.categoryLabel : 'Pessoal'})
            </option>
          ))}
        </select>
      ) : cond.field === 'status' ? (
        <select
          aria-label="Valor do status"
          value={cond.value}
          onChange={(e) =>
            onChangeQuery(updateConditionById(query, cond.id, (c) => ({ ...c, value: e.target.value })))
          }
          className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px] flex-1 min-w-[100px]"
        >
          <option value="lido">Lido</option>
          <option value="nao_lido">Não lido</option>
          <option value="lendo">Lendo</option>
        </select>
      ) : cond.field === 'autora_genero' ? (
        <select
          aria-label="Gênero da pessoa autora"
          value={cond.value}
          onChange={(e) =>
            onChangeQuery(updateConditionById(query, cond.id, (c) => ({ ...c, value: e.target.value })))
          }
          className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px] flex-1 min-w-[100px]"
        >
          <option value="feminino">Feminino</option>
          <option value="masculino">Masculino</option>
          <option value="nao_binario">Não binário</option>
        </select>
      ) : cond.field === 'autora_pais' ? (
        <select
          aria-label="País da pessoa autora"
          value={cond.value}
          onChange={(e) =>
            onChangeQuery(updateConditionById(query, cond.id, (c) => ({ ...c, value: e.target.value })))
          }
          className="h-8 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px] flex-1 min-w-[100px]"
        >
          {COUNTRY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="number"
          aria-label="Ano"
          value={cond.value}
          onChange={(e) =>
            onChangeQuery(updateConditionById(query, cond.id, (c) => ({ ...c, value: e.target.value })))
          }
          className="h-8 w-24 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[12px] font-mono-num shrink-0"
        />
      )}

      <div className="flex items-center gap-0.5 ml-auto shrink-0">
        <button
          type="button"
          disabled={index === 0}
          aria-label="Mover condição para cima"
          onClick={() => onChangeQuery(moveChild(query, parentGroupId, index, -1))}
          className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] text-[#6e7887] hover:bg-[#e9ecef] dark:hover:bg-[#242f3d] disabled:opacity-30"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          aria-label="Mover condição para baixo"
          onClick={() => onChangeQuery(moveChild(query, parentGroupId, index, 1))}
          className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] text-[#6e7887] hover:bg-[#e9ecef] dark:hover:bg-[#242f3d] disabled:opacity-30"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          aria-label="Remover condição"
          onClick={() => onChangeQuery(removeChildById(query, cond.id))}
          className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#8b2635]/10"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  const renderGroup = (group: FilterGroup, isRoot = false, parentId?: string) => (
    <div
      key={group.id}
      className={`rounded-[6px] border ${
        group.op === 'EXCLUIR'
          ? 'border-[#8b2635]/30 dark:border-[#f08b97]/30 bg-[#fdf7f8] dark:bg-[#201619]'
          : isRoot
          ? 'border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23]'
          : 'border-[#d5dbe2] dark:border-[#2e3a48] bg-[#f7f8f9] dark:bg-[#19212c]'
      } p-3.5 space-y-2.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]">
          {(['E', 'OU', 'EXCLUIR'] as FilterLogicOp[]).map((op) => (
            <button
              key={op}
              type="button"
              onClick={() =>
                onChangeQuery(updateGroupById(query, group.id, (g) => ({ ...g, op })))
              }
              className={`h-7 px-2.5 rounded-[3px] text-[11.5px] font-semibold transition-colors whitespace-nowrap ${
                group.op === op
                  ? op === 'EXCLUIR'
                    ? 'bg-[#8b2635] text-white'
                    : 'bg-[#1e5641] text-white dark:bg-[#2b7a5b]'
                  : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
              }`}
            >
              {op}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() =>
              onChangeQuery(
                updateGroupById(query, group.id, (g) => ({
                  ...g,
                  children: [
                    ...g.children,
                    {
                      id: `cond-${Date.now()}`,
                      kind: 'condition',
                      field: 'termo',
                      operator: 'igual',
                      value: 'arco-tema-memoria',
                    },
                  ],
                }))
              )
            }
            className="h-7 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[11.5px] font-medium inline-flex items-center gap-1 hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
          >
            <Plus className="w-3 h-3" />
            Condição
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeQuery(
                updateGroupById(query, group.id, (g) => ({
                  ...g,
                  children: [
                    ...g.children,
                    {
                      id: `grp-${Date.now()}`,
                      kind: 'group',
                      op: 'OU',
                      children: [
                        {
                          id: `cond-sub-${Date.now()}`,
                          kind: 'condition',
                          field: 'termo',
                          operator: 'igual',
                          value: 'arco-tema-politica',
                        },
                      ],
                    },
                  ],
                }))
              )
            }
            className="h-7 px-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[11.5px] font-medium inline-flex items-center gap-1 hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
          >
            <Plus className="w-3 h-3" />
            Grupo
          </button>
          {!isRoot && parentId && (
            <button
              type="button"
              aria-label="Remover grupo"
              onClick={() => onChangeQuery(removeChildById(query, group.id))}
              className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#8b2635]/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {group.children.length === 0 ? (
        <p className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] py-1">
          Grupo vazio. Adicione uma condição ou grupo aninhado.
        </p>
      ) : (
        <div className="space-y-2">
          {group.children.map((child, idx) =>
            child.kind === 'condition'
              ? renderConditionRow(child, group.id, idx, group.children.length)
              : renderGroup(child, false, group.id)
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Readable summary sentence */}
      <div className="p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
            Resumo da consulta
          </div>
          <div
            data-testid="filter-summary"
            className="font-display text-[19px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-snug mt-0.5"
          >
            {summarySentence}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleApplyCoauthorshipPreset}
            className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]"
          >
            Exemplo de coautoria
          </button>
          <button
            type="button"
            onClick={() => onChangeQuery(createDefaultFilterQuery())}
            className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3] inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar exemplo
          </button>
        </div>
      </div>

      {/* Saved views shortcut bar */}
      {savedViews.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
          <span className="text-[#6e7887] dark:text-[#8b98a8] inline-flex items-center gap-1">
            <Bookmark className="w-3.5 h-3.5 text-[#1e5641] dark:text-[#6fd1a6]" />
            Visões salvas:
          </span>
          {savedViews.map((v) => (
            <div
              key={v.id}
              className="inline-flex items-center rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => onLoadSavedView(v)}
                className="h-7 px-2.5 text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f8f6] dark:hover:bg-[#14261f] font-medium"
              >
                {v.name} <span className="font-mono-num text-[#6e7887]">({v.resultCount})</span>
              </button>
              <button
                type="button"
                aria-label={`Remover visão ${v.name}`}
                onClick={() => onDeleteSavedView(v.id)}
                className="h-7 px-1.5 text-[#6e7887] hover:text-[#8b2635] border-l border-[#eef0f3] dark:border-[#222b36]"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Mobile switch between Critérios and Resultados */}
      <div
        role="tablist"
        aria-label="Alternar critérios e resultados"
        className="lg:hidden grid grid-cols-2 p-1 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f1f3f5] dark:bg-[#1c2430]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'criterios'}
          onClick={() => setMobilePane('criterios')}
          className={`h-9 rounded-[4px] text-[12.5px] font-medium ${
            mobilePane === 'criterios'
              ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-sm'
              : 'text-[#4e5968] dark:text-[#a7b1bf]'
          }`}
        >
          Critérios
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'resultados'}
          onClick={() => setMobilePane('resultados')}
          className={`h-9 rounded-[4px] text-[12.5px] font-medium tabular-nums ${
            mobilePane === 'resultados'
              ? 'bg-white dark:bg-[#151b23] text-[#121820] dark:text-[#e8edf3] shadow-sm'
              : 'text-[#4e5968] dark:text-[#a7b1bf]'
          }`}
        >
          Resultados ({results.length})
        </button>
      </div>

      {/* Main split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Builder pane */}
        <div
          className={`lg:col-span-7 space-y-4 ${mobilePane === 'resultados' ? 'hidden lg:block' : ''}`}
        >
          {renderGroup(query, true)}

          {/* Special rules toggles */}
          <div className="p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] space-y-3 text-[12.5px]">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeUnclassifiedOnExclude}
                onChange={(e) =>
                  onChangeOptions({
                    ...options,
                    includeUnclassifiedOnExclude: e.target.checked,
                  })
                }
                className="mt-0.5 accent-[#1e5641]"
              />
              <span>
                <strong className="text-[#121820] dark:text-[#e8edf3]">
                  Nas exclusões, incluir obras ainda sem classificação
                </strong>
                <span className="block text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                  Ausência de classificação nunca é tratada como confirmação de ausência do aviso.
                  {unclassifiedExcludedCount > 0 &&
                    ` (${unclassifiedExcludedCount} obra no conjunto sem revisão de tropos: Crônica de vidro.)`}
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
              <input
                type="checkbox"
                checked={options.samePersonCoauthorship}
                onChange={(e) =>
                  onChangeOptions({
                    ...options,
                    samePersonCoauthorship: e.target.checked,
                  })
                }
                className="mt-0.5 accent-[#1e5641]"
              />
              <span>
                <strong className="text-[#121820] dark:text-[#e8edf3]">
                  Exigir que condições de autoria se apliquem à mesma pessoa em coautorias
                </strong>
                <span className="block text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                  Impede combinar gênero de uma pessoa autora com país de outra pessoa no mesmo livro.
                </span>
              </span>
            </label>
          </div>

          {/* Save temporary view */}
          <form
            onSubmit={handleSave}
            className="p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] flex flex-col sm:flex-row gap-2"
          >
            <label htmlFor="save-filter-view-name" className="sr-only">
              Nome da visão temporária
            </label>
            <input
              id="save-filter-view-name"
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Nome para salvar esta visão temporária..."
              className="flex-1 h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px]"
            />
            <button
              type="submit"
              className="h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] text-white text-[12.5px] font-medium whitespace-nowrap shrink-0"
            >
              Salvar visão
            </button>
          </form>
          {saveFeedback && (
            <div role="status" className="text-[12.5px] text-[#1e5641] dark:text-[#6fd1a6]">
              {saveFeedback}
            </div>
          )}
        </div>

        {/* Results pane */}
        <section
          aria-label="Resultados da combinação de filtros"
          className={`lg:col-span-5 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-3 ${
            mobilePane === 'criterios' ? 'hidden lg:block' : ''
          }`}
        >
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
            <h3 className="font-display text-[18px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Resultados
            </h3>
            <span
              data-testid="filter-results-count"
              className="font-mono-num text-[13px] font-semibold text-[#1e5641] dark:text-[#6fd1a6]"
            >
              {results.length} {results.length === 1 ? 'obra' : 'obras'}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <p className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
                Nenhuma obra atende a todos os critérios
              </p>
              <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Experimente trocar um operador E por OU ou incluir obras ainda sem classificação.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
              {results.map((work) => (
                <li key={work.id} className="py-3 flex items-start gap-3">
                  <BookCover
                    book={toPreviewCoverBook(work)}
                    authorName={formatWorkAuthors(work)}
                    size="xs"
                  />
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenWorkProvisional(
                          work.id,
                          `Obra aberta a partir do construtor de filtros (${summarySentence}).`
                        )
                      }
                      className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] text-left"
                    >
                      {work.title}
                    </button>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] truncate">
                      {formatWorkAuthors(work)} · {work.genre} ·{' '}
                      {READING_STATUS_SINGULAR[work.status]}
                    </div>
                    {!work.hasTropeClassification && (
                      <div className="text-[11.5px] text-[#8b2635] dark:text-[#f08b97] mt-0.5">
                        Sem classificação revisada de avisos/tropos
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

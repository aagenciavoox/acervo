import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, RotateCcw } from 'lucide-react';
import {
  CoverPreviewSize,
  DuplicateBehavior,
  InterfaceDensity,
  LibraryInitialView,
  PreferencesDraft,
  PreviewThemeMode,
} from '../../data/settingsArcoPreview';

interface PreferencesAppearanceSectionProps {
  mode: 'preferencias' | 'aparencia';
  savedPreferences: PreferencesDraft;
  onSave: (next: PreferencesDraft) => void;
}

const INITIAL_VIEW_OPTIONS: Array<{ value: LibraryInitialView; label: string }> = [
  { value: 'capas', label: 'Galeria de capas' },
  { value: 'lista', label: 'Lista compacta' },
  { value: 'tabela', label: 'Tabela' },
  { value: 'colecoes', label: 'Coleções' },
];

const DUPLICATE_OPTIONS: Array<{ value: DuplicateBehavior; label: string; hint: string }> = [
  {
    value: 'perguntar',
    label: 'Perguntar sempre',
    hint: 'Mostra a comparação antes de decidir entre edição, exemplar ou pular.',
  },
  {
    value: 'agrupar_edicao',
    label: 'Agrupar como edição',
    hint: 'Sugere vincular o ISBN à obra já existente como nova edição.',
  },
  {
    value: 'novo_exemplar',
    label: 'Criar outro exemplar',
    hint: 'Mantém a mesma edição e registra um novo volume físico.',
  },
];

function isEqualPreferences(a: PreferencesDraft, b: PreferencesDraft): boolean {
  return (
    a.interfaceLanguage === b.interfaceLanguage &&
    a.initialLibraryView === b.initialLibraryView &&
    a.density === b.density &&
    a.coverSize === b.coverSize &&
    a.theme === b.theme &&
    a.hideSpoilers === b.hideSpoilers &&
    a.duplicateBehavior === b.duplicateBehavior &&
    a.defaultBookcase === b.defaultBookcase &&
    a.defaultReadingStatus === b.defaultReadingStatus &&
    a.defaultEditionLanguage === b.defaultEditionLanguage &&
    a.defaultAcquisition === b.defaultAcquisition
  );
}

export function PreferencesAppearanceSection({
  mode,
  savedPreferences,
  onSave,
}: PreferencesAppearanceSectionProps) {
  const [draft, setDraft] = useState<PreferencesDraft>(savedPreferences);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft(savedPreferences);
  }, [savedPreferences]);

  const isDirty = !isEqualPreferences(draft, savedPreferences);

  const patchDraft = <K extends keyof PreferencesDraft>(key: K, value: PreferencesDraft[K]) => {
    setNotice(null);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    onSave(draft);
    setNotice('Preferências aplicadas apenas nesta prévia em memória. Nenhum livro real foi alterado.');
  };

  const handleCancel = () => {
    setDraft(savedPreferences);
    setNotice('Alterações descartadas. A prévia voltou ao estado anterior sem alterar os livros.');
  };

  const isPreviewDark = draft.theme === 'escuro';
  const isCompact = draft.density === 'compacto';
  const coverDimensions =
    draft.coverSize === 'pequena'
      ? 'w-9 h-[52px]'
      : draft.coverSize === 'grande'
        ? 'w-14 h-[80px]'
        : 'w-11 h-[64px]';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div>
          <h3 className="font-display text-[22px] font-semibold tracking-[-0.015em] text-[#121820] dark:text-[#e8edf3]">
            {mode === 'preferencias' ? 'Preferências' : 'Aparência'}
          </h3>
          <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5">
            {mode === 'preferencias'
              ? 'Ajustes de navegação, tratamento de duplicidades e padrões usados ao cadastrar novos livros.'
              : 'Tema, densidade, tamanho de capa e exibição de spoilers com prévia imediata de leitura.'}
          </p>
        </div>
        {isDirty && (
          <span className="text-[12px] font-medium text-[#8c5e28] dark:text-[#e6b376]">
            Alterações não salvas na prévia
          </span>
        )}
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="px-3.5 py-2.5 rounded-[5px] border border-[#1e5641]/25 dark:border-[#6fd1a6]/30 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[12.5px] text-[#121820] dark:text-[#e8edf3] flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {mode === 'preferencias' ? (
        <div className="space-y-6">
          {/* Idioma e página inicial */}
          <section className="space-y-3.5">
            <h4 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Idioma e abertura
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pref-interface-lang"
                  className="block text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1.5"
                >
                  Idioma da interface
                </label>
                <select
                  id="pref-interface-lang"
                  value={draft.interfaceLanguage}
                  onChange={(e) => patchDraft('interfaceLanguage', e.target.value)}
                  className="w-full h-10 sm:h-9 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <option value="pt-BR">Português (Brasil)</option>
                  <option value="pt-PT">Português (Portugal) — em planejamento</option>
                  <option value="en">Inglês — em planejamento</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="pref-initial-view"
                  className="block text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1.5"
                >
                  Visualização inicial da Biblioteca
                </label>
                <select
                  id="pref-initial-view"
                  value={draft.initialLibraryView}
                  onChange={(e) =>
                    patchDraft('initialLibraryView', e.target.value as LibraryInitialView)
                  }
                  className="w-full h-10 sm:h-9 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  {INITIAL_VIEW_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
              <span className="text-[#4e5968] dark:text-[#a7b1bf]">
                Página inicial do aplicativo
              </span>
              <span className="font-medium text-[#121820] dark:text-[#e8edf3]">
                Painel <span className="font-normal text-[#6e7887] dark:text-[#8b98a8]">· mantido fixo nesta prévia</span>
              </span>
            </div>
          </section>

          {/* Comportamento de duplicados */}
          <section className="pt-5 border-t border-[#e3e6ea] dark:border-[#26303d] space-y-3">
            <h4 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Comportamento de duplicados
            </h4>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Define a conduta sugerida quando um cadastro ou importação encontrar o mesmo ISBN ou título.
            </p>
            <div className="divide-y divide-[#eef0f3] dark:divide-[#222b36] border-y border-[#e3e6ea] dark:border-[#26303d]">
              {DUPLICATE_OPTIONS.map((opt) => {
                const checked = draft.duplicateBehavior === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-3 py-3 px-2 cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#eaf2ee]/55 dark:bg-[#1e5641]/15'
                        : 'hover:bg-[#f7f8f9] dark:hover:bg-[#1a222c]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="duplicate-behavior"
                      checked={checked}
                      onChange={() => patchDraft('duplicateBehavior', opt.value)}
                      className="mt-0.5 accent-[#1e5641]"
                    />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                        {opt.label}
                      </span>
                      <span className="block text-[12px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                        {opt.hint}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Padrões do cadastro */}
          <section className="pt-5 border-t border-[#e3e6ea] dark:border-[#26303d] space-y-3.5">
            <h4 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Padrões do cadastro
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pref-default-bookcase"
                  className="block text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1.5"
                >
                  Estante padrão
                </label>
                <select
                  id="pref-default-bookcase"
                  value={draft.defaultBookcase}
                  onChange={(e) => patchDraft('defaultBookcase', e.target.value)}
                  className="w-full h-10 sm:h-9 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <option>E01 — Estante principal</option>
                  <option>E02 — Ficção brasileira</option>
                  <option>E03 — Contos e crônicas</option>
                  <option>Sem local (definir depois)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="pref-default-status"
                  className="block text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1.5"
                >
                  Situação inicial de leitura
                </label>
                <select
                  id="pref-default-status"
                  value={draft.defaultReadingStatus}
                  onChange={(e) =>
                    patchDraft(
                      'defaultReadingStatus',
                      e.target.value as PreferencesDraft['defaultReadingStatus']
                    )
                  }
                  className="w-full h-10 sm:h-9 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <option value="quero_ler">Quero ler</option>
                  <option value="lendo">Lendo</option>
                  <option value="lido">Lido</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="pref-default-language"
                  className="block text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1.5"
                >
                  Idioma padrão da edição
                </label>
                <select
                  id="pref-default-language"
                  value={draft.defaultEditionLanguage}
                  onChange={(e) => patchDraft('defaultEditionLanguage', e.target.value)}
                  className="w-full h-10 sm:h-9 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <option>Português (Brasil)</option>
                  <option>Inglês</option>
                  <option>Espanhol</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="pref-default-acquisition"
                  className="block text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1.5"
                >
                  Origem padrão do exemplar
                </label>
                <select
                  id="pref-default-acquisition"
                  value={draft.defaultAcquisition}
                  onChange={(e) =>
                    patchDraft(
                      'defaultAcquisition',
                      e.target.value as PreferencesDraft['defaultAcquisition']
                    )
                  }
                  className="w-full h-10 sm:h-9 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
                >
                  <option value="comprado">Comprado</option>
                  <option value="presente">Presente</option>
                  <option value="emprestado">Emprestado</option>
                  <option value="parceria">Parceria editorial</option>
                </select>
              </div>
            </div>
          </section>

          {/* Ocultação rápida de spoilers */}
          <section className="pt-5 border-t border-[#e3e6ea] dark:border-[#26303d]">
            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <span className="block text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  Ocultar spoilers por padrão
                </span>
                <span className="block text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
                  Recolhe detalhes sensíveis e alertas de enredo até ação explícita na ficha do livro.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draft.hideSpoilers}
                onChange={(e) => patchDraft('hideSpoilers', e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#1e5641] shrink-0"
              />
            </label>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Controls for density, cover size, theme & spoilers */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <fieldset className="space-y-2">
              <legend className="text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]">
                Densidade das listas
              </legend>
              <div className="inline-flex w-full p-1 rounded-[6px] bg-[#f1f3f5] dark:bg-[#1c2430] border border-[#e3e6ea] dark:border-[#2a3441]">
                {([
                  { value: 'compacto', label: 'Compacto' },
                  { value: 'confortavel', label: 'Confortável' },
                ] as Array<{ value: InterfaceDensity; label: string }>).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={draft.density === opt.value}
                    onClick={() => patchDraft('density', opt.value)}
                    className={`flex-1 h-9 sm:h-8 rounded-[4px] text-[13px] font-medium whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                      draft.density === opt.value
                        ? 'bg-white dark:bg-[#151b23] text-[#1e5641] dark:text-[#6fd1a6] shadow-xs'
                        : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]">
                Tema (prévia de contraste)
              </legend>
              <div className="inline-flex w-full p-1 rounded-[6px] bg-[#f1f3f5] dark:bg-[#1c2430] border border-[#e3e6ea] dark:border-[#2a3441]">
                {([
                  { value: 'claro', label: 'Claro' },
                  { value: 'escuro', label: 'Escuro' },
                ] as Array<{ value: PreviewThemeMode; label: string }>).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={draft.theme === opt.value}
                    onClick={() => patchDraft('theme', opt.value)}
                    className={`flex-1 h-9 sm:h-8 rounded-[4px] text-[13px] font-medium whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                      draft.theme === opt.value
                        ? 'bg-white dark:bg-[#151b23] text-[#1e5641] dark:text-[#6fd1a6] shadow-xs'
                        : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]">
                Tamanho de capa
              </legend>
              <div className="inline-flex w-full p-1 rounded-[6px] bg-[#f1f3f5] dark:bg-[#1c2430] border border-[#e3e6ea] dark:border-[#2a3441]">
                {([
                  { value: 'pequena', label: 'Pequena' },
                  { value: 'media', label: 'Média' },
                  { value: 'grande', label: 'Grande' },
                ] as Array<{ value: CoverPreviewSize; label: string }>).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={draft.coverSize === opt.value}
                    onClick={() => patchDraft('coverSize', opt.value)}
                    className={`flex-1 h-9 sm:h-8 rounded-[4px] text-[13px] font-medium whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40 ${
                      draft.coverSize === opt.value
                        ? 'bg-white dark:bg-[#151b23] text-[#1e5641] dark:text-[#6fd1a6] shadow-xs'
                        : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="flex items-end pb-1">
              <label className="w-full flex items-center justify-between gap-3 py-2 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] cursor-pointer hover:bg-[#f7f8f9] dark:hover:bg-[#1a222c]">
                <span className="flex items-center gap-2 text-[13px] font-medium text-[#121820] dark:text-[#e8edf3]">
                  {draft.hideSpoilers ? (
                    <EyeOff className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
                  ) : (
                    <Eye className="w-4 h-4 text-[#6e7887] shrink-0" />
                  )}
                  Ocultar spoilers
                </span>
                <input
                  type="checkbox"
                  checked={draft.hideSpoilers}
                  onChange={(e) => patchDraft('hideSpoilers', e.target.checked)}
                  className="h-4 w-4 accent-[#1e5641]"
                />
              </label>
            </div>
          </section>
        </div>
      )}

      {/* Live book-row preview (shown on both sections, especially central to Aparência) */}
      <section className="pt-5 border-t border-[#e3e6ea] dark:border-[#26303d] space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Prévia de tamanho e contraste em uma linha de livro
          </h4>
          <span
            data-testid="appearance-preview-state"
            className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums"
          >
            {isCompact ? 'Compacto' : 'Confortável'} · Capa {draft.coverSize === 'pequena' ? 'pequena' : draft.coverSize === 'grande' ? 'grande' : 'média'} · Tema {isPreviewDark ? 'escuro' : 'claro'}
          </span>
        </div>

        <div
          data-testid="book-row-live-preview"
          data-density={draft.density}
          data-theme={draft.theme}
          data-cover-size={draft.coverSize}
          className={`rounded-[6px] border ${
            isPreviewDark
              ? 'bg-[#151b23] border-[#26303d] text-[#e8edf3]'
              : 'bg-[#ffffff] border-[#e3e6ea] text-[#121820]'
          } ${isCompact ? 'px-3 py-2' : 'px-5 py-4'}`}
        >
          <div className={`flex items-center ${isCompact ? 'gap-3' : 'gap-4'}`}>
            <div
              className={`${coverDimensions} rounded-[4px] shrink-0 linen-cover flex flex-col justify-between p-1.5 text-white`}
              style={{ backgroundColor: '#1e5641' }}
              aria-hidden="true"
            >
              <span className="text-[7px] leading-none opacity-80 font-mono-num">E02</span>
              <span className="font-display text-[9px] leading-tight line-clamp-2">
                Maré Baixa
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div
                  className={`font-display font-semibold leading-snug truncate ${
                    isCompact ? 'text-[14.5px]' : 'text-[17px]'
                  }`}
                >
                  Caderno de Maré Baixa
                </div>
                <span
                  className={`font-mono-num text-[11.5px] shrink-0 ${
                    isPreviewDark ? 'text-[#9aa7b8]' : 'text-[#5b6574]'
                  }`}
                >
                  E02-P03
                </span>
              </div>
              <div
                className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                  isCompact ? 'text-[11.5px]' : 'text-[12.5px]'
                } ${isPreviewDark ? 'text-[#b5c0cf]' : 'text-[#4e5968]'}`}
              >
                <span>Marina Alencar (fictícia)</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">312 p.</span>
                <span aria-hidden="true">·</span>
                <span>Lido</span>
                <span aria-hidden="true">·</span>
                <span>Português (BR)</span>
              </div>
              <div
                className={`text-[11.5px] ${
                  isPreviewDark ? 'text-[#8fd8b8]' : 'text-[#1e5641]'
                }`}
              >
                {draft.hideSpoilers
                  ? 'Alerta de enredo ocultado (clique na ficha para revelar).'
                  : 'Alerta visível: contém perda familiar no capítulo 14.'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Action footer */}
      <div className="pt-4 border-t border-[#e3e6ea] dark:border-[#26303d] flex flex-wrap items-center justify-between gap-3">
        <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
          Página inicial: Painel · Ações isoladas em memória
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="h-10 sm:h-9 px-3.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] inline-flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!isDirty}
            className="h-10 sm:h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] disabled:opacity-45 disabled:pointer-events-none text-white text-[13px] font-medium whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/50"
          >
            Salvar na prévia
          </button>
        </div>
      </div>
    </div>
  );
}

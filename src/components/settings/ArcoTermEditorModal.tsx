import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, ChevronRight, X } from 'lucide-react';
import {
  ARCO_DIMENSIONS,
  ARCO_STATUS_LABELS,
  ARCO_STATUS_ORDER,
  ArcoDimensionCode,
  ArcoTermRecord,
  ArcoTermStatus,
  buildHierarchyPath,
  getDimensionMeta,
  validateArcoTermDraft,
} from '../../data/settingsArcoPreview';

export type EditorTabId = 'identificacao' | 'definicao' | 'uso';

export interface ArcoTermEditorInitial {
  mode: 'create' | 'edit';
  term?: ArcoTermRecord;
  defaultDimension?: ArcoDimensionCode;
  defaultParentId?: string | null;
  defaultName?: string;
  defaultContext?: string;
  defaultStatus?: ArcoTermStatus;
  fromSuggestionId?: string;
}

interface ArcoTermEditorModalProps {
  open: boolean;
  initial: ArcoTermEditorInitial | null;
  allTerms: ArcoTermRecord[];
  onClose: () => void;
  onSave: (term: ArcoTermRecord, isNew: boolean, fromSuggestionId?: string) => void;
}

export function ArcoTermEditorModal({
  open,
  initial,
  allTerms,
  onClose,
  onSave,
}: ArcoTermEditorModalProps) {
  const [activeTab, setActiveTab] = useState<EditorTabId>('identificacao');
  const [dimension, setDimension] = useState<ArcoDimensionCode>('R');
  const [parentId, setParentId] = useState<string>('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [englishName, setEnglishName] = useState('');
  const [synonymsText, setSynonymsText] = useState('');
  const [status, setStatus] = useState<ArcoTermStatus>('rascunho');
  const [inclusionCriteria, setInclusionCriteria] = useState('');
  const [exclusionCriteria, setExclusionCriteria] = useState('');
  const [examplesText, setExamplesText] = useState('');
  const [counterexamplesText, setCounterexamplesText] = useState('');
  const [relatedIds, setRelatedIds] = useState<string[]>([]);
  const [version, setVersion] = useState('0.1');
  const [notes, setNotes] = useState('');
  const [replacedByTermId, setReplacedByTermId] = useState<string>('');
  const [confirmDeprecate, setConfirmDeprecate] = useState(false);

  useEffect(() => {
    if (!open || !initial) return;
    setActiveTab('identificacao');
    setConfirmDeprecate(false);
    if (initial.mode === 'edit' && initial.term) {
      const t = initial.term;
      setDimension(t.dimension);
      setParentId(t.parentId ?? '');
      setCode(t.code);
      setName(t.name);
      setEnglishName(t.englishName);
      setSynonymsText(t.synonyms.join(', '));
      setStatus(t.status);
      setInclusionCriteria(t.inclusionCriteria);
      setExclusionCriteria(t.exclusionCriteria);
      setExamplesText(t.examples.join('\n'));
      setCounterexamplesText(t.counterexamples.join('\n'));
      setRelatedIds(t.relatedTermIds);
      setVersion(t.version);
      setNotes(t.notes);
      setReplacedByTermId(t.replacedByTermId ?? '');
    } else {
      const dim = initial.defaultDimension ?? 'R';
      setDimension(dim);
      setParentId(initial.defaultParentId ?? '');
      setCode(`${dim}-novo`);
      setName(initial.defaultName ?? '');
      setEnglishName('');
      setSynonymsText('');
      setStatus(initial.defaultStatus ?? 'rascunho');
      setInclusionCriteria(initial.defaultContext ?? '');
      setExclusionCriteria('');
      setExamplesText('');
      setCounterexamplesText('');
      setRelatedIds([]);
      setVersion('0.1');
      setNotes(initial.fromSuggestionId ? 'Criado como rascunho a partir de sugestão recebida.' : '');
      setReplacedByTermId('');
    }
  }, [open, initial]);

  const editingId = initial?.mode === 'edit' ? initial.term?.id ?? null : null;
  const currentUsageCount = initial?.mode === 'edit' ? initial.term?.usageCount ?? 0 : 0;

  const synonymsList = useMemo(
    () =>
      synonymsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [synonymsText]
  );

  const validation = useMemo(
    () =>
      validateArcoTermDraft(
        {
          id: editingId,
          dimension,
          parentId: parentId || null,
          code,
          name,
          synonyms: synonymsList,
        },
        allTerms
      ),
    [editingId, dimension, parentId, code, name, synonymsList, allTerms]
  );

  const parentCandidates = useMemo(
    () =>
      allTerms
        .filter((t) => t.dimension === dimension)
        .sort((a, b) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true })),
    [allTerms, dimension]
  );

  const relatedCandidates = useMemo(
    () =>
      allTerms
        .filter((t) => t.id !== editingId)
        .sort((a, b) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true })),
    [allTerms, editingId]
  );

  const hierarchyPath = useMemo(() => {
    if (validation.hierarchyError) return [];
    return buildHierarchyPath(editingId, parentId || null, name, code, allTerms);
  }, [editingId, parentId, name, code, allTerms, validation.hierarchyError]);

  const dimMeta = getDimensionMeta(dimension);

  if (!open || !initial) return null;

  const wasNotDeprecated = initial.mode === 'edit' && initial.term?.status !== 'descontinuado';
  const needsDeprecationConfirm = status === 'descontinuado' && wasNotDeprecated && !confirmDeprecate;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (validation.hasBlockingErrors) {
      setActiveTab('identificacao');
      return;
    }
    if (needsDeprecationConfirm) {
      setConfirmDeprecate(true);
      setActiveTab('identificacao');
      return;
    }

    const nowDate = new Date().toISOString().slice(0, 10);
    const saved: ArcoTermRecord = {
      id: editingId ?? `arco-custom-${Date.now()}`,
      dimension,
      parentId: parentId || null,
      code: code.trim(),
      name: name.trim(),
      englishName: englishName.trim(),
      synonyms: synonymsList,
      inclusionCriteria: inclusionCriteria.trim(),
      exclusionCriteria: exclusionCriteria.trim(),
      examples: examplesText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      counterexamples: counterexamplesText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      relatedTermIds: relatedIds,
      version: version.trim() || '0.1',
      status,
      usageCount: currentUsageCount,
      notes: notes.trim(),
      replacedByTermId: status === 'descontinuado' ? replacedByTermId || null : null,
      updatedAt: nowDate,
    };

    onSave(saved, initial.mode === 'create', initial.fromSuggestionId);
  };

  const toggleRelated = (id: string) => {
    setRelatedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/45">
      <button
        type="button"
        aria-label="Fechar editor do termo ARCO"
        onClick={onClose}
        className="fixed inset-0"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={initial.mode === 'create' ? 'Novo termo do ARCO' : `Editar termo ${name || code}`}
        className="relative z-10 w-full max-w-3xl max-h-[92vh] flex flex-col rounded-[8px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e3e6ea] dark:border-[#26303d] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              ARCO · {dimMeta.code} — {dimMeta.name}
              {dimMeta.experimental ? ' · experimental' : ''}
            </div>
            <h3 className="font-display text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] leading-tight truncate">
              {initial.mode === 'create' ? 'Novo termo' : `Editar “${initial.term?.name}”`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar editor"
            className="h-9 w-9 inline-flex items-center justify-center rounded-[5px] text-[#6e7887] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Seções do editor de termo"
          className="px-5 pt-2.5 flex items-center gap-5 border-b border-[#e3e6ea] dark:border-[#26303d] shrink-0 overflow-x-auto"
        >
          {([
            { id: 'identificacao', label: 'Identificação' },
            { id: 'definicao', label: 'Definição' },
            { id: 'uso', label: 'Uso' },
          ] as Array<{ id: EditorTabId; label: string }>).map((tab) => {
            const active = activeTab === tab.id;
            const hasErr = tab.id === 'identificacao' && validation.hasBlockingErrors;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'border-[#1e5641] dark:border-[#6fd1a6] text-[#1e5641] dark:text-[#6fd1a6]'
                    : 'border-transparent text-[#6e7887] dark:text-[#8b98a8] hover:text-[#121820] dark:hover:text-[#e8edf3]'
                }`}
              >
                {tab.label}
                {hasErr && (
                  <AlertCircle className="w-3.5 h-3.5 text-[#8b2635] dark:text-[#f08b97]" aria-label="Há erros nesta aba" />
                )}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3.5">
            {activeTab === 'identificacao' && (
              <div className="space-y-3 text-[13px]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="arco-ed-dimension" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Dimensão
                    </label>
                    <select
                      id="arco-ed-dimension"
                      value={dimension}
                      onChange={(e) => {
                        setDimension(e.target.value as ArcoDimensionCode);
                        setParentId('');
                      }}
                      className="w-full h-10 sm:h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                    >
                      {ARCO_DIMENSIONS.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.code} — {d.name}
                          {d.experimental ? ' (experimental)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="arco-ed-parent" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Categoria superior
                    </label>
                    <select
                      id="arco-ed-parent"
                      value={parentId}
                      onChange={(e) => setParentId(e.target.value)}
                      aria-invalid={Boolean(validation.hierarchyError)}
                      className={`w-full h-10 sm:h-9 px-2.5 rounded-[5px] border bg-white dark:bg-[#0e1217] ${
                        validation.hierarchyError
                          ? 'border-[#8b2635] dark:border-[#f08b97]'
                          : 'border-[#d6dbe2] dark:border-[#2e3a48]'
                      }`}
                    >
                      <option value="">Sem categoria superior (raiz)</option>
                      {parentCandidates.map((cand) => (
                        <option key={cand.id} value={cand.id}>
                          {cand.code} — {cand.name}
                          {cand.id === editingId ? ' (este próprio termo)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {validation.hierarchyError && (
                  <div
                    role="alert"
                    data-testid="arco-hierarchy-error"
                    className="p-2.5 rounded-[5px] border border-[#8b2635]/35 bg-[#fdf2f3] dark:bg-[#2c1519] text-[12.5px] text-[#8b2635] dark:text-[#f5a3ad] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{validation.hierarchyError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="arco-ed-code" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Código textual
                    </label>
                    <input
                      id="arco-ed-code"
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      aria-invalid={Boolean(validation.codeError)}
                      placeholder="Ex.: R1.1-a"
                      className={`w-full h-10 sm:h-9 px-2.5 rounded-[5px] font-mono-num border bg-white dark:bg-[#0e1217] ${
                        validation.codeError
                          ? 'border-[#8b2635] dark:border-[#f08b97]'
                          : 'border-[#d6dbe2] dark:border-[#2e3a48]'
                      }`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="arco-ed-name" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Nome
                    </label>
                    <input
                      id="arco-ed-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      aria-invalid={Boolean(validation.nameError)}
                      placeholder="Ex.: Aproximação e tensão"
                      className={`w-full h-10 sm:h-9 px-2.5 rounded-[5px] border bg-white dark:bg-[#0e1217] ${
                        validation.nameError
                          ? 'border-[#8b2635] dark:border-[#f08b97]'
                          : 'border-[#d6dbe2] dark:border-[#2e3a48]'
                      }`}
                    />
                  </div>
                </div>

                {validation.codeError && (
                  <div
                    role="alert"
                    data-testid="arco-code-error"
                    className="p-2.5 rounded-[5px] border border-[#8b2635]/35 bg-[#fdf2f3] dark:bg-[#2c1519] text-[12.5px] text-[#8b2635] dark:text-[#f5a3ad] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{validation.codeError}</span>
                  </div>
                )}

                {validation.nameError && (
                  <div role="alert" className="text-[12.5px] text-[#8b2635] dark:text-[#f5a3ad]">
                    {validation.nameError}
                  </div>
                )}

                {validation.synonymWarning && (
                  <div
                    role="status"
                    data-testid="arco-synonym-warning"
                    className="p-2.5 rounded-[5px] border border-[#8c5e28]/35 bg-[#fdf8f0] dark:bg-[#2a2216] text-[12.5px] text-[#5e3d16] dark:text-[#f0c790] flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{validation.synonymWarning}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="arco-ed-english" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Termo em inglês
                    </label>
                    <input
                      id="arco-ed-english"
                      type="text"
                      value={englishName}
                      onChange={(e) => setEnglishName(e.target.value)}
                      placeholder="Ex.: Forced Proximity"
                      className="w-full h-10 sm:h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                    />
                  </div>
                  <div>
                    <label htmlFor="arco-ed-status" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Situação
                    </label>
                    <select
                      id="arco-ed-status"
                      value={status}
                      onChange={(e) => {
                        setStatus(e.target.value as ArcoTermStatus);
                        setConfirmDeprecate(false);
                      }}
                      className="w-full h-10 sm:h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                    >
                      {ARCO_STATUS_ORDER.map((s) => (
                        <option key={s} value={s}>
                          {ARCO_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {status === 'descontinuado' && (
                  <div className="p-3.5 rounded-[5px] border border-[#8c5e28]/35 bg-[#fdf8f0] dark:bg-[#2a2216] space-y-2.5 text-[12.5px]">
                    <div className="font-semibold text-[#5e3d16] dark:text-[#f0c790]">
                      Descontinuar termo ({currentUsageCount} uso(s) simulado(s))
                    </div>
                    <p className="text-[#5e3d16]/90 dark:text-[#e6c79c]">
                      Os usos existentes permanecem visíveis até migração manual. Se desejar, indique um termo substituto de referência.
                    </p>
                    <div>
                      <label htmlFor="arco-ed-replacement" className="block text-[12px] font-medium text-[#5e3d16] dark:text-[#f0c790] mb-1">
                        Termo substituto (opcional)
                      </label>
                      <select
                        id="arco-ed-replacement"
                        value={replacedByTermId}
                        onChange={(e) => setReplacedByTermId(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-[5px] border border-[#8c5e28]/40 bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3]"
                      >
                        <option value="">Sem substituto definido</option>
                        {allTerms
                          .filter((t) => t.id !== editingId && t.status !== 'descontinuado')
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.code} — {t.name} ({t.dimension})
                            </option>
                          ))}
                      </select>
                    </div>
                    {needsDeprecationConfirm && (
                      <label className="flex items-center gap-2 text-[#5e3d16] dark:text-[#f0c790] font-medium cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={confirmDeprecate}
                          onChange={(e) => setConfirmDeprecate(e.target.checked)}
                          className="h-4 w-4 accent-[#8c5e28]"
                        />
                        Confirmo marcar como Descontinuado nesta prévia ({currentUsageCount} uso(s) impactado(s)).
                      </label>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="arco-ed-synonyms" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Sinônimos (separados por vírgula)
                  </label>
                  <input
                    id="arco-ed-synonyms"
                    type="text"
                    value={synonymsText}
                    onChange={(e) => setSynonymsText(e.target.value)}
                    placeholder="Ex.: convivencia obrigatoria, confinamento"
                    className="w-full h-10 sm:h-9 px-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                  />
                </div>

                {/* Hierarchical path preview */}
                <div className="pt-2 border-t border-[#eef0f3] dark:border-[#222b36]">
                  <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8] mb-1">
                    Caminho hierárquico
                  </div>
                  {validation.hierarchyError ? (
                    <div className="text-[12.5px] text-[#8b2635] dark:text-[#f5a3ad]">
                      Corrija a categoria superior para calcular o caminho.
                    </div>
                  ) : (
                    <div
                      data-testid="arco-hierarchy-path"
                      className="flex flex-wrap items-center gap-1 text-[12.5px] text-[#121820] dark:text-[#e8edf3]"
                    >
                      <span className="text-[#6e7887] dark:text-[#8b98a8]">{dimMeta.code}</span>
                      {hierarchyPath.map((node) => (
                        <span key={node.id} className="inline-flex items-center gap-1">
                          <ChevronRight className="w-3.5 h-3.5 text-[#9aa5b4]" />
                          <span className="font-medium">{node.name}</span>
                          <span className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                            ({node.code})
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'definicao' && (
              <div className="space-y-4 text-[13px]">
                <div>
                  <label htmlFor="arco-ed-inclusion" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Critérios de inclusão
                  </label>
                  <textarea
                    id="arco-ed-inclusion"
                    rows={3}
                    value={inclusionCriteria}
                    onChange={(e) => setInclusionCriteria(e.target.value)}
                    placeholder="Quando este termo deve ser aplicado à obra, autoria ou edição..."
                    className="w-full p-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div>
                  <label htmlFor="arco-ed-exclusion" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Critérios de exclusão
                  </label>
                  <textarea
                    id="arco-ed-exclusion"
                    rows={3}
                    value={exclusionCriteria}
                    onChange={(e) => setExclusionCriteria(e.target.value)}
                    placeholder="O que NÃO deve ser classificado com este termo..."
                    className="w-full p-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="arco-ed-examples" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Exemplos (um por linha)
                    </label>
                    <textarea
                      id="arco-ed-examples"
                      rows={3}
                      value={examplesText}
                      onChange={(e) => setExamplesText(e.target.value)}
                      className="w-full p-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                    />
                  </div>
                  <div>
                    <label htmlFor="arco-ed-counter" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Contraexemplos (um por linha)
                    </label>
                    <textarea
                      id="arco-ed-counter"
                      rows={3}
                      value={counterexamplesText}
                      onChange={(e) => setCounterexamplesText(e.target.value)}
                      className="w-full p-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'uso' && (
              <div className="space-y-4 text-[13px]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="arco-ed-version" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Versão
                    </label>
                    <input
                      id="arco-ed-version"
                      type="text"
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      className="w-full h-10 sm:h-9 px-2.5 rounded-[5px] font-mono-num border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                    />
                  </div>
                  <div>
                    <span className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                      Usos simulados
                    </span>
                    <div className="h-10 sm:h-9 px-2.5 rounded-[5px] border border-[#eef0f3] dark:border-[#222b36] bg-[#f7f8f9] dark:bg-[#0e1217] flex items-center font-mono-num text-[#4e5968] dark:text-[#a7b1bf]">
                      {dimMeta.vocabularyOnly ? 'Não exibido (apenas vocabulário)' : `${currentUsageCount} registro(s)`}
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="arco-ed-notes" className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                    Observações de curadoria
                  </label>
                  <textarea
                    id="arco-ed-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Notas internas sobre revisão, origem ou critérios futuros..."
                    className="w-full p-2.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] bg-white dark:bg-[#0e1217]"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf]">
                    Termos relacionados ({relatedIds.length})
                  </span>
                  <div className="max-h-44 overflow-y-auto border border-[#e3e6ea] dark:border-[#26303d] rounded-[5px] divide-y divide-[#eef0f3] dark:divide-[#222b36]">
                    {relatedCandidates.map((cand) => {
                      const checked = relatedIds.includes(cand.id);
                      return (
                        <label
                          key={cand.id}
                          className="flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-[#f7f8f9] dark:hover:bg-[#1a222c] text-[12.5px]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRelated(cand.id)}
                            className="h-4 w-4 accent-[#1e5641]"
                          />
                          <span className="font-medium text-[#121820] dark:text-[#e8edf3]">
                            {cand.name}
                          </span>
                          <span className="font-mono-num text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                            {cand.code}
                          </span>
                          <span className="text-[11px] text-[#6e7887] ml-auto">{cand.dimension}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Live book-record preview */}
            <div className="p-3.5 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#0e1217] space-y-1.5">
              <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
                Prévia de como o termo aparece na ficha do livro
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13.5px]">
                  <span className="font-semibold text-[#121820] dark:text-[#e8edf3]">
                    {name.trim() || 'Nome do termo'}
                  </span>
                  <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                    {code.trim() || '—'}
                  </span>
                  {englishName.trim() && (
                    <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] italic">
                      {englishName.trim()}
                    </span>
                  )}
                </div>
                <span className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] font-medium">
                  {dimMeta.shortName} · {ARCO_STATUS_LABELS[status]}
                </span>
              </div>
              {inclusionCriteria.trim() && (
                <p className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf] leading-snug">
                  {inclusionCriteria.trim()}
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 py-3.5 border-t border-[#e3e6ea] dark:border-[#26303d] bg-[#ffffff] dark:bg-[#151b23] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
              Mudanças de nome preservam vínculos e relações na prévia.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 sm:h-9 px-3.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={validation.hasBlockingErrors}
                className="h-10 sm:h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] disabled:opacity-45 disabled:pointer-events-none text-white text-[13px] font-medium"
              >
                {initial.mode === 'create' ? 'Criar termo na prévia' : 'Salvar alterações na prévia'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

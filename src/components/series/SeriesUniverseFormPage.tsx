import { FormEvent, useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Plus, Search, Trash2 } from 'lucide-react';
import {
  EDITORIAL_STATUS_LABELS,
  PreviewCatalogWork,
  PreviewSeries,
  PreviewUniverse,
  SeriesEditorialStatus,
  SeriesVolumeEntry,
  VOLUME_KIND_LABELS,
  VolumeKind,
  detectDuplicateVolumeNumbers,
  formatVolumeNumberPt,
  parseVolumeNumber,
} from '../../data/seriesPreview';

interface DraftVolumeRow {
  localId: string;
  workId: string | null;
  title: string;
  author?: string;
  shelfLocation?: string | null;
  numberLabel: string;
  kind: VolumeKind;
  isOptional: boolean;
  reusedFromCatalog: boolean;
}

interface SeriesUniverseFormPageProps {
  initialEntityType: 'serie' | 'universo';
  editingSeries: PreviewSeries | null;
  editingUniverse: PreviewUniverse | null;
  preselectedUniverseId?: string;
  focusVolumeSection?: boolean;
  originBookTitle?: string | null;
  allWorks: PreviewCatalogWork[];
  allSeries: PreviewSeries[];
  allUniverses: PreviewUniverse[];
  onCancel: () => void;
  onSaveSeries: (series: PreviewSeries) => void;
  onSaveUniverse: (universe: PreviewUniverse) => void;
}

export function SeriesUniverseFormPage({
  initialEntityType,
  editingSeries,
  editingUniverse,
  preselectedUniverseId,
  focusVolumeSection = false,
  originBookTitle,
  allWorks,
  allSeries,
  allUniverses,
  onCancel,
  onSaveSeries,
  onSaveUniverse,
}: SeriesUniverseFormPageProps) {
  const isEditing = Boolean(editingSeries || editingUniverse);
  const [entityType, setEntityType] = useState<'serie' | 'universo'>(initialEntityType);

  const [name, setName] = useState(editingSeries?.name ?? editingUniverse?.name ?? '');
  const [author, setAuthor] = useState(editingSeries?.author ?? editingUniverse?.author ?? '');
  const [description, setDescription] = useState(
    editingSeries?.description ?? editingUniverse?.description ?? ''
  );
  const [editorialStatus, setEditorialStatus] = useState<SeriesEditorialStatus>(
    editingSeries?.editorialStatus ?? 'em_publicacao'
  );
  const [totalKnown, setTotalKnown] = useState<boolean>(editingSeries?.totalKnown ?? true);
  const [totalPublished, setTotalPublished] = useState<string>(
    editingSeries && typeof editingSeries.totalPublishedPrincipal === 'number'
      ? String(editingSeries.totalPublishedPrincipal)
      : '3'
  );
  const [universeId, setUniverseId] = useState<string>(
    editingSeries?.universeId ?? preselectedUniverseId ?? ''
  );

  // Linked volumes for Série mode
  const [volumeRows, setVolumeRows] = useState<DraftVolumeRow[]>(() => {
    if (!editingSeries) return [];
    const byId = new Map(allWorks.map((w) => [w.id, w]));
    return editingSeries.volumes.map((v) => {
      const work = v.workId ? byId.get(v.workId) : undefined;
      return {
        localId: v.id,
        workId: v.workId,
        title: work?.title ?? v.placeholderTitle ?? `Volume ${v.numberLabel}`,
        author: work?.author,
        shelfLocation: work?.shelfLocation ?? null,
        numberLabel: v.numberLabel,
        kind: v.kind,
        isOptional: v.isOptional,
        reusedFromCatalog: Boolean(work),
      };
    });
  });

  // Missing known placeholder creator
  const [missingTitle, setMissingTitle] = useState('');
  const [missingNumber, setMissingNumber] = useState('');
  const [missingKind, setMissingKind] = useState<VolumeKind>('principal');

  // Linked items for Universo mode
  const [linkedSeriesIds, setLinkedSeriesIds] = useState<string[]>(
    editingUniverse?.seriesIds ?? []
  );
  const [linkedStandaloneIds, setLinkedStandaloneIds] = useState<string[]>(
    editingUniverse?.standaloneWorks.map((w) => w.workId) ?? []
  );

  // Search box for existing catalog works
  const [workQuery, setWorkQuery] = useState('');
  const [duplicateReviewed, setDuplicateReviewed] = useState(false);
  const [duplicateJustification, setDuplicateJustification] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const worksById = useMemo(() => new Map(allWorks.map((w) => [w.id, w])), [allWorks]);

  const matchingWorks = useMemo(() => {
    const q = workQuery.trim().toLowerCase();
    const list = q
      ? allWorks.filter(
          (w) =>
            w.title.toLowerCase().includes(q) ||
            w.author.toLowerCase().includes(q)
        )
      : allWorks.slice(0, 8);
    return list;
  }, [allWorks, workQuery]);

  const duplicateWarnings = useMemo(
    () =>
      entityType === 'serie'
        ? detectDuplicateVolumeNumbers(
            volumeRows.map((row) => ({ numberLabel: row.numberLabel, label: row.title }))
          )
        : [],
    [entityType, volumeRows]
  );

  const sortedSummaryRows = useMemo(
    () =>
      [...volumeRows].sort(
        (a, b) => parseVolumeNumber(a.numberLabel) - parseVolumeNumber(b.numberLabel)
      ),
    [volumeRows]
  );

  const principalCountInSequence = sortedSummaryRows.filter(
    (r) => r.kind === 'principal' && !r.isOptional
  ).length;
  const optionalCountInSequence = sortedSummaryRows.length - principalCountInSequence;
  const reusedCount = sortedSummaryRows.filter((r) => r.reusedFromCatalog).length;

  const handleLinkExistingWork = (work: PreviewCatalogWork, kind: VolumeKind = 'principal') => {
    if (entityType === 'universo') {
      if (!linkedStandaloneIds.includes(work.id)) {
        setLinkedStandaloneIds((prev) => [...prev, work.id]);
      }
      return;
    }

    if (volumeRows.some((r) => r.workId === work.id)) return;
    const isOptional = kind !== 'principal';
    const nextNumber =
      kind === 'principal'
        ? String(volumeRows.filter((r) => r.kind === 'principal').length + 1)
        : `${Math.max(1, volumeRows.filter((r) => r.kind === 'principal').length)},5`;

    setVolumeRows((prev) => [
      ...prev,
      {
        localId: `draft-${work.id}-${Date.now()}`,
        workId: work.id,
        title: work.title,
        author: work.author,
        shelfLocation: work.shelfLocation,
        numberLabel: nextNumber,
        kind,
        isOptional,
        reusedFromCatalog: true,
      },
    ]);
    if (!author.trim()) {
      setAuthor(work.author);
    }
    setDuplicateReviewed(false);
  };

  const handleAddMissingPlaceholder = () => {
    const cleanTitle = missingTitle.trim();
    const cleanNum = formatVolumeNumberPt(missingNumber);
    if (!cleanTitle || !cleanNum) return;

    setVolumeRows((prev) => [
      ...prev,
      {
        localId: `miss-${Date.now()}`,
        workId: null,
        title: cleanTitle,
        shelfLocation: null,
        numberLabel: cleanNum,
        kind: missingKind,
        isOptional: missingKind !== 'principal',
        reusedFromCatalog: false,
      },
    ]);
    setMissingTitle('');
    setMissingNumber('');
    setDuplicateReviewed(false);
  };

  const updateRow = (localId: string, patch: Partial<DraftVolumeRow>) => {
    setVolumeRows((prev) =>
      prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row))
    );
    if (patch.numberLabel !== undefined) {
      setDuplicateReviewed(false);
    }
  };

  const removeRow = (localId: string) => {
    setVolumeRows((prev) => prev.filter((row) => row.localId !== localId));
    setDuplicateReviewed(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!name.trim()) {
      setValidationError(
        entityType === 'serie'
          ? 'Informe o nome da série antes de aplicar.'
          : 'Informe o nome do universo antes de aplicar.'
      );
      return;
    }

    if (entityType === 'serie') {
      if (!author.trim()) {
        setValidationError('Informe a autoria principal da série.');
        return;
      }
      if (duplicateWarnings.length > 0 && !duplicateReviewed) {
        setValidationError(
          'Há numeração repetida na sequência. Revise os números ou confirme o caso legítimo antes de aplicar.'
        );
        return;
      }

      const finalVolumes: SeriesVolumeEntry[] = sortedSummaryRows.map((row) => {
        const existingWork = row.workId ? worksById.get(row.workId) : undefined;
        return {
          id: row.localId,
          workId: row.workId,
          placeholderTitle: row.workId ? undefined : row.title,
          numberLabel: formatVolumeNumberPt(row.numberLabel) || '1',
          sortOrder: parseVolumeNumber(row.numberLabel),
          kind: row.kind,
          isOptional: row.isOptional,
          ownership: existingWork?.ownership ?? 'ausente',
          readingStatus: existingWork?.readingStatus ?? 'nao_lido',
          readViaLoan: existingWork?.readViaLoan,
          publicationYear: existingWork?.publicationYear,
          editionLabel: existingWork?.editionLabel ?? null,
          note:
            duplicateWarnings.some((w) => w.numberLabel === formatVolumeNumberPt(row.numberLabel)) &&
            duplicateJustification.trim()
              ? `Numeração repetida confirmada: ${duplicateJustification.trim()}`
              : undefined,
        };
      });

      const parsedTotal = parseInt(totalPublished, 10);
      const safeTotal = totalKnown
        ? Math.max(
            Number.isFinite(parsedTotal) && parsedTotal > 0 ? parsedTotal : 1,
            principalCountInSequence
          )
        : null;

      const savedSeries: PreviewSeries = {
        id: editingSeries?.id ?? `ps-custom-${Date.now()}`,
        name: name.trim(),
        author: author.trim(),
        universeId: universeId || null,
        editorialStatus,
        totalKnown,
        totalPublishedPrincipal: safeTotal,
        description: description.trim(),
        volumes: finalVolumes,
      };
      onSaveSeries(savedSeries);
      return;
    }

    const savedUniverse: PreviewUniverse = {
      id: editingUniverse?.id ?? `pu-custom-${Date.now()}`,
      name: name.trim(),
      author: author.trim() || 'Múltiplas autorias',
      description:
        description.trim() ||
        'Agrupamento pessoal em prévia — nenhuma ordem é apresentada como oficial.',
      seriesIds: linkedSeriesIds,
      standaloneWorks: linkedStandaloneIds.map((id) => {
        const existingRef = editingUniverse?.standaloneWorks.find((r) => r.workId === id);
        return (
          existingRef ?? {
            workId: id,
            role: 'romance_independente' as const,
          }
        );
      }),
      activePathId: editingUniverse?.activePathId ?? `path-${Date.now()}`,
      readingPaths:
        editingUniverse?.readingPaths ?? [
          {
            id: `path-${Date.now()}`,
            name: 'Ordem sugerida pessoal',
            description: 'Percurso inicial em memória.',
            steps: linkedStandaloneIds.map((workId, idx) => ({
              id: `step-u-${Date.now()}-${idx}`,
              workId,
              hasSpoiler: false,
            })),
          },
        ],
    };
    onSaveUniverse(savedUniverse);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12 max-w-4xl">
      {/* Top return bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[40px] px-2 -ml-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] rounded-[5px] self-start focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {originBookTitle
              ? `Voltar ao livro de origem (${originBookTitle})`
              : 'Voltar sem aplicar'}
          </span>
        </button>

        {originBookTitle && (
          <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
            A ficha que estava sendo editada continua preservada em memória.
          </span>
        )}
      </div>

      {/* Heading */}
      <header className="space-y-2 pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
          {isEditing
            ? entityType === 'serie'
              ? `Editar série`
              : `Editar universo`
            : 'Cadastrar série ou universo'}
        </h2>
        <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8]">
          Vincular uma obra existente reutiliza o registro atual do catálogo sem criar cópias
          duplicadas. Todas as alterações desta tela permanecem apenas em memória.
        </p>
      </header>

      {/* Entity Type switch */}
      {!isEditing && (
        <fieldset className="space-y-2">
          <legend className="text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]">
            O que você deseja cadastrar?
          </legend>
          <div className="inline-flex items-center gap-1 p-1 rounded-[6px] bg-[#eceff2] dark:bg-[#1a222c]">
            <button
              type="button"
              aria-pressed={entityType === 'serie'}
              onClick={() => setEntityType('serie')}
              className={`min-h-[38px] px-4 rounded-[4px] text-[13px] font-medium transition-colors ${
                entityType === 'serie'
                  ? 'bg-white dark:bg-[#151b23] text-[#1e5641] dark:text-[#6fd1a6] shadow-xs'
                  : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
              }`}
            >
              Série
            </button>
            <button
              type="button"
              aria-pressed={entityType === 'universo'}
              onClick={() => setEntityType('universo')}
              className={`min-h-[38px] px-4 rounded-[4px] text-[13px] font-medium transition-colors ${
                entityType === 'universo'
                  ? 'bg-white dark:bg-[#151b23] text-[#1e5641] dark:text-[#6fd1a6] shadow-xs'
                  : 'text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#121820] dark:hover:text-[#e8edf3]'
              }`}
            >
              Universo
            </button>
          </div>
        </fieldset>
      )}

      {/* Core fields */}
      <section className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] p-5 space-y-4">
        <h3 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
          Dados principais
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
          <div>
            <label
              htmlFor="form-entity-name"
              className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
            >
              {entityType === 'serie' ? 'Nome da série' : 'Nome do universo'}
            </label>
            <input
              id="form-entity-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={entityType === 'serie' ? 'Ex.: Série do Relojoeiro' : 'Ex.: Ciclo da Serra'}
              className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            />
          </div>

          <div>
            <label
              htmlFor="form-entity-author"
              className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
            >
              Autoria
            </label>
            <input
              id="form-entity-author"
              type="text"
              required={entityType === 'serie'}
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Nome do autor ou autora"
              className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
            />
          </div>
        </div>

        {entityType === 'serie' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px] pt-1">
            <div>
              <label
                htmlFor="form-editorial-status"
                className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Situação editorial
              </label>
              <select
                id="form-editorial-status"
                value={editorialStatus}
                onChange={(e) => setEditorialStatus(e.target.value as SeriesEditorialStatus)}
                className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                {(Object.keys(EDITORIAL_STATUS_LABELS) as SeriesEditorialStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {EDITORIAL_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="form-total-published"
                className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Total conhecido (principais)
              </label>
              <input
                id="form-total-published"
                type="number"
                min={1}
                max={200}
                disabled={!totalKnown}
                value={totalKnown ? totalPublished : ''}
                onChange={(e) => setTotalPublished(e.target.value)}
                placeholder={totalKnown ? '3' : 'Ainda não sei'}
                className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] font-mono-num disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              />
              <label className="mt-2 inline-flex items-center gap-2 text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={!totalKnown}
                  onChange={(e) => setTotalKnown(!e.target.checked)}
                  className="w-4 h-4 accent-[#1e5641] rounded"
                />
                <span>Ainda não sei</span>
              </label>
            </div>

            <div>
              <label
                htmlFor="form-universe-link"
                className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
              >
                Universo (opcional)
              </label>
              <select
                id="form-universe-link"
                value={universeId}
                onChange={(e) => setUniverseId(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                <option value="">Sem universo vinculado</option>
                {allUniverses.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="text-[13px]">
          <label
            htmlFor="form-description"
            className="block text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] mb-1"
          >
            Observações (opcional)
          </label>
          <textarea
            id="form-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Notas de coleção, edições ou critérios pessoais de agrupamento."
            className="w-full p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          />
        </div>
      </section>

      {/* Link existing catalog works */}
      <section
        id="secao-vincular-obras"
        className={`bg-white dark:bg-[#151b23] border rounded-[6px] p-5 space-y-4 ${
          focusVolumeSection
            ? 'border-[#1e5641]/60 dark:border-[#6fd1a6]/50'
            : 'border-[#e3e6ea] dark:border-[#26303d]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Vincular obras existentes do catálogo
            </h3>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Busque um livro já cadastrado para vinculá-lo sem criar uma segunda cópia.
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <label htmlFor="link-work-search" className="sr-only">
            Buscar obra existente por título ou autoria
          </label>
          <Search
            className="w-4 h-4 text-[#6e7887] dark:text-[#7f8b9b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="link-work-search"
            type="search"
            value={workQuery}
            onChange={(e) => setWorkQuery(e.target.value)}
            placeholder="Ex.: Manual do Relojoeiro, Epílogo, Elantris…"
            className="w-full min-h-[40px] pl-9 pr-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
          />
        </div>

        <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] border border-[#eef0f3] dark:border-[#222b36] rounded-[5px] max-h-60 overflow-y-auto">
          {matchingWorks.length === 0 ? (
            <li className="px-3.5 py-4 text-[13px] text-[#6e7887] dark:text-[#8b98a8] text-center">
              Nenhuma obra encontrada para “{workQuery}”.
            </li>
          ) : (
            matchingWorks.map((w) => {
              const alreadyAdded =
                entityType === 'serie'
                  ? volumeRows.some((r) => r.workId === w.id)
                  : linkedStandaloneIds.includes(w.id);

              return (
                <li
                  key={w.id}
                  className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#121820] dark:text-[#e8edf3] truncate">
                      {w.title}
                    </div>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
                      {w.author} · {w.publicationYear} ·{' '}
                      <span className="font-mono-num">{w.shelfLocation ?? 'Sem estante'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {alreadyAdded ? (
                      <span className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] font-medium px-2">
                        Vinculada (reutilizada)
                      </span>
                    ) : entityType === 'serie' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleLinkExistingWork(w, 'principal')}
                          className="min-h-[34px] px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] whitespace-nowrap"
                        >
                          + Principal
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLinkExistingWork(w, 'extra')}
                          className="min-h-[34px] px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] whitespace-nowrap"
                        >
                          + Extra
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleLinkExistingWork(w)}
                        className="min-h-[34px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] whitespace-nowrap"
                      >
                        Vincular
                      </button>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>

        {/* Series list for Universo mode */}
        {entityType === 'universo' && (
          <div className="pt-3 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2">
            <div className="text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]">
              Séries pertencentes a este universo
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {allSeries.map((s) => {
                const checked = linkedSeriesIds.includes(s.id);
                return (
                  <label
                    key={s.id}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] text-[13px] cursor-pointer hover:bg-[#fafbfc] dark:hover:bg-[#1a222c]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setLinkedSeriesIds((prev) =>
                          checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                        )
                      }
                      className="w-4 h-4 accent-[#1e5641] rounded"
                    />
                    <span className="truncate text-[#121820] dark:text-[#e8edf3]">{s.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Série mode: Add known missing volume */}
        {entityType === 'serie' && (
          <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] space-y-2.5">
            <div className="text-[12.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf]">
              Ou registrar volume conhecido que ainda não está na estante
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[90px_1fr_140px_auto] gap-2">
              <input
                type="text"
                aria-label="Número do volume ausente"
                value={missingNumber}
                onChange={(e) => setMissingNumber(e.target.value)}
                placeholder="Ex.: 2"
                className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px] font-mono-num"
              />
              <input
                type="text"
                aria-label="Título do volume ausente"
                value={missingTitle}
                onChange={(e) => setMissingTitle(e.target.value)}
                placeholder="Título do volume conhecido"
                className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px]"
              />
              <select
                aria-label="Tipo do volume ausente"
                value={missingKind}
                onChange={(e) => setMissingKind(e.target.value as VolumeKind)}
                className="min-h-[38px] px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px]"
              >
                {(Object.keys(VOLUME_KIND_LABELS) as VolumeKind[]).map((k) => (
                  <option key={k} value={k}>
                    {VOLUME_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddMissingPlaceholder}
                className="min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#14261f] inline-flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Incluir</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Editable volume rows + Duplicate numbering review */}
      {entityType === 'serie' && volumeRows.length > 0 && (
        <section className="bg-white dark:bg-[#151b23] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Classificação e numeração dos volumes
            </h3>
            <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8] tabular-nums">
              {principalCountInSequence} principal(is) · {optionalCountInSequence} opcional(is)
            </span>
          </div>

          <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
            {volumeRows.map((row) => {
              const isDuplicate = duplicateWarnings.some(
                (w) => w.numberLabel === formatVolumeNumberPt(row.numberLabel)
              );
              return (
                <li key={row.localId} className="py-3 grid grid-cols-1 md:grid-cols-[1fr_92px_138px_auto] gap-3 md:items-center">
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3] truncate">
                      {row.title}
                    </div>
                    <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                      {row.reusedFromCatalog
                        ? `Reutiliza obra já cadastrada · ${row.shelfLocation ?? 'Sem estante'}`
                        : 'Volume conhecido ainda ausente da estante'}
                      {isDuplicate && (
                        <span className="text-[#8b2635] dark:text-[#f08b97] font-medium">
                          {' '}
                          · Numeração repetida
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor={`num-${row.localId}`} className="md:sr-only block text-[11.5px] text-[#6e7887] mb-0.5">
                      Número
                    </label>
                    <input
                      id={`num-${row.localId}`}
                      type="text"
                      value={row.numberLabel}
                      onChange={(e) => updateRow(row.localId, { numberLabel: e.target.value })}
                      className={`w-full min-h-[38px] px-2.5 rounded-[5px] border bg-white dark:bg-[#0e1217] text-[13px] font-mono-num ${
                        isDuplicate
                          ? 'border-[#8b2635] dark:border-[#f08b97]'
                          : 'border-[#e3e6ea] dark:border-[#2a3441]'
                      }`}
                    />
                  </div>

                  <div>
                    <label htmlFor={`kind-${row.localId}`} className="md:sr-only block text-[11.5px] text-[#6e7887] mb-0.5">
                      Tipo
                    </label>
                    <select
                      id={`kind-${row.localId}`}
                      value={row.kind}
                      onChange={(e) => {
                        const kind = e.target.value as VolumeKind;
                        updateRow(row.localId, {
                          kind,
                          isOptional: kind !== 'principal',
                        });
                      }}
                      className="w-full min-h-[38px] px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px]"
                    >
                      {(Object.keys(VOLUME_KIND_LABELS) as VolumeKind[]).map((k) => (
                        <option key={k} value={k}>
                          {VOLUME_KIND_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    aria-label={`Remover ${row.title} da lista`}
                    onClick={() => removeRow(row.localId)}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-[5px] text-[#6e7887] hover:text-[#8b2635] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430] self-end md:self-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Duplicate numbering warning & legitimate review */}
          {duplicateWarnings.length > 0 && (
            <div className="p-4 rounded-[6px] border border-[#d6a3ab] dark:border-[#6e3640] bg-[#fdf6f7] dark:bg-[#24161a] space-y-3 text-[13px]">
              <div className="flex items-start gap-2.5 text-[#8b2635] dark:text-[#f08b97]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="font-semibold">
                    Numeração repetida detectada
                  </div>
                  {duplicateWarnings.map((w) => (
                    <div key={w.numberLabel}>
                      Volume <span className="font-mono-num">{w.numberLabel}</span> aparece em:{' '}
                      {w.labels.join(' e ')}.
                    </div>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-[#121820] dark:text-[#e8edf3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={duplicateReviewed}
                  onChange={(e) => setDuplicateReviewed(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[#1e5641] rounded"
                />
                <span>
                  Revisei a sequência e confirmo que é um caso legítimo (por exemplo, histórias
                  paralelas, reedição dividida ou conto com a mesma numeração).
                </span>
              </label>

              {duplicateReviewed && (
                <div>
                  <label
                    htmlFor="duplicate-justification"
                    className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
                  >
                    Nota de justificativa (opcional)
                  </label>
                  <input
                    id="duplicate-justification"
                    type="text"
                    value={duplicateJustification}
                    onChange={(e) => setDuplicateJustification(e.target.value)}
                    placeholder="Ex.: História paralela lançada junto do volume 1"
                    className="w-full min-h-[38px] px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[13px]"
                  />
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Sequence summary before applying */}
      <section className="bg-[#fafbfc] dark:bg-[#18202a] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] p-5 space-y-3">
        <h3 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
          Resumo antes de aplicar
        </h3>

        {entityType === 'serie' ? (
          <div className="space-y-2.5 text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
            <p className="tabular-nums">
              <strong className="text-[#121820] dark:text-[#e8edf3]">
                {name.trim() || 'Série sem nome'}
              </strong>{' '}
              · {EDITORIAL_STATUS_LABELS[editorialStatus]} ·{' '}
              {totalKnown
                ? `Total principal conhecido: ${Math.max(parseInt(totalPublished, 10) || 1, principalCountInSequence)}`
                : 'Total desconhecido (sem percentual)'}{' '}
              · {reusedCount} obra(s) reutilizada(s) do catálogo (sem duplicar).
            </p>
            {sortedSummaryRows.length > 0 ? (
              <ol className="space-y-1 text-[12.5px] list-decimal list-inside">
                {sortedSummaryRows.map((row) => (
                  <li key={row.localId}>
                    <span className="font-mono-num text-[#1e5641] dark:text-[#6fd1a6]">
                      Vol. {formatVolumeNumberPt(row.numberLabel)}
                    </span>{' '}
                    — <span className="text-[#121820] dark:text-[#e8edf3] font-medium">{row.title}</span>{' '}
                    ({VOLUME_KIND_LABELS[row.kind]}
                    {row.isOptional ? ', fora do total principal' : ', conta no total'}
                    {row.reusedFromCatalog ? ' · obra reutilizada' : ' · ausente conhecido'})
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
                Nenhum volume vinculado ainda. Você pode aplicar agora e adicionar volumes depois.
              </p>
            )}
          </div>
        ) : (
          <div className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
            <strong className="text-[#121820] dark:text-[#e8edf3]">
              {name.trim() || 'Universo sem nome'}
            </strong>{' '}
            · {linkedSeriesIds.length} série(s) vinculada(s) · {linkedStandaloneIds.length} obra(s)
            independente(s) reutilizada(s).
          </div>
        )}
      </section>

      {validationError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-[5px] border border-[#8b2635]/40 bg-[#fdf6f7] dark:bg-[#24161a] text-[13px] text-[#8b2635] dark:text-[#f08b97]"
        >
          {validationError}
        </div>
      )}

      {/* Footer actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[40px] px-4 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#151b23] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f1f3f5] dark:hover:bg-[#1c2430]"
        >
          {originBookTitle ? 'Voltar ao livro de origem' : 'Cancelar'}
        </button>
        <button
          type="submit"
          className="min-h-[40px] px-5 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium"
        >
          {isEditing ? 'Aplicar alterações na prévia' : 'Aplicar na prévia'}
        </button>
      </div>
    </form>
  );
}

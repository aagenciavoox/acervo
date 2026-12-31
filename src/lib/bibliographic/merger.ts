import { parseAndNormalizeIsbn } from './isbn.js';
import { CoverValidationOptions, validateCoverCandidates } from './coverValidation.js';
import {
  BIBLIOGRAPHIC_PROVIDER_LABELS,
  BibliographicFieldName,
  BibliographicProviderId,
  CoverCandidate,
  FieldConflict,
  FieldConflictAlternative,
  FieldProvenanceMap,
  MergedBibliographicRecord,
  ProviderBookCandidate,
  ProviderTrace,
} from './types.js';

const FIELD_LABELS_PT: Record<BibliographicFieldName, string> = {
  title: 'Título',
  subtitle: 'Subtítulo',
  authors: 'Autores',
  translators: 'Tradutores',
  illustrators: 'Ilustradores',
  publisher: 'Editora',
  imprint: 'Selo',
  publicationYear: 'Ano',
  editionNumber: 'Edição',
  language: 'Idioma',
  pages: 'Páginas',
  format: 'Formato físico',
  seriesName: 'Série',
  seriesVolume: 'Volume',
  genres: 'Gêneros',
  subjects: 'Assuntos',
  synopsis: 'Sinopse',
  coverUrl: 'Capa',
};

function normCompare(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function extractPopulatedFields(cand: ProviderBookCandidate): BibliographicFieldName[] {
  const fields: BibliographicFieldName[] = [];
  if (cand.title?.trim()) fields.push('title');
  if (cand.subtitle?.trim()) fields.push('subtitle');
  if (cand.authors.length > 0) fields.push('authors');
  if (cand.translators.length > 0) fields.push('translators');
  if (cand.illustrators.length > 0) fields.push('illustrators');
  if (cand.publisher?.trim()) fields.push('publisher');
  if (cand.imprint?.trim()) fields.push('imprint');
  if (cand.publicationYear) fields.push('publicationYear');
  if (cand.editionNumber?.trim()) fields.push('editionNumber');
  if (cand.language?.trim()) fields.push('language');
  if (cand.pages && cand.pages > 0) fields.push('pages');
  if (cand.format) fields.push('format');
  if (cand.seriesName?.trim()) fields.push('seriesName');
  if (cand.seriesVolume != null) fields.push('seriesVolume');
  if (cand.genres.length > 0) fields.push('genres');
  if (cand.subjects.length > 0) fields.push('subjects');
  if (cand.synopsis?.trim()) fields.push('synopsis');
  if (cand.coverCandidates.length > 0) fields.push('coverUrl');
  return fields;
}

/**
 * Evaluates whether a candidate is safe to contribute to a physical edition record.
 * Never mixes ISBN mismatches, ebook-only records (when physical candidate exists),
 * or foreign-language records for a Brazilian ISBN.
 */
function classifyCandidateCompatibility(
  cand: ProviderBookCandidate,
  isBrazilianQuery: boolean,
  hasPhysicalCandidate: boolean,
  consensusIsBox: boolean
): {
  allowMetadata: boolean;
  allowCoverAutoSelect: boolean;
  isForeignMismatch: boolean;
  isBoxMismatch: boolean;
  rejectionNote?: string;
} {
  if (cand.isbnMismatch || !cand.matchedIsbnExact) {
    return {
      allowMetadata: false,
      allowCoverAutoSelect: false,
      isForeignMismatch: false,
      isBoxMismatch: false,
      rejectionNote: 'ISBN retornado diverge do ISBN consultado.',
    };
  }

  const isForeignMismatch =
    isBrazilianQuery && Boolean(cand.languageCode) && cand.languageCode !== 'pt';

  const isBoxMismatch = cand.isBoxSet !== consensusIsBox;

  // Never auto-associate covers from ebooks, foreign-edition mismatches, or box mismatches
  const allowCoverAutoSelect =
    !cand.isEbook && !isForeignMismatch && !isBoxMismatch && cand.matchedIsbnExact;

  // If we already have a physical candidate, ignore ebook-only metadata for physical fields
  if (cand.isEbook && hasPhysicalCandidate) {
    return {
      allowMetadata: false,
      allowCoverAutoSelect: false,
      isForeignMismatch,
      isBoxMismatch,
      rejectionNote: 'Registro de ebook ignorado porque há edição física correspondente.',
    };
  }

  // Foreign language candidate for Brazilian ISBN: do not overwrite Brazilian metadata/cover
  if (isForeignMismatch) {
    return {
      allowMetadata: false,
      allowCoverAutoSelect: false,
      isForeignMismatch: true,
      isBoxMismatch,
      rejectionNote: `Idioma divergente (${cand.language || cand.languageCode}) para ISBN brasileiro.`,
    };
  }

  return {
    allowMetadata: true,
    allowCoverAutoSelect,
    isForeignMismatch: false,
    isBoxMismatch,
  };
}

/**
 * Field-by-field multi-provider reconciliation engine:
 * - Never blindly accepts the first provider's entire blob.
 * - Compares exact ISBN, title, authorship, publisher, language, physical format, and box status.
 * - Populates each of the 18 bibliographic fields individually with source + timestamp provenance.
 * - Separates translators/illustrators out of BrasilAPI's flat authors array when identified by another source.
 * - Preserves conflicts (alternatives) for user review instead of silently discarding disagreements.
 * - Validates candidate covers without bulk-downloading and never auto-associates ebook/foreign/box/other-edition covers.
 */
export async function mergeProviderCandidates(params: {
  queriedIsbn: string;
  priorityOrder: BibliographicProviderId[];
  candidates: ProviderBookCandidate[];
  traces: ProviderTrace[];
  coverValidationOptions?: CoverValidationOptions;
  skipCoverValidation?: boolean;
}): Promise<MergedBibliographicRecord> {
  const { queriedIsbn, priorityOrder, candidates, traces } = params;
  const isbnInfo = parseAndNormalizeIsbn(queriedIsbn);
  const isBrazilianQuery = isbnInfo?.isBrazilian ?? false;
  const nowIso = new Date().toISOString();

  const priorityRank = new Map<BibliographicProviderId, number>(
    priorityOrder.map((p, idx) => [p, idx])
  );

  // Order all exact-ISBN candidates by configured priority
  const orderedAll = [...candidates].sort(
    (a, b) => (priorityRank.get(a.provider) ?? 99) - (priorityRank.get(b.provider) ?? 99)
  );

  const exactCandidates = orderedAll.filter((c) => c.matchedIsbnExact && !c.isbnMismatch);
  const hasPhysicalCandidate = exactCandidates.some((c) => !c.isEbook);

  // Determine box consensus from highest-priority compatible candidate
  const primaryForBox =
    exactCandidates.find(
      (c) =>
        (!c.isEbook || !hasPhysicalCandidate) &&
        !(isBrazilianQuery && Boolean(c.languageCode) && c.languageCode !== 'pt')
    ) ?? exactCandidates[0];
  const consensusIsBox = Boolean(primaryForBox?.isBoxSet);

  const usable: ProviderBookCandidate[] = [];
  const allCoverCandidates: CoverCandidate[] = [];

  for (const cand of orderedAll) {
    const compat = classifyCandidateCompatibility(
      cand,
      isBrazilianQuery,
      hasPhysicalCandidate,
      consensusIsBox
    );
    if (compat.allowMetadata) {
      usable.push(cand);
    }
    for (const cov of cand.coverCandidates) {
      allCoverCandidates.push({
        ...cov,
        isExactEditionMatch: cand.matchedIsbnExact && !cand.isbnMismatch && cov.isExactEditionMatch,
        isEbook: cand.isEbook || cov.isEbook,
        isForeignMismatch: compat.isForeignMismatch || cov.isForeignMismatch,
        isBoxMismatch: compat.isBoxMismatch || cov.isBoxMismatch,
      });
    }
  }

  if (usable.length === 0) {
    const activeTraces = traces.filter(
      (t) => t.status !== 'disabled' && t.status !== 'unconfigured'
    );
    const anyUnavailable = activeTraces.some(
      (t) => t.status === 'service_unavailable' || t.status === 'rate_limited'
    );
    const anyNotFound = activeTraces.some((t) => t.status === 'not_found');
    const overallStatus = anyUnavailable && !anyNotFound ? 'service_unavailable' : anyUnavailable ? 'service_unavailable' : 'not_found';
    const firstErr = activeTraces.find((t) => t.error)?.error;

    return {
      isbn: isbnInfo?.normalized ?? queriedIsbn,
      isbn13: isbnInfo?.isbn13 ?? null,
      isbn10: isbnInfo?.isbn10 ?? null,
      isBrazilianIsbn: isBrazilianQuery,
      overallStatus,
      fromCache: false,
      fetchedAt: nowIso,
      title: '',
      authors: [],
      translators: [],
      illustrators: [],
      publisher: '',
      publicationYear: null,
      language: isBrazilianQuery ? 'Português' : '',
      pages: 0,
      format: 'impresso',
      genres: [],
      subjects: [],
      coverUrl: null,
      fieldProvenance: {},
      conflicts: [],
      coverCandidates: [],
      rejectedCoverCandidates: allCoverCandidates,
      providerTraces: traces,
      primarySource: null,
      error:
        firstErr ??
        (overallStatus === 'service_unavailable'
          ? 'Serviços bibliográficos temporariamente indisponíveis.'
          : 'ISBN válido não localizado nas bases consultadas.'),
    };
  }

  const provenance: FieldProvenanceMap = {};
  const conflicts: FieldConflict[] = [];

  const recordProvenance = (field: BibliographicFieldName, cand: ProviderBookCandidate) => {
    provenance[field] = {
      source: cand.provider,
      sourceLabel: cand.providerLabel,
      fetchedAt: cand.fetchedAt,
    };
  };

  // Helper for scalar string fields with conflict detection
  const pickStringField = (
    field: BibliographicFieldName,
    extractor: (c: ProviderBookCandidate) => string | null | undefined,
    detectConflict = true
  ): string => {
    let chosen: { value: string; cand: ProviderBookCandidate } | null = null;
    const alternatives: FieldConflictAlternative[] = [];
    const seenNorms = new Set<string>();

    for (const cand of usable) {
      const val = extractor(cand)?.trim();
      if (!val) continue;
      const norm = normCompare(val);
      if (!chosen) {
        chosen = { value: val, cand };
        seenNorms.add(norm);
        recordProvenance(field, cand);
      } else if (detectConflict && norm && !seenNorms.has(norm)) {
        seenNorms.add(norm);
        alternatives.push({
          value: val,
          source: cand.provider,
          sourceLabel: cand.providerLabel,
        });
      }
    }

    if (chosen && alternatives.length > 0) {
      conflicts.push({
        field,
        fieldLabel: FIELD_LABELS_PT[field],
        chosenValue: chosen.value,
        chosenSource: chosen.cand.provider,
        chosenSourceLabel: chosen.cand.providerLabel,
        alternatives,
      });
    }

    return chosen?.value ?? '';
  };

  // Collect translators & illustrators first so we can clean them out of BrasilAPI's flat authors list
  const translators: string[] = [];
  const illustrators: string[] = [];
  let translatorProvCand: ProviderBookCandidate | null = null;
  let illustratorProvCand: ProviderBookCandidate | null = null;

  for (const cand of usable) {
    for (const t of cand.translators) {
      if (!translators.some((existing) => normCompare(existing) === normCompare(t))) {
        translators.push(t);
        if (!translatorProvCand) translatorProvCand = cand;
      }
    }
    for (const il of cand.illustrators) {
      if (!illustrators.some((existing) => normCompare(existing) === normCompare(il))) {
        illustrators.push(il);
        if (!illustratorProvCand) illustratorProvCand = cand;
      }
    }
  }
  if (translatorProvCand) recordProvenance('translators', translatorProvCand);
  if (illustratorProvCand) recordProvenance('illustrators', illustratorProvCand);

  const nonAuthorRoleNorms = new Set([
    ...translators.map(normCompare),
    ...illustrators.map(normCompare),
  ]);

  // Pick authors with translator/illustrator deduplication + conflict tracking
  let chosenAuthors: string[] = [];
  let chosenAuthorsCand: ProviderBookCandidate | null = null;
  const authorAlternatives: FieldConflictAlternative[] = [];
  const seenAuthorSets = new Set<string>();

  for (const cand of usable) {
    if (cand.authors.length === 0) continue;
    const cleaned = cand.authors.filter((name) => !nonAuthorRoleNorms.has(normCompare(name)));
    const finalList = cleaned.length > 0 ? cleaned : cand.authors;
    const signature = finalList.map(normCompare).sort().join('|');
    if (!chosenAuthorsCand) {
      chosenAuthors = finalList;
      chosenAuthorsCand = cand;
      seenAuthorSets.add(signature);
      recordProvenance('authors', cand);
    } else if (signature && !seenAuthorSets.has(signature)) {
      seenAuthorSets.add(signature);
      authorAlternatives.push({
        value: finalList.join(', '),
        source: cand.provider,
        sourceLabel: cand.providerLabel,
      });
    }
  }
  if (chosenAuthorsCand && authorAlternatives.length > 0) {
    conflicts.push({
      field: 'authors',
      fieldLabel: FIELD_LABELS_PT.authors,
      chosenValue: chosenAuthors.join(', '),
      chosenSource: chosenAuthorsCand.provider,
      chosenSourceLabel: chosenAuthorsCand.providerLabel,
      alternatives: authorAlternatives,
    });
  }

  const title = pickStringField('title', (c) => c.title, true);
  const subtitle = pickStringField('subtitle', (c) => c.subtitle, false) || undefined;
  const publisher = pickStringField('publisher', (c) => c.publisher, true);
  const imprint = pickStringField('imprint', (c) => c.imprint, false) || undefined;
  const editionNumber = pickStringField('editionNumber', (c) => c.editionNumber, false) || undefined;
  const language =
    pickStringField('language', (c) => c.language, true) ||
    (isBrazilianQuery ? 'Português' : '');
  const seriesName = pickStringField('seriesName', (c) => c.seriesName, false) || undefined;

  // Pick synopsis: for Brazilian ISBNs keep Portuguese Brazilian-provider synopsis over Open Library's English Work synopsis
  let synopsis: string | undefined;
  let synopsisCand: ProviderBookCandidate | null = null;
  const isBrSource = (p: BibliographicProviderId) =>
    p === 'bookinfo' || p === 'brasilapi_cbl' || p === 'brasilapi_mercado_editorial';
  for (const cand of usable) {
    const s = cand.synopsis?.trim();
    if (!s) continue;
    if (!synopsis) {
      synopsis = s;
      synopsisCand = cand;
      continue;
    }
    if (isBrazilianQuery && synopsisCand && isBrSource(synopsisCand.provider) && !isBrSource(cand.provider)) {
      continue;
    }
    if (s.length > synopsis.length + 40) {
      synopsis = s;
      synopsisCand = cand;
    }
  }
  if (synopsisCand) recordProvenance('synopsis', synopsisCand);

  // Pick publicationYear with conflict detection
  let publicationYear: number | null = null;
  let yearCand: ProviderBookCandidate | null = null;
  const yearAlts: FieldConflictAlternative[] = [];
  const seenYears = new Set<number>();
  for (const cand of usable) {
    if (!cand.publicationYear) continue;
    if (publicationYear === null) {
      publicationYear = cand.publicationYear;
      yearCand = cand;
      seenYears.add(publicationYear);
      recordProvenance('publicationYear', cand);
    } else if (!seenYears.has(cand.publicationYear)) {
      seenYears.add(cand.publicationYear);
      yearAlts.push({
        value: String(cand.publicationYear),
        source: cand.provider,
        sourceLabel: cand.providerLabel,
      });
    }
  }
  if (yearCand && yearAlts.length > 0) {
    conflicts.push({
      field: 'publicationYear',
      fieldLabel: FIELD_LABELS_PT.publicationYear,
      chosenValue: String(publicationYear),
      chosenSource: yearCand.provider,
      chosenSourceLabel: yearCand.providerLabel,
      alternatives: yearAlts,
    });
  }

  // Pick pages with conflict detection (only flag meaningful delta >= 10 pages)
  let pages = 0;
  let pagesCand: ProviderBookCandidate | null = null;
  const pageAlts: FieldConflictAlternative[] = [];
  for (const cand of usable) {
    if (!cand.pages || cand.pages <= 0) continue;
    if (pages === 0) {
      pages = cand.pages;
      pagesCand = cand;
      recordProvenance('pages', cand);
    } else if (Math.abs(cand.pages - pages) >= 10) {
      pageAlts.push({
        value: String(cand.pages),
        source: cand.provider,
        sourceLabel: cand.providerLabel,
      });
    }
  }
  if (pagesCand && pageAlts.length > 0) {
    conflicts.push({
      field: 'pages',
      fieldLabel: FIELD_LABELS_PT.pages,
      chosenValue: String(pages),
      chosenSource: pagesCand.provider,
      chosenSourceLabel: pagesCand.providerLabel,
      alternatives: pageAlts,
    });
  }

  // Pick seriesVolume
  let seriesVolume: number | null = null;
  for (const cand of usable) {
    if (cand.seriesVolume != null && cand.seriesVolume > 0) {
      seriesVolume = cand.seriesVolume;
      recordProvenance('seriesVolume', cand);
      break;
    }
  }

  // Pick format & bindingType
  let format: 'impresso' | 'ebook' | 'audiolivro' | 'box' | 'outro' = consensusIsBox
    ? 'box'
    : 'impresso';
  let bindingType: 'brochura' | 'capa_dura' | 'espiral' | 'especial' | 'outro' | undefined;
  for (const cand of usable) {
    if (cand.format) {
      format = cand.format;
      recordProvenance('format', cand);
      break;
    }
  }
  for (const cand of usable) {
    if (cand.bindingType) {
      bindingType = cand.bindingType;
      break;
    }
  }

  // Merge genres and subjects cleanly (deduplicated)
  const genres: string[] = [];
  const subjects: string[] = [];
  let genreCand: ProviderBookCandidate | null = null;
  let subjectCand: ProviderBookCandidate | null = null;
  for (const cand of usable) {
    for (const g of cand.genres) {
      if (!genres.some((existing) => normCompare(existing) === normCompare(g))) {
        genres.push(g);
        if (!genreCand) genreCand = cand;
      }
    }
    for (const s of cand.subjects) {
      if (!subjects.some((existing) => normCompare(existing) === normCompare(s))) {
        subjects.push(s);
        if (!subjectCand) subjectCand = cand;
      }
    }
  }
  if (genreCand) recordProvenance('genres', genreCand);
  if (subjectCand) recordProvenance('subjects', subjectCand);

  // Validate candidate covers (no bulk downloads; never auto-associate ebook/foreign/box/other-edition)
  let validCovers: CoverCandidate[] = [];
  let rejectedCovers: CoverCandidate[] = [];
  if (params.skipCoverValidation) {
    for (const cov of allCoverCandidates) {
      if (cov.isEbook || cov.isForeignMismatch || cov.isBoxMismatch || !cov.isExactEditionMatch) {
        rejectedCovers.push({
          ...cov,
          validated: true,
          validationStatus: 'rejected',
          rejectedReason: cov.isEbook
            ? 'Capa de ebook bloqueada.'
            : cov.isForeignMismatch
              ? 'Capa de edição estrangeira bloqueada.'
              : cov.isBoxMismatch
                ? 'Capa de box divergente bloqueada.'
                : 'Capa de outra edição bloqueada.',
        });
      } else {
        validCovers.push(cov);
      }
    }
  } else {
    const validated = await validateCoverCandidates(
      allCoverCandidates,
      params.coverValidationOptions
    );
    validCovers = validated.valid;
    rejectedCovers = validated.rejected;
  }

  const verifiedCover =
    validCovers.find((c) => c.validationStatus === 'valid') ??
    (params.skipCoverValidation ? validCovers[0] : null) ??
    null;

  if (verifiedCover) {
    provenance.coverUrl = {
      source: verifiedCover.source,
      sourceLabel: BIBLIOGRAPHIC_PROVIDER_LABELS[verifiedCover.source],
      fetchedAt: nowIso,
    };
  }

  return {
    isbn: isbnInfo?.normalized ?? queriedIsbn,
    isbn13:
      isbnInfo?.isbn13 ??
      usable.find((c) => c.isbn13)?.isbn13 ??
      null,
    isbn10:
      isbnInfo?.isbn10 ??
      usable.find((c) => c.isbn10)?.isbn10 ??
      null,
    isBrazilianIsbn: isBrazilianQuery,
    overallStatus: 'found',
    fromCache: false,
    fetchedAt: nowIso,
    title,
    subtitle,
    authors: chosenAuthors,
    translators,
    illustrators,
    publisher,
    imprint,
    publicationYear,
    editionNumber,
    language,
    pages,
    format,
    bindingType,
    seriesName,
    seriesVolume,
    genres,
    subjects: subjects.slice(0, 12),
    synopsis,
    coverUrl: verifiedCover?.url ?? null,
    fieldProvenance: provenance,
    conflicts,
    coverCandidates: validCovers,
    rejectedCoverCandidates: rejectedCovers,
    providerTraces: traces,
    primarySource: usable[0].provider,
  };
}

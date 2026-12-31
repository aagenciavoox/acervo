import { Bookcase, Copy } from '../types/library';
import { formatLocationCode } from '../data/intakePreview';

/**
 * Single source of truth for physical shelf positioning across ALL registration
 * and relocation methods (USB reader, manual entry, bulk import, additional copies,
 * relocation, and manual shelf reordering).
 */

export function getActiveShelfCopies(copies: Copy[], shelfId: string): Copy[] {
  return copies
    .filter((c) => !c.deletedAt && c.shelfId === shelfId)
    .sort((a, b) => {
      const posA =
        typeof a.shelfPosition === 'number' && a.shelfPosition > 0
          ? a.shelfPosition
          : Number.MAX_SAFE_INTEGER;
      const posB =
        typeof b.shelfPosition === 'number' && b.shelfPosition > 0
          ? b.shelfPosition
          : Number.MAX_SAFE_INTEGER;
      if (posA !== posB) return posA - posB;
      return (a.registeredAt || '').localeCompare(b.registeredAt || '') || a.id.localeCompare(b.id);
    });
}

/**
 * Computes the next available 1-based physical position on a shelf.
 * Considers both active copy count and the highest occupied shelfPosition so
 * gaps or reverse-ordered arrays never produce collisions.
 */
export function getNextPositionForShelfId(
  copies: Copy[],
  shelfId: string | null | undefined
): number | null {
  if (!shelfId) return null;
  let count = 0;
  let maxPos = 0;
  for (const c of copies) {
    if (c.deletedAt || c.shelfId !== shelfId) continue;
    count += 1;
    if (typeof c.shelfPosition === 'number' && Number.isFinite(c.shelfPosition) && c.shelfPosition > maxPos) {
      maxPos = Math.floor(c.shelfPosition);
    }
  }
  return Math.max(count, maxPos) + 1;
}

/**
 * Resolves the physical shelfPosition to assign to a copy.
 * If shelfId is null/empty -> null.
 * If an explicit positive integer position was provided -> preserves it.
 * Otherwise -> automatically assigns the next sequential position on that shelf.
 */
export function resolveAssignedShelfPosition(
  copies: Copy[],
  shelfId: string | null | undefined,
  requestedPosition?: number | null
): number | null {
  if (!shelfId) return null;
  if (
    typeof requestedPosition === 'number' &&
    Number.isFinite(requestedPosition) &&
    requestedPosition >= 1
  ) {
    return Math.floor(requestedPosition);
  }
  return getNextPositionForShelfId(copies, shelfId);
}

/**
 * Computes occupied base counts per official CODE 128 location (e.g. "E01-P03": 4)
 * directly from active physical copies.
 */
export function computeShelfBaseCounts(
  copies: Copy[],
  bookcases: Bookcase[]
): Record<string, number> {
  const shelfCodeById = new Map<string, string>();
  for (const bc of bookcases) {
    for (const sh of bc.shelves) {
      shelfCodeById.set(sh.id, formatLocationCode(bc.code, sh.number));
    }
  }

  const stats = new Map<string, { count: number; maxPos: number }>();
  for (const copy of copies) {
    if (copy.deletedAt || !copy.shelfId) continue;
    const loc = shelfCodeById.get(copy.shelfId);
    if (!loc) continue;
    const prev = stats.get(loc) ?? { count: 0, maxPos: 0 };
    const pos =
      typeof copy.shelfPosition === 'number' && Number.isFinite(copy.shelfPosition)
        ? Math.floor(copy.shelfPosition)
        : 0;
    stats.set(loc, {
      count: prev.count + 1,
      maxPos: Math.max(prev.maxPos, pos),
    });
  }

  const result: Record<string, number> = {};
  for (const [loc, st] of stats.entries()) {
    result[loc] = Math.max(st.count, st.maxPos);
  }
  return result;
}

/**
 * Reorders copies on a single shelf into contiguous positions 1..N.
 */
export function reorderShelfCopies(
  copies: Copy[],
  shelfId: string,
  orderedCopyIds: string[]
): Copy[] {
  const activeOnShelf = getActiveShelfCopies(copies, shelfId);
  if (activeOnShelf.length === 0) return copies;

  const byId = new Map(activeOnShelf.map((c) => [c.id, c]));
  const finalOrder: string[] = [];
  const seen = new Set<string>();

  for (const id of orderedCopyIds) {
    if (byId.has(id) && !seen.has(id)) {
      seen.add(id);
      finalOrder.push(id);
    }
  }
  for (const c of activeOnShelf) {
    if (!seen.has(c.id)) {
      seen.add(c.id);
      finalOrder.push(c.id);
    }
  }

  const positionById = new Map<string, number>();
  finalOrder.forEach((id, idx) => {
    positionById.set(id, idx + 1);
  });

  return copies.map((c) => {
    const pos = positionById.get(c.id);
    if (pos === undefined) return c;
    return c.shelfPosition === pos ? c : { ...c, shelfPosition: pos };
  });
}

/**
 * Moves a single copy on a shelf to a 1-based target position (or relative 'up'/'down')
 * and normalizes all positions on that shelf to 1..N cleanly.
 */
export function moveCopyPositionOnShelf(
  copies: Copy[],
  shelfId: string,
  copyId: string,
  target: 'up' | 'down' | number
): Copy[] {
  const activeOnShelf = getActiveShelfCopies(copies, shelfId);
  const currentIndex = activeOnShelf.findIndex((c) => c.id === copyId);
  if (currentIndex === -1) return copies;

  let nextIndex: number;
  if (target === 'up') {
    nextIndex = Math.max(0, currentIndex - 1);
  } else if (target === 'down') {
    nextIndex = Math.min(activeOnShelf.length - 1, currentIndex + 1);
  } else {
    nextIndex = Math.max(0, Math.min(activeOnShelf.length - 1, Math.floor(target) - 1));
  }

  if (nextIndex === currentIndex) {
    // Still normalize positions in case any copy had null/gapped shelfPosition
    return reorderShelfCopies(
      copies,
      shelfId,
      activeOnShelf.map((c) => c.id)
    );
  }

  const ids = activeOnShelf.map((c) => c.id);
  const [moved] = ids.splice(currentIndex, 1);
  ids.splice(nextIndex, 0, moved);
  return reorderShelfCopies(copies, shelfId, ids);
}

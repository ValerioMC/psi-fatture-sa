/** Paging of a long list: which rows a page shows and which page numbers to offer. */
export const PAGE_SIZES = [10, 25, 50, 100] as const
export const DEFAULT_PAGE_SIZE = 25

export interface PageRange {
  from: number
  to: number
}

/** An empty list still has one (empty) page. */
export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

export function clampPage(page: number, count: number): number {
  return Math.min(Math.max(1, page), count)
}

export function pageRows<T>(items: readonly T[], page: number, pageSize: number): readonly T[] {
  return items.slice((page - 1) * pageSize, page * pageSize)
}

/** The 1-based positions the page shows, for "1–25 di 305". */
export function pageRange(page: number, pageSize: number, total: number): PageRange {
  return { from: Math.min((page - 1) * pageSize + 1, total), to: Math.min(page * pageSize, total) }
}

/** The first and last page, the current one and its neighbours; `null` stands for a gap. */
export function pageNumbers(page: number, count: number): (number | null)[] {
  const shown = [...new Set([1, page - 1, page, page + 1, count])].filter((number) => number >= 1 && number <= count).sort((a, b) => a - b)
  return shown.flatMap((number, index) => (index > 0 && number - shown[index - 1] > 1 ? [null, number] : [number]))
}

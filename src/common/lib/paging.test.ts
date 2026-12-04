import { describe, expect, it } from 'vitest'
import { clampPage, pageCount, pageNumbers, pageRange, pageRows } from './paging'

describe('paging', () => {
  const items = Array.from({ length: 305 }, (_, index) => index + 1)

  it('counts pages, with one empty page for an empty list', () => {
    expect(pageCount(305, 25)).toBe(13)
    expect(pageCount(300, 25)).toBe(12)
    expect(pageCount(0, 25)).toBe(1)
  })

  it('keeps the page inside the list', () => {
    expect(clampPage(0, 13)).toBe(1)
    expect(clampPage(20, 13)).toBe(13)
  })

  it('slices the rows of a page, the last one partial', () => {
    expect(pageRows(items, 2, 25)).toEqual(items.slice(25, 50))
    expect(pageRows(items, 13, 25)).toEqual([301, 302, 303, 304, 305])
  })

  it('reports the positions shown', () => {
    expect(pageRange(1, 25, 305)).toEqual({ from: 1, to: 25 })
    expect(pageRange(13, 25, 305)).toEqual({ from: 301, to: 305 })
    expect(pageRange(1, 25, 0)).toEqual({ from: 0, to: 0 })
  })

  it('shows the ends, the current page and its neighbours, with gaps between', () => {
    expect(pageNumbers(1, 3)).toEqual([1, 2, 3])
    expect(pageNumbers(1, 13)).toEqual([1, 2, null, 13])
    expect(pageNumbers(7, 13)).toEqual([1, null, 6, 7, 8, null, 13])
    expect(pageNumbers(13, 13)).toEqual([1, null, 12, 13])
    expect(pageNumbers(1, 1)).toEqual([1])
  })
})

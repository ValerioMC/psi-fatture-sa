/** The rows of the current page. A change to what the list shows, or to the page size, goes back to page 1. */
import { computed, ref, watch } from 'vue'
import { clampPage, DEFAULT_PAGE_SIZE, pageCount as pageCountOf, pageRows } from '@/common/lib/paging'

export function usePagedRows<T>(items: () => readonly T[], resetOn: () => unknown) {
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  const requestedPage = ref(1)
  const pageCount = computed(() => pageCountOf(items().length, pageSize.value))
  const page = computed({
    get: () => clampPage(requestedPage.value, pageCount.value),
    set: (next: number) => { requestedPage.value = next },
  })
  const rows = computed(() => pageRows(items(), page.value, pageSize.value))

  watch([resetOn, pageSize], () => { requestedPage.value = 1 })

  return { page, pageSize, pageCount, rows }
}

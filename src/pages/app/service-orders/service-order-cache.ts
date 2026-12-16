import type { QueryClient } from '@tanstack/react-query'

import type { ServiceOrder } from '@/api/types'

// The order page is found by the number in its address (/service-orders/30),
// so its data is kept by number. The API calls that change it take the id
export function serviceOrderQueryKey(number: number) {
  return ['service-order', number]
}

// After a change the API answers with the whole order: the page shows it at
// once, and the lists and the history fetch again
export function updateServiceOrderCache(
  queryClient: QueryClient,
  serviceOrder: ServiceOrder,
) {
  queryClient.setQueryData(
    serviceOrderQueryKey(serviceOrder.number),
    serviceOrder,
  )
  queryClient.invalidateQueries({ queryKey: ['service-orders'] })
  queryClient.invalidateQueries({
    queryKey: ['service-order-history', serviceOrder.id],
  })
}

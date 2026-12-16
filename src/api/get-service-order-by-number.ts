import { api } from '@/lib/axios'

import type { ServiceOrder } from './types'

// The number the store sees on the order, looked up only among its own orders
export async function getServiceOrderByNumber(number: number) {
  const response = await api.get<{ serviceOrder: ServiceOrder }>(
    `/service-orders/number/${number}`,
  )

  return response.data.serviceOrder
}

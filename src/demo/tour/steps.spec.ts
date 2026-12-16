import { fetchServiceOrders } from '@/api/fetch-service-orders'
import { MUTATION_KEYS } from '@/lib/mutation-keys'

import { makeServiceOrderSummary } from '../../../test/factories'
import { DEMO_ACCOUNTS } from '../demo'
import { isOrderPage, TOURS, type TourContext, type TourStep } from './steps'

vi.mock('@/api/fetch-service-orders', () => ({ fetchServiceOrders: vi.fn() }))

// The app's own code, to check the tour against the screens it goes through
const sources = Object.entries(
  import.meta.glob<string>('/src/**/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)
  .filter(([file]) => !file.includes('.spec.'))
  .map(([, source]) => source)
  .join('\n')

const allSteps = Object.values(TOURS).flat()

const context: TourContext = {
  here: '/',
  pathname: '/',
  lastOrderPath: null,
  lastCustomerPath: null,
}

function findStep(role: keyof typeof TOURS, target: string) {
  return TOURS[role].find((step) => step.target === target)!
}

async function routeOf(step: TourStep) {
  return typeof step.route === 'function' ? step.route(context) : step.route
}

describe('Demo tours', () => {
  it('should point only at targets that are on the screens', () => {
    const targets = new Set(
      [...sources.matchAll(/data-tour="([^"]+)"/g)].map((match) => match[1]),
    )
    // The first row of an order list is marked in code
    targets.add('first-order')

    for (const step of allSteps.filter((step) => step.target)) {
      expect(targets, step.title).toContain(step.target)
    }
  })

  it('should wait only for changes the screens report', () => {
    for (const step of allSteps) {
      const { advance } = step

      if (advance?.on !== 'mutation') {
        continue
      }

      const name = Object.entries(MUTATION_KEYS).find(
        ([, key]) => key === advance.key,
      )![0]

      expect(sources, step.title).toMatch(
        new RegExp(`mutationKey: \\[.*MUTATION_KEYS\\.${name}\\b`),
      )
    }
  })

  it('should end each tour leading to the next role, through all three', () => {
    const order = DEMO_ACCOUNTS.map((account) => account.role)

    order.forEach((role, index) => {
      const steps = TOURS[role]

      expect(steps.at(-1)!.switchTo).toBe(order[(index + 1) % order.length])
      expect(steps.slice(0, -1).some((step) => step.switchTo)).toBe(false)
    })
  })

  it('should say something else whenever a step can find nothing', async () => {
    // No orders, and no order or customer page opened yet
    vi.mocked(fetchServiceOrders).mockResolvedValue({
      serviceOrders: [],
      meta: { page: 1, perPage: 10, totalCount: 0 },
    })

    for (const step of allSteps) {
      if ((await routeOf(step)) === null) {
        expect(step.fallback, step.title).toBeTruthy()
      }
    }
  })

  it('should take the owner to an open order with no technician', async () => {
    vi.mocked(fetchServiceOrders).mockResolvedValue({
      serviceOrders: [
        makeServiceOrderSummary({
          id: 'so1',
          technician: { id: 't1', name: 'Diego Ramos' },
        }),
        makeServiceOrderSummary({ id: 'so2', number: 13, technician: null }),
      ],
      meta: { page: 1, perPage: 10, totalCount: 2 },
    })

    expect(await routeOf(findStep('OWNER', 'technician-action'))).toBe(
      '/service-orders/13',
    )
    expect(fetchServiceOrders).toHaveBeenCalledWith({
      page: 1,
      status: 'OPEN',
    })
  })

  it('should find nothing when no order fits', async () => {
    vi.mocked(fetchServiceOrders).mockResolvedValue({
      serviceOrders: [],
      meta: { page: 1, perPage: 10, totalCount: 0 },
    })

    expect(await routeOf(findStep('TECHNICIAN', 'edit-action'))).toBeNull()
  })

  it('should keep the customer of a new order page', async () => {
    const step = findStep('RECEPTIONIST', 'new-order-form')

    expect(
      await (step.route as (context: TourContext) => string)({
        ...context,
        here: '/service-orders/new?customerId=c1',
        pathname: '/service-orders/new',
      }),
    ).toBe('/service-orders/new?customerId=c1')
    expect(await routeOf(step)).toBe('/service-orders/new')
  })

  it('should tell an order page from the new order page', () => {
    expect(isOrderPage('/service-orders/so1')).toBe(true)
    expect(isOrderPage('/service-orders/new')).toBe(false)
    expect(isOrderPage('/service-orders')).toBe(false)
  })
})

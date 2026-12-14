// Names for the mutations that something besides their own screen waits for:
// the demo store's tour moves on when one of them succeeds
export const MUTATION_KEYS = {
  createCustomer: 'create-customer',
  createDevice: 'create-device',
  createServiceOrder: 'create-service-order',
  editServiceOrder: 'edit-service-order',
  addServiceOrderItem: 'add-service-order-item',
  changeServiceOrderStatus: 'change-service-order-status',
  assignTechnician: 'assign-technician',
  registerCustomerNotice: 'register-customer-notice',
} as const

export type MutationKeyName = (typeof MUTATION_KEYS)[keyof typeof MUTATION_KEYS]

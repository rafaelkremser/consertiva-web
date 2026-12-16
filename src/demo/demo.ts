import type { UserRole } from '@/api/types'
import { getCurrentTenantSlug, getTenantUrl } from '@/lib/tenant'

// The public demo store, for whoever evaluates the project without signing
// up. Its data is fictitious, and the API recreates it every day at 4h
// (consertiva-api, src/infra/demo). The accounts and the password are public:
// they are on its sign-in page
export const DEMO_TENANT_SLUG = 'demo'
export const DEMO_PASSWORD = 'consertiva-demo'

export const SOURCE_CODE_URL = 'https://github.com/rafaelkremser/consertiva-web'

export type DemoRole = 'OWNER' | 'TECHNICIAN' | 'RECEPTIONIST'

export interface DemoAccount {
  role: DemoRole
  label: string
  name: string
  email: string
  description: string
}

// In the order the tour goes through them; the last one leads to the first
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'OWNER',
    label: 'Dono',
    name: 'Marina Duarte',
    email: 'dono@demo.consertiva.test',
    description:
      'Acompanha o faturamento e os indicadores da equipe, distribui o trabalho e gerencia os acessos.',
  },
  {
    role: 'TECHNICIAN',
    label: 'Técnico',
    name: 'Diego Ramos',
    email: 'tecnico@demo.consertiva.test',
    description:
      'Registra o diagnóstico, lança peças e serviços e acompanha cada conserto.',
  },
  {
    role: 'RECEPTIONIST',
    label: 'Atendente',
    name: 'Paula Nogueira',
    email: 'atendente@demo.consertiva.test',
    description:
      'Recebe o cliente e o aparelho, abre a OS e avisa o cliente quando o conserto é concluído.',
  },
]

export function isDemoStore() {
  return getCurrentTenantSlug() === DEMO_TENANT_SLUG
}

export function getDemoStoreUrl() {
  return getTenantUrl(DEMO_TENANT_SLUG, '/sign-in')
}

export function isDemoRole(role: UserRole | undefined): role is DemoRole {
  return DEMO_ACCOUNTS.some((account) => account.role === role)
}

export function getDemoAccount(role: DemoRole) {
  return DEMO_ACCOUNTS.find((account) => account.role === role)!
}

// The API refuses to change these three; whoever a visitor adds can be changed
export function isDemoAccountEmail(email: string) {
  return DEMO_ACCOUNTS.some((account) => account.email === email)
}

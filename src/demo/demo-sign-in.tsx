import { useState } from 'react'
import { toast } from 'sonner'

import { signIn } from '@/api/sign-in'
import { PageTitle } from '@/components/page-title'
import { getErrorStatus } from '@/lib/api-error'
import { startSession } from '@/lib/session'

import {
  DEMO_ACCOUNTS,
  DEMO_PASSWORD,
  DEMO_TENANT_SLUG,
  type DemoAccount,
} from './demo'

// The demo store's sign-in: one click per role, with the public accounts. The
// e-mails and the password stay in sight for whoever wants to try the API
export function DemoSignIn() {
  const [signingIn, setSigningIn] = useState<DemoAccount['role'] | null>(null)

  async function handleSignIn(account: DemoAccount) {
    setSigningIn(account.role)

    try {
      // Once the session starts, the sign-in page goes to the panel, where
      // the role's tour starts
      startSession(
        await signIn({
          tenantSlug: DEMO_TENANT_SLUG,
          email: account.email,
          password: DEMO_PASSWORD,
        }),
      )
    } catch (error) {
      toast.error(
        getErrorStatus(error) === 429
          ? 'Muitas tentativas de acesso. Aguarde um minuto e tente novamente.'
          : 'Não foi possível entrar. Tente novamente.',
      )
      setSigningIn(null)
    }
  }

  return (
    <>
      <PageTitle title="Demonstração" />
      <div className="w-full max-w-md p-8">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              Conheça a Consertiva
            </h1>
            <p className="text-sm text-muted-foreground">
              Uma assistência técnica fictícia, com ordens de serviço em todas
              as etapas. Escolha um papel para entrar: um tour guiado apresenta
              as atribuições de cada um.
            </p>
          </div>

          <ul className="space-y-3">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.role}>
                <button
                  type="button"
                  disabled={signingIn !== null}
                  onClick={() => handleSignIn(account)}
                  className="w-full rounded-lg border p-4 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold">
                      Entrar como {account.label.toLowerCase()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {signingIn === account.role
                        ? 'Entrando...'
                        : account.name}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {account.description}
                  </span>
                  <span className="mt-2 block font-mono text-xs text-muted-foreground">
                    {account.email}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <p className="text-center text-xs text-muted-foreground">
            Os dados são fictícios e recriados diariamente às 4h. A senha das
            três contas é{' '}
            <span className="font-mono text-foreground">{DEMO_PASSWORD}</span>.
          </p>
        </div>
      </div>
    </>
  )
}

import { CodeXml, Compass } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/hooks/use-current-user'

import { isDemoRole, SOURCE_CODE_URL } from './demo'
import { startTour } from './tour/tour-store'

// Above the header of the demo store, on every page
export function DemoBanner() {
  const { data: user } = useCurrentUser()
  const role = user && isDemoRole(user.role) ? user.role : null

  return (
    <div className="border-b border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6">
        <p className="min-w-60 flex-1 text-sm">
          <span className="font-semibold">Ambiente de demonstração.</span> Os
          dados são fictícios e são recriados todo dia às 4h. Não use dados
          reais.
        </p>

        <div className="flex gap-2">
          {role && (
            <Button size="sm" variant="outline" onClick={() => startTour(role)}>
              <Compass className="size-4" />
              Tour
            </Button>
          )}
          <Button size="sm" variant="ghost" asChild>
            <a href={SOURCE_CODE_URL} target="_blank" rel="noreferrer">
              <CodeXml className="size-4" />
              Ver o código
            </a>
          </Button>
        </div>
      </div>
    </div>
  )
}

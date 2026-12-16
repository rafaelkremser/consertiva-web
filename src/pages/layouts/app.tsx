import { Navigate, Outlet } from 'react-router'

import { Header } from '@/components/header'
import { isDemoStore } from '@/demo/demo'
import { DemoBanner } from '@/demo/demo-banner'
import { DemoTour } from '@/demo/tour/demo-tour'
import { useSession } from '@/hooks/use-session'

export function AppLayout() {
  const isSignedIn = useSession()

  // Also covers the session ending while the panel is open: signing out, or
  // the API refusing to renew the token
  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace />
  }

  return (
    <div className="flex min-h-screen flex-col bg-frame antialiased">
      {isDemoStore() && <DemoBanner />}

      {/* On wider screens the panel sits in a frame; a phone keeps the whole
          width for the content */}
      <div className="flex flex-1 flex-col bg-background sm:m-3 sm:rounded-2xl sm:border">
        <Header />

        <div className="flex flex-1 flex-col gap-4 p-8 pt-6">
          <Outlet />
        </div>
      </div>

      {isDemoStore() && <DemoTour />}
    </div>
  )
}

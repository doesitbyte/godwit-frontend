import { createFileRoute, Outlet } from '@tanstack/react-router'

import { requireAuth } from '@/lib/require-auth'

export const Route = createFileRoute('/history')({
  beforeLoad: () => requireAuth(),
  component: () => <Outlet />,
})

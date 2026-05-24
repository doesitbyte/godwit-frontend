import { Clock, Home, Settings } from 'lucide-react'

import { FloatingNav } from '@/components/ui/floating-navbar'

const navItems = [
  { name: 'Today', link: '/', icon: <Home className="h-4 w-4" /> },
  { name: 'History', link: '/history', icon: <Clock className="h-4 w-4" /> },
  { name: 'Settings', link: '/settings', icon: <Settings className="h-4 w-4" /> },
]

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen pt-20 pb-8">
      {children}
      <FloatingNav navItems={navItems} />
    </div>
  )
}

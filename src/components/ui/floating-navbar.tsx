import { Link } from '@tanstack/react-router'

import { cn } from '@/lib/utils'

type NavItem = {
  name: string
  link: string
  icon: React.ReactNode
}

export function FloatingNav({
  navItems,
  className,
}: {
  navItems: NavItem[]
  className?: string
}) {
  return (
    <div
      className={cn(
        'fixed top-6 inset-x-0 flex justify-center z-50 pointer-events-none',
        className,
      )}
    >
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-border bg-background/80 px-2 py-1.5 shadow-lg backdrop-blur-md">
        {navItems.map((navItem) => (
          <Link
            key={navItem.link}
            to={navItem.link}
            className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            activeProps={{ className: 'bg-accent text-accent-foreground' }}
            activeOptions={{ exact: navItem.link === '/' }}
          >
            {navItem.icon}
            <span className="hidden sm:block">{navItem.name}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}

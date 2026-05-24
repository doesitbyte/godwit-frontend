import { useAuth } from '@clerk/tanstack-react-start'
import { useInfiniteQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

import { AppLayout } from '@/components/app-nav'
import { Button } from '@/components/ui/button'
import { apiFetchPaginated } from '@/lib/api'
import type { LogEntry, Meal, MealItem } from '@/lib/types'

export const Route = createFileRoute('/history/$logId')({
  component: LogDetail,
})

function LogDetail() {
  const { logId } = Route.useParams()
  const { getToken } = useAuth()
  const navigate = useNavigate()

  const { data, isLoading } = useInfiniteQuery({
    queryKey: ['logs', 'history'],
    queryFn: async ({ pageParam }) => {
      const token = await getToken()
      return apiFetchPaginated<LogEntry[]>(
        token!,
        `/logs?page=${pageParam}&limit=20`,
      )
    },
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination
      return page < totalPages ? page + 1 : undefined
    },
    initialPageParam: 1,
    staleTime: 5 * 60 * 1000,
  })

  const log = data?.pages.flatMap((p) => p.data).find((l) => l.id === logId)

  const allItems = log?.meals.flatMap((m) => m.items) ?? []
  const total = {
    calories: allItems.reduce((s, i) => s + i.calories, 0),
    protein: allItems.reduce((s, i) => s + i.protein, 0),
    carbs: allItems.reduce((s, i) => s + i.carbs, 0),
    fat: allItems.reduce((s, i) => s + i.fat, 0),
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-6 md:px-8 pt-10 pb-36 space-y-8">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => navigate({ to: '/history' })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-xl font-semibold">{log?.date ?? '—'}</h1>
        </div>

        {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!isLoading && !log && <p className="text-sm text-muted-foreground">Entry not found.</p>}

        {log && (
          <>
            <p className="text-sm text-muted-foreground leading-relaxed">{log.rawInput}</p>

            <div className="space-y-6">
              {log.meals.map((meal) => (
                <MealSection key={meal.id} meal={meal} />
              ))}
            </div>

            <div className="rounded-xl border border-border bg-card px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                Total
              </p>
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Calories', value: total.calories, unit: '' },
                  { label: 'Protein', value: total.protein, unit: 'g' },
                  { label: 'Carbs', value: total.carbs, unit: 'g' },
                  { label: 'Fat', value: total.fat, unit: 'g' },
                ].map((m) => (
                  <div key={m.label}>
                    <p className="text-xs text-muted-foreground mb-1">{m.label}</p>
                    <p className="text-xl font-bold tabular-nums">
                      {m.value}{m.unit}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}

function MealSection({ meal }: { meal: Meal }) {
  return (
    <div className="space-y-3">
      {meal.title && (
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {meal.title}
        </p>
      )}
      <div className="rounded-xl border border-border bg-card overflow-hidden divide-y divide-border">
        {meal.items.map((item) => (
          <MealItemRow key={item.id} item={item} />
        ))}
      </div>
    </div>
  )
}

function MealItemRow({ item }: { item: MealItem }) {
  return (
    <div className="px-4 py-3 space-y-1.5">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-sm font-medium">{item.name}</span>
        <span className="text-xs text-muted-foreground shrink-0">{item.quantity}</span>
      </div>
      <div className="flex gap-4 text-xs text-muted-foreground">
        <span className="text-foreground font-medium">{item.calories} cal</span>
        <span>{item.protein}g protein</span>
        <span>{item.carbs}g carbs</span>
        <span>{item.fat}g fat</span>
      </div>
    </div>
  )
}

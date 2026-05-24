import { useAuth } from '@clerk/tanstack-react-start'
import { AnimatePresence, motion } from 'motion/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useState } from 'react'

import { AppLayout } from '@/components/app-nav'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { apiFetch } from '@/lib/api'
import { requireAuth } from '@/lib/require-auth'
import type { LogEntry, Meal, MealItem, Summary } from '@/lib/types'

export const Route = createFileRoute('/')({
  beforeLoad: () => requireAuth(),
  component: Home,
})

const todayStr = () => new Date().toISOString().split('T')[0]

function Home() {
  const { getToken } = useAuth()
  const queryClient = useQueryClient()
  const [isComposing, setIsComposing] = useState(false)
  const today = todayStr()

  const { data: summary } = useQuery({
    queryKey: ['summary', today],
    queryFn: async () => {
      const token = await getToken()
      return apiFetch<Summary>(token!, `/logs/summary?date=${today}`)
    },
  })

  const { data: logs = [] } = useQuery({
    queryKey: ['logs', 'today', today],
    queryFn: async () => {
      const token = await getToken()
      return apiFetch<LogEntry[]>(token!, `/logs?date=${today}&limit=100`)
    },
  })

  const { mutate: submitLog, isPending, error } = useMutation({
    mutationFn: async ({ text, date }: { text: string; date: string }) => {
      const token = await getToken()
      return apiFetch(token!, '/logs', {
        method: 'POST',
        body: JSON.stringify({ text, date }),
      })
    },
    onSuccess: () => {
      setIsComposing(false)
      queryClient.invalidateQueries({ queryKey: ['logs'] })
      queryClient.invalidateQueries({ queryKey: ['summary'] })
    },
  })

  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  const calories = summary?.totals.calories ?? 0
  const calorieTarget = summary?.targets.calories ?? null

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto">
        <div className="px-6 pt-10 pb-2">
          <p className="text-sm text-muted-foreground">{dateLabel}</p>
          <h1 className="text-2xl font-semibold mt-0.5">Today</h1>
        </div>

        <div className="flex justify-center py-8">
          <CalorieRing consumed={calories} target={calorieTarget} />
        </div>

        <div className="px-6 md:px-10 space-y-4">
          <MacroBar
            label="Protein"
            value={summary?.totals.protein ?? 0}
            target={summary?.targets.protein ?? null}
            fillClass="bg-chart-1"
          />
          <MacroBar
            label="Carbs"
            value={summary?.totals.carbs ?? 0}
            target={summary?.targets.carbs ?? null}
            fillClass="bg-chart-2"
          />
          <MacroBar
            label="Fat"
            value={summary?.totals.fat ?? 0}
            target={summary?.targets.fat ?? null}
            fillClass="bg-chart-3"
          />
        </div>

        {logs.length > 0 && (
          <div className="mt-10 px-6 pb-36 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Logged today
            </p>
            {logs.map((log) => (
              <FoodLogCard key={log.id} log={log} />
            ))}
          </div>
        )}

        {logs.length === 0 && (
          <div className="mt-10 px-6 pb-36 text-center">
            <p className="text-sm text-muted-foreground">Nothing logged yet. Tap + to add food.</p>
          </div>
        )}
      </div>

      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={() => setIsComposing(true)}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl"
      >
        <Plus className="h-5 w-5" />
      </motion.button>

      <AnimatePresence>
        {isComposing && (
          <ComposeSheet
            isPending={isPending}
            error={error}
            onClose={() => setIsComposing(false)}
            onSubmit={(text, date) => submitLog({ text, date })}
          />
        )}
      </AnimatePresence>
    </AppLayout>
  )
}

// ─── Calorie ring ────────────────────────────────────────────────────────────

function CalorieRing({ consumed, target }: { consumed: number; target: number | null }) {
  const size = 200
  const strokeWidth = 14
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const progress = target ? Math.min(consumed / target, 1) : 0
  const offset = circumference * (1 - progress)
  const remaining = target ? Math.max(target - consumed, 0) : null

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          style={{ stroke: 'var(--muted)' }}
          strokeLinecap="round"
        />
        {target && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            style={{ stroke: 'var(--primary)', transition: 'stroke-dashoffset 0.6s ease' }}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        )}
      </svg>
      <div className="absolute flex flex-col items-center gap-0.5">
        <span className="text-5xl font-bold tabular-nums leading-none">{consumed}</span>
        {target ? (
          <>
            <span className="text-xs text-muted-foreground mt-1">of {target} kcal</span>
            <span className="text-xs text-muted-foreground">{remaining} remaining</span>
          </>
        ) : (
          <span className="text-xs text-muted-foreground mt-1">kcal today</span>
        )}
      </div>
    </div>
  )
}

// ─── Macro bar ───────────────────────────────────────────────────────────────

function MacroBar({
  label,
  value,
  target,
  fillClass,
}: {
  label: string
  value: number
  target: number | null
  fillClass: string
}) {
  const progress = target ? Math.min(value / target, 1) : 0

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm tabular-nums">
          <span className="font-semibold">{value}g</span>
          {target && <span className="text-muted-foreground"> / {target}g</span>}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${fillClass}`}
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  )
}

// ─── Compose sheet ────────────────────────────────────────────────────────────

function ComposeSheet({
  isPending,
  error,
  onClose,
  onSubmit,
}: {
  isPending: boolean
  error: Error | null
  onClose: () => void
  onSubmit: (text: string, date: string) => void
}) {
  const [text, setText] = useState('')
  const [date, setDate] = useState(todayStr())

  return (
    <>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-40 bg-black/60"
        onClick={onClose}
      />
      <motion.div
        key="sheet"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 32, stiffness: 320 }}
        className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl bg-card px-6 pt-4 pb-10"
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-muted" />
        <Textarea
          placeholder="What did you eat? Be as specific as you like."
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          className="resize-none"
          // biome-ignore lint/a11y/noAutofocus: intentional for compose sheet UX
          autoFocus
        />
        <div className="mt-4 flex items-center justify-between gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <Button
            onClick={() => onSubmit(text, date)}
            disabled={isPending || !text.trim()}
          >
            {isPending ? 'Logging…' : 'Log'}
          </Button>
        </div>
        {error && <p className="mt-3 text-sm text-destructive">{error.message}</p>}
      </motion.div>
    </>
  )
}

// ─── Food log card ────────────────────────────────────────────────────────────

function FoodLogCard({ log }: { log: LogEntry }) {
  const allItems = log.meals.flatMap((m) => m.items)
  const total = {
    calories: allItems.reduce((s, i) => s + i.calories, 0),
    protein: allItems.reduce((s, i) => s + i.protein, 0),
    carbs: allItems.reduce((s, i) => s + i.carbs, 0),
    fat: allItems.reduce((s, i) => s + i.fat, 0),
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{log.rawInput}</p>
      {log.meals.map((meal) => (
        <MealGroup key={meal.id} meal={meal} />
      ))}
      <div className="flex justify-end border-t border-border pt-2">
        <div className="flex gap-3 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{total.calories} cal</span>
          <span>{total.protein}g P</span>
          <span>{total.carbs}g C</span>
          <span>{total.fat}g F</span>
        </div>
      </div>
    </div>
  )
}

function MealGroup({ meal }: { meal: Meal }) {
  return (
    <div className="space-y-2">
      {meal.title && (
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {meal.title}
        </p>
      )}
      <div className="space-y-2">
        {meal.items.map((item) => (
          <FoodItemRow key={item.id} item={item} />
        ))}
      </div>
    </div>
  )
}

function FoodItemRow({ item }: { item: MealItem }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <div className="min-w-0">
        <span className="text-sm font-medium">{item.name}</span>
        <span className="ml-2 text-xs text-muted-foreground">{item.quantity}</span>
      </div>
      <div className="shrink-0 flex gap-3 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{item.calories}</span>
        <span>{item.protein}P</span>
        <span>{item.carbs}C</span>
        <span>{item.fat}F</span>
      </div>
    </div>
  )
}

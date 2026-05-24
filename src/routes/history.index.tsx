import { useAuth } from '@clerk/tanstack-react-start'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'

import { AppLayout } from '@/components/app-nav'
import { Button } from '@/components/ui/button'
import { apiFetch, apiFetchPaginated } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { LogEntry, Targets } from '@/lib/types'

export const Route = createFileRoute('/history/')({
  component: History,
})

const todayStr = () => new Date().toISOString().split('T')[0]

type DayStatus = 'under' | 'over' | 'none'
type DayData = { calories: number; status: DayStatus }

function History() {
  const { getToken } = useAuth()
  const navigate = useNavigate()
  const [viewDate, setViewDate] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()

  const firstDay = `${year}-${String(month + 1).padStart(2, '0')}-01`
  const lastDay = `${year}-${String(month + 1).padStart(2, '0')}-${new Date(year, month + 1, 0).getDate().toString().padStart(2, '0')}`

  const { data: monthLogs = [] } = useQuery({
    queryKey: ['logs', 'month', year, month],
    queryFn: async () => {
      const token = await getToken()
      return apiFetch<LogEntry[]>(token!, `/logs?from=${firstDay}&to=${lastDay}&limit=100`)
    },
  })

  const { data: targets } = useQuery({
    queryKey: ['targets'],
    queryFn: async () => {
      const token = await getToken()
      return apiFetch<Targets | null>(token!, '/targets')
    },
  })

  const { data: allData, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: ['logs', 'history'],
      queryFn: async ({ pageParam }) => {
        const token = await getToken()
        return apiFetchPaginated<LogEntry[]>(token!, `/logs?page=${pageParam}&limit=20`)
      },
      getNextPageParam: (lastPage) => {
        const { page, totalPages } = lastPage.pagination
        return page < totalPages ? page + 1 : undefined
      },
      initialPageParam: 1,
    })

  const calendarData = useMemo(() => {
    const map = new Map<string, DayData>()
    const byDate = new Map<string, LogEntry[]>()
    for (const log of monthLogs) {
      if (!byDate.has(log.date)) byDate.set(log.date, [])
      byDate.get(log.date)!.push(log)
    }
    for (const [date, logs] of byDate) {
      const allItems = logs.flatMap((l) => l.meals.flatMap((m) => m.items))
      const calories = allItems.reduce((s, i) => s + i.calories, 0)
      const target = targets?.calorieTarget ?? null
      const status: DayStatus =
        target === null ? 'none' : calories > target ? 'over' : 'under'
      map.set(date, { calories, status })
    }
    return map
  }, [monthLogs, targets])

  const allLogs = allData?.pages.flatMap((p) => p.data) ?? []
  const logsByDate = useMemo(() => {
    const groups = new Map<string, LogEntry[]>()
    for (const log of allLogs) {
      if (!groups.has(log.date)) groups.set(log.date, [])
      groups.get(log.date)!.push(log)
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  }, [allLogs])

  const selectedDayLogs = selectedDate
    ? monthLogs.filter((l) => l.date === selectedDate)
    : null

  const today = todayStr()
  const isCurrentMonth =
    year === new Date().getFullYear() && month === new Date().getMonth()

  const handleDayClick = (dateStr: string) => {
    if (!calendarData.has(dateStr)) return
    setSelectedDate((prev) => (prev === dateStr ? null : dateStr))
  }

  const changeMonth = (delta: number) => {
    setViewDate(new Date(year, month + delta))
    setSelectedDate(null)
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-6 md:px-8 pt-10 pb-36 space-y-8">
        <h1 className="text-2xl font-semibold">History</h1>

        {/* Calendar */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="p-1.5 rounded-lg hover:bg-muted transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold">
              {viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              disabled={isCurrentMonth}
              className="p-1.5 rounded-lg hover:bg-muted transition-colors disabled:opacity-30 disabled:pointer-events-none"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <MonthCalendar
            year={year}
            month={month}
            today={today}
            calendarData={calendarData}
            selectedDate={selectedDate}
            onDayClick={handleDayClick}
          />
        </div>

        {/* Day detail or full list */}
        {selectedDate && selectedDayLogs ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{formatDate(selectedDate)}</h2>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Clear
              </button>
            </div>
            {selectedDayLogs.map((log) => (
              <HistoryCard
                key={log.id}
                log={log}
                onClick={() => navigate({ to: '/history/$logId', params: { logId: log.id } })}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
            {!isLoading && logsByDate.length === 0 && (
              <p className="text-sm text-muted-foreground">No entries yet.</p>
            )}
            {logsByDate.map(([date, dateLogs]) => (
              <DateGroup
                key={date}
                date={date}
                logs={dateLogs}
                onLogClick={(logId) =>
                  navigate({ to: '/history/$logId', params: { logId } })
                }
              />
            ))}
            {hasNextPage && (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {isFetchingNextPage ? 'Loading…' : 'Load more'}
              </Button>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  )
}

// ─── Month calendar ───────────────────────────────────────────────────────────

function MonthCalendar({
  year,
  month,
  today,
  calendarData,
  selectedDate,
  onDayClick,
}: {
  year: number
  month: number
  today: string
  calendarData: Map<string, DayData>
  selectedDate: string | null
  onDayClick: (dateStr: string) => void
}) {
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7 // Monday-first

  return (
    <div>
      <div className="grid grid-cols-7 mb-1">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static day labels
          <div key={i} className="flex justify-center py-1">
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {Array.from({ length: startOffset }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: empty offset cells
          <div key={`e${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const dayData = calendarData.get(dateStr)
          const hasEntries = !!dayData
          const isToday = dateStr === today
          const isSelected = dateStr === selectedDate

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onDayClick(dateStr)}
              disabled={!hasEntries}
              className="flex flex-col items-center gap-1 py-1.5 disabled:cursor-default focus-visible:outline-none"
            >
              <span
                className={cn(
                  'text-xs w-7 h-7 flex items-center justify-center rounded-full tabular-nums transition-colors',
                  isSelected && 'bg-primary text-primary-foreground font-semibold',
                  isToday && !isSelected && 'ring-1 ring-primary font-semibold',
                  !isSelected && !isToday && hasEntries && 'text-foreground',
                  !isSelected && !isToday && !hasEntries && 'text-muted-foreground/50',
                )}
              >
                {day}
              </span>
              <div
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-colors',
                  hasEntries && dayData.status === 'over' && 'bg-destructive',
                  hasEntries && dayData.status === 'under' && 'bg-chart-1',
                  hasEntries && dayData.status === 'none' && 'bg-primary',
                )}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── List components ──────────────────────────────────────────────────────────

function formatDate(dateStr: string) {
  const today = todayStr()
  const d = new Date()
  d.setDate(d.getDate() - 1)
  const yesterday = d.toISOString().split('T')[0]
  if (dateStr === today) return 'Today'
  if (dateStr === yesterday) return 'Yesterday'
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function DateGroup({
  date,
  logs,
  onLogClick,
}: {
  date: string
  logs: LogEntry[]
  onLogClick: (logId: string) => void
}) {
  const allItems = logs.flatMap((l) => l.meals.flatMap((m) => m.items))
  const totalCalories = allItems.reduce((s, i) => s + i.calories, 0)

  return (
    <div className="space-y-3">
      <div className="flex items-baseline gap-3">
        <h2 className="text-sm font-semibold">{formatDate(date)}</h2>
        <span className="text-xs text-muted-foreground">{totalCalories} kcal</span>
      </div>
      <div className="space-y-2">
        {logs.map((log) => (
          <HistoryCard key={log.id} log={log} onClick={() => onLogClick(log.id)} />
        ))}
      </div>
    </div>
  )
}

function HistoryCard({ log, onClick }: { log: LogEntry; onClick: () => void }) {
  const items = log.meals.flatMap((m) => m.items)
  const totalCalories = items.reduce((s, i) => s + i.calories, 0)
  const totalProtein = items.reduce((s, i) => s + i.protein, 0)
  const totalCarbs = items.reduce((s, i) => s + i.carbs, 0)
  const totalFat = items.reduce((s, i) => s + i.fat, 0)

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left rounded-xl bg-card border border-border px-4 py-3.5 transition-colors hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <p className="text-sm text-muted-foreground line-clamp-1 mb-2">{log.rawInput}</p>
      <div className="flex gap-3 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">{totalCalories} cal</span>
        <span>{totalProtein}g P</span>
        <span>{totalCarbs}g C</span>
        <span>{totalFat}g F</span>
      </div>
    </button>
  )
}

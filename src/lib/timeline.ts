import type { CategorySubItems, DailyRecord, TimelineEntry } from '../types'

export function taskKey(category: string, taskName: string): string {
  return JSON.stringify([category, taskName.trim()])
}

/** Keep timed metadata consistent with the aggregate task durations. */
export function normalizeTimeline(raw: unknown, subItems: CategorySubItems | undefined): TimelineEntry[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const limits = new Map<string, number>()
  for (const [category, items] of Object.entries(subItems ?? {})) {
    for (const item of items ?? []) {
      const key = taskKey(category, item.name)
      limits.set(key, (limits.get(key) ?? 0) + item.minutes)
    }
  }
  const seen = new Set<string>()
  const totals = new Map<string, number>()
  const entries: TimelineEntry[] = []
  for (const value of raw) {
    if (!value || typeof value !== 'object') continue
    const entry = value as TimelineEntry
    if (typeof entry.id !== 'string' || !entry.id || seen.has(entry.id) || typeof entry.category !== 'string' || typeof entry.taskName !== 'string' ||
      !Number.isFinite(entry.startMinute) || !Number.isFinite(entry.endMinute) || entry.startMinute < 0 || entry.endMinute > 1440 || entry.endMinute <= entry.startMinute ||
      !Number.isInteger(entry.minutes) || entry.minutes < 0) continue
    const key = taskKey(entry.category, entry.taskName)
    if (!limits.has(key)) continue
    seen.add(entry.id)
    totals.set(key, (totals.get(key) ?? 0) + entry.minutes)
    entries.push({ id: entry.id, sessionId: typeof entry.sessionId === 'string' ? entry.sessionId : undefined, category: entry.category, taskName: entry.taskName.trim(), startMinute: entry.startMinute, endMinute: entry.endMinute, minutes: entry.minutes })
  }
  const valid = entries.filter((entry) => {
    const key = taskKey(entry.category, entry.taskName)
    return (totals.get(key) ?? 0) <= (limits.get(key) ?? 0) && (limits.get(key) ?? 0) > 0
  })
  return valid.length ? valid.sort((a, b) => a.startMinute - b.startMinute || a.endMinute - b.endMinute) : undefined
}

export function unassignedTimelineTasks(record: DailyRecord | undefined) {
  if (!record) return []
  const tasks = new Map<string, { category: string; taskName: string; minutes: number }>()
  for (const [category, items] of Object.entries(record.subItems ?? {})) {
    for (const item of items ?? []) {
      const key = taskKey(category, item.name)
      const previous = tasks.get(key)
      tasks.set(key, { category, taskName: item.name, minutes: (previous?.minutes ?? 0) + item.minutes })
    }
  }
  for (const entry of record.timeline ?? []) {
    const task = tasks.get(taskKey(entry.category, entry.taskName))
    if (task) task.minutes -= entry.minutes
  }
  return [...tasks.values()].filter((task) => task.minutes > 0)
}

export function clockMinute(minute: number): string {
  const value = Math.floor(minute)
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
}

/** Clip each recorded interval to its six-hour band and pack concurrent tasks into separate lanes. */
export function buildTimelineBands(entries: readonly TimelineEntry[], visibleUntil: number) {
  const ordered = [...entries].sort((a, b) => a.startMinute - b.startMinute || a.endMinute - b.endMinute)
  return [0, 360, 720, 1080].filter((start) => start <= visibleUntil).map((start) => {
    const end = start + 360
    const visibleEnd = Math.min(end, visibleUntil)
    const laneEnds: number[] = []
    const segments = ordered.flatMap((entry) => {
      const from = Math.max(start, entry.startMinute)
      const to = Math.min(visibleEnd, entry.endMinute)
      if (to <= from) return []
      let lane = laneEnds.findIndex((laneEnd) => laneEnd <= from)
      if (lane < 0) lane = laneEnds.length
      laneEnds[lane] = to
      return [{ entry, from, to, lane }]
    })
    return { start, end, visibleEnd, segments, lanes: Math.max(1, laneEnds.length) }
  })
}

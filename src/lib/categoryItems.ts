import {
  CATEGORIES,
  type Category,
  type CategorySubItem,
  type CategorySubItems,
  type DailyRecord,
  type ReadingLogEntry,
  type TimelineEntry,
} from '../types'
import type { TimerTarget } from './timerStorage'
import { normalizeReadingLogs } from './readingLogs'
import { normalizeTimeline } from './timeline'

export function sumSubItemMinutes(items: CategorySubItem[] | undefined): number {
  if (!items?.length) return 0
  return items.reduce((sum, item) => sum + (item.minutes > 0 ? item.minutes : 0), 0)
}

/** 按最近使用日期提取某个大类的历史任务名；同名任务只保留一次。 */
export function recentTaskNames(
  records: readonly DailyRecord[],
  category: Category,
  excludeDate?: string,
  limit = 8,
): string[] {
  const result: string[] = []
  const seen = new Set<string>()
  const ordered = [...records].sort((a, b) => b.date.localeCompare(a.date))

  for (const record of ordered) {
    if (record.date === excludeDate) continue
    const names = record.subItems?.[category]?.map((item) => item.name) ?? []
    if (category === 'reading') {
      names.push(...(record.readingLogs ?? []).map((entry) => entry.bookTitle))
    }

    for (const rawName of names) {
      const name = rawName.trim()
      const key = name.toLocaleLowerCase()
      if (!name || seen.has(key)) continue
      seen.add(key)
      result.push(name)
      if (result.length >= limit) return result
    }
  }

  return result
}

export function minutesFromSubItems(subItems: CategorySubItems): Record<Category, number> {
  const minutes: Record<Category, number> = {}
  for (const [cat, items] of Object.entries(subItems)) {
    minutes[cat] = sumSubItemMinutes(items)
  }
  return minutes
}

/** 从记录中提取各类别小类（兼容旧版仅有 minutes / categoryNotes 的数据） */
export function subItemsFromRecord(record: DailyRecord): CategorySubItems {
  const result: CategorySubItems = {}

  const categories = new Set([
    ...CATEGORIES,
    ...Object.keys(record.minutes ?? {}),
    ...Object.keys(record.subItems ?? {}),
    ...Object.keys(record.categoryNotes ?? {}),
  ])

  for (const cat of categories) {
    const existing = record.subItems?.[cat]
    if (existing?.length) {
      result[cat] = existing.map((item) => ({ ...item }))
      continue
    }

    const mins = record.minutes[cat] ?? 0
    const note = record.categoryNotes?.[cat]?.trim()
    if (mins > 0 || note) {
      result[cat] = [{ name: note ?? '', minutes: mins }]
    }
  }

  return result
}

export function createEmptySubItems(): CategorySubItems {
  return {}
}

/** 保存前清理：去掉完全空行；有名称时即使分钟为 0 也保留，方便改时间 */
export function normalizeSubItemsForSave(raw: CategorySubItems): CategorySubItems | undefined {
  const result: CategorySubItems = {}

  for (const [cat, items] of Object.entries(raw)) {
    if (!items?.length) continue

    const cleaned = items
      .map((item) => ({
        name: item.name.trim(),
        minutes: item.minutes,
      }))
      .filter((item) => item.minutes > 0 || item.name.length > 0)

    if (cleaned.length > 0) {
      result[cat] = cleaned
    }
  }

  return Object.keys(result).length > 0 ? result : undefined
}

/** 从表单状态构建待保存记录；无有效内容时返回 null */
export function buildRecordFromForm(
  date: string,
  subItems: CategorySubItems,
  readingLogs: readonly ReadingLogEntry[] = [],
  timeline?: readonly TimelineEntry[],
): DailyRecord | null {
  const normalizedSubItems = normalizeSubItemsForSave(subItems)
  const normalizedReadingLogs = normalizeReadingLogs(readingLogs)
  if (!normalizedSubItems && !normalizedReadingLogs) return null

  return {
    date,
    minutes: normalizedSubItems ? minutesFromSubItems(normalizedSubItems) : {},
    subItems: normalizedSubItems,
    readingLogs: normalizedReadingLogs,
    timeline: normalizeTimeline(timeline, normalizedSubItems),
  }
}

/** 比较表单状态与已存记录是否一致 */
export function isSameFormAsRecord(
  date: string,
  subItems: CategorySubItems,
  readingLogs: readonly ReadingLogEntry[],
  existing: DailyRecord,
): boolean {
  const pending = buildRecordFromForm(date, subItems, readingLogs)
  const snapshot = buildRecordFromForm(
    existing.date,
    subItemsFromRecord(existing),
    existing.readingLogs,
  )
  if (!pending && !snapshot) return true
  if (!pending || !snapshot) return false
  return (
    JSON.stringify(pending.minutes) === JSON.stringify(snapshot.minutes) &&
    JSON.stringify(pending.subItems) === JSON.stringify(snapshot.subItems) &&
    JSON.stringify(pending.readingLogs) === JSON.stringify(snapshot.readingLogs)
  )
}

export function formatCategoryCell(record: DailyRecord, category: Category): string {
  const items = record.subItems?.[category]
  if (items?.length) {
    return items
      .filter((item) => item.minutes > 0)
      .map((item) => (item.name ? `${item.name} ${item.minutes}` : `${item.minutes}`))
      .join('、')
  }
  const mins = record.minutes[category]
  return mins > 0 ? String(mins) : '—'
}

/** 将计时分钟累加到指定分类的同名小类；无同名则新建一行 */
export function appendTaskMinutesToRecord(
  existing: DailyRecord | undefined,
  date: string,
  category: Category,
  taskName: string,
  minutes: number,
): DailyRecord | null {
  if (minutes <= 0) return null

  const name = taskName.trim()
  const subItems = existing ? subItemsFromRecord(existing) : createEmptySubItems()
  const items = [...(subItems[category] ?? [])]
  const idx = items.findIndex((item) => item.name.trim() === name)

  if (idx >= 0) {
    items[idx] = { ...items[idx], minutes: items[idx].minutes + minutes }
  } else {
    items.push({ name, minutes })
  }

  return buildRecordFromForm(
    date,
    { ...subItems, [category]: items },
    existing?.readingLogs,
    existing?.timeline,
  )
}

/** 将已完成计时写入对应任务；旧版多目标记录仍可一次迁移写入。 */
export function appendTimerTargetsToRecord(
  existing: DailyRecord | undefined,
  date: string,
  targets: readonly TimerTarget[],
  minutes: number,
): DailyRecord | null {
  if (minutes <= 0 || targets.length === 0) return null

  let next = existing
  for (const target of targets) {
    next = appendTaskMinutesToRecord(
      next,
      date,
      target.category,
      target.taskName,
      minutes,
    ) ?? next
  }
  return next ?? null
}

/** 阅读计时完成后，同时写入主页面阅读任务与逐次页码日志。 */
export function appendReadingSessionToRecord(
  existing: DailyRecord | undefined,
  date: string,
  entry: ReadingLogEntry,
): DailyRecord | null {
  const minutes = entry.minutes ?? 0
  const timed = minutes > 0
    ? appendTaskMinutesToRecord(existing, date, 'reading', entry.bookTitle, minutes)
    : existing ?? { date, minutes: {} }
  if (!timed) return null

  return appendReadingLogToRecord(timed, date, entry)
}

/** 仅写入阅读页码日志；用于跨天计时时避免重复累加阅读分钟。 */
export function appendReadingLogToRecord(
  existing: DailyRecord | undefined,
  date: string,
  entry: ReadingLogEntry,
): DailyRecord {
  return {
    ...(existing ?? { date, minutes: {} }),
    date,
    readingLogs: normalizeReadingLogs([
      ...(existing?.readingLogs ?? []),
      entry,
    ]),
  }
}

/** 修改单次书籍阅读的页码，不改变计时分钟。 */
export function updateReadingSessionPages(
  record: DailyRecord,
  sessionId: string,
  startPage: number,
  endPage: number,
): DailyRecord | null {
  if (!Number.isInteger(startPage) || startPage < 1 || !Number.isInteger(endPage) || endPage < startPage) return null
  let found = false
  const readingLogs = (record.readingLogs ?? []).map((entry) => {
    if (entry.id !== sessionId) return entry
    found = true
    return { ...entry, startPage, endPage }
  })
  if (!found) return null
  return buildRecordFromForm(record.date, subItemsFromRecord(record), readingLogs, record.timeline)
}

/** 删除符合条件的书籍阅读，并只扣除这些记录自己写入的分钟。 */
export function removeReadingSessions(
  record: DailyRecord,
  shouldRemove: (entry: ReadingLogEntry) => boolean,
): DailyRecord | null {
  const removed = (record.readingLogs ?? []).filter(shouldRemove)
  if (!removed.length) return record
  const remainingLogs = (record.readingLogs ?? []).filter((entry) => !shouldRemove(entry))
  const removedMinutes = new Map<string, number>()
  for (const entry of removed) {
    if (entry.linkedToExistingMinutes) continue
    const key = entry.bookTitle.trim().toLocaleLowerCase()
    removedMinutes.set(key, (removedMinutes.get(key) ?? 0) + (entry.minutes ?? 0))
  }

  const subItems = subItemsFromRecord(record)
  const readingItems = [...(subItems.reading ?? [])]
  for (const [key, minutes] of removedMinutes) {
    const index = readingItems.findIndex((item) => item.name.trim().toLocaleLowerCase() === key)
    if (index < 0 || minutes <= 0) continue
    const nextMinutes = Math.max(0, readingItems[index].minutes - minutes)
    if (nextMinutes === 0) readingItems.splice(index, 1)
    else readingItems[index] = { ...readingItems[index], minutes: nextMinutes }
  }

  const removedIds = new Set(removed.filter((entry) => !entry.linkedToExistingMinutes).map((entry) => entry.id))
  return buildRecordFromForm(record.date, { ...subItems, reading: readingItems }, remainingLogs, record.timeline?.filter((entry) => !entry.sessionId || !removedIds.has(entry.sessionId)))
}

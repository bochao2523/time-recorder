import dayjs from 'dayjs'
import type { CategoryDefinition, DailyRecord } from '../types'
import { countCalendarDays, DATE_FORMAT, dateRange } from './dateUtils'
import { aggregateSubItemsByCategory, getTotalMinutes } from './stats'
import { countReadingPages } from './readingLogs'
import { fallbackCategoryDefinition } from './categoryStorage'

export type ReportKind = 'week' | 'month' | 'year'
export const REPORT_KINDS: ReportKind[] = ['week', 'month', 'year']
export const REPORT_LABELS: Record<ReportKind, string> = { week: '周报', month: '月报', year: '年报' }

export interface ReportPeriod {
  id: string
  kind: ReportKind
  start: string
  end: string
}

export interface ReportSummary extends ReportPeriod {
  minutes: number
  activeDays: number
}

export function reportPeriod(kind: ReportKind, date: string): ReportPeriod {
  const day = dayjs(date)
  const start = kind === 'week' ? day.subtract((day.day() + 6) % 7, 'day').startOf('day') : day.startOf(kind)
  const end = kind === 'week' ? start.add(6, 'day') : start.endOf(kind)
  const startDate = start.format(DATE_FORMAT)
  return { id: `${kind}:${startDate}`, kind, start: startDate, end: end.format(DATE_FORMAT) }
}

export function previousReportPeriod(kind: ReportKind, date: string): ReportPeriod {
  const previousDay = dayjs(reportPeriod(kind, date).start).subtract(1, 'day').format(DATE_FORMAT)
  return reportPeriod(kind, previousDay)
}

export function reportTitle(period: ReportPeriod): string {
  const start = dayjs(period.start)
  if (period.kind === 'year') return `${start.year()} 年度报告`
  if (period.kind === 'month') return `${start.format('YYYY 年 M 月')}报告`
  return `${start.format('M月D日')} – ${dayjs(period.end).format('M月D日')} 周报`
}

export function reportDateRange(period: ReportPeriod): string {
  return `${period.start.replaceAll('-', '.')} – ${period.end.replaceAll('-', '.')}`
}

/** Only completed periods with recorded time or book reading are included. */
export function buildReportArchive(records: readonly DailyRecord[], asOf: string): ReportSummary[] {
  const summaries = new Map<string, ReportSummary>()
  for (const record of records) {
    const minutes = getTotalMinutes(record)
    if (minutes <= 0 && !(record.readingLogs ?? []).some((entry) => countReadingPages(entry) > 0)) continue
    for (const kind of REPORT_KINDS) {
      const period = reportPeriod(kind, record.date)
      if (period.end >= asOf) continue
      const existing = summaries.get(period.id)
      if (existing) {
        existing.minutes += minutes
        existing.activeDays += 1
      } else {
        summaries.set(period.id, { ...period, minutes, activeDays: 1 })
      }
    }
  }
  return [...summaries.values()].sort((a, b) => b.end.localeCompare(a.end) || REPORT_KINDS.indexOf(a.kind) - REPORT_KINDS.indexOf(b.kind))
}

export function buildPeriodReport(records: readonly DailyRecord[], definitions: readonly CategoryDefinition[], period: ReportPeriod) {
  const current = records.filter((record) => record.date >= period.start && record.date <= period.end)
  const previous = previousReportPeriod(period.kind, period.start)
  const previousRecords = records.filter((record) => record.date >= previous.start && record.date <= previous.end)
  const total = current.reduce((sum, record) => sum + getTotalMinutes(record), 0)
  const previousTotal = previousRecords.reduce((sum, record) => sum + getTotalMinutes(record), 0)
  const days = countCalendarDays(period.start, period.end)
  const activeDays = current.filter((record) => getTotalMinutes(record) > 0 || (record.readingLogs ?? []).some((entry) => countReadingPages(entry) > 0)).length
  const totals = new Map<string, number>()
  for (const record of current) {
    for (const [id, minutes] of Object.entries(record.minutes)) {
      if (minutes > 0) totals.set(id, (totals.get(id) ?? 0) + minutes)
    }
  }
  const categories = [...totals].map(([id, minutes]) => ({
    ...(definitions.find((category) => category.id === id) ?? fallbackCategoryDefinition(id)), minutes,
  })).sort((a, b) => b.minutes - a.minutes)
  const grouped = aggregateSubItemsByCategory(current, { preset: 'custom', start: period.start, end: period.end }, categories.map((category) => category.id))
  const tasks = categories.flatMap((category) => (grouped[category.id] ?? []).map((item) => ({
    ...item, category: category.label, color: category.color, id: `${category.id}:${item.name}`,
  }))).sort((a, b) => b.minutes - a.minutes).slice(0, 3)
  const dailyMinutes = new Map(current.map((record) => [record.date, getTotalMinutes(record)]))
  const dates = dateRange(period.start, period.end)
  const trend = period.kind === 'year'
    ? Array.from({ length: 12 }, (_, index) => {
      const month = dayjs(period.start).add(index, 'month')
      const prefix = month.format('YYYY-MM')
      return { label: `${index + 1}月`, title: prefix, minutes: dates.filter((date) => date.startsWith(prefix)).reduce((sum, date) => sum + (dailyMinutes.get(date) ?? 0), 0) }
    })
    : dates.map((date, index) => ({ label: period.kind === 'week' ? ['一', '二', '三', '四', '五', '六', '日'][index] : String(dayjs(date).date()), title: date, minutes: dailyMinutes.get(date) ?? 0 }))
  const bestDay = [...dailyMinutes].filter(([, minutes]) => minutes > 0).sort((a, b) => b[1] - a[1])[0]
  const readingPages = current.reduce((sum, record) => sum + (record.readingLogs ?? []).reduce((pages, entry) => pages + countReadingPages(entry), 0), 0)
  const books = new Set(current.flatMap((record) => (record.readingLogs ?? []).map((entry) => entry.bookTitle.trim().toLocaleLowerCase())).filter(Boolean)).size
  return { total, previousTotal, days, activeDays, average: Math.round(total / days), categories, tasks, trend, bestDay, readingPages, books }
}

const SEEN_REPORTS_KEY = 'time-tracker:seen-period-reports'

export function loadSeenReports(): Set<string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(SEEN_REPORTS_KEY) ?? '[]')
    return new Set(Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [])
  } catch { return new Set() }
}

export function saveSeenReports(ids: readonly string[]): void {
  try {
    const seen = loadSeenReports()
    ids.forEach((id) => seen.add(id))
    localStorage.setItem(SEEN_REPORTS_KEY, JSON.stringify([...seen]))
  } catch { /* Reports remain accessible from the archive. */ }
}

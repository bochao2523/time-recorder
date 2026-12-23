import dayjs from 'dayjs'
import type { DailyRecord, ReadingBookMeta } from '../types'
import { collectReadingSessions, type ReadingSessionData } from './readingInsights'
import { DATE_FORMAT, dateRange } from './dateUtils'

export function bookCompletionDate(sessions: readonly ReadingSessionData[], totalPages: number): string | null {
  if (!Number.isInteger(totalPages) || totalPages < 1) return null
  return sessions.reduce<string | null>((first, session) => (
    (session.endPage ?? 0) >= totalPages && (!first || session.date < first) ? session.date : first
  ), null)
}

export function buildReadingReport(records: readonly DailyRecord[], books: readonly ReadingBookMeta[], kind: 'month' | 'year', date: string, asOf: string) {
  const period = dayjs(date)
  const start = period.startOf(kind).format(DATE_FORMAT)
  const end = period.endOf(kind).format(DATE_FORMAT)
  const cutoff = end < asOf ? end : asOf
  const current = records.filter((record) => record.date >= start && record.date <= cutoff)
  const allSessions = collectReadingSessions(records)
  const sessions = allSessions.filter((session) => session.date >= start && session.date <= cutoff)
  const readingMinutesByDate = new Map(current.map((record) => [record.date, record.minutes.reading ?? 0]))
  const bookDays = new Set(sessions.filter((session) => session.minutes > 0 || session.pages > 0).map((session) => session.date))
  const activeDates = new Set([...bookDays, ...current.filter((record) => (record.minutes.reading ?? 0) > 0).map((record) => record.date)])
  const totalMinutes = current.reduce((sum, record) => sum + (record.minutes.reading ?? 0), 0)
  const bookMinutes = sessions.reduce((sum, session) => sum + session.minutes, 0)
  const pages = sessions.reduce((sum, session) => sum + session.pages, 0)
  const allByBook = new Map<string, ReadingSessionData[]>()
  for (const session of allSessions) {
    const key = session.bookTitle.toLocaleLowerCase()
    const group = allByBook.get(key) ?? []
    group.push(session)
    allByBook.set(key, group)
  }
  const finished = books.flatMap((book) => {
    const finishDate = bookCompletionDate(allByBook.get(book.title.toLocaleLowerCase()) ?? [], book.totalPages)
    return finishDate && finishDate >= start && finishDate <= cutoff ? [{ title: book.title, finishDate, totalPages: book.totalPages }] : []
  }).sort((a, b) => b.finishDate.localeCompare(a.finishDate))
  const byBook = new Map<string, { title: string; minutes: number; pages: number; sessions: number }>()
  for (const session of sessions) {
    if (session.minutes <= 0 && session.pages <= 0) continue
    const key = session.bookTitle.toLocaleLowerCase()
    const row = byBook.get(key) ?? { title: session.bookTitle, minutes: 0, pages: 0, sessions: 0 }
    row.minutes += session.minutes
    row.pages += session.pages
    row.sessions++
    byBook.set(key, row)
  }
  const dates = dateRange(start, cutoff)
  const trend = kind === 'year' ? Array.from({ length: 12 }, (_, index) => {
    const prefix = period.startOf('year').add(index, 'month').format('YYYY-MM')
    return { label: `${index + 1}月`, minutes: dates.filter((day) => day.startsWith(prefix)).reduce((sum, day) => sum + (readingMinutesByDate.get(day) ?? 0), 0) }
  }) : dates.map((day) => ({ label: String(dayjs(day).date()), minutes: readingMinutesByDate.get(day) ?? 0 }))
  return { start, end, cutoff, totalMinutes, bookMinutes, pages, readingDays: activeDates.size, sessions: sessions.length, booksRead: byBook.size, finished, byBook: [...byBook.values()].sort((a, b) => b.minutes - a.minutes || b.pages - a.pages), trend }
}

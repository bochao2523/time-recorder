import dayjs from 'dayjs'
import { bookCompletionDate } from '../../lib/readingReports'
import { formatMinutes, countCalendarDays } from '../../lib/dateUtils'
import { formatReadingSeconds, type ReadingBookInsights } from '../../lib/readingInsights'

export function BookCompletionSummary({ insights, totalPages, onViewRecords }: { insights: ReadingBookInsights; totalPages: number; onViewRecords: () => void }) {
  const finishDate = bookCompletionDate(insights.sessions, totalPages)
  if (!finishDate) return null
  const timeSpan = insights.firstDate ? countCalendarDays(insights.firstDate, finishDate) : 0
  const metrics = [
    ['累计阅读时长', formatMinutes(insights.totalMinutes)],
    ['实际阅读天数', `${insights.readingDays} 天`],
    ['阅读次数', `${insights.sessions.length} 次`],
    ['累计阅读页数', `${insights.totalPagesRead} 页`],
    ['平均每日进度', `${Math.round(insights.averageDailyPages)} 页`],
    ['平均每页用时', formatReadingSeconds(insights.secondsPerPage)],
    ['日均阅读时长', formatMinutes(Math.round(insights.averageDailyMinutes))],
    ['最长连续阅读', `${insights.longestStreak} 天`],
  ]
  return <section className="calico-surface stitched-light overflow-hidden rounded-[14px] p-4 sm:p-5" aria-labelledby="book-completion-title">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><h2 id="book-completion-title" className="text-xl font-extrabold text-terracotta">完读总结</h2><p className="mt-1 text-sm font-bold text-stone-light">{dayjs(finishDate).format('YYYY 年 M 月 D 日')} 完读</p></div>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-terracotta/35 bg-terracotta text-chrome-yellow" aria-label="已完成"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12 5 5L20 7" /></svg></span>
    </div>
    <div className="mt-4 border-y border-dashed border-terracotta/30 py-3 text-terracotta">
      <p className="text-xs font-bold text-stone-light">首次阅读至完读</p><p className="depot-display mt-1 text-3xl font-extrabold tabular-nums">{timeSpan} 天</p>
      <p className="mt-1 text-xs tabular-nums text-stone-light">{insights.firstDate ?? '未知'} 至 {finishDate}</p>
    </div>
    <dl className="grid grid-cols-2 gap-x-4 gap-y-4 py-4">{metrics.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs font-bold text-stone-light">{label}</dt><dd className="depot-display mt-1 break-words text-xl font-extrabold tabular-nums text-terracotta">{value}</dd></div>)}</dl>
    <button type="button" onClick={onViewRecords} className="min-h-12 w-full rounded-[10px] bg-terracotta text-sm font-extrabold text-calico">查看完整阅读历程 ›</button>
  </section>
}

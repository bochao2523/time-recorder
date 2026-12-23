import { useMemo } from 'react'
import { useRecords } from '../../context/RecordsContext'
import { useCategories } from '../../context/useCategories'
import { formatMinutes, formatShortDate } from '../../lib/dateUtils'
import { buildPeriodReport, REPORT_LABELS, reportDateRange, reportTitle, type ReportPeriod } from '../../lib/periodReports'
import './reports.css'

export function PeriodReportView({ period }: { period: ReportPeriod }) {
  const { records } = useRecords()
  const { categories } = useCategories()
  const report = useMemo(() => buildPeriodReport(records, categories, period), [records, categories, period])
  const max = Math.max(1, ...report.trend.map((point) => point.minutes))
  const change = report.previousTotal > 0 ? Math.round((report.total - report.previousTotal) / report.previousTotal * 100) : null
  const unit = period.kind === 'week' ? '上周' : period.kind === 'month' ? '上月' : '上年'

  return <article className="period-report">
    <section className="report-cover depot-cloth rounded-[14px] p-5 text-chrome-yellow">
      <div className="flex items-center justify-between gap-3 border-b border-chrome-yellow/30 pb-3">
        <h2 className="text-xl font-extrabold">{reportTitle(period)}</h2>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>
      </div>
      <p className="depot-display mt-3 text-sm font-bold tabular-nums text-chrome-yellow/80">{reportDateRange(period)}</p>
      <p className="mt-5 text-sm font-bold text-chrome-yellow/85">累计投入</p>
      <p className="depot-display report-total mt-1 font-extrabold tabular-nums">{formatMinutes(report.total)}</p>
      <p className="mt-3 text-sm font-bold text-chrome-yellow/90">{change == null ? `${unit}无时长记录` : change === 0 ? `与${unit}持平` : `较${unit}${change > 0 ? '增加' : '减少'} ${Math.abs(change)}%`}</p>
      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-dashed border-chrome-yellow/35 pt-4">
        <div><p className="text-xs text-chrome-yellow/80">日均投入</p><p className="depot-display mt-1 text-xl font-bold tabular-nums">{formatMinutes(report.average)}</p></div>
        <div><p className="text-xs text-chrome-yellow/80">有记录的天数</p><p className="depot-display mt-1 text-xl font-bold tabular-nums">{report.activeDays} / {report.days} 天</p></div>
      </div>
    </section>

    <section className="report-section" aria-label="投入趋势">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h3>投入趋势</h3><span className="text-xs font-bold text-stone-light">{period.kind === 'year' ? '按月' : '按日'} · 最高 {formatMinutes(Math.max(...report.trend.map((point) => point.minutes)))}</span></div>
      <div className="report-trend" style={{ gridTemplateColumns: `repeat(${report.trend.length}, minmax(0, 1fr))` }} role="img" aria-label={report.trend.map((point) => `${point.title} ${formatMinutes(point.minutes)}`).join('，')}>
        {report.trend.map((point, index) => <div className="report-trend-column" key={point.title} title={`${point.title} · ${formatMinutes(point.minutes)}`}>
          <div className="report-trend-track"><span style={{ height: point.minutes ? `${Math.max(2, point.minutes / max * 100)}%` : '2px' }} data-empty={!point.minutes} /></div>
          <span className="report-trend-label">{period.kind !== 'month' || index === 0 || (index + 1) % 5 === 0 || index === report.trend.length - 1 ? point.label : ' '}</span>
        </div>)}
      </div>
      {report.bestDay && <p className="mt-3 text-sm text-stone-light">投入最多的一天是 <strong className="text-terracotta">{formatShortDate(report.bestDay[0])} · {formatMinutes(report.bestDay[1])}</strong></p>}
    </section>

    {report.categories.length > 0 && <section className="report-section">
      <h3>时间都花在了哪里</h3>
      <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-cream-dark/45" aria-hidden>{report.categories.map((category) => <div key={category.id} style={{ width: `${category.minutes / report.total * 100}%`, backgroundColor: category.color }} />)}</div>
      <ol className="mt-2 divide-y divide-cream-dark/70">
        {report.categories.map((category) => <li key={category.id} className="flex items-center gap-2 py-2.5 text-sm">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: category.color }} aria-hidden />
          <span className="min-w-0 flex-1 break-words font-bold text-terracotta">{category.label}</span>
          <strong className="shrink-0 tabular-nums text-terracotta">{formatMinutes(category.minutes)}</strong>
          <span className="w-10 shrink-0 text-right text-xs tabular-nums text-stone-light">{Math.round(category.minutes / report.total * 100)}%</span>
        </li>)}
      </ol>
    </section>}

    {report.tasks.length > 0 && <section className="report-section">
      <h3>投入最多的任务</h3>
      <ol className="mt-2 divide-y divide-cream-dark/70">{report.tasks.map((task, index) => <li key={task.id} className="flex items-center gap-3 py-3">
        <span className="depot-display w-6 shrink-0 text-xl font-bold text-terracotta/70">{index + 1}</span>
        <div className="min-w-0 flex-1"><p className="break-words text-sm font-bold text-terracotta">{task.name === '未命名' ? task.category : task.name}</p><p className="text-xs text-stone-light">{task.category}</p></div>
        <strong className="shrink-0 text-sm tabular-nums text-terracotta">{formatMinutes(task.minutes)}</strong>
      </li>)}</ol>
    </section>}

    {(report.books > 0 || report.readingPages > 0) && <section className="report-section">
      <h3>{REPORT_LABELS[period.kind]} · 阅读</h3>
      <div className="mt-3 grid grid-cols-2 gap-3 text-terracotta"><div><p className="text-xs text-stone-light">阅读书籍</p><p className="depot-display text-3xl font-bold tabular-nums">{report.books} 本</p></div><div><p className="text-xs text-stone-light">累计阅读页数</p><p className="depot-display text-3xl font-bold tabular-nums">{report.readingPages} 页</p></div></div>
    </section>}
  </article>
}

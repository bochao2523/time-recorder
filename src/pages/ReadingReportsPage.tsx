import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { useRecords } from '../context/RecordsContext'
import { buildReadingReport } from '../lib/readingReports'
import { DATE_FORMAT, formatMinutes, today } from '../lib/dateUtils'
import '../components/reports/reports.css'

export function ReadingReportsPage() {
  const navigate = useNavigate()
  const { records, readingBooks } = useRecords()
  const [kind, setKind] = useState<'month' | 'year'>('month')
  const [date, setDate] = useState(today)
  const [limit, setLimit] = useState(10)
  const now = today()
  const report = useMemo(() => buildReadingReport(records, readingBooks, kind, date, now), [records, readingBooks, kind, date, now])
  const currentPeriod = dayjs(now).startOf(kind).format(DATE_FORMAT)
  const isCurrent = report.start === currentPeriod
  const earliest = records.filter((record) => (record.minutes.reading ?? 0) > 0 || record.readingLogs?.length).reduce((first, record) => record.date < first ? record.date : first, now)
  const earliestPeriod = dayjs(earliest).startOf(kind).format(DATE_FORMAT)
  const maximum = Math.max(1, ...report.trend.map((point) => point.minutes))
  const visibleBooks = report.byBook.slice(0, limit)
  const switchPeriod = (step: number) => { setDate(dayjs(report.start).add(step, kind).format(DATE_FORMAT)); setLimit(10) }
  const openBook = (title: string) => navigate(`/reading/book?title=${encodeURIComponent(title)}`)

  return <div className="space-y-3 period-report">
    <header className="flex min-h-11 items-center gap-2"><button type="button" onClick={() => navigate('/reading')} className="min-h-11 rounded-[10px] px-2 text-sm font-extrabold text-terracotta">‹ 书架</button><h1 className="text-xl font-extrabold text-terracotta">阅读报告</h1></header>
    <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-cream p-1.5" aria-label="阅读报告周期">{(['month', 'year'] as const).map((item) => <button type="button" key={item} aria-pressed={kind === item} onClick={() => { setKind(item); setLimit(10) }} className={`min-h-12 rounded-[10px] text-sm font-extrabold ${kind === item ? 'bg-terracotta text-calico' : 'text-terracotta'}`}>{item === 'month' ? '月度阅读' : '年度阅读'}</button>)}</div>
    <div className="calico-surface stitched-light flex min-h-14 items-center justify-between gap-2 rounded-[14px] px-2">
      <button type="button" aria-label={kind === 'month' ? '上个月' : '上一年'} disabled={report.start <= earliestPeriod} onClick={() => switchPeriod(-1)} className="min-h-11 min-w-11 text-2xl font-bold text-terracotta disabled:opacity-30">‹</button>
      <div className="min-w-0 text-center"><h2 className="text-lg font-extrabold text-terracotta">{dayjs(report.start).format(kind === 'month' ? 'YYYY 年 M 月' : 'YYYY 年')}</h2><p className="text-xs font-bold text-stone-light">{isCurrent ? '截至今天' : '完整周期'}</p></div>
      <button type="button" aria-label={kind === 'month' ? '下个月' : '下一年'} disabled={isCurrent} onClick={() => switchPeriod(1)} className="min-h-11 min-w-11 text-2xl font-bold text-terracotta disabled:opacity-30">›</button>
    </div>
    <section className="depot-cloth stitched-panel rounded-[14px] p-5 text-chrome-yellow">
      <div className="flex items-center justify-between gap-3 border-b border-chrome-yellow/30 pb-3"><h2 className="text-xl font-extrabold">{kind === 'month' ? '阅读月报' : '年度阅读报告'}</h2><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14" /></svg></div>
      <p className="mt-4 text-sm font-bold text-chrome-yellow/85">阅读总投入</p><p className="depot-display report-total mt-1 font-extrabold tabular-nums">{formatMinutes(report.totalMinutes)}</p>
      <p className="mt-2 text-xs font-bold text-chrome-yellow/85">书籍阅读记录累计 {formatMinutes(report.bookMinutes)}</p>
      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-dashed border-chrome-yellow/35 pt-4">{[['完读书籍', `${report.finished.length} 本`], ['阅读过的书', `${report.booksRead} 本`], ['累计阅读页数', `${report.pages} 页`], ['阅读天数', `${report.readingDays} 天`], ['书籍阅读次数', `${report.sessions} 次`], ['日均阅读', formatMinutes(Math.round(report.totalMinutes / Math.max(1, report.readingDays)))]].map(([label, value]) => <div key={label}><dt className="text-xs text-chrome-yellow/80">{label}</dt><dd className="depot-display mt-1 text-xl font-extrabold tabular-nums">{value}</dd></div>)}</dl>
    </section>
    <section className="calico-surface stitched-light rounded-[14px] p-4"><div className="flex items-baseline justify-between gap-2"><h2 className="text-lg font-extrabold text-terracotta">阅读时长趋势</h2><p className="text-xs text-stone-light">{kind === 'month' ? '每日' : '每月'}</p></div>
      <div className="report-trend" style={{ gridTemplateColumns: `repeat(${Math.max(1, report.trend.length)}, minmax(0, 1fr))` }} role="img" aria-label={report.trend.map((point) => `${point.label} ${formatMinutes(point.minutes)}`).join('，')}>{report.trend.map((point, index) => <div key={point.label} className="report-trend-column" title={`${point.label} · ${formatMinutes(point.minutes)}`}><div className="report-trend-track"><span data-empty={!point.minutes} style={{ height: point.minutes ? `${Math.max(2, point.minutes / maximum * 100)}%` : '2px' }} /></div><span className="report-trend-label">{kind === 'year' || index === 0 || (index + 1) % 5 === 0 || index === report.trend.length - 1 ? point.label : ' '}</span></div>)}</div>
    </section>
    <section className="calico-surface stitched-light rounded-[14px] p-4"><h2 className="text-lg font-extrabold text-terracotta">本期完读书目 <span className="ml-1 text-sm text-stone-light">{report.finished.length} 本</span></h2>
      {report.finished.length ? <ul className="mt-2 divide-y divide-cream-dark/70">{report.finished.map((book) => <li key={book.title}><button type="button" onClick={() => openBook(book.title)} className="flex min-h-16 w-full items-center gap-3 py-3 text-left"><span className="grid h-10 w-8 shrink-0 place-items-center rounded-[4px_8px_8px_4px] bg-terracotta text-chrome-yellow" aria-hidden>✓</span><span className="min-w-0 flex-1"><span className="block break-words font-extrabold text-terracotta">{book.title}</span><span className="block text-xs text-stone-light">{book.finishDate} 完读 · {book.totalPages} 页</span></span><span className="shrink-0 text-terracotta" aria-hidden>›</span></button></li>)}</ul> : <p className="py-5 text-sm text-stone-light">这个周期还没有完读书籍。</p>}
    </section>
    <section className="calico-surface stitched-light rounded-[14px] p-4"><h2 className="text-lg font-extrabold text-terracotta">书籍阅读明细</h2><p className="mt-1 text-xs text-stone-light">按本期书籍阅读记录的时长排列</p>
      {visibleBooks.length ? <ol className="mt-2 divide-y divide-cream-dark/70">{visibleBooks.map((book) => {
        const exists = readingBooks.some((item) => item.title.toLocaleLowerCase() === book.title.toLocaleLowerCase())
        return <li key={book.title.toLocaleLowerCase()}><button type="button" disabled={!exists} onClick={() => openBook(book.title)} className="flex min-h-16 w-full items-center gap-3 py-3 text-left"><span className="min-w-0 flex-1"><span className="block break-words font-extrabold text-terracotta">{book.title}</span><span className="block text-xs text-stone-light">{book.pages} 页 · {book.sessions} 次{!exists ? ' · 已移出书架' : ''}</span></span><span className="shrink-0 text-sm font-bold text-terracotta">{formatMinutes(book.minutes)} {exists ? '›' : ''}</span></button></li>
      })}</ol> : <p className="py-5 text-sm text-stone-light">这个周期还没有书籍阅读记录。</p>}
      {report.byBook.length > limit && <button type="button" onClick={() => setLimit((value) => value + 10)} className="min-h-12 w-full border-t border-cream-dark/70 text-sm font-bold text-terracotta">查看更多书籍</button>}
    </section>
  </div>
}

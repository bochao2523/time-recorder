import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { useRecords } from '../../context/RecordsContext'
import { useTimer } from '../../context/TimerContext'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock'
import { today } from '../../lib/dateUtils'
import { buildReportArchive, loadSeenReports, REPORT_KINDS, REPORT_LABELS, saveSeenReports, type ReportSummary } from '../../lib/periodReports'
import { PeriodReportView } from './PeriodReportView'

/** Check on entry and when returning from the background. Only one reminder per period. */
export function ReportReminder() {
  const { records } = useRecords()
  const { sessions, modalOpen, pendingReadingCompletion, pendingReadingLink } = useTimer()
  const navigate = useNavigate()
  const location = useLocation()
  const [date, setDate] = useState(today)
  const [seen, setSeen] = useState(loadSeenReports)
  const [openReports, setOpenReports] = useState<ReportSummary[]>([])
  const [index, setIndex] = useState(0)
  const closeRef = useRef<HTMLButtonElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const archive = useMemo(() => buildReportArchive(records, date), [records, date])
  const pending = useMemo(() => REPORT_KINDS.flatMap((kind) => {
    const report = archive.find((entry) => entry.kind === kind)
    return report && !seen.has(report.id) ? [report] : []
  }), [archive, seen])
  const blocked = sessions.length > 0 || modalOpen || Boolean(pendingReadingCompletion || pendingReadingLink)
  const current = openReports[index]

  useEffect(() => {
    const check = () => { if (document.visibilityState === 'visible') { setDate(today()); setSeen((previous) => new Set([...previous, ...loadSeenReports()])) } }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    window.addEventListener('pageshow', check)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.removeEventListener('pageshow', check)
    }
  }, [])

  useEffect(() => {
    if (blocked || openReports.length || !pending.length || location.pathname.startsWith('/dashboard/reports') || document.visibilityState !== 'visible') return
    const show = () => {
      if (document.querySelector('[aria-modal="true"]') || document.visibilityState !== 'visible') return
      if (document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) return
      const storedSeen = loadSeenReports()
      const unread = pending.filter((report) => !storedSeen.has(report.id))
      if (!unread.length) { setSeen((previous) => new Set([...previous, ...storedSeen])); return }
      saveSeenReports(unread.map((report) => report.id))
      setOpenReports(unread)
      setIndex(0)
    }
    const timeout = window.setTimeout(show, 350)
    const interval = window.setInterval(show, 2000)
    return () => { window.clearTimeout(timeout); window.clearInterval(interval) }
  }, [blocked, openReports.length, pending, location.pathname])

  const dismiss = useCallback(() => {
    const ids = openReports.map((report) => report.id)
    saveSeenReports(ids)
    setSeen((previous) => new Set([...previous, ...ids]))
    setOpenReports([])
    setIndex(0)
  }, [openReports])

  useBodyScrollLock(Boolean(current), { inertRoot: true, hideRootFromScreenReaders: true })

  useEffect(() => {
    if (!current) return
    const frame = requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }))
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') dismiss() }
    document.addEventListener('keydown', keydown)
    return () => { cancelAnimationFrame(frame); document.removeEventListener('keydown', keydown) }
  }, [current, dismiss])

  if (!current) return null

  return createPortal(<div className="fixed inset-0 z-[120] flex items-end justify-center bg-depot-deep/75 sm:items-center sm:p-4" onPointerDown={(event) => { if (event.target === event.currentTarget) dismiss() }}>
    <section className="report-sheet flex max-h-[92svh] w-full max-w-lg flex-col overflow-hidden rounded-t-[20px] shadow-xl sm:rounded-[18px]" role="dialog" aria-modal="true" aria-labelledby="new-report-title" data-scroll-lock-allow>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-terracotta/20 px-4 py-3">
        <div className="min-w-0"><h2 id="new-report-title" className="text-lg font-extrabold text-terracotta">你的新{REPORT_LABELS[current.kind]}已生成</h2><p className="text-xs font-medium text-stone-light">已收录到报告档案</p></div>
        <button ref={closeRef} type="button" onClick={dismiss} aria-label="关闭报告" className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-[10px] text-terracotta active:bg-cream-dark"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m6 6 12 12M18 6 6 18" /></svg></button>
      </header>
      {openReports.length > 1 && <nav className="flex shrink-0 gap-1 border-b border-terracotta/15 px-4 py-2" aria-label="本次新报告">{openReports.map((report, i) => <button type="button" key={report.id} aria-pressed={i === index} onClick={() => { setIndex(i); bodyRef.current?.scrollTo({ top: 0 }) }} className={`min-h-11 flex-1 rounded-[10px] px-2 text-sm font-bold ${i === index ? 'bg-terracotta text-calico' : 'text-terracotta'}`}>{REPORT_LABELS[report.kind]}</button>)}</nav>}
      <div ref={bodyRef} className="report-sheet-body min-h-0 flex-1 overflow-y-auto p-4"><PeriodReportView period={current} /></div>
      <footer className="grid shrink-0 grid-cols-2 gap-2 border-t border-terracotta/20 p-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <button type="button" onClick={dismiss} className="min-h-12 rounded-[10px] border border-terracotta/35 text-sm font-bold text-terracotta">关闭</button>
        <button type="button" onClick={() => { dismiss(); navigate('/dashboard/reports') }} className="min-h-12 rounded-[10px] bg-chrome-yellow text-sm font-extrabold text-terracotta">查看历史报告</button>
      </footer>
    </section>
  </div>, document.body)
}

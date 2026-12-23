import { memo, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCategories } from '../../context/useCategories'
import { formatDate, formatMinutes } from '../../lib/dateUtils'
import { buildTimelineBands, clockMinute, taskKey, unassignedTimelineTasks } from '../../lib/timeline'
import type { DailyRecord } from '../../types'
import './DailyTimeline.css'

export const DailyTimeline = memo(function DailyTimeline({ date, record }: { date: string; record?: DailyRecord }) {
  const navigate = useNavigate()
  const { getCategory } = useCategories()
  const [clock, setClock] = useState(() => new Date())
  useEffect(() => {
    const update = () => setClock(new Date())
    const interval = window.setInterval(update, 60_000)
    document.addEventListener('visibilitychange', update)
    window.addEventListener('focus', update)
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', update); window.removeEventListener('focus', update) }
  }, [])
  const currentDate = formatDate(clock)
  const visibleUntil = date === currentDate ? clock.getHours() * 60 + clock.getMinutes() + clock.getSeconds() / 60 : date < currentDate ? 1440 : -1
  const bands = useMemo(() => buildTimelineBands(record?.timeline ?? [], visibleUntil), [record?.timeline, visibleUntil])
  const unassigned = useMemo(() => unassignedTimelineTasks(record), [record])

  return (
    <section className="calico-surface stitched-light rounded-[14px] p-4" aria-labelledby="daily-timeline-title">
      <header className="flex items-center justify-between gap-2">
        <h2 id="daily-timeline-title" className="text-lg font-extrabold text-terracotta">每日时间轴</h2>
        <button type="button" onClick={() => navigate(`/history/timeline?date=${date}`)} className="flex min-h-11 shrink-0 items-center gap-1 rounded-[10px] px-2 text-xs font-extrabold text-terracotta active:bg-cream-dark">
          管理时段<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m9 5 7 7-7 7" /></svg>
        </button>
      </header>

      <div className="daily-timeline-bands">
        {bands.map((band) => (
          <section key={band.start} className="daily-timeline-band" aria-label={`${clockMinute(band.start)} 至 ${clockMinute(band.end)}`}>
            <div className="daily-timeline-scale depot-display" aria-hidden>{[0, 120, 240, 360].map((offset) => <span key={offset}>{clockMinute(band.start + offset)}</span>)}</div>
            <div className="daily-timeline-rail" style={{ minHeight: `${band.lanes * 24 + 4}px` }} aria-hidden>
              <div className="daily-timeline-elapsed" style={{ width: `${(band.visibleEnd - band.start) / 360 * 100}%` }} />
              {[0, 120, 240, 360].map((offset) => <span key={offset} className="daily-timeline-tick" style={{ left: `${offset / 360 * 100}%` }} />)}
              {band.segments.map(({ entry, from, to, lane }) => {
                const category = getCategory(entry.category)
                return <span key={entry.id} className="daily-timeline-block" title={`${clockMinute(from)} – ${clockMinute(to)} ${entry.taskName || category.label}`} style={{ left: `${(from - band.start) / 360 * 100}%`, width: `${(to - from) / 360 * 100}%`, top: `${lane * 24 + 4}px`, backgroundColor: category.color }} />
              })}
            </div>
            {band.segments.length > 0 ? <ol className="daily-timeline-entries">{band.segments.map(({ entry, from, to }) => {
              const category = getCategory(entry.category)
              const task = entry.taskName || category.label
              return <li key={entry.id} className="daily-timeline-entry">
                <span className="daily-timeline-dot" style={{ backgroundColor: category.color }} aria-hidden />
                <span className="depot-display daily-timeline-clock">{clockMinute(from)} – {clockMinute(to)}</span>
                <span className="min-w-0 break-words text-sm font-extrabold text-terracotta">{task}{task !== category.label && <span className="ml-1 text-xs font-medium text-stone-light">{category.label}</span>}</span>
              </li>
            })}</ol> : <p className="mt-2 text-xs text-stone-light">这段时间暂无记录</p>}
          </section>
        ))}
      </div>

      {unassigned.length > 0 && <div className="mt-2 border-t border-dashed border-terracotta/25 pt-3">
        <h3 className="text-sm font-extrabold text-terracotta">未指定时段</h3>
        <ul className="mt-1 divide-y divide-cream-dark/65">{unassigned.map((item) => {
          const category = getCategory(item.category)
          return <li key={taskKey(item.category, item.taskName)} className="flex items-center gap-2 py-2.5 text-sm"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: category.color }} aria-hidden /><span className="min-w-0 flex-1 break-words font-bold text-terracotta">{item.taskName || category.label}</span><span className="shrink-0 text-xs font-bold tabular-nums text-stone-light">{formatMinutes(item.minutes)}</span></li>
        })}</ul>
        <button type="button" onClick={() => navigate(`/history/timeline?date=${date}`)} className="mt-2 min-h-11 w-full rounded-[10px] border border-terracotta/25 text-sm font-extrabold text-terracotta active:bg-cream-dark">补充开始时间</button>
      </div>}
    </section>
  )
})

import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import dayjs from 'dayjs'
import { useRecords } from '../context/RecordsContext'
import { useCategories } from '../context/useCategories'
import { DatePicker } from '../components/common/DatePicker'
import { formatMinutes, today, DATE_FORMAT } from '../lib/dateUtils'
import { getTotalMinutes } from '../lib/stats'
import { clockMinute, taskKey, unassignedTimelineTasks } from '../lib/timeline'
import { createTimerId } from '../lib/timerStorage'
import type { TimelineEntry } from '../types'
import './TimelinePage.css'

function parseTime(value: string): number {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

export function TimelinePage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const requested = params.get('date') ?? today()
  const date = dayjs(requested).format(DATE_FORMAT) === requested && requested <= today() ? requested : today()
  const { getRecordByDate, assignTimeline, removeTimelineAssignment } = useRecords()
  const { getCategory } = useCategories()
  const record = getRecordByDate(date)
  const entries = record?.timeline ?? []
  const remaining = useMemo(() => unassignedTimelineTasks(record), [record])
  const [selectedTask, setSelectedTask] = useState('')
  const [start, setStart] = useState('09:00')
  const [duration, setDuration] = useState('')
  const [error, setError] = useState('')
  const task = remaining.find((item) => taskKey(item.category, item.taskName) === selectedTask)
  const total = record ? getTotalMinutes(record) : 0
  const assigned = entries.reduce((sum, item) => sum + item.minutes, 0)
  const startMinute = parseTime(start)
  const minutes = Number(duration)
  const endMinute = startMinute + minutes
  const overlap = task && entries.some((entry) => taskKey(entry.category, entry.taskName) === selectedTask && entry.startMinute < endMinute && entry.endMinute > startMinute)
  const valid = task && Number.isInteger(minutes) && minutes > 0 && minutes <= task.minutes && Number.isFinite(startMinute) && startMinute >= 0 && endMinute <= 1440 && !overlap
  const lanes: number[] = []
  const placed = entries.map((entry) => {
    let lane = lanes.findIndex((end) => end <= entry.startMinute)
    if (lane < 0) lane = lanes.length
    lanes[lane] = entry.endMinute
    return { entry, lane }
  })
  const switchDate = (next: string) => { if (!next || next > today()) return; setParams({ date: next }); setSelectedTask(''); setError('') }
  const openAssignment = (item: { category: string; taskName: string; minutes: number }) => {
    setSelectedTask(taskKey(item.category, item.taskName)); setDuration(String(item.minutes)); setError('')
  }
  const label = (entry: TimelineEntry) => entry.taskName || getCategory(entry.category).label

  return <div className="space-y-3">
    <header className="flex min-h-11 items-center gap-2"><button type="button" onClick={() => navigate('/history')} className="min-h-11 rounded-[10px] px-2 text-sm font-extrabold text-terracotta">‹ 记录</button><h1 className="text-xl font-extrabold text-terracotta">每日时间轴</h1></header>
    <div className="flex items-center gap-2"><button type="button" aria-label="前一天" onClick={() => switchDate(dayjs(date).subtract(1, 'day').format(DATE_FORMAT))} className="min-h-12 min-w-11 rounded-[10px] border border-terracotta/25 bg-calico text-xl font-bold text-terracotta">‹</button><DatePicker value={date} max={today()} onChange={switchDate} /><button type="button" aria-label="后一天" disabled={date === today()} onClick={() => switchDate(dayjs(date).add(1, 'day').format(DATE_FORMAT))} className="min-h-12 min-w-11 rounded-[10px] border border-terracotta/25 bg-calico text-xl font-bold text-terracotta disabled:opacity-35">›</button></div>
    <section className="depot-cloth stitched-panel rounded-[14px] p-4 text-chrome-yellow">
      <p className="text-sm font-bold">当天累计投入</p><p className="depot-display mt-1 text-4xl font-extrabold tabular-nums">{formatMinutes(total)}</p>
      <div className="mt-4 grid grid-cols-2 divide-x divide-chrome-yellow/30 border-t border-chrome-yellow/30 pt-3"><div><p className="text-xs text-chrome-yellow/80">已标注时段</p><p className="depot-display mt-1 text-xl font-bold">{formatMinutes(assigned)}</p></div><div className="pl-4"><p className="text-xs text-chrome-yellow/80">未指定时段</p><p className="depot-display mt-1 text-xl font-bold">{formatMinutes(Math.max(0, total - assigned))}</p></div></div>
    </section>
    <section className="calico-surface stitched-light rounded-[14px] p-4">
      <h2 className="text-lg font-extrabold text-terracotta">24 小时分布</h2><p className="mt-1 text-xs text-stone-light">同时进行的任务并列显示，空白表示没有时段记录。</p>
      {placed.length > 0 ? <div className="timeline-chart mt-4" role="img" aria-label={entries.map((entry) => `${clockMinute(entry.startMinute)} 至 ${clockMinute(entry.endMinute)} ${label(entry)}`).join('，')}>
        <div className="timeline-axis">{[0, 4, 8, 12, 16, 20, 24].map((hour) => <span key={hour} style={{ top: `${hour / 24 * 100}%` }}>{String(hour).padStart(2, '0')}:00</span>)}</div>
        <div className="timeline-track">{[0, 4, 8, 12, 16, 20, 24].map((hour) => <span key={hour} className="timeline-gridline" style={{ top: `${hour / 24 * 100}%` }} />)}{placed.map(({ entry, lane }) => <span key={entry.id} title={`${label(entry)} · ${clockMinute(entry.startMinute)}–${clockMinute(entry.endMinute)}`} className="timeline-block" style={{ top: `${entry.startMinute / 1440 * 100}%`, height: `${(entry.endMinute - entry.startMinute) / 1440 * 100}%`, left: `${lane / lanes.length * 100}%`, width: `${100 / lanes.length}%`, backgroundColor: getCategory(entry.category).color }} />)}</div>
      </div> : <p className="mt-4 rounded-[10px] bg-cream px-4 py-7 text-center text-sm text-stone-light">暂无已指定的时间段。可以在下方为历史任务补充时段。</p>}
    </section>
    {entries.length > 0 && <section className="calico-surface stitched-light rounded-[14px] p-4"><h2 className="text-lg font-extrabold text-terracotta">按时间排列</h2><ol className="mt-2 divide-y divide-cream-dark/70">{entries.map((entry) => <li key={entry.id} className="flex items-center gap-3 py-3"><span className="w-1 self-stretch rounded-full" style={{ backgroundColor: getCategory(entry.category).color }} /><div className="min-w-0 flex-1"><p className="text-xs font-bold tabular-nums text-stone-light">{clockMinute(entry.startMinute)} – {clockMinute(entry.endMinute)}</p><p className="break-words font-extrabold text-terracotta">{label(entry)}</p><p className="text-xs text-stone-light">{getCategory(entry.category).label} · {entry.sessionId ? '计时' : '补充时段'}</p></div><div className="shrink-0 text-right"><p className="text-sm font-extrabold text-terracotta">{formatMinutes(entry.minutes)}</p>{!entry.sessionId && <button type="button" onClick={() => removeTimelineAssignment(date, entry.id)} className="min-h-11 px-1 text-xs font-bold text-[#9d393f]">移除时段</button>}</div></li>)}</ol></section>}
    <section className="calico-surface stitched-light rounded-[14px] p-4"><h2 className="text-lg font-extrabold text-terracotta">未指定时段</h2><p className="mt-1 text-xs text-stone-light">为已有时长补充开始时间，统计总时长保持一致。</p>
      {remaining.length ? <ul className="mt-2 divide-y divide-cream-dark/70">{remaining.map((item) => <li key={taskKey(item.category, item.taskName)} className="flex items-center gap-2 py-3"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: getCategory(item.category).color }} /><div className="min-w-0 flex-1"><p className="break-words text-sm font-bold text-terracotta">{item.taskName || getCategory(item.category).label}</p><p className="text-xs text-stone-light">{formatMinutes(item.minutes)}</p></div><button type="button" onClick={() => openAssignment(item)} className="min-h-11 shrink-0 rounded-[10px] border border-terracotta/25 px-3 text-xs font-extrabold text-terracotta">指定时间</button></li>)}</ul> : <p className="py-5 text-sm text-stone-light">{total ? '当天记录已全部标注时段。' : '当天还没有时间记录。'}</p>}
      {task && <form className="mt-3 space-y-3 border-t border-dashed border-terracotta/25 pt-3" onSubmit={(event) => { event.preventDefault(); if (!valid) { setError('请检查时长和时间范围'); return }; assignTimeline(date, { id: createTimerId(), category: task.category, taskName: task.taskName, startMinute, endMinute, minutes }); setSelectedTask(''); setError('') }}>
        <h3 className="break-words font-extrabold text-terracotta">指定 {task.taskName || getCategory(task.category).label} 的时段</h3><div className="grid grid-cols-2 gap-2"><label className="text-xs font-bold text-terracotta">开始时间<input type="time" required value={start} onChange={(event) => setStart(event.target.value)} className="mt-1 min-h-12 w-full rounded-[10px] border border-terracotta/30 bg-calico px-2 text-base" /></label><label className="text-xs font-bold text-terracotta">分钟数<input type="number" min="1" max={task.minutes} required value={duration} onChange={(event) => setDuration(event.target.value)} className="mt-1 min-h-12 w-full rounded-[10px] border border-terracotta/30 bg-calico px-2 text-base" /></label></div><p className="text-sm text-stone-light">{overlap ? '与同一任务的已有时段重叠。' : valid ? `结束时间 ${clockMinute(endMinute)}` : `最多 ${task.minutes} 分钟，时段需在当天内。`}</p>{error && <p role="alert" className="text-sm text-[#9d393f]">{error}</p>}<div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setSelectedTask('')} className="min-h-12 rounded-[10px] border border-terracotta/25 font-bold text-terracotta">取消</button><button type="submit" disabled={!valid} className="min-h-12 rounded-[10px] bg-chrome-yellow font-extrabold text-terracotta disabled:opacity-35">保存时段</button></div>
      </form>}
    </section>
  </div>
}

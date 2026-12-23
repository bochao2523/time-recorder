import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useRecords } from '../context/RecordsContext'
import { PeriodReportView } from '../components/reports/PeriodReportView'
import { buildReportArchive, REPORT_KINDS, REPORT_LABELS, reportDateRange, reportTitle, saveSeenReports, type ReportKind } from '../lib/periodReports'
import { formatMinutes, today } from '../lib/dateUtils'

export function ReportsPage() {
  const { records } = useRecords()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [kind, setKind] = useState<ReportKind>('week')
  const [limit, setLimit] = useState(12)
  const date = today()
  const archive = useMemo(() => buildReportArchive(records, date), [records, date])
  const selected = archive.find((report) => report.id === params.get('id'))
  const filtered = archive.filter((report) => report.kind === kind)

  return <div className="space-y-3">
    <header className="flex min-h-11 items-center gap-3">
      <button type="button" onClick={() => selected ? setParams({}) : navigate('/dashboard')} className="flex min-h-11 shrink-0 items-center gap-1 rounded-[10px] px-2 text-sm font-extrabold text-terracotta"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m15 18-6-6 6-6" /></svg>{selected ? '报告档案' : '统计'}</button>
      <h1 className="text-lg font-extrabold text-terracotta">{selected ? '报告详情' : '报告档案'}</h1>
    </header>
    {selected ? <PeriodReportView period={selected} /> : <>
      <section className="depot-cloth stitched-panel rounded-[14px] p-4 text-chrome-yellow">
        <h2 className="text-xl font-extrabold">历史报告</h2>
        <p className="mt-2 text-sm leading-6 text-chrome-yellow/85">已结束的周、月和年会自动生成报告，补记后同步更新。</p>
        <div className="mt-4 grid grid-cols-3 divide-x divide-chrome-yellow/25 border-t border-chrome-yellow/25 pt-3">{REPORT_KINDS.map((item) => <div key={item} className="px-2 text-center"><p className="text-xs text-chrome-yellow/80">{REPORT_LABELS[item]}</p><p className="depot-display text-2xl font-extrabold tabular-nums">{archive.filter((report) => report.kind === item).length} 份</p></div>)}</div>
      </section>
      <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-cream p-1.5" aria-label="报告类型">{REPORT_KINDS.map((item) => <button key={item} type="button" aria-pressed={kind === item} onClick={() => { setKind(item); setLimit(12) }} className={`min-h-12 rounded-[9px] text-sm font-extrabold ${kind === item ? 'bg-terracotta text-calico' : 'text-terracotta'}`}>{REPORT_LABELS[item]}</button>)}</div>
      <section className="calico-surface stitched-light overflow-hidden rounded-[14px] px-4 py-2">
        {filtered.length === 0 ? <p className="py-10 text-center text-sm font-bold text-stone-light">还没有已结束且有记录的{REPORT_LABELS[kind]}</p> : <ul className="divide-y divide-cream-dark/70">{filtered.slice(0, limit).map((report) => <li key={report.id}><button type="button" onClick={() => { saveSeenReports([report.id]); setParams({ id: report.id }) }} className="flex min-h-20 w-full items-center gap-3 py-3 text-left text-terracotta">
          <div className="min-w-0 flex-1"><p className="break-words text-base font-extrabold">{reportTitle(report)}</p><p className="mt-1 text-xs tabular-nums text-stone-light">{reportDateRange(report)}</p></div>
          <div className="shrink-0 text-right"><p className="text-sm font-extrabold tabular-nums">{formatMinutes(report.minutes)}</p><p className="mt-1 text-xs text-stone-light">记录 {report.activeDays} 天</p></div>
          <svg className="shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m9 18 6-6-6-6" /></svg>
        </button></li>)}</ul>}
        {filtered.length > limit && <button type="button" onClick={() => setLimit((value) => value + 12)} className="min-h-12 w-full border-t border-cream-dark/70 text-sm font-extrabold text-terracotta">查看更多报告</button>}
      </section>
    </>}
  </div>
}

import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageCard } from '../components/layout/Layout'
import { TimeRangePicker } from '../components/common/TimeRangePicker'
import { EmptyState } from '../components/common/EmptyState'
import { ChartContainer } from '../components/charts/ChartContainer'
import { MonthlyCategoryOverview } from '../components/charts/MonthlyCategoryOverview'
import { useRecords } from '../context/RecordsContext'
import { useCategories } from '../context/useCategories'
import type { TimeRange } from '../types'
import {
  aggregateByCategory,
  aggregateSubItemsByCategory,
  buildChartSeries,
  calcLongestStreak,
  calcStreak,
  getDailyAverage,
  getRangeTotalMinutes,
} from '../lib/stats'
import { formatMinutes, today } from '../lib/dateUtils'

const LineTrendChart = lazy(() => import('../components/charts/LineTrendChart').then((module) => ({ default: module.LineTrendChart })))
const DonutChart = lazy(() => import('../components/charts/DonutChart').then((module) => ({ default: module.DonutChart })))
const SubCategoryBarChart = lazy(() => import('../components/charts/SubCategoryBarChart').then((module) => ({ default: module.SubCategoryBarChart })))

function ChartLoadingCard({ title, height }: { title: string; height: number }) {
  return (
    <ChartContainer title={title} height={height}>
      <div className="flex h-full items-center justify-center" aria-label={`${title}正在准备`}>
        <div className="flex items-center gap-2 text-sm font-bold text-stone-light">
          <span className="depot-eyelet" aria-hidden />
          图表准备中
        </div>
      </div>
    </ChartContainer>
  )
}

function DeferredChart({
  title,
  height,
  children,
}: {
  title: string
  height: number
  children: ReactNode
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host || typeof IntersectionObserver === 'undefined') {
      setReady(true)
      return
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setReady(true)
      observer.disconnect()
    }, { rootMargin: '320px 0px' })
    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={hostRef}>
      {ready ? (
        <Suspense fallback={<ChartLoadingCard title={title} height={height} />}>
          {children}
        </Suspense>
      ) : <ChartLoadingCard title={title} height={height} />}
    </div>
  )
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { records } = useRecords()
  const { categories } = useCategories()
  const [range, setRange] = useState<TimeRange>({ preset: 'today', end: today() })

  const total = useMemo(() => getRangeTotalMinutes(records, range), [records, range])
  const dailyAvg = useMemo(() => getDailyAverage(records, range), [records, range])
  const currentStreak = useMemo(() => calcStreak(records), [records])
  const longestStreak = useMemo(() => calcLongestStreak(records), [records])
  const allCategoryIds = useMemo(() => categories.map((category) => category.id), [categories])
  const byCategory = useMemo(
    () => aggregateByCategory(records, range, allCategoryIds),
    [records, range, allCategoryIds],
  )
  const displayCategories = useMemo(
    () => categories.filter((category) => category.active || (byCategory[category.id] ?? 0) > 0),
    [categories, byCategory],
  )
  const displayCategoryIds = useMemo(
    () => displayCategories.map((category) => category.id),
    [displayCategories],
  )
  const chartData = useMemo(
    () => buildChartSeries(records, range, displayCategoryIds),
    [records, range, displayCategoryIds],
  )
  const subItemsByCategory = useMemo(
    () => aggregateSubItemsByCategory(records, range, displayCategoryIds),
    [records, range, displayCategoryIds],
  )

  const hasChartData = chartData.dates.some((_, i) =>
    displayCategoryIds.some((category) => chartData.series[category][i] > 0),
  )
  const categoriesWithSubItems = displayCategories.filter(
    (category) => subItemsByCategory[category.id]?.length > 0,
  )

  return (
    <div className="space-y-3">
      <button type="button" onClick={() => navigate('/dashboard/reports')} className="report-link calico-surface stitched-light flex min-h-20 w-full items-center gap-3 rounded-[14px] p-4 text-left text-terracotta">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-terracotta text-chrome-yellow"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></svg></span>
        <span className="min-w-0 flex-1"><span className="block text-lg font-extrabold">报告档案</span><span className="mt-0.5 block text-xs font-medium text-stone-light">周报 · 月报 · 年报</span></span>
        <svg className="shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m9 18 6-6-6-6" /></svg>
      </button>
      <MonthlyCategoryOverview records={records} categories={categories} />

      <PageCard>
        <h2 className="mb-3 text-[15px] font-semibold text-stone-800">自选时间范围</h2>
        <TimeRangePicker value={range} onChange={setRange} />
      </PageCard>

      <section className="depot-cloth stitched-panel overflow-hidden rounded-[14px] p-4 text-chrome-yellow">
        <p className="depot-display text-xs font-extrabold tracking-[0.08em] text-chrome-yellow/70">总时间</p>
        <p className="depot-display mt-1 text-4xl font-extrabold tracking-tight">{formatMinutes(total)}</p>
        <div className="mt-5 grid grid-cols-3 divide-x divide-chrome-yellow/25 border-t border-chrome-yellow/25 pt-4">
          <div className="pr-2">
            <p className="text-[10px] text-chrome-yellow/65">日均</p>
            <p className="mt-1 truncate text-sm font-semibold">{formatMinutes(dailyAvg)}</p>
          </div>
          <div className="px-2 text-center">
            <p className="text-[10px] text-chrome-yellow/65">连续天数</p>
            <p className="mt-1 text-sm font-semibold">{currentStreak} 天</p>
          </div>
          <div className="pl-2 text-right">
            <p className="text-[10px] text-chrome-yellow/65">最长连续</p>
            <p className="mt-1 text-sm font-semibold">{longestStreak} 天</p>
          </div>
        </div>
      </section>

      <PageCard>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-stone-800">各类时间</h2>
        </div>
        <div className="divide-y divide-cream-dark/70">
          {displayCategories.map((category) => (
            <div key={category.id} className="flex min-h-11 items-center justify-between gap-3 py-2">
              <span className="flex min-w-0 items-center gap-2.5 text-sm font-medium text-stone-800">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
                {category.label}
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-stone-800">
                {formatMinutes(byCategory[category.id] ?? 0)}
              </span>
            </div>
          ))}
        </div>
      </PageCard>

      {!hasChartData ? (
        <PageCard>
          <EmptyState message="这里还空空的，先完成一个小任务吧" actionLabel="开始记录" onAction={() => navigate('/')} />
        </PageCard>
      ) : <>
      {range.preset !== 'today' && (
        <DeferredChart title="时间趋势" height={300}>
          <ChartContainer title="时间趋势" isEmpty={!hasChartData} height={300}>
            <LineTrendChart records={records} range={range} categories={displayCategories} />
          </ChartContainer>
        </DeferredChart>
      )}

      <DeferredChart title="时间分布" height={300}>
        <ChartContainer title="时间分布" isEmpty={!hasChartData} height={300}>
          <DonutChart records={records} range={range} categories={displayCategories} />
        </ChartContainer>
      </DeferredChart>

      {categoriesWithSubItems.length > 0 && <div>
        <h2 className="mb-3 px-1 text-[15px] font-semibold text-stone-800">任务排行</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {categoriesWithSubItems.map((category) => (
            <DeferredChart
              key={`sub-bar-${category.id}`}
              title={`${category.label} · 项目排行`}
              height={260}
            >
              <ChartContainer
                title={`${category.label} · 项目排行`}
                isEmpty={subItemsByCategory[category.id].length === 0}
                emptyMessage="还没有项目记录"
                height={260}
              >
                <SubCategoryBarChart category={category} data={subItemsByCategory[category.id]} />
              </ChartContainer>
            </DeferredChart>
          ))}
        </div>
      </div>}
      </>}
    </div>
  )
}

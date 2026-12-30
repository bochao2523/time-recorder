import { puppyTaskPose } from '../common/taskIconKind'
import { currentAppearance } from '../../theme/appearance'
import { useCategories } from '../../context/useCategories'
import { useTimer } from '../../context/TimerContext'
import { formatElapsed, getDisplayMs } from '../../lib/timerStorage'

export function CompactTimer() {
  const { sessions, now, pause, resume, stop, openModal } = useTimer()
  const { getCategory } = useCategories()
  const timer = sessions[0]
  if (!timer) return null

  const elapsed = formatElapsed(getDisplayMs(timer, now))
  const paused = timer.status === 'paused'
  const status = paused ? '已暂停' : timer.mode === 'countdown' ? '倒计时' : '计时中'
  const showCategory = currentAppearance() !== 'sketch'
  const name = timer.taskName + (sessions.length > 1 ? ` 等 ${sessions.length} 项` : '')
  const category = getCategory(timer.category).label
  const pose = paused ? 'nap' : puppyTaskPose(timer.category, category) ?? 'cafe'
  return (
    <section className="ink-timer" data-paused={paused} aria-label="当前计时">
      <span aria-hidden className="puppy-pose" data-pose={pose} />
      <button type="button" className="ink-clock" onClick={openModal} aria-label="管理独立计时器">
        <span className="block truncate">
          {status} · {showCategory ? category : name}
        </span>
        {showCategory && <strong className="truncate">{name}</strong>}
        <time data-hours={elapsed.length > 5}>{elapsed}</time>
      </button>
      <button type="button" className="ink-pause" aria-label={paused ? '继续计时' : '暂停计时'}
        onClick={() => paused ? resume(timer.id) : pause(timer.id)}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
          {paused ? <path d="M5 2L17 10L5 18Z" /> : <><rect x="4" y="3" width="4" height="14" rx="1.5" /><rect x="12" y="3" width="4" height="14" rx="1.5" /></>}
        </svg>
      </button>
      <button type="button" className="ink-stop" aria-label="结束计时" onClick={() => stop(timer.id)}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden><rect x="3" y="3" width="14" height="14" rx="2" /></svg>
      </button>
    </section>
  )
}

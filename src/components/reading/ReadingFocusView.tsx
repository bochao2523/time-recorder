import { createPortal } from 'react-dom'
import { useMemo } from 'react'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock'
import { useRecords } from '../../context/RecordsContext'
import { useTimer } from '../../context/TimerContext'
import { buildReadingBookInsights, collectReadingSessions } from '../../lib/readingInsights'
import { getDisplayMs } from '../../lib/timerStorage'
import './ReadingFocusView.css'

/** 书架阅读的专注模式：计时期间不显示底部导航，避免误触和布局抖动。 */
export function ReadingFocusView() {
  const { records, readingBooks } = useRecords()
  const { sessions, now, pendingReadingCompletion, pause, resume, stop } = useTimer()
  const timer = sessions.find((item) => item.completionKind === 'reading') ?? null
  useBodyScrollLock(Boolean(timer && !pendingReadingCompletion), {
    inertRoot: true,
    hideRootFromScreenReaders: true,
  })

  const book = timer
    ? readingBooks.find((item) => item.title.toLocaleLowerCase() === timer.taskName.toLocaleLowerCase())
    : undefined
  const bookTitle = timer?.taskName
  const insights = useMemo(() => bookTitle
    ? buildReadingBookInsights(collectReadingSessions(records), bookTitle, book?.totalPages)
    : null, [book?.totalPages, records, bookTitle])

  if (!timer || pendingReadingCompletion) return null
  const paused = timer.status === 'paused'
  const currentPage = insights?.currentPage ?? 0
  const progress = insights?.progressPercent ?? 0
  const elapsedSeconds = Math.max(0, Math.floor(getDisplayMs(timer, now) / 1000))
  const clock = [Math.floor(elapsedSeconds / 3600), Math.floor(elapsedSeconds / 60) % 60, elapsedSeconds % 60]
    .map((value) => String(value).padStart(2, '0')).join(':')

  return createPortal(
    <section
      className="reading-focus fixed inset-0 z-[130]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-focus-title"
      data-scroll-lock-allow
    >
      <div className="reading-focus-layout">
        <header className="reading-focus-header">
          <span>阅读计时</span>
          <span className="reading-focus-status" data-paused={paused} role="status">
            <span aria-hidden />{paused ? '已暂停' : '专注中'}
          </span>
        </header>

        <main className="reading-focus-main">
          <div className="reading-focus-cover">
            <div className="reading-focus-cover-frame">
              <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14" /></svg>
              <h2 id="reading-focus-title" title={timer.taskName}>{timer.taskName}</h2>
              <span className="reading-focus-cover-rule" aria-hidden />
            </div>
          </div>

          <div className="reading-focus-progress">
            <div className="reading-focus-progress-label">
              <span>{currentPage > 0 ? `已读至第 ${currentPage} 页` : '尚未记录页码'}</span>
              {book && <span>{Math.round(progress)}%</span>}
            </div>
            {book && <>
              <progress value={currentPage} max={book.totalPages} aria-label="书籍阅读进度" />
              <p>共 {book.totalPages} 页</p>
            </>}
          </div>

          <div className="reading-focus-clock" data-paused={paused}>
            <p>本次阅读</p>
            <time className="depot-display" aria-label={`已阅读 ${clock}`}>{clock}</time>
          </div>
        </main>

        <footer className="reading-focus-actions">
          <button
            type="button"
            onClick={() => paused ? resume(timer.id) : pause(timer.id)}
            className="reading-focus-pause"
          >
            {paused ? <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="m8 5 11 7-11 7V5Z" /></svg> : <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>}
            <span>{paused ? '继续阅读' : '暂停阅读'}</span>
          </button>
          <button
            type="button"
            onClick={() => stop(timer.id)}
            className="reading-focus-finish"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="5" y="5" width="14" height="14" rx="2" /></svg>
            <span>结束阅读</span>
          </button>
        </footer>
      </div>
    </section>,
    document.body,
  )
}

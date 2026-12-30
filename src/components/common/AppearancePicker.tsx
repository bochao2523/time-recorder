import { useState } from 'react'
import { appearances, currentAppearance, selectAppearance } from '../../theme/appearance'
import { PageCard } from '../layout/Layout'
import { TaskSketch } from './TaskSketch'

export function AppearancePicker() {
  const [selected, setSelected] = useState(currentAppearance)
  const [saved, setSaved] = useState(true)

  return (
    <PageCard>
      <fieldset className="min-w-0">
        <legend className="text-base font-extrabold text-depot-ink">界面外观</legend>
        <p className="mt-1 text-xs text-stone-light" role="status">
          {saved ? '点选即可切换，本机会记住你的选择。' : '本次已切换。浏览器无法保存偏好。'}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {appearances.map(({ id, name }) => (
            <label key={id} className="appearance-option">
              <input
                type="radio"
                name="appearance"
                value={id}
                className="sr-only"
                checked={selected === id}
                onChange={() => {
                  setSaved(selectAppearance(id))
                  setSelected(id)
                }}
              />
              <span className="appearance-preview" data-preview={id} aria-hidden="true">
                <span className="appearance-sample">2 小时 40 分</span>
                <span className="appearance-icons">
                  {id === 'sketch'
                    ? ['reading', 'study', 'exercise'].map(category => <TaskSketch key={category} category={category} label="" />)
                    : <><i /><i /><i /></>}
                </span>
              </span>
              <span className="appearance-name flex min-h-11 items-center justify-between gap-1 px-1 text-sm font-bold sm:px-2">
                {name}
                <span className="appearance-check" aria-hidden="true">
                  {selected === id && <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8 3 3 7-7" /></svg>}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </PageCard>
  )
}

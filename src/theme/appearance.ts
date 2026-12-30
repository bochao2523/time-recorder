export const appearances = [
  { id: 'classic', name: '经典帆布', bar: '#063f32' },
  { id: 'sketch', name: '淡彩速写', bar: '#ffffff' },
  { id: 'swiss', name: '瑞士海报', bar: '#f7f5ee' },
  { id: 'puppy', name: '小狗陪伴', bar: '#fffbf2' },
] as const

export type Appearance = typeof appearances[number]['id']
const key = 'time-tracker:appearance'

export function currentAppearance(): Appearance {
  const active = document.documentElement.dataset.appearance
  return appearances.find(({ id }) => id === active)?.id ?? 'classic'
}

function applyAppearance(id: Appearance) {
  document.documentElement.dataset.appearance = id
  const theme = appearances.find((option) => option.id === id)
  if (theme) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.bar)
}

export function initializeAppearance() {
  try {
    const saved = localStorage.getItem(key)
    applyAppearance(appearances.find(({ id }) => id === saved)?.id ?? 'classic')
  } catch {
    applyAppearance('classic')
  }
}

export function selectAppearance(id: Appearance) {
  applyAppearance(id)
  try {
    localStorage.setItem(key, id)
    return true
  } catch {
    return false
  }
}

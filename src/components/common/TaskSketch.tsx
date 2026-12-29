const drawings: Record<string, string> = {
  reading: 'M7 18Q19 12 33 19Q45 11 59 14L62 43Q47 40 35 48Q22 41 8 46ZM33 19L35 48M13 25Q21 21 27 25M14 33Q21 29 28 33M40 24Q47 19 54 21M41 32Q48 27 55 29M26 10L22 5M34 8L35 2M43 9L47 4',
  study: 'M23 16C18 2 39 -1 40 15C51 2 64 16 50 25C69 25 64 44 49 39C58 55 39 60 35 43C31 60 11 51 21 39C3 47 0 26 17 26C1 19 13 6 23 16ZM23 28C24 12 48 14 46 30C45 46 21 44 23 28ZM30 26L30 28M39 26L39 28M30 33Q34 38 39 32M58 7L58 15M54 11L62 11',
  exercise: 'M7 32Q6 19 11 14Q20 26 29 15L35 10Q40 22 55 26Q64 28 62 38L8 46ZM8 39Q39 31 62 32M31 17L26 23M37 20L33 26M42 24L39 28M48 12L55 7M52 17L63 15',
  meditation: 'M11 33Q11 14 31 14Q49 14 49 32Q45 48 30 48Q13 48 11 33ZM3 29Q1 6 30 5Q56 4 57 29M10 26Q1 24 4 39Q6 44 12 41M49 26Q60 24 57 39Q55 44 49 41M19 29Q23 34 26 29M34 29Q38 34 42 28M26 38Q31 41 35 37M59 7L64 2',
  gaming: 'M7 30Q10 12 22 15Q33 19 44 14Q57 10 61 38Q62 54 48 41L43 36Q31 38 22 36Q5 57 6 38ZM15 26H27M21 20V32M43 28L44 28M50 22L51 22M29 16Q27 6 38 7L46 6',
  music: 'M20 40L18 14L50 7L52 34M19 20L50 13M20 40C21 48 5 50 6 42C7 35 19 33 20 40ZM52 34C56 43 37 46 38 37C39 30 50 28 52 34ZM57 14L63 10M58 21L64 21',
  other: 'M13 18Q11 12 17 12H30L34 17L56 15Q60 15 58 24L54 44L12 46L6 23L56 21M26 31L27 33M41 30L41 32M30 37Q35 41 39 36M46 9L48 3M54 10L59 6',
}

export function TaskSketch({ category, label }: { category: string; label: string }) {
  const kind = Object.hasOwn(drawings, category) ? category : /[琴乐歌唱鼓笛]/.test(label) ? 'music' : 'other'
  // 每幅速写的第一条闭合路径是轮廓，其余笔画只描线。
  const path = drawings[kind]
  return (
    <svg data-sketch={kind} viewBox="0 0 68 58" width="68" height="58" fill="none" stroke="currentColor"
      strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={path.slice(0, path.indexOf('Z') + 1)} stroke="none" fill="var(--wash)" />
      {kind === 'study' && <circle cx="34" cy="29" r="11" fill="#ffda83" stroke="none" />}
      <path d={path} />
    </svg>
  )
}

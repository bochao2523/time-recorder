import { useState } from 'react'
import { countCalendarDays } from '../../lib/dateUtils'

const images = import.meta.glob<string>('../../assets/puppy-*.webp', {
  eager: true, query: '?url', import: 'default',
})

const scenes = {
  idle: ['blossom', 'beach', 'snow', 'meadow', 'cushion'],
  running: ['study', 'fetch', 'cafe'],
  paused: ['bear', 'night'],
}

const gallery = Object.values(scenes).flat()

interface PuppySceneProps {
  date: string
  state: keyof typeof scenes
}

export function PuppyScene({ date, state }: PuppySceneProps) {
  const [index, setIndex] = useState(() => {
    const choices = scenes[state]
    const day = Math.abs(countCalendarDays('2000-01-01', date) - 1)
    return gallery.indexOf(choices[day % choices.length])
  })
  const scene = gallery[index]
  return (
    <>
      <img className="puppy-scene" data-scene={scene} alt=""
        src={images[`../../assets/puppy-${scene}.webp`]} />
      <button
        type="button"
        className="puppy-scene-toggle"
        aria-label="切换小狗插画"
        onClick={() => setIndex(previous => (previous + 1) % gallery.length)}
      />
    </>
  )
}

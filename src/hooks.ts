import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'
import { Simulator } from './simulation.ts'

export const SimulationContext = createContext<Simulator | null>(null)
export function useSimulation() {
  const sim = useContext(SimulationContext)
  if (!sim) throw Error('Simulator provider missing')
  return sim
}
export function useSettings() {
  const sim = useSimulation()
  return useSyncExternalStore(sim.subscribe, sim.getSettings)
}
export function useFrame() {
  const sim = useSimulation()
  return useSyncExternalStore(sim.subscribe, sim.getFrame)
}
export function useClock(suspended: boolean) {
  const sim = useSimulation(),
    { paused } = useSettings()
  useEffect(() => {
    if (suspended || paused) return
    let raf = 0,
      prev = performance.now()
    function run(now: number) {
      if (!document.hidden) sim.tick(Math.min(0.06, (now - prev) / 1000))
      prev = now
      raf = requestAnimationFrame(run)
    }
    raf = requestAnimationFrame(run)
    return () => cancelAnimationFrame(raf)
  }, [sim, suspended, paused])
}
export function useMedia(query: string) {
  const m = matchMedia(query)
  return useSyncExternalStore(
    (fn) => {
      m.addEventListener('change', fn)
      return () => m.removeEventListener('change', fn)
    },
    () => m.matches,
  )
}

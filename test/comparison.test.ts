import assert from 'node:assert/strict'
import test from 'node:test'
import { Session } from '../src/session.ts'
import { lineVoltage, lineCurrent, nearest } from '../src/monitor.ts'

const near = (actual: number, expected: number, tolerance = 1e-7) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`)
test('The two traces start empty and advance across every workload boundary together', () => {
  const s = new Session()
  assert.equal(s.existing.monitor.history(false).length, 1)
  near(s.existing.monitor.read().watts, 2600)
  near(s.optimized.monitor.read().watts, 0)
  s.tick(3)
  assert.equal(s.load, 'Yam')
  s.tick(7.25)
  assert.equal(s.load, 'Dense yam')
  for (const m of [s.existing, s.optimized]) {
    near(m.monitor.read().t, 10.25)
    assert.equal(m.monitor.read().load, s.load)
    near(m.getFrame().phase, s.existing.getFrame().phase)
  }
  near(s.optimized.monitor.read().watts, 800)
  s.tick(9.75)
  assert.equal(s.jammed, true)
  near(s.existing.monitor.read().watts, 2600)
  near(s.optimized.monitor.read().watts, 0)
  s.tick(0.5)
  near(s.existing.monitor.read().watts, 0)
  s.tick(100)
  assert.deepEqual(
    s.events.map((e) => e.t),
    [0, 3, 9, 15, 20],
  )
  assert.equal(s.done, true)
  assert.equal(s.time, 23)
  near(s.optimized.monitor.at(12).watts, 800)
  assert.ok(s.existing.monitor.at(12).watts > 1500)
  near(s.existing.monitor.at(20).watts, 2600)
  near(s.existing.monitor.at(21).watts, 0)
  s.jam()
  assert.equal(s.running, false)
  s.toggleRun()
  s.pause()
  s.tick(0.5)
  near(s.optimized.monitor.read().watts, 200)
  assert.ok(s.existing.monitor.read().watts > 1000)
})
test('Current traces reproduce RMS current and real power at all three operating profiles', () => {
  const s = new Session()
  s.tick(6)
  for (const speed of [1, 2] as const) {
    s.setSpeed(speed)
    s.tick(0.5)
    for (const m of [s.existing, s.optimized]) {
      const r = m.monitor.read()
      assert.ok(r.watts > 0)
      let square = 0,
        watts = 0
      for (let k = 0; k < 720; k++) {
        const i = lineCurrent(r, k / 2)
        square += (i * i) / 720
        watts += (i * lineVoltage(k / 2, r.ac)) / 720
      }
      near(Math.sqrt(square), r.amps)
      near(watts, r.watts)
    }
  }
})
test('Pause, step, manual overrides, budget and reset operate on the pair', () => {
  const s = new Session(true)
  s.tick(12)
  near(s.time, 0)
  s.step()
  near(s.time, 0.1)
  s.setMode('Eco')
  s.setLoad('Meat')
  s.pause()
  s.tick(11)
  assert.equal(s.auto, false)
  assert.equal(s.load, 'Meat')
  near(s.optimized.monitor.read().watts, 400)
  s.toggleRun()
  for (const m of [s.existing, s.optimized]) {
    const r = m.monitor.read()
    near(r.watts, 0)
    s.tick(0.5)
    near(m.monitor.read().wh, r.wh)
  }
  s.restart(true)
  assert.equal(s.load, 'Empty')
  assert.equal(s.mode, 'Eco')
  for (const m of [s.existing, s.optimized]) near(m.monitor.read().wh, 0)
})
test('Energy at equal simulated times is independent of playback rate', () => {
  const normal = new Session(),
    fast = new Session()
  fast.setRate(2)
  for (let i = 0; i < 900; i++) normal.tick(1 / 60)
  for (let i = 0; i < 450; i++) fast.tick(1 / 60)
  for (const name of ['existing', 'optimized'] as const) {
    const a = normal[name].monitor.read(),
      b = fast[name].monitor.read()
    near(a.t, 15)
    near(a.t, b.t)
    near(a.wh, b.wh, 0.001)
    assert.ok(a.wh > 1)
  }
})
test('A long manual test preserves the Wh integral and compacts chart samples', () => {
  const s = new Session()
  s.setLoad('Yam')
  s.tick(650)
  const m = s.optimized.monitor
  near(m.read().wh, (800 * (650 - 1)) / 3600)
  assert.ok(m.history(false).length <= 1350)
  assert.ok(m.history(true).length < 3000)
  near(nearest(m.history(true), 0).wh, 0)
  near(nearest(m.history(true), 240).wh, (800 * 239) / 3600, 0.1)
})

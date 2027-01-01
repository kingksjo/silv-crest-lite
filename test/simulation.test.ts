import test from 'node:test'
import assert from 'node:assert/strict'
import { Simulator, span, voltage, rmsVoltage } from '../src/simulation.ts'

test('The low branch passes the positive half-cycle and blocks the negative one', () => {
  const sim = new Simulator()
  sim.inspectPhase(90)
  assert.equal(voltage(sim.getFrame().motor), '+311 V')
  assert.equal(sim.circuit.nets.diode, 'drive')
  sim.inspectPhase(270)
  assert.equal(voltage(sim.getFrame().input), '-311 V')
  assert.equal(sim.getFrame().motor, 0)
  assert.equal(sim.getFrame().direction, 'D1 blocking')
})
test('High bypasses the diode and off leaves the supply connected', () => {
  const sim = new Simulator()
  sim.speed(2)
  assert.equal(sim.circuit.contacts.S1, false)
  assert.equal(sim.circuit.nets.hi, 'drive')
  for (const deg of [90, 270]) {
    sim.inspectPhase(deg)
    assert.equal(sim.getFrame().motor, sim.getFrame().input)
  }
  sim.speed(0)
  assert.equal(sim.getFrame().motor, 0)
  assert.equal(sim.circuit.nets.line, 'hot')
})
for (const fault of ['S0', 'TH1', 'F1'] as const) {
  test(fault + ' interrupts both branches and clearing it releases the switches', () => {
    const sim = new Simulator()
    for (const speed of [1, 2] as const) {
      sim.speed(speed)
      sim.fault(fault)
      assert.equal(sim.circuit.contacts[fault], false)
      assert.equal(sim.getFrame().motor, 0)
      assert.equal(sim.circuit.fused, fault !== 'F1')
      assert.equal(sim.circuit.guard, fault === 'TH1')
      sim.fault('')
      assert.equal(sim.settings.speed, 0)
      assert.equal(sim.circuit.active, false)
    }
  })
}
test('A supply interruption stops drive, blades coast, and power restoration leaves the machine off', () => {
  const sim = new Simulator()
  sim.tick(1)
  const previous = sim.getFrame().velocity
  sim.power()
  sim.speed(2)
  assert.equal(sim.settings.speed, 0)
  assert.equal(sim.getFrame().input, 0)
  sim.tick(0.04)
  assert.ok(sim.getFrame().velocity > 0 && sim.getFrame().velocity < previous)
  sim.tick(3)
  assert.equal(sim.getFrame().velocity, 0)
  sim.power()
  assert.equal(sim.circuit.summary, 'Motor off')
})
test('A phase probe holds the clock, and a step advances from that phase', () => {
  const sim = new Simulator()
  sim.tick(1)
  sim.inspectPhase(270)
  const before = sim.getFrame()
  sim.tick(2)
  assert.equal(sim.getFrame(), before)
  sim.step()
  assert.equal(sim.getFrame().phase, 300)
  assert.equal(sim.getFrame().probe, null)
  assert.equal(sim.settings.paused, true)
  sim.pause()
  sim.tick(0.4)
  assert.equal(sim.getFrame().phase, 30)
})
test('Playback rate changes time scale independently of the motor setting', () => {
  const sim = new Simulator()
  for (const rate of [0.5, 1, 2] as const) {
    sim.reset()
    sim.rate(rate)
    sim.tick(0.8 / rate)
    assert.equal(sim.getFrame().phase, 228)
    assert.equal(sim.settings.speed, 1)
    assert.equal(sim.getFrame().motor, 0)
  }
})
test('A running trace preserves previous switch events until they scroll away', () => {
  const sim = new Simulator()
  sim.tick(0.5)
  sim.speed(2)
  sim.tick(0.2)
  sim.speed(0)
  assert.deepEqual(
    sim.getFrame().history.map((v) => v.output),
    [1, 2, 0],
  )
  sim.tick(span / 225 + 0.1)
  assert.deepEqual(
    sim.getFrame().history.map((v) => v.output),
    [0],
  )
})
test('Reset restores the initial state and respects reduced motion', () => {
  const sim = new Simulator(true)
  const start = sim.getFrame()
  sim.rate(2)
  sim.speed(2)
  sim.pause()
  sim.tick(0.5)
  sim.fault('F1')
  sim.reset()
  assert.deepEqual(sim.getFrame(), start)
  assert.deepEqual(sim.settings, { paused: true, rate: 1, ac: true, speed: 1, fault: '' })
})
test('Steady-state voltage is the RMS of a complete cycle for each setting', () => {
  const sim = new Simulator()
  for (const speed of [0, 1, 2] as const) {
    sim.speed(speed)
    const sum = Array.from(
      { length: 360 },
      (_, phase) => (220 * Math.SQRT2 * sim.circuit.voltage(phase)) ** 2,
    ).reduce((a, b) => a + b)
    assert.equal(rmsVoltage(speed), +Math.sqrt(sum / 360).toFixed(1) + ' V')
  }
})

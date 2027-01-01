import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch, capacity } from '../src/studio/food.ts'
import { appliance, pose } from '../src/studio/model.ts'
import { Rotor } from '../src/mechanics.ts'
import { Session } from '../src/session.ts'

test('two cutting planes divide slices while preserving proxy volume and confinement', () => {
  const b = new Batch()
  b.update('Dense yam', 0, 0, 0)
  const volume = () => b.pieces.reduce((sum, p) => sum + p.r ** 3, 0)
  const start = volume()
  for (let i = 1; i <= 240; i++) {
    b.update('Dense yam', i * 0.055, 1 / 60, 1)
    assert.ok(b.pieces.length <= capacity)
    for (const { p, r } of b.pieces) {
      const d = Math.hypot(p.x, p.z)
      assert.ok(d >= 26 + r - 1e-6 && d <= 105 + 0.134 * (p.y - 33) - r + 1e-6)
      assert.ok(p.y > 29 && p.y < 177)
    }
  }
  assert.ok(b.pieces.length > 24)
  assert.ok(b.pieces.some(({ p }) => Math.hypot(p.x, p.z) < 70))
  assert.ok(b.pieces.some(({ p }) => p.y > 53))
  assert.ok(Math.abs(volume() - start) < 1e-6)
  const hold = JSON.stringify(b.pieces)
  b.update('Dense yam', 240 * 0.055, 0, 1)
  assert.equal(JSON.stringify(b.pieces), hold)
  b.update('Empty', 0, 0, 0)
  assert.equal(b.pieces.length, 0)
})
test('stationary blades cannot split pieces, even in a loaded bowl', () => {
  const b = new Batch()
  for (let i = 0; i < 100; i++) b.update('Yam', 0.55, 0.1, 0)
  assert.equal(b.pieces.length, 18)
})
test('visual simulation leaves both drives and power integrals unchanged', () => {
  const a = new Session(),
    b = new Session(),
    food = [new Batch(), new Batch()]
  for (let i = 0; i < 230; i++) {
    a.tick(0.1)
    b.tick(0.1)
    for (const [j, sim] of [a.existing, a.optimized].entries()) {
      const f = sim.getFrame()
      food[j].update(a.load, (f.bladeAngle * Math.PI) / 180, 0.1, f.velocity)
      assert.deepEqual(sim.motor.rotor, (j ? b.optimized : b.existing).motor.rotor)
      if (a.jammed) assert.equal(f.velocity, 0)
    }
  }
  assert.ok(a.done)
  assert.ok(a.existing.motor.rotor.temperatureRise > a.optimized.motor.rotor.temperatureRise)
  a.restart(true)
  assert.equal(a.existing.motor.rotor.temperatureRise, 0)
})
test('lumped drive heat rises under stall and cools when disconnected', () => {
  const r = new Rotor()
  r.step(0.25, 'Yam', 2, false, true, Infinity)
  const warm = r.temperatureRise
  assert.ok(warm > 0 && warm < r.heat / 400)
  r.step(60, 'Yam', 0, false, true, Infinity)
  assert.ok(Math.abs(r.temperatureRise - warm * Math.exp((-60 * 1.5) / 400)) < 1e-10)
})
test('assembly coupling and inspection poses', () => {
  for (const opt of [false, true]) {
    const a = appliance(opt)
    pose(a, 'Cutaway', 0.73)
    assert.equal(a.rotor.rotation.y, opt ? 4 * 0.73 : 0.73)
    assert.equal(a.socket.rotation.y, a.blades.rotation.y)
    assert.equal(a.planets.length, opt ? 3 : 0)
    for (const planet of a.planets) assert.equal(planet.rotation.y, -3 * 0.73 + Math.PI / 12)
    pose(a, 'Exterior', 0, true)
    assert.equal(a.lid.position.y, 80)
    assert.ok(!a.rotor.visible && a.front.visible)
    pose(a, 'Exploded', 0)
    assert.ok(a.rotor.position.y > a.socket.position.y && a.blades.position.y > 0)
    pose(a, 'Blades', 0)
    assert.ok(!a.lid.visible && !a.rotor.visible && a.bowl.visible && a.blades.visible)
  }
})

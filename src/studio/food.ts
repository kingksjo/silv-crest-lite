import { Vector3 } from 'three'
import type { Load } from '../mechanics.ts'

const pi = Math.PI
export const capacity = 24 * 4
type Piece = {
  p: Vector3
  v: Vector3
  r: number
  depth: number
  wait: number
  spin: number
  seed: number
}

// Deliberately one-way coupling. These pieces follow the slowed shaft angle.
// Their movement and count never feed back into the load or energy calculation.
export class Batch {
  load: Load = 'Empty'
  pieces: Piece[] = []
  private angle = 0
  private delta = new Vector3()

  private fill(load: Load) {
    this.load = load
    this.pieces = []
    const count = load === 'Empty' ? 0 : load === 'Vegetables' ? 12 : load === 'Dense yam' ? 24 : 18
    for (let i = 0; i < count; i++) {
      const inner = i % 12 < 5,
        r = inner ? 48 : 84
      const a = ((i % 12) * 2 * pi) / (inner ? 5 : 7) + Math.floor(i / 12) * 0.43
      this.pieces.push({
        p: new Vector3(Math.cos(a) * r, 44 + Math.floor(i / 12) * 33, Math.sin(a) * r),
        v: new Vector3(),
        r: load === 'Vegetables' ? 12 : 15,
        depth: 0,
        wait: 0,
        spin: a,
        seed: i,
      })
    }
  }
  update(load: Load, angle: number, dt: number, speed: number) {
    if (load !== this.load) {
      this.fill(load)
      this.angle = angle
    }
    const sweep = Math.atan2(Math.sin(angle - this.angle), Math.cos(angle - this.angle))
    const n = Math.ceil(Math.min(0.4, dt) * 60)
    if (this.pieces.length)
      for (let i = 1; i <= n; i++) {
        this.advance(Math.min(0.4, dt) / n, this.angle + (sweep * i) / n, speed)
      }
    this.angle = angle
  }
  private advance(h: number, angle: number, speed: number) {
    const n = this.pieces.length
    for (let i = 0; i < n; i++) {
      const piece = this.pieces[i],
        { p, v } = piece
      piece.wait -= h
      const d = Math.hypot(p.x, p.z)
      const t = Math.min(1, (d - 13) / 90)
      const lift = 4 * t + 6 * t ** 4 + 1
      // Blade centerline, including the quarter-turn offset of the upper pair.
      const phi = Math.atan2(-p.z, p.x) - angle + Math.atan2(33 * t * t - 12 * t, 13 + 90 * t)
      const width = piece.r * 0.82 + 14 * (1 - t ** 2.4)
      const hit =
        (Math.abs(p.y - 43 - lift) < piece.r * 0.85 + 2 && Math.abs(Math.sin(phi) * d) < width) ||
        (Math.abs(p.y - 71 - lift) < piece.r * 0.85 + 2 && Math.abs(Math.cos(phi) * d) < width)
      if (speed > 0.035 && hit && piece.wait <= 0 && d < 105 + piece.r * 0.5) {
        piece.wait = 0.28
        v.set(p.z * 2.6 * speed, (190 + (piece.seed % 5) * 33) * Math.sqrt(speed), -p.x * 2.6 * speed)
        if (piece.depth < 2 && speed > 0.16) {
          piece.r *= Math.cbrt(0.5)
          piece.depth++
          const offset = this.delta.set(p.x, 0, p.z).normalize()
          this.pieces.push({
            ...piece,
            p: p.clone().addScaledVector(offset, piece.r * 0.8),
            v: v.clone().addScaledVector(offset, 58),
            spin: piece.spin + 1.4,
            seed: piece.seed + 31,
          })
          p.addScaledVector(offset, -piece.r * 0.8)
          v.addScaledVector(offset, -58)
        }
      }
      // Return pieces down the curved outer floor. Resolve a portion
      // of each impact as a normal impulse along the bowl taper.
      const outer = Math.max(0, (d - 73) / 23)
      if (outer > 0 && p.y < 48 + piece.r) {
        const downhill = (outer * 510 * h) / d
        v.x -= p.x * downhill
        v.z -= p.z * downhill
      }
      v.y -= 830 * h
      v.multiplyScalar(Math.exp(-h * 1.15))
      p.addScaledVector(v, h)
      piece.spin += h * (v.length() * 0.016)
    }
    for (let i = 0; i < this.pieces.length; i++) {
      const { p, r, v } = this.pieces[i]
      for (let j = 0; j < i; j++) {
        const other = this.pieces[j],
          delta = this.delta.subVectors(p, other.p),
          d2 = delta.lengthSq()
        const min = (r + other.r) * 0.89
        if (d2 > 0 && d2 < min * min) {
          const correction = 0.5 * (min / Math.sqrt(d2) - 1)
          p.addScaledVector(delta, correction)
          other.p.addScaledVector(delta, -correction)
        }
      }
      if (p.y < 29 + r * 0.8) {
        p.y = 29 + r * 0.8
        v.y = Math.abs(v.y) * 0.18
      }
      if (p.y > 177 - r) {
        p.y = 177 - r
        v.y = -Math.abs(v.y) * 0.24
      }
    }
    for (const { p, r, v } of this.pieces) {
      const d = Math.hypot(p.x, p.z) || 1
      const wall = 105 + 0.134 * (p.y - 33) - r
      const b = Math.max(26 + r, Math.min(d, wall))
      if (d === b) continue
      const normal = this.delta.set(p.x / d, 0, p.z / d)
      const outward = v.dot(normal)
      if ((d - b) * outward > 0) {
        v.addScaledVector(normal, -1.65 * outward)
        if (d > b) {
          v.y += Math.max(0, outward) * 0.32
          v.x *= 0.89
          v.z *= 0.89
        }
      }
      p.x *= b / d
      p.z *= b / d
    }
  }
}

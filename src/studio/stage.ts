import * as T from 'three'
import { appliance, pose, type Appliance, type View } from './model'
import type { Session } from '../session'
import type { PartId } from '../parts'
import { Batch, capacity } from './food'

export type System3 = 'Existing' | 'Optimized' | 'Both'
export type Spot = [PartId, number, number, number]
export function spots(view: View, opt: boolean): Spot[] {
  if (view === 'Blades') return [['B1', 0, 66, 0]]
  if (view === 'Exterior') return opt ? [['U2', 33, 391, 0]] : [['S1', -50, 394, 8]]
  const motor = view === 'Motor',
    boom = view === 'Exploded'
  const offset = boom ? 270 : 0,
    seat = boom ? 234 : 0
  const pts: Spot[] = opt
    ? [
        ['U2', 0, 305 + offset + (boom ? 30 : 0), 34],
        ['M2', 25, 273 + offset, 20],
        ['G1', 0, 232 + seat, 26],
      ]
    : [
        ['K1', -13, 312 + offset, 9],
        ['M1', 8, 268 + offset, 30],
      ]
  if (motor)
    pts.push(
      ...((opt
        ? [
            ['C2', 0, 334, -28],
            ['Q1', 41, 317, -9],
          ]
        : [
            ['BR1', 38, 311, 2],
            ['L1', -43, 277, 20],
            ['MB1', 0, 223, 10],
          ]) as Spot[]),
    )
  else pts.push(['CPL1', 0, 191 + seat, 18], ['B1', 0, 60 + (boom ? 161 : 0), 0])
  return pts
}
const pi = Math.PI
const clamp = T.MathUtils.clamp
const V = T.Vector3
// Procedural light tent, including bright narrow strip lights for steel.
function studio() {
  const w = 512,
    h = 256,
    data = new Float32Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h
      let n = v < 0.41 ? 0.065 : v > 0.84 ? 0.55 : 0.18
      for (const [a, b, s] of [
        [0.01, 0.075, 4.5],
        [0.21, 0.035, 3],
        [0.47, 0.125, 5],
        [0.64, 0.048, 6],
        [0.83, 0.14, 2.9],
      ])
        if (Math.abs(u - a) < b * 0.5 && v > 0.38 && v < 0.78) n = s
      data.set([n * 0.98, n, n * 1.04, 1], (y * w + x) * 4)
    }
  const texture = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  return texture
}
function canvasMap(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  return new T.CanvasTexture(c)
}
function branding(a: Appliance) {
  const map = canvasMap(768, 128, (c) => {
    c.fillStyle = '#070707'
    c.font = 'bold 76px Georgia,serif'
    c.textAlign = 'center'
    c.fillText('SILVER CREST', 384, 90)
  })
  const logo = new T.Mesh(
    new T.CylinderGeometry(75.95, 76.45, 18, 48, 1, true, -0.67, 1.34),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  logo.position.y = 279
  a.shellFace.add(logo)
  // The original rating is reproduced as a marking, separate from the monitor.
  const label = canvasMap(640, 310, (c) => {
    c.fillStyle = '#c7c6c2'
    c.fillRect(0, 0, 640, 310)
    c.fillStyle = '#242427'
    const lines = a.opt
      ? ['SILVER CREST  /  8 L', 'BRUSHLESS DRIVE', '4 : 1 REDUCTION', 'DESIGN STUDY']
      : ['Kitchen Machinery', 'Electric cooking machine', '220 V ~   50 Hz', 'Rated power  8500 W']
    lines.forEach((line, i) => {
      c.font = (i ? '' : 'bold ') + '44px sans-serif'
      c.fillText(line, 22, 63 + i * 70)
    })
  })
  const plate = new T.Mesh(
    new T.CylinderGeometry(77.1, 77.74, 24, 36, 1, true, pi + 0.29, 0.655),
    new T.MeshStandardMaterial({ map: label, roughness: 0.53 }),
  )
  plate.position.y = 229
  a.shell.add(plate)
  // Seen through the inner wall, so mirror the lettering on its reverse face.
  const mark = canvasMap(384, 512, (c) => {
    c.translate(384, 0)
    c.scale(-1, 1)
    c.strokeStyle = c.fillStyle = '#111'
    c.lineWidth = 8
    c.textAlign = 'center'
    c.beginPath()
    c.moveTo(48, 59)
    c.quadraticCurveTo(144, 13, 192, 54)
    c.quadraticCurveTo(240, 13, 336, 59)
    c.lineTo(336, 195)
    c.quadraticCurveTo(332, 280, 192, 315)
    c.quadraticCurveTo(52, 280, 48, 195)
    c.closePath()
    c.stroke()
    c.font = 'bold 49px sans-serif'
    c.fillText('SUS304', 192, 175)
    c.fillRect(73, 96, 238, 6)
    for (let i = -2; i <= 2; i++) {
      c.beginPath()
      c.arc(192 + i * 45, 255 - i * i * 8, 7, 0, 2 * pi)
      c.fill()
    }
    c.font = 'bold 43px sans-serif'
    c.fillText('—  MAX  —', 192, 446)
  })
  const stamp = new T.Mesh(
    new T.CylinderGeometry(124.8, 118.3, 48, 48, 1, true, pi - 0.15, 0.3),
    new T.MeshBasicMaterial({
      map: mark,
      side: T.BackSide,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  )
  stamp.position.y = 149
  a.bowl.add(stamp)
  const contact = new T.Mesh(
    new T.PlaneGeometry(122, 122),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: canvasMap(128, 128, (c) => {
        const shadow = c.createRadialGradient(64, 64, 21, 64, 64, 64)
        shadow.addColorStop(0, '#000c')
        shadow.addColorStop(0.22, '#0005')
        shadow.addColorStop(1, '#0000')
        c.fillStyle = shadow
        c.fillRect(0, 0, 128, 128)
      }),
    }),
  )
  contact.position.y = 29.25
  contact.rotation.x = -pi / 2
  contact.raycast = () => {}
  a.bowl.add(contact)
}
function shadow(a: Appliance) {
  const map = canvasMap(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 55, 128, 128, 128)
    g.addColorStop(0, '#000d')
    g.addColorStop(0.42, '#0006')
    g.addColorStop(1, '#0000')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
  const o = new T.Mesh(
    new T.PlaneGeometry(375, 365),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  o.rotation.x = -pi / 2
  o.raycast = () => {}
  a.bowl.add(o)
}
class Pieces {
  batch = new Batch()
  mesh: T.InstancedMesh
  transform = new T.Object3D()
  color = new T.Color()
  constructor(a: Appliance) {
    const section = new T.Shape()
    section.moveTo(-0.88, -0.58)
    section.lineTo(0.79, -0.6)
    section.quadraticCurveTo(1.25, 0.25, 0.35, 0.89)
    section.quadraticCurveTo(-0.89, 0.98, -0.88, -0.58)
    const wedge = new T.ExtrudeGeometry(section, {
      depth: 1.38,
      bevelSize: 0.06,
      bevelThickness: 0.06,
      bevelSegments: 2,
      curveSegments: 6,
    })
    wedge.center().rotateX(pi / 2)
    this.mesh = new T.InstancedMesh(wedge, new T.MeshStandardMaterial({ roughness: 0.72 }), capacity)
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    a.base.add(this.mesh)
  }
  draw(visible: boolean) {
    const { pieces, load } = this.batch
    this.mesh.visible = visible && pieces.length > 0
    if (!this.mesh.visible) return
    this.mesh.count = pieces.length
    const o = this.transform
    for (const [i, { p, r, spin, seed }] of pieces.entries()) {
      this.mesh.setColorAt(
        i,
        this.color
          .setHex(load === 'Vegetables' ? 0x84aa46 : load === 'Meat' ? 0xc17064 : 0xffe3b6)
          .multiplyScalar((0.55 + (0.42 * (seed % 7)) / 6) * clamp((p.y - 10) / 46, 0.54, 1)),
      )
      o.position.copy(p)
      o.rotation.set(0.36 * Math.sin(spin), spin + seed, 0.31 * Math.cos(spin))
      o.scale.set(r * 1.13, r, r)
      o.updateMatrix()
      this.mesh.setMatrixAt(i, o.matrix)
    }
    this.mesh.instanceColor!.needsUpdate = true
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
export function makeStage(
  el: HTMLCanvasElement,
  session: Session,
  initial: System3,
  onPick: (v: View) => void,
) {
  const device = new T.WebGLRenderer({
    canvas: el,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 1, 1, 7000)
  const nativeRatio = Math.min(1.75, devicePixelRatio || 1)
  device.setPixelRatio(nativeRatio)
  let priorDraw = 0,
    slowFrames = 0,
    lastW = 0,
    lastH = 0,
    previousSpeed = -1
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let transition = 0,
    fromBoom = false
  device.toneMapping = T.ACESFilmicToneMapping
  device.toneMappingExposure = 0.84
  const env = studio()
  scene.environment = env
  scene.environmentIntensity = 0.63
  scene.add(new T.HemisphereLight(0xf1f6ff, 0x85766a, 0.49))
  const light = new T.DirectionalLight(0xfff4e5, 2.2)
  light.position.set(-3, 6, 4)
  scene.add(light)
  const edge = new T.DirectionalLight(0xbcd5ff, 2)
  edge.position.set(3, 4, -5)
  scene.add(edge)
  const machines = [appliance(false), appliance(true)]
  const pieces = machines.map((a) => new Pieces(a))
  let seed = 37
  const grain = canvasMap(4, 1024, (c) => {
    for (let y = 0; y < 1024; y++) {
      seed = (seed * 16807) % 2147483647
      const k = 221 + Math.floor((34 * seed) / 2147483647)
      c.fillStyle = 'rgb(' + k + ',' + k + ',' + k + ')'
      c.fillRect(0, y, 4, 1)
    }
  })
  for (const a of machines) {
    scene.add(a.base)
    branding(a)
    shadow(a)
    for (const group of [a.bowl, a.front, a.shell, a.shellFace]) {
      group.traverse((o) => {
        if (!(o instanceof T.Mesh) || o.material.name !== 'Brushed stainless') return
        const pos = o.geometry.attributes.position
        const colors = []
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i),
            r = Math.hypot(pos.getX(i), pos.getZ(i))
          const inside = y < 30 || r < 105 + (y - 29) * 0.14
          const k = y > 200 ? 0.87 : inside ? 0.16 + 0.19 * clamp((y - 28) / 120, 0, 1) : 0.71
          colors.push(k, k, k)
        }
        o.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        o.material.vertexColors = true
      })
    }
    a.base.traverse((m) => {
      if (m instanceof T.Mesh && m.material.name === 'Brushed stainless') m.material.map = grain
    })
  }
  let system = initial,
    view: View = 'Exterior',
    zoom = 1,
    yaw = 0.32,
    tilt = 0.305,
    drag = false,
    lastX = 0,
    lastY = 0,
    moved = 0,
    dirty = true,
    lastTime = -1
  const moving = new Map<number, T.Vector2>()
  const size = new ResizeObserver(() => {
    dirty = true
  })
  size.observe(el)
  const fit = () => {
    zoom = 1
    yaw = view === 'Blades' ? 0.22 : view === 'Motor' ? 0.47 : 0.3
    tilt = view === 'Blades' ? 1.05 : view === 'Motor' ? 0.4 : view === 'Exploded' ? 0.17 : 0.29
    dirty = true
  }
  const change = (s: System3, k: View) => {
    if (s !== system || k !== view) {
      fromBoom = view === 'Exploded'
      transition =
        !reduced && fromBoom !== (k === 'Exploded') && (fromBoom ? k : view) === 'Cutaway'
          ? performance.now()
          : 0
      system = s
      view = k
      fit()
    }
  }
  const scale = (n: number) => {
    zoom = clamp(zoom * n, 0.55, 3.8)
    dirty = true
  }
  el.onwheel = (e) => {
    e.preventDefault()
    scale(Math.exp(-e.deltaY * 0.0013))
  }
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId)
    drag = true
    lastX = e.clientX
    lastY = e.clientY
    moved = 0
    moving.set(e.pointerId, new T.Vector2(lastX, lastY))
  }
  el.onpointermove = (e) => {
    if (!drag || !moving.has(e.pointerId)) return
    const dx = e.clientX - lastX,
      dy = e.clientY - lastY
    if (moving.size === 2) {
      const [a, b] = Array.from(moving.values()),
        d = a.distanceTo(b)
      moving.get(e.pointerId)!.set(e.clientX, e.clientY)
      if (d) scale(a.distanceTo(b) / d)
      moved = 10
    } else {
      yaw -= dx * 0.008
      tilt = clamp(tilt + dy * 0.008, -1.4, 1.53)
      moved += Math.abs(dx) + Math.abs(dy)
      moving.get(e.pointerId)!.set(e.clientX, e.clientY)
    }
    lastX = e.clientX
    lastY = e.clientY
    dirty = true
  }
  el.onpointerup = (e) => {
    moving.delete(e.pointerId)
    drag = moving.size > 0
    if (drag) {
      const p = Array.from(moving.values())[0]
      lastX = p.x
      lastY = p.y
      return
    }
    if (moved > 5) return
    const b = el.getBoundingClientRect(),
      ray = new T.Raycaster()
    ray.setFromCamera(
      new T.Vector2((2 * (e.clientX - b.left)) / b.width - 1, 1 - (2 * (e.clientY - b.top)) / b.height),
      camera,
    )
    const hit = ray
      .intersectObjects(
        machines.filter((a) => a.base.visible).flatMap((a) => a.base.children.filter((o) => o.visible)),
      )
      .filter((hit) => hit.object.visible)
    if (hit.length)
      onPick(
        view === 'Motor' || view === 'Blades' ? 'Cutaway' : hit[0].point.y > 205 ? 'Motor' : 'Blades',
      )
  }
  el.onpointercancel = () => {
    moving.clear()
    drag = false
  }
  const updateFood = (stamp: number) => {
    if (stamp !== lastBatch) {
      for (const [i, sim] of [session.existing, session.optimized].entries()) {
        const frame = sim.getFrame()
        pieces[i].batch.update(
          session.load,
          (frame.bladeAngle * pi) / 180,
          Math.max(0, session.time - lastSeconds),
          frame.velocity,
        )
      }
      lastBatch = stamp
      lastSeconds = session.time
    }
  }
  // Keep contact steps short if a slow renderer misses several frames.
  const advance = (seconds: number) => {
    if (session.paused || seconds <= 0) return
    const steps = Math.ceil((seconds * session.rate) / 0.15)
    for (let i = 0; i < steps && !session.paused; i++) {
      session.tick(seconds / steps)
      updateFood(session.version())
    }
  }
  const render = () => {
    const a = session.existing.settings
    const isOpen = a.fault === 'S0'
    const stamp = session.version()
    updateFood(stamp)
    if (
      !dirty &&
      !transition &&
      (view === 'Exterior' || lastTime === stamp) &&
      lastTime >= 0 &&
      a.fault === lastFault &&
      a.speed === previousSpeed
    )
      return
    previousSpeed = a.speed
    const now = performance.now()
    if (!session.paused && priorDraw && now - priorDraw > 80) slowFrames++
    priorDraw = now
    const ratio =
      slowFrames >= 3 && !session.paused && !transition && view !== 'Exploded' && view !== 'Exterior'
        ? 0.67
        : nativeRatio
    if (ratio !== device.getPixelRatio()) device.setPixelRatio(ratio)

    lastTime = stamp
    lastFault = a.fault
    const width = el.clientWidth,
      height = el.clientHeight
    if (!width || !height) return
    if (lastW !== width || lastH !== height) {
      lastW = width
      lastH = height
      device.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    dirty = false
    let [y, h, w] =
      view === 'Motor'
        ? [261, 223, 190]
        : view === 'Blades'
          ? [105, 374, 374]
          : view === 'Exploded'
            ? [350, 863, 375]
            : [isOpen ? 228 : 180, isOpen ? 587 : 498, 380]
    let explosion = view === 'Exploded' ? 1 : 0
    if (transition) {
      const t = clamp((now - transition) / 810, 0, 1),
        e = t * t * (3 - 2 * t)
      explosion = fromBoom ? 1 - e : e
      h = 498 + 365 * explosion
      y = 180 + 170 * explosion
      if (t === 1) transition = 0
    }
    const portrait = system === 'Both' && camera.aspect < 0.78
    const side = system === 'Both' && !portrait
    const span = Math.max(h * (portrait ? 2 : 1), (w * (side ? 2 : 1)) / camera.aspect) / zoom
    const radius = span / (2 * Math.tan((camera.fov * pi) / 360))
    const dir = new V(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt))
    camera.position
      .copy(dir)
      .multiplyScalar(radius)
      .add(new V(0, y, 0))
    camera.lookAt(0, y, 0)
    const right = new V(1, 0, 0).applyQuaternion(camera.quaternion)
    const up = new V(0, 1, 0).applyQuaternion(camera.quaternion)
    for (const [i, m] of machines.entries()) {
      m.base.visible = system === 'Both' || (system === 'Optimized') === m.opt
      if (!m.base.visible) continue
      const sim = i ? session.optimized : session.existing,
        angle = (sim.getFrame().bladeAngle * pi) / 180
      pose(m, view, angle, isOpen, explosion)
      // Keep the cord behind the bowl in split-screen views.
      m.cord.visible = m.cord.visible && (!side || view === 'Exterior')
      m.base.position
        .copy(right)
        .multiplyScalar(side ? (i - 0.5) * w : 0)
        .addScaledVector(up, portrait ? (0.5 - i) * h : 0)
      m.keys.children.forEach(
        (key, j) => (key.position.y = 384 - (sim.settings.speed === j + 1 ? 4 : 0)),
      )
      pieces[i].draw(view === 'Cutaway' || view === 'Blades' || (isOpen && view === 'Exterior'))
    }
    device.render(scene, camera)
    el.parentElement?.querySelectorAll<HTMLElement>('[data-spot]').forEach((button) => {
      const opt = button.dataset.unit === '1',
        p = spots(view, opt).find((t) => t[0] === button.dataset.spot)
      if (!p) return
      const point = new V(p[1], p[2] + (isOpen && view !== 'Exploded' && p[2] > 165 ? 80 : 0), p[3])
      point.add(machines[+opt].base.position).project(camera)
      button.style.left = (1 + point.x) * 50 + '%'
      button.style.top = (1 - point.y) * 50 + '%'
    })
  }
  let lastBatch = -1,
    lastSeconds = session.time,
    lastFault = session.existing.settings.fault
  function dispose() {
    size.disconnect()
    el.onwheel = el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = null
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        o.material.map?.dispose()
        o.material.dispose()
        if (o instanceof T.InstancedMesh) o.dispose()
      }
    })
    env.dispose()
    device.dispose()
  }
  return {
    render,
    advance,
    change,
    scale,
    fit,
    dispose,
    refresh: () => {
      dirty = true
    },
  }
}

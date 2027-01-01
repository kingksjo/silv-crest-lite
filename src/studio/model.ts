import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const tau = Math.PI * 2
type Parent = T.Object3D
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
function node(p: Parent, name: string, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  o.name = name
  o.position.set(x, y, z)
  p.add(o)
  return o
}
function finish(name: string, color: number, metalness = 0, roughness = 0.3) {
  const m = new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
  m.name = name
  return m
}
type M = T.MeshStandardMaterial
function add(g: T.BufferGeometry, p: Parent, m: M, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m)
  o.name = m.name
  o.position.set(x, y, z)
  p.add(o)
  return o
}
function box(
  p: Parent,
  m: M,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.35,
) {
  return add(r > 0 ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), p, m, x, y, z)
}
function cyl(p: Parent, m: M, x: number, y: number, z: number, r: number, h: number, n = 40) {
  return add(new T.CylinderGeometry(r, r, h, n), p, m, x, y, z)
}
function lathe(p: Parent, m: M, profile: number[][], a = 0, len = tau, n = 96) {
  return add(
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      Math.max(8, Math.ceil((n * len) / tau)),
      a,
      len,
    ),
    p,
    m,
  )
}
function ring(p: Parent, m: M, y: number, ri: number, r: number, h: number, a = 0, len = tau) {
  const b = Math.min(0.45, (r - ri) / 3, h / 3),
    lo = y - h / 2,
    hi = y + h / 2
  return lathe(
    p,
    m,
    [
      [ri, lo + b],
      [ri + b, lo],
      [r - b, lo],
      [r, lo + b],
      [r, hi - b],
      [r - b, hi],
      [ri + b, hi],
      [ri, hi - b],
      [ri, lo + b],
    ],
    a,
    len,
  )
}
function path(p: Parent, m: M, xyz: number[][], r: number, n = 24) {
  const c = new T.CatmullRomCurve3(xyz.map((a) => v(a[0], a[1], a[2])))
  return add(new T.TubeGeometry(c, n, r, 8, false), p, m)
}
function around(
  p: Parent,
  count: number,
  rad: number,
  y: number,
  fn: (o: T.Group, i: number) => void,
  offset = 0,
) {
  for (let i = 0; i < count; i++) {
    const t = (tau * i) / count + offset,
      o = node(p, '', rad * Math.sin(t), y, rad * Math.cos(t))
    o.rotation.y = t
    fn(o, i)
  }
}
function torus(p: Parent, m: M, x: number, y: number, z: number, r: number, t: number) {
  const o = add(new T.TorusGeometry(r, t, 8, 48), p, m, x, y, z)
  o.rotation.x = Math.PI / 2
  return o
}
// Batch stationary parts per assembly. Rotors, blade stack, gears and shell
// sections remain separate transform nodes for playback and exploded views.
function batch(p: Parent) {
  const buckets = new Map<M, T.BufferGeometry[]>()
  p.updateWorldMatrix(true, true)
  const inv = p.matrixWorld.clone().invert()
  p.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    if (!buckets.has(o.material)) buckets.set(o.material, [])
    buckets.get(o.material)!.push(g)
  })
  p.clear()
  buckets.forEach((list, m) => add(mergeGeometries(list), p, m))
}
function gear(p: Parent, m: M, n: number, r: number, h: number, inside = false) {
  const s = new T.Shape(),
    pts = []
  for (let i = 0; i < n; i++)
    for (const [off, dr] of [
      [-0.45, -1],
      [-0.34, -0.93],
      [-0.17, 0.85],
      [0.17, 0.85],
      [0.34, -0.93],
      [0.45, -1],
    ]) {
      const a = ((i + off) * tau) / n,
        R = r + dr * 1.85
      pts.push(new T.Vector2(R * Math.cos(a), R * Math.sin(a)))
    }
  const hole = new T.Path()
  if (inside) {
    s.absarc(0, 0, r + 5, 0, tau, false)
    hole.setFromPoints(pts)
  } else {
    s.setFromPoints(pts)
    hole.absarc(0, 0, 3, 0, tau, false)
  }
  s.holes.push(hole)
  const geo = new T.ExtrudeGeometry(s, {
    depth: h,
    bevelSegments: 1,
    bevelThickness: 0.18,
    bevelSize: 0.15,
    curveSegments: 24,
  })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, -h / 2, 0)
  add(geo, p, m)
}

export function appliance(opt: boolean) {
  const base = new T.Group()
  base.name = opt ? 'SC8 proposed head' : 'SC8 existing reconstruction'
  const brushed = finish('Brushed stainless', 0xc2c2bf, 0.94, 0.31),
    steel = finish('Bright steel', 0xd4d7db, 0.96, 0.17),
    alloy = finish('Cast alloy', 0xa8adb1, 0.75, 0.38),
    black = finish('Moulded ABS', 0x15161b, 0.06, 0.22),
    grip = finish('Elastomer', 0x121317, 0.03, 0.5),
    hard = finish('Graphite', 0x333639, 0.67, 0.35),
    white = finish('Acetal', 0xf5efe3, 0, 0.28),
    enamel = finish('Winding', 0xd26121, 0.78, 0.22),
    copper = finish('Copper bar', 0xd58849, 0.88, 0.24),
    bolt = finish('Fastener', 0x73777a, 0.9, 0.22),
    pcb = finish('Solder mask', 0x104a40, 0.32, 0.31),
    blue = finish('Blue insulation', 0x164f87, 0.08, 0.39),
    red = finish('Red insulation', 0x9f2a1a, 0.12, 0.33),
    gold = finish('Brass', 0xc69a4e, 0.8, 0.25),
    smoke = finish('Smoked lid', 0x93999e, 0.15, 0.21)
  smoke.transparent = true
  smoke.opacity = 0.57
  smoke.depthWrite = false
  const bowl = node(base, 'Bowl'),
    front = node(base, 'Bowl face'),
    blades = node(base, 'B1 · Cutter'),
    lid = node(base, 'Lid'),
    lidFace = node(base, 'Lid face')
  const shell = node(base, 'Head sleeve'),
    shellFace = node(base, 'Sleeve face'),
    cover = node(base, 'Handle'),
    cord = node(base, 'Lead'),
    keys = node(base, 'Keys')
  const seat = node(base, 'Lower bearing housing'),
    socket = node(base, 'CPL1 · Coupler'),
    stator = node(base, 'Field'),
    rotor = node(base, 'Rotor'),
    control = node(base, 'Power and control'),
    trans = node(base, 'Output drive')
  const planets: T.Group[] = []
  const span = 1.4
  function split(back: Parent, face: Parent, fn: (p: Parent, a: number, len: number) => void) {
    fn(back, span, tau - 2 * span)
    fn(face, -span, 2 * span)
  }
  function screw(p: Parent, x: number, y: number, z: number, r = 2) {
    cyl(p, bolt, x, y, z, r, 1.4, 16)
    box(p, grip, x, y + 0.72, z, r * 1.35, 0.1, 0.6, 0)
    box(p, grip, x, y + 0.74, z, 0.6, 0.1, r * 1.35, 0)
  }
  // Approximate proportions from the exterior photographs, in nominal mm.
  lathe(bowl, black, [
    [0, 1],
    [98, 1],
    [102, 2],
    [105, 5],
    [106, 19],
    [105, 21],
    [97, 22],
    [0, 22],
  ])
  ring(bowl, grip, 2, 98, 102, 4)
  ring(bowl, hard, 16, 104, 106.5, 2)
  lathe(bowl, brushed, [
    [0, 21],
    [104, 21],
    [104, 26],
    [98, 27],
    [78, 27],
    [76, 29],
    [10, 29],
    [0, 29],
  ])
  torus(bowl, steel, 0, 28, 0, 77, 1.2)
  split(bowl, front, (p, a, b) => {
    lathe(
      p,
      brushed,
      [
        [103, 18],
        [106, 19],
        [110, 32],
        [126, 158],
        [129, 180],
        [129, 189],
        [127, 190],
        [125.5, 187],
        [125.5, 177],
        [106, 33],
        [103, 28],
        [97, 26],
      ],
      a,
      b,
    )
    lathe(
      p,
      black,
      [
        [125, 154],
        [127, 154],
        [129, 157],
        [133, 188],
        [132, 191],
        [128, 192],
        [126, 191],
        [126, 183],
      ],
      a,
      b,
    )
    ring(p, steel, 190, 126, 132.9, 1.8, a, b)
    ring(p, grip, 155, 125, 128.3, 3, a, b)
  })
  for (const side of [-1, 1]) {
    const g = node(bowl, 'Grip', side * 144, 179, 0)
    box(g, black, 0, 0, 0, 36, 21, 63, 6)
    box(g, grip, side * 1, 9, 0, 31, 4, 53, 1.8)
    for (let i = -1; i <= 1; i++) box(g, black, side * 2, 11.5, i * 9, 24, 2.1, 3, 1)
  }
  // Paired blades on two planes. A spline controls the sweep and tip lift.
  lathe(blades, white, [
    [0, 30],
    [25, 30],
    [26, 33],
    [25, 45],
    [23, 48],
    [21, 64],
    [20, 67],
    [19, 78],
    [16, 82],
    [13, 84],
    [12, 112],
    [10, 116],
    [9, 167],
    [8, 170],
    [0, 170],
  ])
  cyl(blades, steel, 0, 180, 0, 6, 25, 12)
  around(blades, 8, 6, 180, (g) => box(g, bolt, 0, 0, 0, 2.6, 23, 2, 0.4))
  for (let i = 0; i < 4; i++) {
    const y = i < 2 ? 43 : 71,
      g = node(blades, 'Blade')
    g.rotation.y = i * Math.PI + (i > 1 ? Math.PI / 2 : 0)
    const pos: number[] = [],
      faces: number[] = []
    for (let j = 0; j <= 32; j++) {
      const t = j / 32,
        w = 14 * (1 - t ** 2.4) + 1,
        x = 13 + 90 * t,
        z = 33 * t * t - 12 * t,
        H = 4 * t + 6 * t ** 4
      for (const [u, q] of [
        [-1, 0],
        [-0.78, 1.9],
        [1, 1.9],
        [1, 0],
      ])
        pos.push(x, y + H + q + u * w * 0.1, z + w * u)
      if (j)
        for (let k = 0; k < 4; k++) {
          const a = (j - 1) * 4 + k,
            b = (j - 1) * 4 + ((k + 1) % 4)
          faces.push(a, b, b + 4, a, b + 4, a + 4)
        }
    }
    faces.push(128, 129, 130, 128, 130, 131)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setIndex(faces)
    const normal = geo.toNonIndexed()
    normal.computeVertexNormals()
    normal.setAttribute(
      'uv',
      new T.Float32BufferAttribute(new Float32Array(normal.attributes.position.count * 2), 2),
    )
    add(normal, g, steel)
    ring(blades, steel, y, 16, i < 2 ? 25 : 21, 2.4)
  }
  split(lid, lidFace, (p, a, b) => {
    lathe(
      p,
      smoke,
      [
        [61, 180],
        [62, 180],
        [63, 199],
        [75, 200],
        [100, 198],
        [124, 191],
        [129, 189],
        [132, 191],
        [132, 194],
        [128, 195],
        [105, 201],
        [82, 204],
        [61, 205],
        [61, 180],
      ],
      a,
      b,
    )
    ring(p, black, 193, 126, 133, 3, a, b)
    ring(p, grip, 204, 61, 77, 3, a, b)
  })
  ring(seat, black, 193, 42, 60, 24)
  ring(seat, hard, 183, 39, 61, 4)
  ring(seat, black, 207, 35, 77, 7)
  ring(seat, alloy, 212, 10, 54, 4)
  around(seat, 10, 58, 194, (g) => box(g, black, 0, 0, 0, 5, 19, 6))
  around(seat, 4, 47, 214, (g) => screw(g, 0, 0, 0))
  ring(socket, white, 191, 8, 15, 19)
  around(socket, 8, 7.3, 191, (g) => box(g, white, 0, 0, 0, 2, 18, 2, 0.35), Math.PI / 8)
  ring(socket, black, 196, 14, 25, 20)
  cyl(socket, steel, 0, 219, 0, 6, 34)
  around(socket, 10, 20, 190, (g) => box(g, grip, 0, 0, 0, 5, 12, 10))
  for (const y of [214, 220]) {
    ring(seat, steel, y, 6.5, 20, 5)
    ring(seat, hard, y + 2.7, 9, 16, 1)
  }
  split(shell, shellFace, (p, a, b) => {
    lathe(
      p,
      brushed,
      [
        [75, 208],
        [77.5, 210],
        [77.5, 215],
        [74.4, 338],
        [73.7, 341],
        [72, 342],
        [71, 338],
        [74, 211],
        [75, 208],
      ],
      a,
      b,
    )
    ring(p, steel, 211, 74, 77.6, 2, a, b)
    ring(p, steel, 340, 71, 74.8, 2, a, b)
  })
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 7; j++) {
      const a = Math.PI + i * 0.105,
        r = 77.5 - j * 0.17
      const vent = cyl(shell, grip, r * Math.sin(a), 227 + j * 6.7, r * Math.cos(a), 1.66, 0.65, 14)
      vent.rotation.order = 'YXZ'
      vent.rotation.y = a
      vent.rotation.x = Math.PI / 2
    }
  path(
    cord,
    grip,
    [
      [0, 219, -73],
      [0, 217, -96],
      [-28, 206, -127],
      [-94, 186, -148],
      [-146, 135, -136],
      [-171, 60, -99],
      [-199, 4, -94],
      [-252, 3, -120],
      [-295, 3, -205],
      [-260, 3, -320],
    ],
    3.3,
    70,
  )
  for (let i = 0; i < 6; i++)
    cyl(cord, black, 0, 219, -75 - i * 2.7, 6.7 - i * 0.5, 2.9).rotation.x = Math.PI / 2
  lathe(cover, black, [
    [0, 341],
    [72, 341],
    [73.6, 343],
    [72, 346],
    [67, 348],
    [39, 350],
    [0, 350],
  ])
  // Rounded arch, rectangular grip section swept over two quarter circles.
  const pts: number[][] = [
    [-57, 345],
    [-57, 357],
  ]
  for (let i = 1; i <= 14; i++)
    pts.push([-32 - 25 * Math.cos((i * Math.PI) / 28), 357 + 25 * Math.sin((i * Math.PI) / 28)])
  for (let i = 0; i <= 14; i++)
    pts.push([32 + 25 * Math.sin((i * Math.PI) / 28), 357 + 25 * Math.cos((i * Math.PI) / 28)])
  pts.push([57, 345])
  const hp: number[] = [],
    hi: number[] = []
  pts.forEach(([x, y], i) => {
    const pre = pts[Math.max(0, i - 1)],
      post = pts[Math.min(i + 1, pts.length - 1)],
      a = Math.atan2(post[1] - pre[1], post[0] - pre[0])
    for (let k = 0; k < 32; k++) {
      const t = (k * tau) / 32,
        pow = (f: number) => Math.sign(f) * Math.sqrt(Math.abs(f)),
        d = pow(Math.cos(t)) * 12
      hp.push(x - d * Math.sin(a), y + d * Math.cos(a), pow(Math.sin(t)) * 21)
      const u = i * 32 + k,
        b = i * 32 + ((k + 1) % 32)
      if (i) hi.push(u, b, u - 32, b, b - 32, u - 32)
    }
  })
  const hg = new T.BufferGeometry()
  hg.setAttribute('position', new T.Float32BufferAttribute(hp, 3))
  hg.setIndex(hi)
  hg.computeVertexNormals()
  hg.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((hp.length / 3) * 2), 2))
  add(hg, cover, black)
  for (const side of [-1, 1]) box(cover, black, side * 56, 348, 0, 30, 11, 48, 5)
  for (const side of [-1, 1]) {
    const g = node(keys, 'Speed button', -51, 384, side * 10)
    cyl(g, black, 0, 0, 0, 9.8, 15)
    cyl(g, hard, 0, 7, 0, 9.1, 3)
    cyl(g, black, 0, 9, 0, 8.6, 2.4)
    for (let k = 0; k < (side === 1 ? 1 : 2); k++)
      box(g, alloy, k * 3 - (side === 1 ? 0 : 1.5), 10.3, 0, 1.3, 0.5, 5)
  }
  if (opt) box(cover, blue, 33, 394, 0, 27, 1, 3)
  // Physical bearing races, mounting bosses, field steel and enamel.
  function bearing(p: Parent, y: number) {
    ring(p, steel, y, 6, 9, 6)
    ring(p, alloy, y, 13, 16, 6)
    ring(p, hard, y, 9, 13, 5)
    around(p, 10, 11, y + 1, (g) => cyl(g, steel, 0, 0, 0, 1.7, 4, 10))
  }
  function harness(p: Parent) {
    for (let j = 0; j < 3; j++) {
      const x = 42 + 4 * j
      path(
        p,
        [blue, red, grip][j],
        [
          [x - 10, 247, 22],
          [x + 5, 256, 24],
          [x + 7, 282, 19],
          [x + 3, 302, 21],
          [x - 6, 310, 17],
          [x - 9, 322, 16],
        ],
        1.55,
      )
    }
    for (let j = 0; j < 2; j++)
      path(
        p,
        [grip, red][j],
        [
          [0, 219, -68],
          [28 + j * 5, 226, -54],
          [48 + j * 4, 259, -27],
          [53 + j * 3, 306, -23],
          [32 + j * 4, 327, -27],
        ],
        2,
      )
  }
  if (!opt) {
    cyl(rotor, bolt, 0, 275, 0, 6, 120)
    ring(rotor, hard, 268, 5.9, 24, 57)
    around(rotor, 14, 25, 268, (g) => {
      box(g, enamel, 0, 0, 0, 8, 60, 8)
      box(g, alloy, 0, 0, 5, 10, 54, 4, 0.6)
      for (let i = -2; i <= 2; i++)
        path(
          g,
          enamel,
          [
            [i * 1.3, -31, 2],
            [i * 1.3, -34, -2],
            [i * 0.8, -32, -15],
            [i, -27, -16],
            [i, 29, -16],
            [i, 34, -10],
            [i, 33, 1],
            [i, 26, 3],
          ],
          0.75,
          18,
        )
      for (let j = 0; j < 10; j++) box(g, hard, 0, j * 5.1 - 23, 7.1, 9.9, 0.27, 0.21, 0)
    })
    ring(rotor, grip, 311, 6, 16, 17)
    for (let i = 0; i < 20; i++) ring(rotor, copper, 311, 15, 17.5, 16, (tau * i) / 20, 0.279)
    for (const side of [-1, 1]) {
      box(stator, grip, side * 25, 311, 0, 15, 9, 10)
      box(stator, gold, side * 38, 311, 0, 17, 12, 12)
      box(stator, black, side * 51, 311, 0, 10, 14, 15)
      path(
        stator,
        red,
        [
          [side * 44, 314, 2],
          [side * 52, 321, 7],
          [side * 46, 330, 14],
          [side * 26, 330, 18],
        ],
        1.45,
      )
    }
    for (let j = 0; j < 11; j++)
      ring(stator, j % 2 ? alloy : bolt, 244 + j * 4.6, 49, 56, 4.5, 1.19, tau - 2.38)
    for (const side of [-1, 1]) {
      const g = node(stator, 'Field', side * 42, 268, 0)
      box(g, hard, 0, 0, 0, 12, 45, 32, 2)
      for (let j = 0; j < 10; j++) {
        const x = j * 1.67 - 7.5
        path(
          g,
          enamel,
          [
            [x, 22, -21],
            [x, 27, -15],
            [x, 27, 15],
            [x, 22, 21],
            [x, -22, 21],
            [x, -27, 15],
            [x, -27, -15],
            [x, -22, -21],
            [x, 22, -21],
          ],
          1.14,
          40,
        )
      }
      box(g, alloy, -side * 7, 0, 0, 4, 49, 44)
    }
    bearing(stator, 323)
    bearing(trans, 224)
    ring(rotor, black, 232, 6, 39, 2)
    around(rotor, 13, 24, 235, (g) => {
      box(g, hard, 0, 0, 0, 2, 6, 28).rotation.y = 0.42
    })
    for (let i = -1; i <= 1; i += 2) {
      box(control, black, i * 23, 331, 0, 31, 13, 29, 2)
      box(control, red, i * 23, 338, 0, 14, 4, 10)
      box(control, gold, i * 24, 327, 16, 13, 4, 5)
    }
    path(
      control,
      grip,
      [
        [-41, 331, 9],
        [-42, 331, 28],
        [-15, 331, 35],
        [20, 332, 35],
        [37, 331, 29],
        [38, 332, 9],
      ],
      1.4,
    )
    cyl(control, grip, 0, 331, 35, 4.1, 24).rotation.z = Math.PI / 2
    cyl(control, alloy, 7, 331, 35, 4.3, 3).rotation.z = Math.PI / 2
    box(stator, white, -44, 269, 24, 8, 24, 6)
  } else {
    // Fixed 36-tooth ring, 12-tooth sun and three 12-tooth planets.
    const ringGear = node(trans, 'Annulus', 0, 233, 0)
    ringGear.rotation.y = Math.PI / 36
    gear(ringGear, hard, 36, 36, 12, true)
    ring(trans, alloy, 233, 41, 45, 15, 1.25, tau - 2.5)
    ring(socket, bolt, 225, 5, 31, 3)
    const sun = node(rotor, 'Sun', 0, 233, 0)
    gear(sun, steel, 12, 12, 11)
    around(
      socket,
      3,
      24,
      0,
      (g) => {
        const planet = node(g, 'Planet', 0, 233, 0)
        gear(planet, alloy, 12, 12, 11)
        planets.push(planet)
        cyl(g, steel, 0, 232, 0, 3, 16)
        screw(g, 0, 240, 0, 3)
      },
      Math.PI / 6,
    )
    cyl(rotor, steel, 0, 263, 0, 5.7, 70)
    bearing(trans, 245)
    bearing(stator, 295)
    ring(rotor, bolt, 270, 5, 20, 40)
    for (let i = 0; i < 10; i++) ring(rotor, i % 2 ? steel : hard, 270, 20, 26, 39, (i * tau) / 10, 0.59)
    ring(rotor, alloy, 290, 6, 26, 2)
    around(rotor, 6, 17, 291.5, (g) => cyl(g, hard, 0, 0, 0, 4, 1, 12))
    ring(stator, hard, 270, 52, 58, 41, 1.03, tau - 2.06)
    around(stator, 12, 40, 270, (g, i) => {
      if (i === 0 || i === 1 || i === 11) return
      box(g, hard, 0, 0, 0, 11, 39, 26)
      box(g, alloy, 0, 0, -12, 14, 42, 3)
      for (let j = 0; j < 9; j++) {
        const z = j * 2 - 8
        path(
          g,
          enamel,
          [
            [-8, 17, z],
            [-6, 21, z],
            [6, 21, z],
            [8, 17, z],
            [8, -17, z],
            [6, -21, z],
            [-6, -21, z],
            [-8, -17, z],
            [-8, 17, z],
          ],
          1.18,
          34,
        )
      }
    })
    ring(control, pcb, 301, 0.1, 64, 2.2)
    torus(control, gold, 0, 302.2, 0, 62, 0.45)
    for (const side of [-1, 1]) {
      box(control, alloy, side * 47, 312, 0, 5, 25, 56)
      for (let j = -4; j <= 4; j++) box(control, alloy, side * 54, 312, j * 6, 10, 22, 1)
      for (let j = -1; j <= 1; j++) {
        box(control, black, side * 42, 312, j * 17, 5.5, 18, 12)
        cyl(control, bolt, side * 38.8, 315, j * 17, 1.8, 2, 16).rotation.z = Math.PI / 2
      }
    }
    for (let i = -1; i <= 1; i++) {
      const x = i * 23
      cyl(control, grip, x, 318, -27, 10.6, 32)
      cyl(control, steel, x, 334, -27, 9.8, 1)
      box(control, hard, x, 335, -27, 15, 0.25, 0.6, 0)
      box(control, hard, x, 335, -27, 0.6, 0.25, 15, 0)
      box(control, alloy, x, 318, -16.5, 2, 30, 0.3, 0)
    }
    box(control, black, 1, 305, 33, 19, 3.5, 19)
    for (let k = 0; k < 10; k++)
      for (const side of [-1, 1]) {
        box(control, steel, 1 + side * 11, 304, 25 + k * 1.7, 4, 1, 0.77, 0)
        box(control, steel, -7 + k * 1.7, 304, 33 + side * 11, 0.8, 1, 4, 0)
      }
    for (let k = 0; k < 6; k++)
      for (let i = 0; i < 3; i++) {
        box(control, [alloy, hard, gold][i], -27 + k * 10, 304, 7 + i * 4, 6, 2, 2, 0)
      }
    for (const x of [-23, 23]) box(control, blue, x, 309, 30, 11, 13, 16, 1)
    torus(control, grip, 0, 314, -1, 13, 5)
    around(control, 26, 13, 314, (g) => {
      torus(g, enamel, 0, 0, 0, 5.6, 1.05).rotation.z = Math.PI / 2
    })
    box(control, hard, 0, 305, 51, 22, 5, 9)
    box(control, pcb, 0, 296, 15, 22, 2, 10)
    box(control, grip, 0, 294, 15, 9, 2, 6)
  }
  harness(stator)
  around(
    stator,
    4,
    59,
    266,
    (g) => {
      cyl(g, bolt, 0, 0, 0, 1.9, 94, 12)
      screw(g, 0, 47, 0, 3)
    },
    Math.PI / 4,
  )
  for (const g of [
    bowl,
    front,
    blades,
    lid,
    lidFace,
    shell,
    shellFace,
    cover,
    cord,
    seat,
    stator,
    rotor,
    trans,
    control,
  ])
    batch(g)
  return {
    base,
    bowl,
    front,
    blades,
    lid,
    lidFace,
    shell,
    shellFace,
    cover,
    cord,
    keys,
    seat,
    socket,
    stator,
    rotor,
    control,
    trans,
    planets,
    opt,
  }
}
export type Appliance = ReturnType<typeof appliance>
export const views = ['Exterior', 'Cutaway', 'Exploded', 'Motor', 'Blades'] as const
export type View = (typeof views)[number]
export function pose(
  a: Appliance,
  view: View,
  angle: number,
  open = false,
  spread = view === 'Exploded' ? 1 : 0,
) {
  const motor = view === 'Motor',
    split = view === 'Cutaway',
    boom = view === 'Exploded',
    bowl = view === 'Blades',
    whole = view === 'Exterior',
    drive = motor || split || boom
  const lift = open ? 80 * (1 - spread) : 0
  const set = (group: T.Group, visible: boolean, dy = 0) => {
    group.visible = visible
    group.position.y = dy
  }
  set(a.front, whole || boom || bowl)
  set(a.bowl, !motor)
  set(a.blades, !motor, 161 * spread)
  set(a.lid, !motor && !bowl, 196 * spread + lift)
  set(a.lidFace, whole || boom, 196 * spread + lift)
  set(a.seat, !bowl, 234 * spread + lift)
  set(a.socket, !bowl, 234 * spread + lift)
  set(a.trans, drive, 234 * spread + lift)
  set(a.rotor, drive, 270 * spread + lift)
  set(a.stator, drive, 270 * spread + lift)
  set(a.control, drive, 300 * spread + lift)
  set(a.shell, !motor && !bowl, 270 * spread + lift)
  set(a.shellFace, whole, lift)
  set(a.cover, !bowl && !motor, 329 * spread + lift)
  set(a.keys, !bowl && !motor, 329 * spread + lift)
  set(a.cord, !bowl && !motor && !boom, lift)
  a.blades.rotation.y = a.socket.rotation.y = angle
  a.rotor.rotation.y = angle * (a.opt ? 4 : 1)
  a.planets.forEach((p) => (p.rotation.y = -3 * angle + Math.PI / 12))
}

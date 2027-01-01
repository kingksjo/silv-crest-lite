export type Fault = '' | 'S0' | 'TH1' | 'F1' | 'JAM'
export type Speed = 0 | 1 | 2
export interface Controls {
  ac: boolean
  speed: Speed
  fault: Fault
}
export type Circuit = ReturnType<typeof model>
export type Net = keyof Circuit['nets']
export const sin = (deg: number) => Math.sin((deg * Math.PI) / 180)
export function model(s: Controls) {
  const intact = (id: Exclude<Fault, ''>) => s.fault !== id
  const fused = s.ac && intact('F1'),
    guard = fused && intact('S0')
  const branch = guard && s.speed > 0,
    active = branch && intact('TH1')
  const locked = s.fault === 'JAM'
  const low = s.speed === 1,
    high = s.speed === 2
  const voltage = (deg: number) => (active ? (low ? Math.max(0, sin(deg)) : sin(deg)) : 0)
  const hot = (v: boolean) => (v ? 'hot' : 'idle'),
    route = (v: boolean, run: boolean) => (run ? 'drive' : hot(v))
  const series = route(s.ac, active),
    protectedLine = route(fused, active),
    common = route(guard, active)
  const out = active ? 'drive' : 'idle'
  const nets = {
    source: series,
    inlet: series,
    line: protectedLine,
    cap: hot(fused),
    guard: common,
    top: route(guard, active && low),
    bottom: route(guard, active && high),
    lo: route(guard && low, active && low),
    diode: active && low ? 'drive' : 'idle',
    hi: route(guard && high, active && high),
    join: route(branch, active),
    motor: out,
    shaft: locked ? 'idle' : out,
    neutral: out,
  }
  const contacts = { F1: intact('F1'), S0: intact('S0'), S1: low, S2: high, TH1: intact('TH1') }
  const states = {
    V1: s.ac ? 'On' : 'Off',
    X1: s.ac ? 'Powered' : 'Off',
    C1: fused ? 'Connected' : 'Unpowered',
    F1: intact('F1') ? 'Intact' : 'Blown',
    S0: intact('S0') ? 'Closed' : 'Open',
    TH1: intact('TH1') ? 'Closed' : 'Tripped',
    S1: low ? 'Closed' : 'Open',
    S2: high ? 'Closed' : 'Open',
    D1: !low ? (high ? 'Bypassed' : 'Idle') : active ? 'Half wave' : 'Idle',
    BR1: active ? 'Conducting path' : 'Idle',
    K1: active && !locked ? 'Rotating' : 'At rest',
    MB1: active && !locked ? 'Rotating' : 'At rest',
    L1: active ? 'In series' : 'Idle',
    M1: locked && active ? 'Stalled' : active ? (low ? 'Low' : 'High') : 'Unpowered',
    CPL1: locked ? 'Locked' : active ? 'Engaged' : 'At rest',
    B1: locked ? 'Locked' : active ? (low ? 'Low' : 'High') : 'At rest',
  }
  const summary = !s.ac
    ? 'Supply off'
    : s.fault
      ? {
          JAM: active ? 'Energized stall' : 'Jam locked',
          TH1: 'Thermal trip',
          F1: 'Fuse open',
          S0: 'Lid open',
        }[s.fault]
      : !active
        ? 'Motor off'
        : low
          ? 'Low speed'
          : 'High speed'
  const flow = !s.ac
    ? 'Power is disconnected.'
    : s.fault
      ? {
          JAM: active
            ? 'Locked shaft · Assumed cutoff after 0.5 s.'
            : 'Clear the jam and restart manually.',
          F1: 'F1 interrupts the input before the capacitor.',
          S0: 'S0 opens the path to both buttons.',
          TH1: 'TH1 breaks the circuit before the motor.',
        }[s.fault]
      : !active
        ? 'Both speed contacts are open. The input remains live.'
        : low
          ? 'S1 closed · D1 passes one half-cycle.'
          : 'S2 closed · Both half-cycles reach M1.'
  return { fused, guard, active, low, high, nets, contacts, states, voltage, summary, flow }
}

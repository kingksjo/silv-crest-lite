// E-series design study. Logical terminal names deliberately avoid package pin numbers.
export type Part = {
  ref: string
  name: string
  detail: string
  pins: Record<string, string>
  x: number
  y: number
  kind: string
  vertical: boolean
  left: number
}
export type Sheet = {
  title: string
  short: string
  note: string
  parts: Part[]
  wires: string[]
  dots: number[][]
  labels: [number, number, string][]
}
export const sheets: Sheet[] = []
let page: Sheet
function sheet(short: string, title: string, note: string) {
  page = { short, title, note, parts: [], wires: [], dots: [], labels: [] }
  sheets.push(page)
}
function part(
  ref: string,
  name: string,
  x: number,
  y: number,
  kind: string,
  pins: Record<string, string>,
  detail: string,
  vertical = false,
  left = 0,
) {
  page.parts.push({ ref, name, x, y, kind, pins, detail, vertical, left })
}
function passive(
  ref: string,
  name: string,
  x: number,
  y: number,
  kind: string,
  a: string,
  b: string,
  detail: string,
  vertical = false,
) {
  part(ref, name, x, y, kind, kind === 'diode' ? { A: a, K: b } : { '1': a, '2': b }, detail, vertical)
}
function ic(
  ref: string,
  name: string,
  x: number,
  y: number,
  left: string,
  right: string,
  detail: string,
) {
  const terms = (s: string) => (s ? s.split(' ').map((v) => v.split('=')) : [])
  const l = terms(left),
    r = terms(right)
  if (new Set([...l, ...r].map(([key]) => key)).size !== l.length + r.length)
    throw Error('Duplicate terminal on ' + ref)
  part(ref, name, x, y, 'ic', Object.fromEntries([...l, ...r]), detail, false, l.length)
}
function wire(path: string, ...dots: number[][]) {
  page.wires.push(path)
  page.dots.push(...dots)
}
function label(x: number, y: number, t: string) {
  page.labels.push([x, y, t])
}
const hot = 'BUS− is the live control reference. It is not protective earth.'
sheet(
  'AC input',
  'AC protection, metering and controlled inrush',
  '220–240 V AC · 50 Hz    /    External source only    /    K1 closes after the bus passes its precharge checks.',
)
// Inline rail devices have terminals at x ± 40. Four-terminal devices span y ± 90.
part(
  'J1',
  'Mains inlet',
  88,
  275,
  'inlet',
  { L: 'L', N: 'N' },
  'Two-wire input concept. Validate reinforced insulation, cord restraint, polarity assumptions and local appliance requirements.',
)
passive(
  'F1',
  'Time delay',
  206,
  185,
  'fuse',
  'L',
  'LF',
  'Select current, interrupt rating and clearing energy against measured surge, bridge faults and conductor capacity.',
)
passive(
  'RV1',
  'MOV',
  310,
  275,
  'mov',
  'LF',
  'N',
  'Thermally protected surge clamp. Coordinate continuous voltage, surge class and fuse clearing.',
  true,
)
part(
  'U3',
  'AC meter',
  480,
  275,
  'meter',
  { LI: 'LF', NI: 'N', LO: 'LM', NO: 'NM', VDD: '3V3', COM: 'BUS−', TX: 'W_DATA' },
  'Metering module with integrated isolated voltage and line current sensing. Stream synchronized real power, RMS and validity data to U2. Include sensor error and latency in the budget.',
)
part(
  'FL1',
  'EMI filter',
  730,
  275,
  'filter',
  { LI: 'LM', NI: 'NM', LO: 'L_FILT', NO: 'N_FILT' },
  'Two-line common-mode choke module. Validate saturation, leakage and conducted emissions with the actual input cable.',
)
passive(
  'CX1',
  '100 nF X2',
  849,
  275,
  'cap',
  'L_FILT',
  'N_FILT',
  'Across-line safety capacitor. Select capacitance and discharge path using emissions and unplug tests.',
  true,
)
passive(
  'RX1',
  '1 MΩ',
  958,
  275,
  'r',
  'L_FILT',
  'N_FILT',
  'Line capacitor discharge resistor network. Check dissipation, voltage sharing and single faults.',
  true,
)
passive(
  'R1',
  '47 Ω',
  1085,
  185,
  'r',
  'L_FILT',
  'L_PRE',
  '47 Ω pulse-rated example. Limit initial charging of C2. Size for worst phase, start repetition and failed bypass. Require thermal protection.',
)
passive(
  'K1A',
  'Bypass',
  1085,
  96,
  'switch',
  'L_FILT',
  'L_PRE',
  'Normally open power contact of K1. Check welding and failed-open behavior. Inhibit operation on failed checks.',
)
part(
  'BR1',
  'Rectifier',
  1240,
  275,
  'bridge',
  { AC1: 'L_PRE', AC2: 'N_FILT', POS: 'RECT+', NEG: 'BUS−' },
  'Full bridge, preliminary 800 V class. Verify repetitive peak current, fuse coordination and heat dissipation.',
)
wire(
  'M128 185H166M246 185H420M128 365H420M310 185V235M310 315V365M540 185H670M540 365H670M790 185H1045M790 365H1180M849 185V235M849 315V365M958 185V235M958 315V365M1018 185V96H1045M1125 96H1151V185M1125 185H1180M1300 185H1350M1300 365H1350',
  [310, 185],
  [310, 365],
  [849, 185],
  [849, 365],
  [958, 185],
  [958, 365],
  [1018, 185],
  [1151, 185],
)
label(271, 165, 'LF')
label(275, 392, 'N')
label(594, 166, 'LM')
label(595, 391, 'NM')
label(896, 160, 'L_FILT')
label(1084, 393, 'N_FILT')
label(1325, 163, 'RECT+')
label(1325, 392, 'BUS−')
ic(
  'PS1',
  'Auxiliary supply',
  248,
  542,
  'AC1=L_FILT AC2=N_FILT',
  'OUT=15V RTN=BUS−',
  'Mains-rated isolated AC/DC module. Its output is deliberately tied to hot bus return. Check behavior during charging and brownout.',
)
ic(
  'K1',
  'Relay module',
  692,
  542,
  'VCC=15V GND=BUS−',
  'CMD=BYPASS',
  'Coil, logic driver and flyback clamp control K1A. Default open on reset. Contact state supervision remains a design requirement.',
)
ic(
  'U5',
  'Logic buck',
  1135,
  542,
  'IN=15V COM=BUS−',
  'OUT=3V3',
  'Regulated rail for MCU and sensors. Size bypassing and startup load, verify the brownout threshold.',
)
sheet(
  'DC link',
  'Boost PFC, DC link and discharge',
  '390 V DC nominal target    /    C2 retains hazardous energy    /    Validate inrush, ripple, voltage margin and discharge time.',
)
passive(
  'L2',
  '680 µH',
  214,
  143,
  'coil',
  'RECT+',
  'SW',
  'Screening example at 100 kHz. Select inductance, core and saturation current from minimum AC input, ripple and switching frequency.',
)
passive(
  'D2',
  'Boost diode',
  510,
  143,
  'diode',
  'SW',
  'BUS+',
  '650 V class fast diode. Check reverse surge, recovery loss and thermal margin.',
)
part(
  'Q7',
  'PFC switch',
  372,
  255,
  'mos',
  { D: 'SW', G: 'G_PFC', S: 'PFC_S' },
  '650 V class N-channel MOSFET. Verify VDS overshoot, gate drive and loss in normal and fault conditions.',
)
passive(
  'R2',
  '50 mΩ',
  372,
  382,
  'r',
  'PFC_S',
  'BUS−',
  'Provisional 50 mΩ Kelvin shunt for low-side switch current measurement for U1. Threshold, filter and shunt pulse rating require validation.',
  true,
)
passive(
  'RG7',
  'Gate',
  230,
  255,
  'r',
  'PFC_DRV',
  'G_PFC',
  'Tune gate impedance and dv/dt. Ensure a defined off-state at reset.',
)
passive(
  'C2',
  '330 µF',
  654,
  278,
  'polar',
  'BUS+',
  'BUS−',
  '330 µF, 450 V screening example at 390 V DC stores 25.1 J. Confirm required capacitance, ripple current, lifetime, creepage and mounting retention.',
  true,
)
passive(
  'C3',
  'Film',
  801,
  278,
  'cap',
  'BUS+',
  'BUS−',
  'Low-inductance bridge bypass. Check commutation loop, pulse ratings and placement.',
  true,
)
passive(
  'RB1',
  '68 kΩ',
  977,
  278,
  'r',
  'BUS+',
  'BUS−',
  '68 kΩ equivalent bleed network dissipates 2.24 W at 390 V. The nominal time to 60 V is about 42 s, which is not a safe handling rule. Verify remaining bus voltage and time after removal of mains, including failed discharge.',
  true,
)
passive(
  'R3',
  '1.55 MΩ',
  1178,
  223,
  'r',
  'BUS+',
  'V_FB',
  'Provisional 1.55 MΩ series high-voltage feedback network. Select voltage-rated elements, tolerance, filtering and fault response.',
  true,
)
passive(
  'R4',
  '10 kΩ',
  1178,
  360,
  'r',
  'V_FB',
  'BUS−',
  'Provisional 10 kΩ feedback leg gives 2.5 V at 390 V. Confirm ADC and controller ranges including transient conditions.',
  true,
)
wire(
  'M46 143H174M254 143H470M550 143H1330M372 143V215M372 295V342M372 422V451M46 451H1330M130 255H190M270 255H332M654 143V238M654 318V451M801 143V238M801 318V451M977 143V238M977 318V451M1178 143V183M1178 263V320M1178 400V451M1178 290H1300M372 317H470',
  [372, 143],
  [372, 317],
  [372, 451],
  [1178, 290],
  ...[654, 801, 977, 1178].flatMap((x) => [
    [x, 143],
    [x, 451],
  ]),
)
label(85, 122, 'RECT+')
label(371, 121, 'SW')
label(1298, 121, 'BUS+')
label(1298, 479, 'BUS−')
label(97, 255, 'PFC_DRV')
label(1249, 274, 'V_FB')
label(446, 303, 'PFC_S')
ic(
  'U1',
  'PFC controller',
  279,
  573,
  'VCC=15V GND=BUS− CS=PFC_S FB=V_FB',
  'OUT=PFC_DRV EN=PFC_EN RDY=BUS_OK',
  'Boost controller with internal line estimation, current limiting, gate pull-down and bus supervision. Select compensation and independent overvoltage protection.',
)
ic(
  'U6',
  'Bus monitor',
  733,
  573,
  'V+=BUS+ V−=BUS− VDD=3V3',
  'ADC=BUS_ADC OK=HV_OK',
  'Independent rated DC monitor module for precharge validation and overvoltage trip. Use a separate divider from the PFC feedback path.',
)
ic(
  'U7',
  'Startup logic',
  1162,
  573,
  'PWR=3V3 REF=BUS− REQ=PRE_REQ OK=HV_OK',
  'K=BYPASS EN=PFC_EN',
  'Sequencer with timeout and undervoltage lockout. Check precharge rise before bypass, allow relay settling, then enable boost. Faults must inhibit drive.',
)
sheet(
  'Bridge',
  'Three-phase bridge and motor feedback',
  'Q1–Q6 · 650 V class MOSFETs with body diodes    /    Q1 in the overview denotes this entire bridge.    /    U, V and W are switching nodes.',
)
wire('M55 100H930M55 474H930')
label(85, 80, 'BUS+')
label(86, 503, 'BUS−')
for (const [i, ph] of ['U', 'V', 'W'].entries()) {
  const x = 271 + i * 308
  for (let k = 0; k < 2; k++) {
    const key = ph + (k ? 'L' : 'H'),
      n = i * 2 + k + 1,
      y = k ? 390 : 181
    part(
      'Q' + n,
      key,
      x,
      y,
      'mos',
      { D: k ? ph : 'BUS+', G: 'G' + key, S: k ? 'BUS−' : ph },
      'N-channel switch, voltage class provisional. Qualify switching loss, short circuit withstand, reverse conduction and thermal coupling.',
    )
    passive(
      'RG' + n,
      'Gate',
      x - 125,
      y,
      'r',
      'D' + key,
      'G' + key,
      'Individual series gate resistor. Tune switching transients and emissions on the final layout.',
    )
    wire('M' + (x - 198) + ' ' + y + 'h33m80 0h45')
    label(x - 219, y, 'D' + key)
  }
  wire(
    'M' + x + ' 100V141M' + x + ' 221V350M' + x + ' 430V474M' + x + ' 285h50',
    [x, 100],
    [x, 285],
    [x, 474],
  )
  label(x + 66, 285, ph)
}
ic(
  'CS1',
  'Phase U sensor',
  1152,
  145,
  'IN=U VDD=3V3 REF=BUS−',
  'OUT=MU SIG=I_U',
  'Isolated Hall current transducer with hot-side logic output. Verify bandwidth, range and offset calibration.',
)
ic(
  'CS2',
  'Phase V sensor',
  1152,
  302,
  'IN=V VDD=3V3 REF=BUS−',
  'OUT=MV SIG=I_V',
  'Second transducer. Reconstruct the third phase only where the three-wire current sum assumption holds.',
)
ic(
  'M2',
  'PM motor',
  1152,
  460,
  'U=MU V=MV W=W',
  '',
  'Three-phase permanent-magnet machine. Target 7,200 rpm at 1,800 blade rpm with 4∶1 reduction. Validate insulation, speed and stall torque.',
)
ic(
  'H1',
  'Rotor encoder',
  267,
  591,
  'VDD=3V3 REF=BUS−',
  'A=ENC_A B=ENC_B Z=INDEX',
  'Position feedback. Validate pole pairs, direction, alignment startup and loss-of-position shutdown.',
)
ic(
  'TH1',
  'Winding NTC',
  705,
  591,
  'NTC=TEMP',
  'RTN=BUS−',
  'Motor temperature sensor. Insulation, response delay, thresholds and open/short behavior require review.',
)
passive(
  'R5',
  '10 kΩ',
  1151,
  591,
  'r',
  '3V3',
  'TEMP',
  '10 kΩ screening example. Select for NTC curve and ADC range. Check leakage and noise.',
)
wire('M1060 591H1111M1191 591H1240')
label(1035, 591, '3V3')
label(1273, 591, 'TEMP')
sheet(
  'Control',
  'Motor control, gate drive and hardware inhibit',
  hot + '    /    All controls require a suitable barrier to accessible surfaces.',
)
const pwm = 'UH VH WH UL VL WL'.split(' ')
ic(
  'U2',
  'Drive MCU',
  250,
  307,
  'VDD=3V3 VSS=BUS− RX=W_DATA ADC0=BUS_ADC ADC1=I_U ADC2=I_V ADC3=TEMP QEA=ENC_A QEB=ENC_B IDX=INDEX RUN=KEY MODE=MODE_OK READY=BUS_OK TRIP=TRIP_N GUARD=LID_OK',
  pwm.map((p) => p + '=P' + p).join(' ') + ' ARM=ARM PRE=PRE_REQ RESET=ACK',
  'Power loop uses measured line watts to reduce torque reference. Field-oriented control uses phase currents and rotor feedback. Specify PI gains, sensor plausibility, watchdog, jam time and restart rules.',
)
ic(
  'U4',
  'HV gate driver',
  700,
  276,
  pwm.map((p) => p + '=P' + p).join(' ') + ' VCC=15V COM=BUS− EN=GATE_EN',
  pwm.map((p) => 'O' + p + '=D' + p).join(' ') + ' VS1=U VS2=V VS3=W OK=DRV_OK',
  'Six-channel HV driver module includes floating bias, level shifting, dead time, undervoltage lockout and off-state gate clamps. Validate bootstrap duty or select isolated bias.',
)
ic(
  'U8',
  'Fault latch',
  1138,
  192,
  'VCC=3V3 GND=BUS− OC=I_OK BUS=HV_OK TEMP=T_OK DRV=DRV_OK CLR=ACK LID=LID_OK',
  'OK=TRIP_N',
  'Set-dominant hardware fault memory. An unsafe input overrides reset. Prevent automatic restart. Assess single faults and loss of logic power.',
)
ic(
  'U9',
  'Gate permit',
  1138,
  437,
  'VCC=3V3 GND=BUS− EN=ARM GUARD=LID_OK OK=TRIP_N RDY=BUS_OK',
  'OUT=GATE_EN',
  'Hardware AND inhibit independent of PWM generation. Gate drive defaults off. Validate blade stopping and guarding even during coast.',
)
ic(
  'U10',
  'Window limits',
  700,
  532,
  'VCC=3V3 REF=BUS− U=I_U V=I_V NTC=TEMP',
  'OC=I_OK TH=T_OK',
  'Dual-channel phase window and temperature supervisor. Thresholds and reaction times are open. Also require device-level short circuit protection within U4.',
)
passive(
  'S0',
  'Lid closed',
  245,
  560,
  'switch',
  '3V3',
  'LID_OK',
  'Dry contact closes only with guard engaged. Opening inhibits U9. Determine redundancy, guarding and stopping time by safety assessment.',
)
passive(
  'R6',
  '10 kΩ',
  245,
  646,
  'r',
  'LID_OK',
  'BUS−',
  'Guard input defaults low on open circuit. A short to the rail is a residual fault to assess.',
)
wire('M150 560H205M285 560H352M150 646H205M285 646H352')
label(119, 560, '3V3')
label(401, 560, 'LID_OK')
label(109, 646, 'LID_OK')
label(393, 646, 'BUS−')
ic(
  'S1',
  'Sealed controls',
  1138,
  610,
  'VCC=3V3 REF=BUS−',
  'RUN=KEY MODE=MODE_OK',
  'Insulated button module for momentary start and budget selection. Provide a reinforced user barrier and require a fresh start command after faults.',
)

export const terminals = sheets.flatMap((s, i) =>
  s.parts.flatMap((p) =>
    Object.entries(p.pins).map(([pin, net]) => ({
      sheet: i + 1,
      ref: p.ref,
      name: p.name,
      pin,
      net,
      detail: p.detail,
    })),
  ),
)
export const csv = () =>
  [
    'Sheet,Reference,Function,Terminal,Net,Review note',
    ...terminals.map((t) =>
      Object.values(t)
        .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
        .join(','),
    ),
  ].join('\r\n')

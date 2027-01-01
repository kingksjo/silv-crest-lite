import type { Net } from './circuit'
type Connection = [Net, string, ('low' | 'high' | null)?]
export type Layout = {
  zones: [number, number, number, string][]
  wires: Connection[]
  dots: [number, number, Net][]
  shaft: string
}
export const wide: Layout = {
  zones: [
    [28, 369, 48, '01   INPUT & PROTECTION'],
    [392, 654, 48, '02   SPEED SELECTOR'],
    [682, 1092, 48, '03   MOTOR & DRIVE'],
  ],
  wires: [
    ['source', 'M64 216V131H128'],
    ['inlet', 'M128 131H175'],
    ['line', 'M217 131H252'],
    ['cap', 'M252 131V244M252 254V362', null],
    ['line', 'M252 131H296'],
    ['guard', 'M344 131H393'],
    ['top', 'M393 131H441', 'low'],
    ['lo', 'M489 131H565', 'low'],
    ['diode', 'M613 131H659V205', 'low'],
    ['bottom', 'M393 131V279H502', 'high'],
    ['hi', 'M550 279H659V205', 'high'],
    ['join', 'M659 205H708'],
    ['motor', 'M756 205H809'],
    ['motor', 'M855 251V362H776'],
    ['neutral', 'M698 362H64V272'],
  ],
  dots: [
    [252, 131, 'line'],
    [252, 362, 'neutral'],
    [393, 131, 'guard'],
    [659, 205, 'join'],
  ],
  shaft: 'M891 202H919M891 208H919M941 202H978M941 208H978',
}
export const tall: Layout = {
  zones: [
    [16, 454, 39, '01   INPUT & PROTECTION'],
    [162, 399, 301, '02   SPEED SELECTOR'],
    [103, 454, 544, '03   MOTOR & DRIVE'],
  ],
  wires: [
    ['source', 'M50 148V104H121'],
    ['inlet', 'M121 104H175'],
    ['line', 'M217 104H265'],
    ['cap', 'M265 104V183M265 193V247H140', null],
    ['line', 'M265 104H336'],
    ['guard', 'M384 104H431V370'],
    ['top', 'M431 370H365', 'low'],
    ['lo', 'M317 370H228', 'low'],
    ['diode', 'M180 370H112V415', 'low'],
    ['bottom', 'M431 370V470H282', 'high'],
    ['hi', 'M234 470H112V415', 'high'],
    ['join', 'M112 415V511H81V615H97'],
    ['motor', 'M145 615H170V642H191'],
    ['motor', 'M237 688V722H184'],
    ['neutral', 'M106 722H50V270H140V247H50V204'],
  ],
  dots: [
    [265, 104, 'line'],
    [140, 247, 'neutral'],
    [431, 370, 'guard'],
    [112, 415, 'join'],
  ],
  shaft: 'M273 639H300M273 645H300M322 639H358M322 645H358',
}

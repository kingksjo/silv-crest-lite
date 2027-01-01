const icons = {
  slow: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  enter: <path d="M4 11V4h7M4 4l6 6m10 3v7h-7m7 0-6-6" />,
  exit: <path d="M10 3v7H3m7 0L3 3m11 18v-7h7m-7 0 7 7" />,

  scheme: (
    <>
      <path d="M4 12h5m6 0h5M9 8l6 4-6 4zM15 7v10M4 5v3m16-3v3M4 16v3m16-3v3" />
    </>
  ),
  engine: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3.5V8m0 8v4.5M3.5 12H8m8 0h4.5" />
    </>
  ),
  panel: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16m7-11-3 3 3 3" />
    </>
  ),
  power: (
    <>
      <path d="M12 2v9m-5-6a9 9 0 1 0 10 0" />
    </>
  ),

  book: (
    <>
      <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
    </>
  ),
  reset: (
    <>
      <path d="M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7" />
    </>
  ),
  fault: (
    <>
      <path d="M2 12h5l3-8 4 16 3-8h5" />
    </>
  ),
  chevron: (
    <>
      <path d="m6 9 6 6 6-6" />
    </>
  ),
  next: (
    <>
      <path d="m9 5 7 7-7 7" />
    </>
  ),
  step: (
    <>
      <path d="m5 5 11 7-11 7zM19 5v14" />
    </>
  ),
  pause: (
    <>
      <path strokeWidth="3.6" d="M8 5v14M16 5v14" />
    </>
  ),
  play: (
    <>
      <path fill="currentColor" d="M6 4v16l13-8z" />
    </>
  ),
  minus: (
    <>
      <path d="M5 12h14" />
    </>
  ),
  plus: (
    <>
      <path d="M5 12h14M12 5v14" />
    </>
  ),
  fit: (
    <>
      <path d="M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5M7 9h10v6H7Z" />
    </>
  ),
  close: (
    <>
      <path d="M5 5l14 14M19 5 5 19" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.5v.3" />
    </>
  ),
  V1: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M5.5 12q3-8 6.5 0t6.5 0" />
    </>
  ),
  X1: (
    <>
      <path d="M7 3v6M14 3v6M4 9h13v2a6.5 6.5 0 0 1-13 0zM10.5 18v1a3 3 0 0 0 3 3H20" />
    </>
  ),
  F1: (
    <>
      <path d="M1 12h22M5 8h14v8H5z" />
    </>
  ),
  C1: (
    <>
      <path d="M1 12h8m6 0h8M9 5v14m6-14v14" />
    </>
  ),
  S0: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3" />
    </>
  ),
  S1: (
    <>
      <rect x="3" y="10" width="18" height="10" rx="2" />
      <path d="M7 10V5h10v5M12 13v4" />
    </>
  ),
  S2: (
    <>
      <rect x="3" y="10" width="18" height="10" rx="2" />
      <path d="M7 10V5h10v5m-7 3v4m4-4v4" />
    </>
  ),
  D1: (
    <>
      <path d="M1 12h6M7 5v14l10-7zM17 5v14M17 12h6" />
    </>
  ),
  TH1: (
    <>
      <path d="M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0zM12 9v8M18 5h2m-2 4h2" />
      <circle cx="12" cy="17" r="1" />
    </>
  ),
  L1: (
    <>
      <path d="M1 14h2c0-7 4.5-7 4.5 0 0-7 4.5-7 4.5 0 0-7 4.5-7 4.5 0 0-7 4.5-7 4.5 0h2" />
    </>
  ),
  BR1: (
    <>
      <path d="M2 8h7v8H2zM15 8h7v8h-7zM12 5v14M2 12h7m6 0h7" />
    </>
  ),
  K1: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v5m0 8v5m-9-9h5m8 0h5M6 6l3 3m6 6 3 3M6 18l3-3m6-6 3-3" />
    </>
  ),
  MB1: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <path strokeWidth="3" d="M5 12h.1M19 12h.1M12 5v.1M12 19v.1" />
    </>
  ),
  M1: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 16V8l4 5 4-5v8M1 12h2m18 0h2" />
    </>
  ),
  CPL1: (
    <>
      <path d="M1 10h6v4H1m22-4h-6v4h6M7 5h3v14H7zm7 0h3v14h-3z" />
    </>
  ),
  B1: (
    <>
      {[0, 90, 180, 270].map((a) => (
        <path key={a} transform={`rotate(${a} 12 12)`} d="M10 10Q10 3 17 2q-4 4-3 8z" />
      ))}
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  junction: (
    <>
      <path d="M1 12h22M12 3v9" />
      <circle cx="12" cy="12" r="2.6" fill="currentColor" />
    </>
  ),
  terminal: (
    <>
      <path d="M2 12h7M15 12h7" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  open: (
    <>
      <path d="M2 16h4l12-8M18 16h4" />
      <circle cx="6" cy="16" r="1.6" />
      <circle cx="18" cy="16" r="1.6" />
    </>
  ),
}

export type IconName = keyof typeof icons
export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
      {icons[name]}
    </svg>
  )
}

import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { energy, apparent } from './controller'
import { Icon } from './Icons'
export type System = 'existing' | 'optimized'
export function Logo() {
  return (
    <svg viewBox="-24 -24 48 48" className="logo" aria-hidden="true">
      {[0, 90, 180, 270].map((a) => (
        <path key={a} transform={`rotate(${a})`} d="M-5 -6Q-6 -18 11 -21Q4 -15 6 -6Z" />
      ))}
      <circle r="4" />
    </svg>
  )
}
export const motors = [
  'data:image/webp;base64,ARMATURE_RENDER',
  'data:image/webp;base64,BRUSHLESS_RENDER',
]
export function Selector({
  choose,
  live,
  studio,
}: {
  studio: () => void
  choose: (s: System) => void
  live: () => void
}) {
  const [compare, setCompare] = useState(false)
  return (
    <div className="chooser">
      <header>
        <a className="brand homeLink" href="index.html" title="Back to landing page" aria-label="Back to landing page">
          <Icon name="arrow" />
          <Logo />
          <h1>
            Silver Crest<span>8 L food processor</span>
          </h1>
        </a>
        <button className="compare" onClick={() => setCompare(true)}>
          <Icon name="chart" />
          Compare energy
        </button>
      </header>
      <div className="choiceBody">
        <div className="heading">
          <div className="kicker">
            <i />
            Circuit simulator
          </div>
          <h2>Choose a system</h2>
        </div>
        <div className="systems">
          {(['existing', 'optimized'] as const).map((system, i) => (
            <motion.button
              key={system}
              className="system"
              id={system}
              onClick={() => choose(system)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: i * 0.06 }}
            >
              <span className="render">
                <span className="plate">
                  0{i + 1} &nbsp; / &nbsp; {i ? 'Proposed' : 'Reference'}
                </span>
                <img alt="" src={motors[i]} />
                <span className="datum" aria-hidden="true">
                  +
                </span>
              </span>
              <span className="caption">
                <span className="captionTitle">
                  {i ? 'Optimized system' : 'Existing system'}
                  <span className="actionArrow">
                    <Icon name="arrow" />
                  </span>
                </span>
                <span className="desc">
                  {i
                    ? 'Brushless motor with soft start, load sensing and adjustable power limits.'
                    : 'Two-speed universal motor with a diode-controlled low setting and direct high setting.'}
                </span>
                <span className="spec">
                  <Icon name={i ? 'chart' : 'V1'} />
                  {i ? '400–1,000 W · Four modes' : '220 V AC · Two speeds'}
                </span>
              </span>
            </motion.button>
          ))}
        </div>
        <div className="launches">
          <button className="launchPair" id="studio" onClick={studio}>
            <Icon name="cube" />
            <strong>3D studio</strong>
            <span>Explore both assemblies</span>
            <Icon name="arrow" />
          </button>
          <button className="launchPair" id="compareLive" onClick={live}>
            <Icon name="chart" />
            <strong>Compare live</strong>
            <span>Run a shared load test</span>
            <Icon name="arrow" />
          </button>
        </div>
        <p className="footnote">
          <Icon name="info" />
          Both circuits are illustrative. The original wiring and proposed performance are unverified.
        </p>
      </div>
      {compare && <Comparison close={() => setCompare(false)} />}
    </div>
  )
}
export function Comparison({ close }: { close: () => void }) {
  const [original, setOriginal] = useState(1500),
    [proposal, setProposal] = useState(800)
  const [min1, set1] = useState(3),
    [min2, set2] = useState(3)
  const [factor, setFactor] = useState(0.7)
  useEffect(() => {
    const dialog = document.querySelector<HTMLDialogElement>('#compare')!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const diff = energy(original, min1) - energy(proposal, min2)
  function range(
    label: string,
    value: number,
    set: (n: number) => void,
    unit: string,
    min: number,
    max: number,
    step: number,
  ) {
    return (
      <label>
        {label}
        <b>
          {value}
          {unit}
        </b>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    )
  }
  return (
    <dialog
      id="compare"
      aria-labelledby="compareTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modalTop">
        <h2 id="compareTitle">Compare energy</h2>
        <button className="iconButton" aria-label="Close comparison" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div className="copy">
        <p>
          Try different average inputs and run times for the same batch of yam. These are independent
          examples. The original processor’s wattage and power factor are unknown.
        </p>
        <div className="compareGrid">
          {[false, true].map((opt) => {
            const watts = opt ? proposal : original,
              minutes = opt ? min2 : min1,
              va = apparent(watts, opt ? 0.96 : factor)
            return (
              <section key={+opt}>
                <h3>{opt ? 'Optimized' : 'Existing'}</h3>
                {range(
                  'Input',
                  watts,
                  opt ? setProposal : setOriginal,
                  ' W',
                  opt ? 100 : 500,
                  opt ? 1000 : 2000,
                  50,
                )}
                {range('Time', minutes, opt ? set2 : set1, ' min', 1, 30, 0.5)}
                {opt ? (
                  <div>
                    Target PF <b>0.96</b>
                  </div>
                ) : (
                  range('Assumed PF', factor, setFactor, '', 0.5, 1, 0.01)
                )}
                <strong>{+energy(watts, minutes).toFixed(1)} Wh</strong>
                <small>
                  {Math.round(va).toLocaleString('en-US')} VA · {Math.round(va / 35)}% of 3.5 kVA
                </small>
              </section>
            )
          })}
        </div>
        <p className="result">
          {Math.abs(diff) < 0.01
            ? 'Both examples use the same energy.'
            : `The optimized example uses ${+Math.abs(diff).toFixed(1)} Wh ${diff > 0 ? 'less' : 'more'} (${+((100 * Math.abs(diff)) / energy(original, min1)).toFixed(1)}%).`}
        </p>
        <p>
          Power factor changes the apparent load in VA. Energy in Wh depends on average watts and
          duration. Compare equal quantities at the same finished consistency. The capacity percentages
          exclude other loads and do not predict a trip.
        </p>
      </div>
    </dialog>
  )
}

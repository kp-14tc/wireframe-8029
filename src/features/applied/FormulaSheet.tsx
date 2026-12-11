import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import '../../styles/applied.css'
function Equation({ tex }: { tex: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ref.current)
      katex.render(tex, ref.current, { displayMode: true, throwOnError: true, trust: false })
  }, [tex])
  return <div ref={ref} />
}
export default function FormulaSheet() {
  const [current, setCurrent] = useState(35),
    [milliohms, setMilliohms] = useState(12),
    [termCount, setTermCount] = useState(2)
  return (
    <section className="page applied">
      <Link className="eyebrow" to="/reference">
        ← Reference library
      </Link>
      <h1>Electrical calculations</h1>
      <p className="subtitle">
        Check a predicted voltage drop or bus resistance before taking a virtual measurement.
      </p>
      <div className="applied-split">
        <article className="panel applied-panel">
          <h2>Conductor loss</h2>
          <p>
            Use the combined resistance of the outgoing conductor, return and contact losses for a
            round-trip estimate.
          </p>
          <Equation
            tex={String.raw`\Delta V = I R_{\mathrm{loop}} \qquad P_{\mathrm{loss}} = I^2 R_{\mathrm{loop}}`}
          />
          <div className="layout-controls">
            <label>
              Load current (A)
              <input
                type="number"
                min="0"
                max="500"
                value={current}
                onChange={(e) => setCurrent(Math.min(500, Math.max(0, e.target.valueAsNumber || 0)))}
              />
            </label>
            <label>
              Loop resistance (mΩ)
              <input
                type="number"
                min="0"
                max="500"
                value={milliohms}
                onChange={(e) => setMilliohms(Math.min(500, Math.max(0, e.target.valueAsNumber || 0)))}
              />
            </label>
          </div>
          <p role="status">
            Voltage drop <b>{((current * milliohms) / 1000).toFixed(3)} V</b> · Conductor heating{' '}
            <b>{((current ** 2 * milliohms) / 1000).toFixed(2)} W</b>
          </p>
          <Link className="source-link" to="/simulators/power">
            Compare with the power model →
          </Link>
        </article>
        <article className="panel applied-panel">
          <h2>Parallel termination</h2>
          <p>
            For an isolated bus, count only equal 120 Ω resistors reachable from both probes. This
            calculation assumes ideal conductors.
          </p>
          <Equation tex={String.raw`R_{\mathrm{eq}} = \left(\sum_{k=1}^{n} \frac{1}{R_k}\right)^{-1}`} />
          <label className="field-label">
            Reachable termination resistors
            <select value={termCount} onChange={(e) => setTermCount(Number(e.target.value))}>
              {[0, 1, 2, 3, 4].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <p role="status">
            Ideal resistance <b>{termCount ? (120 / termCount).toFixed(1) + ' Ω' : 'Open circuit'}</b>
          </p>
          <Link className="source-link" to="/simulators/meter">
            Place probes on the actual network →
          </Link>
        </article>
      </div>
    </section>
  )
}

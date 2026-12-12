import '../../styles/applied.css'
import { useState } from 'react'
import { Link } from 'react-router'
import { reviewRules, ruleEditions, type Edition } from '../../engine/rules/season'
import { generalWorkbenchDraft } from '../simulators/mk5iRobot'
export default function RuleReview() {
  const [edition, setEdition] = useState<Edition>(2027)
  const [project] = useState(generalWorkbenchDraft)
  return (
    <section className="page applied">
      <Link className="eyebrow" to="/reference">
        ← Reference library
      </Link>
      <h1>Season rule review</h1>
      <p className="subtitle">Check your saved wiring draft against the selected rules edition</p>
      <div className="panel applied-panel">
        <label className="field-label">
          Rules edition
          <select value={edition} onChange={(e) => setEdition(Number(e.target.value) as Edition)}>
            {([2027, 2026] as const).map((y) => (
              <option key={y} value={y}>
                {ruleEditions[y].title}
              </option>
            ))}
          </select>
        </label>
        <h2>{project.name}</h2>
        <p>
          {ruleEditions[edition].revision}. Each finding covers the specific check shown. Full inspection
          requires the manual, team updates and physical evidence.
        </p>
        {reviewRules(project, edition).map((r) => (
          <article className="rules-row" key={r.rule}>
            <div>
              <b>{r.rule}</b>
              <small>{r.state}</small>
            </div>
            <p>{r.note}</p>
          </article>
        ))}
        <a className="source-link" href={ruleEditions[edition].source}>
          Read the governing source ↗
        </a>
      </div>
      <Link className="btn" to="/simulators/wiring">
        Edit wiring draft
      </Link>
    </section>
  )
}

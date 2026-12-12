import { mk5iEnvelopeMm, wheelAxis } from './mk5iLayout'
import { turnTransform } from './orientation'
import type { QuarterTurn } from '../types/contracts'

// Orthographic projection of the training assembly. The interactive motor
// cutaways and the six encoder contacts are drawn separately by the workbench.
export function Mk5iPlate({ angle }: { angle: QuarterTurn }) {
  return (
    <g transform={turnTransform(mk5iEnvelopeMm, mk5iEnvelopeMm, angle)}>
      <image href="/assets/hardware/mk5i-top.webp" width={mk5iEnvelopeMm} height={mk5iEnvelopeMm} />
      <circle data-wheel-axis="" cx={wheelAxis.x} cy={wheelAxis.y} r="28" fill="transparent" />
    </g>
  )
}

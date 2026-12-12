import { mk5iEnvelopeMm, wheelAxis } from './mk5iLayout'
import { turnTransform } from './orientation'
import type { QuarterTurn } from '../types/contracts'

// Cutaway plan view. The dashed tread sits below the plate, on the encoder axis.
export function Mk5iPlate({ angle }: { angle: QuarterTurn }) {
  return (
    <g transform={turnTransform(mk5iEnvelopeMm, mk5iEnvelopeMm, angle)}>
      <path d="M2 2h153q5 0 5 5v19H28v134H7q-5 0-5-5Z" fill="#354146" stroke="#879598" />
      <path
        d="M27 54Q27 28 53 27H155q19 0 25 14l6 16q4 14-8 25L82 178q-11 12-26 8l-16-6q-14-6-14-25Z"
        fill="#293539"
        stroke="#8b999c"
      />
      <g transform={`translate(${wheelAxis.x} ${wheelAxis.y})`}>
        <rect
          x="-20"
          y="-50.8"
          width="40"
          height="101.6"
          rx="5"
          fill="#1c2528"
          stroke="#8e9b99"
          strokeDasharray="3 2"
        />
        {[-41, -33, 33, 41].map((y) => (
          <path key={y} d={`M-16 ${y}h32`} stroke="#5a686a" />
        ))}
        <circle data-wheel-axis="" r="27.5" fill="#263135" stroke="#8c9c9d" />
        <circle r="23" fill="#344043" stroke="#56686d" />
      </g>
      {[16, 34, 52, 70, 88, 106, 124, 142].map((n) => (
        <g key={n} fill="#121b1f" stroke="#879396" strokeWidth=".7">
          <circle cx={n} cy="12" r="2.2" />
          <circle cx="12" cy={n} r="2.2" />
        </g>
      ))}
    </g>
  )
}

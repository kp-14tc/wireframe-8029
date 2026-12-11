import { useId } from 'react'
export type ArtKind =
  | 'wiring'
  | 'power'
  | 'can'
  | 'can-link'
  | 'network'
  | 'meter'
  | 'logs'
  | 'motor'
  | 'smart-io'
  | 'harness'
  | 'migration'
  | 'layout'
  | 'capstone'
  | 'hardware'
  | 'configuration'
function Chip({
  x,
  y,
  label,
  w = 52,
  h = 25,
}: {
  x: number
  y: number
  label: string
  w?: number
  h?: number
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={2} fill="#141a1a" stroke="currentColor" />
      <rect
        x={x + 3}
        y={y + 3}
        width={w - 6}
        height={h - 6}
        rx={1}
        fill="none"
        stroke="currentColor"
        opacity=".3"
      />
      <text x={x + w / 2} y={y + h / 2 + 3} textAnchor="middle">
        {label}
      </text>
    </g>
  )
}
function DetailArt({ kind }: { kind: ArtKind }) {
  switch (kind) {
    case 'network':
    case 'configuration':
    case 'migration':
      return (
        <>
          <path d="M62 55H112M157 55H199" stroke="currentColor" strokeWidth="2" />
          <Chip x={15} y={43} label={kind === 'migration' ? 'roboRIO' : 'LAPTOP'} />
          <Chip
            x={104}
            y={38}
            h={35}
            label={kind === 'network' ? 'SWITCH' : kind === 'migration' ? 'HARNESS' : 'USB'}
          />
          <Chip x={197} y={43} w={62} label={kind === 'network' ? 'VISION' : 'SYSTEMCORE'} />
        </>
      )
    case 'harness':
    case 'smart-io':
      return (
        <>
          <Chip x={24} y={28} w={48} h={52} label="SL-3" />
          <g stroke="currentColor" fill="none">
            <path d="M72 37h56l20 8h50M72 54h126" />
            <path d="M72 71h56l20-8h50" strokeDasharray="4 2" />
          </g>
          <text x={207} y={47}>
            GND
          </text>
          <text x={207} y={56}>
            VCC
          </text>
          <text x={207} y={65}>
            SIG
          </text>
        </>
      )
    case 'hardware':
    case 'layout':
    case 'capstone':
      return (
        <>
          <rect x="37" y="15" width="196" height="82" stroke="currentColor" fill="none" rx="3" />
          {[
            [43, 21],
            [226, 21],
            [43, 90],
            [226, 90],
          ].map(([x, y]) => (
            <circle key={x + '-' + y} cx={x} cy={y} r="2" fill="none" stroke="currentColor" />
          ))}
          <Chip x={56} y={32} w={75} h={43} label={kind === 'hardware' ? 'CM5' : 'PDH'} />
          <Chip x={157} y={28} w={55} h={23} label={kind === 'hardware' ? 'RP2350' : 'CTRL'} />
          <Chip
            x={157}
            y={63}
            w={55}
            h={18}
            label={kind === 'capstone' ? 'SWERVE' : kind === 'hardware' ? 'CAN' : 'RADIO'}
          />
        </>
      )
    case 'meter':
      return (
        <>
          <Chip x={89} y={19} w={81} h={39} label="12.60 V" />
          <path
            d="M104 58v15H65L42 49m111 9v21h45l26-29"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          />
          <circle cx="42" cy="49" r="3" />
          <circle cx="224" cy="50" r="3" />
          <text x={31} y={39}>
            COM
          </text>
          <text x={224} y={39}>
            V
          </text>
        </>
      )
    case 'motor':
      return (
        <>
          <path d="M40 19v66h185M47 25l168 49" stroke="currentColor" fill="none" strokeWidth="1.6" />
          <text x={44} y={17}>
            rpm
          </text>
          <text x={208} y={99}>
            N·m
          </text>
          <circle cx="128" cy="49" r="3" />
        </>
      )
    case 'can-link':
      return (
        <>
          <text x={24} y={26}>
            CAN H
          </text>
          <text x={24} y={86}>
            CAN L
          </text>
          <path d="M25 53h45V34h34v19h28V34h48v19h58" stroke="currentColor" fill="none" />
          <path
            d="M25 58h45v17h34V58h28v17h48V58h58"
            stroke="currentColor"
            fill="none"
            strokeDasharray="5 2"
          />
        </>
      )
    default:
      return null
  }
}
export function BenchArt({ kind }: { kind: ArtKind }) {
  const dots = useId()
  return (
    <svg viewBox="0 0 270 112" className={'bench-art art-' + kind} aria-hidden="true">
      <defs>
        <pattern id={dots} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx=".9" cy=".9" r=".7" fill="currentColor" opacity=".25" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${dots})`} />
      <g fontSize="8" fontFamily="monospace" fill="currentColor" strokeLinejoin="round">
        {!['wiring', 'power', 'can', 'logs'].includes(kind) ? (
          <DetailArt kind={kind} />
        ) : kind === 'wiring' ? (
          <>
            <g fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M43 49H51V36H57 M98 36H117 M43 60H100V54H117 M158 40H174L188 25H211 M158 47H178L191 32H211 M158 56H174L190 73H208 M158 63H170L186 80H208" />
            </g>
            <Chip x={7} y={42} w={36} h={27} label="BAT" />
            <Chip x={57} y={26} w={41} h={20} label="MAIN CB" />
            <Chip x={117} y={28} w={41} h={45} label="PDH" />
            <Chip x={211} y={16} w={40} h={22} label="CPU" />
            <Chip x={208} y={65} w={55} h={22} label="MOTOR CTRL" />
            <g fill="currentColor">
              {[36, 44, 53, 62].map((y) => (
                <g key={y}>
                  <rect x="114" y={y} width="5" height="3" />
                  <rect x="155" y={y} width="5" height="3" />
                </g>
              ))}
            </g>
          </>
        ) : ['power', 'logs'].includes(kind) ? (
          <>
            <g stroke="currentColor" opacity=".23" fill="none">
              <path d="M22 18v69h229M22 34h229m-229 18h229m-229 18h229" strokeDasharray="3 4" />
            </g>
            <path
              d="M23 34h41l3 3h16l3-4h12l4 1 5 32 4-5 4 2 4-5 6 2 6-1 5 2 6-11 6 2 4-5 6 1 5-9 6 1 6-2 6 1 7-4h64"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <text x="23" y="18">
              V
            </text>
            <text x="244" y="99">
              t
            </text>
            <circle cx="107" cy="66" r="3" fill="currentColor" />
          </>
        ) : (
          <>
            <g stroke="currentColor" fill="none">
              <path d="M32 50h205M32 57h205" strokeWidth="1.4" />
              {[53, 109, 162, 216].map((x, i) => (
                <g key={x}>
                  <path d={i % 2 === 0 ? `M${x} 50V30m5 27V30` : `M${x} 50v24m5-17v17`} />
                  <circle cx={x} cy="50" r="2" fill="currentColor" />
                </g>
              ))}
            </g>
            <Chip x={35} y={12} w={41} h={19} label="CTRL" />
            <Chip x={91} y={74} w={41} h={19} label="ID 01" />
            <Chip x={143} y={12} w={41} h={19} label="ID 02" />
            <Chip x={197} y={74} w={41} h={19} label="ID 03" />
            <text x="14" y="54">
              H
            </text>
            <text x="242" y="60">
              L
            </text>
          </>
        )}
      </g>
    </svg>
  )
}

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
      <rect x={x} y={y} width={w} height={h} rx={2} fill="var(--panel)" stroke="var(--muted)" />
      <text x={x + w / 2} y={y + h / 2 + 3.2} textAnchor="middle" fill="var(--text)">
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
  return (
    <svg viewBox="0 0 270 112" className={'bench-art art-' + kind} aria-hidden="true">
      <g fontSize="9" fontFamily="monospace" fill="currentColor" strokeLinejoin="round">
        {!['wiring', 'power', 'can', 'logs'].includes(kind) ? (
          <g color="var(--signal)">
            <DetailArt kind={kind} />
          </g>
        ) : kind === 'wiring' ? (
          <>
            <g fill="none" strokeWidth="1.7">
              <path
                stroke="var(--signal)"
                d="M40 52H48V35H57 M100 35H113V44H123 M164 40H180L192 28H210 M164 64H183L194 75H210"
              />
              <path
                stroke="var(--muted)"
                d="M40 64H108V59H123 M164 48H183L196 35H210 M164 72H179L190 82H210"
                strokeDasharray="4 2"
              />
            </g>
            <Chip x={4} y={43} w={36} h={30} label="BAT" />
            <Chip x={57} y={23} w={43} h={24} label="MAIN CB" />
            <Chip x={123} y={26} w={41} h={60} label="PDH" />
            <Chip x={210} y={18} w={54} h={26} label="CPU" />
            <Chip x={210} y={66} w={59} h={26} label="MOTOR CTRL" />
            {[40, 48, 64, 72].map((y, i) => (
              <g key={y} fill={i % 2 ? 'var(--muted)' : 'var(--signal)'}>
                <rect x="161" y={y - 2} width="6" height="4" />
                <rect x="208" y={[26, 33, 73, 80][i]} width="5" height="4" />
              </g>
            ))}
            <circle cx="123" cy="44" r="2.5" fill="var(--signal)" />
            <circle cx="123" cy="59" r="2.5" fill="var(--muted)" />
          </>
        ) : ['power', 'logs'].includes(kind) ? (
          <>
            <g stroke="var(--muted)" opacity=".38" fill="none">
              <path d="M23 19v72h232M23 33h232M23 52h232M23 71h232" strokeDasharray="3 4" />
              <path d="M23 16v75h232M96 16v75" />
            </g>
            <path
              d="M23 33h35l3 4h15l3-4h11l6 40 5-10 5 3 6-8 5 4 5-3 5 2 7-12 6 3 6-6 6 3 7-9 7 3 8-5 6 1 7-6h68"
              fill="none"
              stroke="var(--signal)"
              strokeWidth="2"
            />
            <text x="8" y="21">
              V
            </text>
            <text x="251" y="103">
              t
            </text>
            <circle cx="96" cy="73" r="4" fill="var(--signal)" stroke="var(--rail)" />
          </>
        ) : (
          <>
            <g stroke="var(--signal)" fill="none">
              <path d="M27 51h216" strokeWidth="1.7" />
              <path d="M27 61h216" strokeWidth="1.7" strokeDasharray="5 2" />
              {[47, 103, 159, 215].map((x, i) => (
                <g key={x}>
                  <path d={i % 2 === 0 ? `M${x} 51V35m8 26V35` : `M${x} 51v26m8-16v16`} />
                  <circle cx={x} cy="51" r="2" fill="var(--signal)" />
                  <circle cx={x + 8} cy="61" r="2" fill="var(--signal)" />
                </g>
              ))}
            </g>
            <Chip x={28} y={13} w={46} h={22} label="CTRL" />
            <Chip x={84} y={77} w={46} h={22} label="ID 01" />
            <Chip x={140} y={13} w={46} h={22} label="ID 02" />
            <Chip x={196} y={77} w={46} h={22} label="ID 03" />
            <text x="13" y="54">
              H
            </text>
            <text x="250" y="64">
              L
            </text>
          </>
        )}
      </g>
    </svg>
  )
}

import { RevMark, TalonMarks, CtrMark } from '../../hardware/HardwareMarks'
import { SystemcoreDetails } from '../../components/ControllerDrawing'
import { Fastener as Screw } from '../../hardware/HardwareMaterials'
import { faceOffset } from '../../hardware/systemcoreLayout'
import { encoderMount } from '../../hardware/mk5iLayout'
import { turnTransform } from '../../hardware/orientation'
import { memo, type ReactNode } from 'react'
import type { Architecture, DeviceKind, QuarterTurn } from '../../types/contracts'
import { faceHeight, faceWidth, faceWindow, hardwarePorts } from './hardwarePorts'
import {
  branchProfiles,
  legacyPdpBranches,
  architectureProfiles,
  hardwareProfiles,
} from '../../hardware/profiles'

// Both the artwork and the interactive contacts use the same hardware coordinates.
const metal = '#a1acae'
const shell = 'url(#wf-black)'
const dark = '#141b20'
const edge = '#74828a'
const red = '#e75c61'
const amber = '#e2a54e'
const green = '#95bf75'

function Label({
  x,
  y,
  children,
  size = 7,
  fill = '#dce4e5',
}: {
  x: number
  y: number
  children: ReactNode
  size?: number
  fill?: string
}) {
  return (
    <text
      x={x}
      y={y}
      fill={fill}
      fontSize={size}
      fontWeight="700"
      fontFamily="var(--font-sans)"
      letterSpacing=".25"
      textAnchor="middle"
    >
      {children}
    </text>
  )
}

function Case({
  x,
  y,
  w,
  h,
  fill = shell,
  bevel = 3,
}: {
  x: number
  y: number
  w: number
  h: number
  fill?: string
  bevel?: number
}) {
  const path = `M${x + bevel} ${y}h${w - 2 * bevel}l${bevel} ${bevel}v${h - 2 * bevel}l-${bevel} ${bevel}h-${w - 2 * bevel}l-${bevel} -${bevel}v-${h - 2 * bevel}Z`
  return (
    <g stroke={edge}>
      <path d={path} transform="translate(0 3)" fill="#192127" />
      <path d={path} fill={fill} />
    </g>
  )
}

function Socket({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={metal} />
      <rect x={x + 1.5} y={y + 1.5} width={w - 3} height={h - 3} fill={dark} />
      <path d={`M${x + w * 0.28} ${y + h - 3}h${w * 0.44}`} stroke="#a99877" strokeWidth="1" />
    </g>
  )
}

function Battery() {
  return (
    <g>
      <path d="M32 23L44 11H144V81L131 95H32Z" fill="#101113" stroke="#55565a" strokeWidth=".55" />
      <path d="M131 24L144 11V81L131 95Z" fill="#222326" />
      <path d="M32 24H131V94H32Z" fill="url(#wf-graphite)" />
      <path d="M31 22L43 9H144L131 22Z" fill="#36383b" stroke="#727379" strokeWidth=".45" />
      <path d="M31 22H131L144 9V15L131 28H31Z" fill="#101113" />
      <path d="M31 22H131L144 9M33 29H130M34 93H130" fill="none" stroke="#626469" strokeWidth=".52" />
      <path d="M38 21l8-8h16l-8 8Z" fill="#0d0f11" />
      <path d="M101 21l9-9h21l-8 9Z" fill="#b31c1c" />
      <path d="M60 16l7-8h47l-8 8v7H60Z" fill="#27292d" stroke="#0c0c0c" strokeWidth=".5" />
      <path d="M63 18h17v5H63Zm22 0h17v5H85Z" fill="#0a0a0b" />
      {[47, 116].map((x) => (
        <g key={x}>
          <path
            d={`M${x - 7} 20V13l5-5h10v8l-5 4Z`}
            fill="url(#wf-alloy)"
            stroke="#888"
            strokeWidth=".5"
          />
          <path
            d={`M${x - 7} 13h10l5-5`}
            fill="none"
            stroke="white"
            strokeOpacity=".65"
            strokeWidth=".6"
          />
        </g>
      ))}
      <Label x={47} y={35} size={7}>
        −
      </Label>
      <Label x={117} y={35} size={7} fill="#ff7364">
        +
      </Label>
      <g fill="#b4b8bb" fontFamily="var(--font-sans)">
        <text x="38" y="55" fontWeight="700" fontSize="14">
          12 V
        </text>
        <text x="40" y="61" fontWeight="600" fontSize="4" letterSpacing=".6">
          SLA BATTERY
        </text>
        <text x="80" y="47" fontWeight="600" fontSize="5">
          SEALED LEAD-ACID
        </text>
        <text x="80" y="53" fontSize="3.8">
          RECHARGEABLE
        </text>
        <path d="M80 56h43v12H80ZM80 62h43M99 56v12" fill="none" stroke="#939699" strokeWidth=".28" />
        <g fontSize="3.15">
          <text x="81" y="60.3">
            NOMINAL
          </text>
          <text x="101" y="60.3">
            12 V DC
          </text>
          <text x="81" y="66.3">
            TYPE
          </text>
          <text x="101" y="66.3">
            SLA
          </text>
          <text x="40" y="80">
            Sealed lead-acid
          </text>
          <text x="40" y="84">
            Rechargeable battery
          </text>
        </g>
        <rect x="83" y="75" width="38" height="11" rx=".7" />
        {Array.from({ length: 22 }, (_, i) => (
          <rect
            key={i}
            x={85 + i * 1.55}
            y="76"
            width={i % 3 ? 0.55 : 1.25}
            height={i % 5 ? 7 : 9}
            fill="#18181a"
          />
        ))}
      </g>
    </g>
  )
}

function Breaker({ open }: { open: boolean }) {
  return (
    <g>
      <rect x="53" y="6" width="74" height="105" rx="7" fill="#090a0b" />
      <rect
        x="53"
        y="4"
        width="74"
        height="104"
        rx="7"
        fill="url(#wf-motor)"
        stroke="#49494a"
        strokeWidth=".6"
      />
      {[
        [65, 16],
        [114, 97],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="5.7" fill="url(#wf-bore)" stroke="#48494a" strokeWidth=".5" />
      ))}
      {[
        [108, 17],
        [71, 100],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="10.5" fill="#111113" stroke="#37383a" />
          <circle cx={x} cy={y} r="8.3" fill="url(#wf-alloy)" />
          <circle cx={x} cy={y} r="6.3" fill="#161719" />
        </g>
      ))}
      <rect x="52" y="26" width="76" height="62" rx="6" fill="#0c0d0e" />
      <rect
        x="52"
        y="24"
        width="76"
        height="60"
        rx="5"
        fill="url(#wf-plastic)"
        stroke="#54555a"
        strokeWidth=".65"
      />
      {[
        [59, 31],
        [121, 31],
        [59, 77],
        [121, 77],
      ].map(([x, y]) => (
        <circle
          key={x + '-' + y}
          cx={x}
          cy={y}
          r="3.7"
          fill="url(#wf-black)"
          stroke="#161617"
          strokeWidth=".6"
        />
      ))}
      <g
        fill="#ddcc71"
        fontFamily="var(--font-sans)"
        fontSize="3.9"
        fontWeight="500"
        textAnchor="middle"
      >
        <text x="90" y="32">
          120 AMPERE
        </text>
        <text x="90" y="38">
          THERMAL CIRCUIT BREAKER
        </text>
        <text x="90" y="73">
          IGNITION PROTECTED
        </text>
        <text x="90" y="78">
          WATERPROOF
        </text>
      </g>
      <rect x="56" y="44" width="68" height="20" rx="8" fill="#0b0b0c" />
      <path
        d={open ? 'M72 58L77 49 104 79 94 84Z' : 'M66 58H100V66H66Z'}
        fill="#18191c"
        stroke="#57595a"
        strokeWidth=".6"
      />
      <rect
        x="56"
        y="41"
        width="68"
        height="17"
        rx="8"
        fill="#36373a"
        stroke="#595a5b"
        strokeWidth=".6"
      />
      <rect x="103" y="45" width="16" height="11" rx="5" fill="#7e1014" stroke="#140e0f" />
      <rect
        x="104"
        y={open ? 46 : 42}
        width="14"
        height="9"
        rx="4.4"
        fill="#ec2d35"
        stroke="#fe6062"
        strokeWidth=".45"
      />
      <Label x={90} y={17} size={5}>
        BAT
      </Label>
      <Label x={91} y={100} size={5}>
        AUX
      </Label>
    </g>
  )
}

// REV-11-1850 face. The low-current block and the high-current banks
// share their centre lines with the wire handles in hardwarePorts.ts.
function Lever({
  x,
  y,
  left = false,
  small = false,
}: {
  x: number
  y: number
  left?: boolean
  small?: boolean
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${(left ? 1 : -1) * (small ? 0.55 : 1)} ${small ? 0.54 : 1})`}
    >
      <path d="M-9 -2.5Q-11 -2.5 -11 0T-9 2.9H9V-2.5Z" fill="#411b09" />
      <path
        d="M-10 -1.6Q-10 -2.9 -8 -2.9H1L6 -1.9H8V1.9H6L1 2.7H-8Q-10 2.7 -10 1.3Z"
        fill="url(#wf-orange)"
        stroke="#feae48"
        strokeWidth=".35"
      />
      <path d="M-8 -2.5H1L6 -1.5" fill="none" stroke="#ffc885" strokeWidth=".4" />
    </g>
  )
}
function Hub() {
  const pins = hardwarePorts('pdh', 'systemcore')
  return (
    <g>
      <rect x="42" y="4" width="96" height="190" rx="5" fill="#0c0d0e" stroke="#676769" />
      <rect
        x="48"
        y="2"
        width="84"
        height="191"
        rx="2"
        fill="url(#wf-black)"
        stroke="#6b6b6d"
        strokeWidth=".6"
      />
      {[46, 134].map((x) => (
        <g key={x}>
          <circle cx={x} cy="8" r="2.4" fill="url(#wf-bore)" />
          <circle cx={x} cy="188" r="2.4" fill="url(#wf-bore)" />
        </g>
      ))}
      <RevMark x={69} y={7} width={11} />
      <Label x={101} y={10} size={3.2}>
        POWER DISTRIBUTION HUB
      </Label>
      {branchProfiles.map(({ channel, physicalChannel }) => {
        if (typeof physicalChannel !== 'number') return null
        const p = pins['out' + channel],
          n = pins['return' + channel],
          left = p.side === 'left',
          y = (p.y + n.y) / 2
        if (physicalChannel >= 20)
          return (
            <g key={channel}>
              <rect x="41" y={y - 3.8} width="34" height="7.6" fill="#111215" />
              <Lever x={46} y={y - 1.95} small left />
              <Lever x={46} y={y + 1.95} small left />
              <rect
                x="52"
                y={y - 3.25}
                width="8"
                height="6.5"
                fill={physicalChannel === 23 ? '#ee5039' : '#d9dbde'}
              />
              <Label x={56} y={y + 1.55} size={4} fill="#0b0c0d">
                {physicalChannel}
              </Label>
              <rect
                x="61"
                y={y - 1.6}
                width="12"
                height="3.2"
                fill="#020303"
                stroke="#65676b"
                strokeWidth=".45"
              />
              <path d={`M63 ${y}h3m2 0h3`} stroke="#a29881" strokeWidth=".65" />
            </g>
          )
        return (
          <g key={channel}>
            <g transform={left ? undefined : 'translate(180 0) scale(-1 1)'}>
              <rect x="41" y={y - 6.2} width="18" height="12.4" fill="#0f1012" />
              <rect x="44" y={(left ? p : n).y - 2.9} width="14" height="5.8" fill="#e33723" />
              <path d={`M60 ${y - 4.4}h22q2 0 2 2v3q0 2-2 2H68v2H60Z`} fill="url(#wf-ivory)" />
              {[67, 75].map((x) => (
                <g key={x}>
                  <rect x={x} y={y - 2.8} width="7.6" height="3.5" rx=".9" fill="#090a0b" />
                  <path
                    d={`M${x + 1} ${y - 2.4}v2.2h5.6v-2.2`}
                    stroke="#777570"
                    fill="none"
                    strokeWidth=".4"
                  />
                </g>
              ))}
            </g>
            <Lever x={p.x} y={p.y} left={left} />
            <Lever x={n.x} y={n.y} left={left} />
            <Label x={left ? 63.5 : 116.5} y={y + 1.6} size={3.9} fill="#18191b">
              {physicalChannel}
            </Label>
          </g>
        )
      })}
      <rect x="77" y="143" width="59" height="32" rx="3" fill="url(#wf-graphite)" stroke="#090a0c" />
      <rect x="80" y="148" width="27" height="15" rx="2" fill="#08090b" stroke="#505054" />
      <g fill="none" stroke="#736e61" strokeWidth=".78" transform="translate(84 151) skewX(-5)">
        {[0, 7.3, 14.6].map((x) => (
          <path
            key={x}
            transform={`translate(${x} 0)`}
            d="M.6 0h4M0 .6v3.1M5 .6v3.1M.6 4.4h4M0 5v3.2M5 5v3.2M.6 8.9h4"
          />
        ))}
      </g>
      <RevMark x={121} y={153} width={15} />
      <Label x={93} y={169} size={2.55}>
        BATTERY VOLTAGE
      </Label>
      <Label x={121} y={169} size={2.55}>
        BATTERY INPUT
      </Label>
      <Socket x={47} y={179} w={6} h={10} />
      <Socket x={56} y={178} w={21} h={14} />
      <Label x={66} y={196} size={3.8}>
        CAN
      </Label>
      <Socket x={80} y={179} w={7} h={10} />
      <Socket x={90} y={178} w={10} h={12} />
      {[111, 128].map((x, i) => (
        <g key={x}>
          <rect x={x - 8} y="173" width="16" height="21" rx="1" fill={i ? '#111214' : '#bf2614'} />
          <rect
            x={x - 5}
            y="176"
            width="10"
            height="24"
            rx="2"
            fill="url(#wf-orange)"
            stroke="#f38625"
            strokeWidth=".5"
          />
          <Label x={x} y={197.5} fill="#502306" size={5}>
            {i ? '−' : '+'}
          </Label>
        </g>
      ))}
    </g>
  )
}
function Distribution({ hub }: { hub: boolean }) {
  if (hub) return <Hub />
  const kind = 'pdp'
  const pins = hardwarePorts(kind, 'systemcore')
  const height = faceHeight(kind)
  const channels = legacyPdpBranches
  return (
    <g>
      <Case x={24} y={4} w={132} h={height - 13} fill="#2f3539" />
      {[29, 151].map((x) => (
        <g key={x}>
          <Screw x={x} y={9} />
          <Screw x={x} y={height - 14} />
        </g>
      ))}
      <Label x={90} y={25} size={5}>
        CTRE POWER DISTRIBUTION PANEL
      </Label>
      {channels.map(({ channel, physicalChannel }) => {
        if (typeof physicalChannel !== 'number' || physicalChannel >= 16) return null
        const p = pins['out' + channel],
          n = pins['return' + channel]
        const y = (p.y + n.y) / 2,
          left = p.side === 'left'
        return (
          <g key={channel}>
            {[p, n].map((pin, i) => (
              <g key={i}>
                <rect
                  x={pin.x - 9}
                  y={pin.y - 2.9}
                  width="18"
                  height="5.8"
                  fill={i ? '#131317' : '#ce1c24'}
                />
              </g>
            ))}
            <rect x={left ? 47 : 101} y={y - 3} width="32" height="6" fill="#a1c751" />
            <rect x={left ? 57 : 103} y={y - 1.8} width="20" height="3.6" fill={dark} />
            <Label x={left ? 52 : 128} y={y + 2} size={5.2} fill={dark}>
              {physicalChannel}
            </Label>
          </g>
        )
      })}
      <g>
        <Socket x={62} y={9} w={52} h={11} />
        <path d="M42 151h49v20H42Z" fill={dark} stroke={edge} />
        <Label x={55} y={158} size={7}>
          −
        </Label>
        <Label x={79} y={158} size={7} fill={red}>
          +
        </Label>
        <Socket x={129} y={149} w={15} h={21} />
        <Label x={118} y={163} size={5}>
          CAN
        </Label>
      </g>
    </g>
  )
}

function Systemcore() {
  return (
    <g transform={`translate(${faceOffset.x} ${faceOffset.y})`}>
      <image href="/assets/systemcore-face.png" width="135.5" height="71.5" />
      <SystemcoreDetails />
    </g>
  )
}

function Rio({ second }: { second: boolean }) {
  return (
    <g>
      <Case x={46} y={5} w={89} h={66} fill={second ? '#596570' : '#474e52'} />
      <Socket x={47} y={9} w={10} h={18} />
      <Socket x={60} y={5} w={10} h={19} />
      <Socket x={72} y={8} w={9} h={8} />
      <Socket x={85} y={8} w={10} h={4} />
      <Socket x={85} y={13} w={10} h={4} />
      <Socket x={100} y={8} w={13} h={10} />
      {second && <path d="M81 6h2v12h-2Z" fill={dark} />}
      {[21, 25, 29, 33, 37].map((y) => (
        <path key={y} d={`M119 ${y}h4`} stroke={y === 21 ? green : metal} strokeWidth="1" />
      ))}
      {[51, 126].map((x) => (
        <g key={x}>
          <rect x={x} y="27" width="5" height="30" fill={dark} />
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={`M${x + 1} ${29 + i * 2.7}h3`} stroke="#ae995b" />
          ))}
        </g>
      ))}
      <Label x={90} y={38} size={8}>
        {second ? 'roboRIO 2.0' : 'roboRIO'}
      </Label>
      <Socket x={75} y={45} w={32} h={6} />
      {[66, 77, 88, 99].map((x) => (
        <Socket key={x} x={x} y={61} w={10} h={6} />
      ))}
      <circle cx="118" cy="64" r="2" fill="#7599ae" />
      <circle cx="126" cy="64" r="2" fill="#7599ae" />
    </g>
  )
}

function InsulatedLead({ d, color }: { d: string; color: string }) {
  return (
    <g fill="none" strokeLinejoin="round">
      <path d={d} stroke="#0f1519" strokeWidth="6.5" />
      <path d={d} stroke={color} strokeWidth="4.9" />
      <path d={d} transform="translate(-.8)" stroke="#fff" strokeOpacity=".22" strokeWidth=".7" />
    </g>
  )
}

function Spark() {
  return (
    <g>
      <InsulatedLead d="M82 37V25L73 16V8" color="#d94741" />
      <InsulatedLead d="M94 37V8" color="#353a40" />
      <InsulatedLead d="M106 37V25l9-9V8" color="#e3e5dc" />
      <InsulatedLead d="M88 137v15l-3 7v5" color="#d94741" />
      <InsulatedLead d="M103 137v12l12 10v5" color="#353a40" />
      <path d="M77 136v7l-15 6H47l-10-13H26" fill="none" stroke="#dbb950" strokeWidth="2.4" />
      <path d="M80 136v10l-16 6H47l-11-5H26" fill="none" stroke="#71a779" strokeWidth="2.4" />
      <path d="M59 37l5-6h57l6 5v99l-8 7H62l-5-6Z" fill="#272d32" stroke="#171d21" strokeWidth="2" />
      <path d="M59 35l6-5h54l5 5v99l-6 5H65l-6-5Z" fill="#d0d4ce" stroke="#77827f" />
      <path d="M64 35l4-3h47l5 4v95l-4 4H68l-4-4Z" fill="url(#wf-ivory)" />
      <path d="M59 42h5v11h-5m0 64h5v12h-5m61-87h4v11h-4m0 64h4v12h-4" fill="#afb5b1" />
      <Label x={82} y={41} size={5} fill="#252d30">
        A
      </Label>
      <Label x={94} y={41} size={5} fill="#252d30">
        B
      </Label>
      <Label x={106} y={41} size={5} fill="#252d30">
        C
      </Label>
      <rect x="79" y="47" width="28" height="9" fill="#434744" stroke="#a0a29a" />
      <rect x="81" y="48" width="24" height="7" fill="#1b2020" />
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i} fill="#ad9d78">
          <rect x={83 + 4.4 * i} y="50" width="1.3" height="1.2" />
          <rect x={83 + 4.4 * i} y="53" width="1.3" height="1.2" />
        </g>
      ))}
      <rect x="69" y="70" width="46" height="26" fill="#1e2223" />
      <RevMark x={92} y={71} width={14} />
      <path d="M72 79h39m-39 12h14" stroke="#e4e8e6" strokeWidth="1" />
      <Label x={92} y={88} size={9.4}>
        SPARK
      </Label>
      <Label x={102} y={94} size={5.8}>
        MAX
      </Label>
      <circle cx="77" cy="120" r="2.4" fill="#3c5241" stroke="#abb4a9" />
      <circle cx="105" cy="120" r="2.6" fill="#5d554d" stroke="#aaa79e" />
      <Label x={85} y={133} size={5} fill="#262a2b">
        V+
      </Label>
      <Label x={106} y={133} size={5} fill="#262a2b">
        V−
      </Label>
      <path d="M62 29l2-3h10l3 3v6H62Z" fill="#e5e4da" stroke="#6e7776" />
      <path d="M58 18l6 8" stroke="#929d9f" strokeWidth=".65" />
      <path d="M109 51h17" stroke="#818987" strokeWidth=".6" />
      <Label x={141} y={53} size={4.1}>
        DATA
      </Label>
      <Label x={77} y={126} size={2.9} fill="#393e3c">
        STATUS
      </Label>
      <Label x={105} y={126} size={2.9} fill="#393e3c">
        MODE
      </Label>
      <path d="M66 136h15v6H66Z" fill="#e0ded0" stroke="#777c78" />
      <path d="M69 138h9m-9 2h9" stroke="#726c5f" strokeWidth=".7" />
      <rect x="108" y="136" width="11" height="4.8" rx="2.2" fill="#202628" stroke="#a7ada8" />
      <path d="M111 138.5h5" stroke="#959487" strokeWidth="1" />
      <Label x={45} y={17} size={4.5}>
        ENCODER
      </Label>
      <Label x={26} y={128} size={4.5}>
        CAN
      </Label>
      <Label x={137} y={141} size={4.5}>
        USB-C
      </Label>
    </g>
  )
}

function Kraken() {
  return (
    <g>
      <circle cx="90" cy="54" r="49" fill="#545558" />
      <circle cx="90" cy="54" r="48" fill="#0f1012" />
      <path
        d="M44 47Q45 22 63 14Q90 1 117 14Q135 23 136 47V72L116 101Q113 106 107 106H73Q67 106 64 101L44 72Z"
        fill="#222326"
        stroke="#68696b"
        strokeWidth=".5"
      />
      <path d="M45 43Q46 18 74 11H106Q133 18 135 43V64H45Z" fill="url(#wf-motor)" />
      {[15, 20, 25, 30, 35].map((y, i) => (
        <g key={y}>
          <rect x={70 - 5 * i} y={y} width={40 + 10 * i} height="3.45" rx="1.72" fill="#070709" />
          <path d={`M${71 - 5 * i} ${y + 3.5}h${38 + 10 * i}`} stroke="#6a6b6c" strokeWidth=".47" />
        </g>
      ))}
      <path d="M44 43H136V62H44Z" fill="#38393b" />
      <path d="M44 43H136" stroke="#646568" strokeWidth=".58" />
      <path d="M44 62H136" stroke="#111214" strokeWidth=".8" />
      <path
        d="M44 63H136V67L129 77 112 104H68L51 77 44 67Z"
        fill="url(#wf-motor)"
        stroke="#151518"
        strokeWidth=".6"
      />
      <path d="M46 63h15m58 0h15" stroke="#adf6a8" strokeWidth="2.3" />
      <Screw x={56} y={69} r={3.4} />
      <Screw x={124} y={69} r={3.4} />
      <TalonMarks />
      <path
        d="M56 82L61 75H70L76 86H104L110 75H119L124 82L110 104H70Z"
        fill="#141518"
        stroke="#504f52"
        strokeWidth=".85"
      />
      {[
        [65, 83, 8],
        [115, 83, 8],
      ].map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="url(#wf-bore)" />
          <circle cx={x} cy={y} r={r - 0.8} fill="url(#wf-brass)" />
        </g>
      ))}
      <rect
        x="73"
        y="87"
        width="34"
        height="12"
        rx="1.4"
        fill="#0f0f10"
        stroke="#474749"
        strokeWidth=".7"
      />
      {[80, 100].map((x) => (
        <g key={x}>
          <rect
            x={x - 5.5}
            y="88"
            width="11"
            height="10"
            rx=".8"
            fill="#dddfdb"
            stroke="#acaba6"
            strokeWidth=".5"
          />
          <path d={`M${x - 2.4} 88h4.8v-2h-4.8Z`} fill="#fcfdf9" />
        </g>
      ))}
      <Label x={55} y={83} size={8}>
        −
      </Label>
      <Label x={125} y={83} size={8} fill="#ff6b60">
        +
      </Label>
      <Label x={80} y={103} size={5} fill={amber}>
        H
      </Label>
      <Label x={100} y={103} size={5} fill={green}>
        L
      </Label>
    </g>
  )
}

function Neo({ compact = false }: { compact?: boolean }) {
  return (
    <g>
      <g transform={compact ? 'translate(21 9) scale(.78)' : undefined}>
        <circle cx="75" cy="39" r="31" fill="#727579" stroke={edge} />
        <path
          d="M53 19l12-8h21l12 8 7 14-2 18-10 13-16 5-18-5-11-14-2-18Z"
          fill="url(#wf-motor)"
          stroke={metal}
        />
        {[
          [-17, -15],
          [17, -15],
          [-17, 15],
          [17, 15],
        ].map(([x, y]) => (
          <Screw key={x + ',' + y} x={75 + x} y={39 + y} r={2.5} />
        ))}
        <Label x={74} y={39} size={11}>
          NEO
        </Label>
        <Label x={74} y={48} size={5} fill={amber}>
          {compact ? '550' : 'BRUSHLESS'}
        </Label>
      </g>
      <g fill="none" strokeWidth="3.5">
        <path d="M96 26l17 1 26-7h24" stroke={red} />
        <path d="M101 34h62" stroke="#697479" />
        <path d="M100 41l20 1 19 6h24" stroke="#ced6d5" />
        <path d="M94 53l23 1 21 14h16" stroke="#9a88aa" strokeWidth="5" />
      </g>
      <Socket x={147} y={62} w={15} h={12} />
    </g>
  )
}

function CameraModule() {
  return (
    <g>
      <Case x={42} y={15} w={87} h={48} fill="url(#wf-black)" />
      <path d="M47 22h70v33H47Z" fill="#273339" stroke={edge} />
      <circle cx="78" cy="38" r="17" fill="#172127" stroke={metal} />
      <circle cx="78" cy="38" r="11" fill="url(#wf-bore)" stroke="#626e79" />
      <circle cx="75" cy="35" r="3" fill="#83959e" />
      <Socket x={129} y={21} w={13} h={27} />
      <path d="M65 64v5h27v-5m-33 7h40" fill="none" stroke={edge} strokeWidth="2" />
      <Screw x={50} y={29} />
      <Screw x={114} y={49} />
    </g>
  )
}

function Radio() {
  return (
    <g>
      <rect
        x="40"
        y="5"
        width="100"
        height="63"
        rx="4"
        fill="#0d0f11"
        stroke="#42474b"
        strokeWidth=".6"
      />
      <path
        d="M41 45V9Q41 4 45 4H135Q139 4 139 9V45Z"
        fill="#26292c"
        stroke="#57595c"
        strokeWidth=".5"
      />
      <path d="M43 6h93M42 44h96" stroke="#66696a" strokeOpacity=".5" strokeWidth=".55" />
      {[45, 134].map((x) => (
        <path key={x} d={`M${x} 4v4h4V4m-4 41v-4h4v4`} fill="#0c0c0e" />
      ))}
      <rect x="43" y="12" width="8" height="27" rx="2" fill="#16181b" />
      {[15.5, 20.5, 25.5, 30.5, 35.5].map((y) => (
        <circle key={y} cx="47" cy={y} r="1.55" stroke="#9a9ea0" strokeWidth=".48" fill="#383e41" />
      ))}
      <text
        x="133"
        y="15"
        textAnchor="end"
        fill="#84898c"
        fontFamily="var(--font-sans)"
        fontWeight="700"
        fontSize="5.3"
      >
        VH-109
      </text>
      <text
        x="133"
        y="34"
        textAnchor="end"
        fill="#101214"
        stroke="#505458"
        strokeWidth=".2"
        fontFamily="var(--font-sans)"
        letterSpacing="-.2"
        fontWeight="700"
        fontSize="6"
      >
        VIVID-HOSTING
      </text>
      <rect
        x="41"
        y="46"
        width="98"
        height="20"
        rx="2"
        fill="#292d30"
        stroke="#141516"
        strokeWidth=".6"
      />
      {[58, 88].map((x, i) => (
        <g key={x}>
          <rect x={x - 11} y="48" width="22" height="16.5" rx="1.2" fill="url(#wf-alloy)" />
          <path transform={`translate(${x} 55)`} d="M-9 -5.7H9V4H5V7H-5V4H-9Z" fill="#0b0d0f" />
          <Label x={x} y={42} size={3.8}>
            AUX {i + 1}
          </Label>
        </g>
      ))}
      <rect x="109" y="48" width="22" height="16" rx="1.3" fill="#131719" />
      <path d="M111 61V51h6v-2h6v2h6v10Z" fill="#dfdfd9" stroke="#878984" strokeWidth=".5" />
      <Label x={120} y={42} size={3.8}>
        + 12 V −
      </Label>
    </g>
  )
}

function SignalLight() {
  return (
    <g>
      <path d="M82 55h16v13H82Z" fill="#101214" stroke="#4b5053" strokeWidth=".7" />
      <path d="M72 53V27a18 18 0 0 1 36 0V53Z" fill="url(#wf-amber)" stroke="#8e420f" strokeWidth=".6" />
      {Array.from({ length: 17 }, (_, i) => {
        const dx = 17.5 * Math.sin(((i - 8) * Math.PI) / 17)
        return (
          <path
            key={i}
            d={`M${90 + dx} 49V27q0-4 ${-dx * 0.24} -8`}
            fill="none"
            stroke="#6d2f08"
            strokeOpacity=".72"
            strokeWidth=".84"
          />
        )
      })}
      {[0, 1, 2, 3].map((i) => (
        <ellipse
          key={i}
          cx="90"
          cy={19 - i * 2.3}
          rx={14 - i * 3.3}
          ry={3.1 - i * 0.55}
          stroke="#ac530b"
          strokeWidth=".9"
          fill="#f69d25"
          fillOpacity=".6"
        />
      ))}
      <path d="M76 26Q86 22 104 26" stroke="#fff7bf" fill="none" strokeWidth="1.2" strokeOpacity=".66" />
      <path d="M70 48Q90 51 110 48V55Q90 61 70 55Z" fill="#853915" stroke="#502409" strokeWidth=".8" />
      <path d="M71 50Q90 53 109 50" stroke="#e47a29" fill="none" strokeWidth=".85" />
      <Label x={90} y={55.7} size={3.5}>
        WERMA
      </Label>
    </g>
  )
}

function Vision() {
  return (
    <g>
      <path d="M133 19h9l3 4v16l-3 3h-9Z" fill={dark} stroke={edge} />
      <Case x={42} y={13} w={94} h={49} fill="url(#wf-graphite)" />
      {[48, 130].map((x) => (
        <g key={x}>
          <Screw x={x} y={19} />
          <Screw x={x} y={56} />
        </g>
      ))}
      <Label x={130} y={27} size={7}>
        +
      </Label>
      <Label x={130} y={38} size={7}>
        −
      </Label>
      <Socket x={40} y={31} w={12} h={12} />
      <circle cx="90" cy="34" r="11" fill="#1b2225" stroke={metal} />
      <circle cx="90" cy="34" r="7" fill="#291d2a" stroke="#513f4a" />
      <circle cx="88" cy="32" r="2.5" fill="#998c9b" />
      <circle cx="112" cy="24" r="3.5" fill={green} />
      <circle cx="112" cy="40" r="3.5" fill={amber} />
      <Label x={89} y={56} size={5.8}>
        LIMELIGHT
      </Label>
    </g>
  )
}

function Sensor({ imu, mounted = false }: { imu: boolean; mounted?: boolean }) {
  return (
    <g>
      {imu ? (
        <g fill="none" strokeWidth="3">
          <path d="M77 52v8L57 73" stroke={red} />
          <path d="M83 52v11l-7 10" stroke="#75828a" />
          <path d="M94 52v9l10 12" stroke="#d7bb66" />
          <path d="M100 52v8l23 13" stroke="#78a67c" />
        </g>
      ) : (
        <g>
          <g fill="none" strokeWidth="2.5">
            <path d="M76 53Q79 59 70 61T56 73" stroke={red} />
            <path d="M80 53Q71 57 74 61T67 73" stroke="#768089" />
            <path d="M84 53q9 6 3 9l-5 7" stroke="#e5bc58" />
            <path d="M89 53q-8 6-2 9l7 7" stroke="#6bc597" />
            <path d="M95 53q0 8 12 9l3 7" stroke="#e5bc58" />
            <path d="M100 53q-1 5 4 9t18 7" stroke="#6bc597" />
          </g>
          {[88, 116].map((x) => (
            <g key={x}>
              <rect x={x - 10.5} y={68} width={21} height={10} fill="#202529" stroke={metal} />
              <rect x={x - 1.5} y={71} width={3} height={4} fill="#080b0c" />
            </g>
          ))}
        </g>
      )}
      {imu ? (
        <g>
          <rect
            x="61"
            y="5"
            width="55"
            height="53"
            rx="8"
            fill="url(#wf-alloy)"
            stroke="#dfdedb"
            strokeWidth=".7"
          />
          <rect x="62" y="6" width="53" height="50" rx="7" fill="url(#wf-glass)" />
          <path
            d="M64 24Q64 19 69 19Q75 19 75 13Q75 8 80 8H107Q113 8 113 14V39Q113 44 108 44Q102 44 102 50Q102 54 97 54H70Q64 54 64 48Z"
            fill="url(#wf-graphite)"
            stroke="#565759"
            strokeWidth=".4"
          />
          <Screw x={68.5} y={12.5} r={4} bright />
          <Screw x={108.5} y={50} r={4} bright />
          <Label x={93} y={15.5} size={4.9}>
            PIGEON 2.0
          </Label>
          <CtrMark x={88} y={19} width={35} />
          <path d="M76 47V39m0 8h8" fill="none" stroke="#e4e5e0" strokeWidth=".65" />
          <circle cx="76" cy="47" r="3.6" fill="#222" stroke="#eee" strokeWidth=".6" />
          <Label x={76} y={48} size={3}>
            Z
          </Label>
          <Label x={87} y={48} size={3.6}>
            X
          </Label>
          <Label x={76} y={40} size={3.6}>
            Y
          </Label>
        </g>
      ) : (
        <g>
          <path
            d="M71 53Q62 44 66 27L72 17Q78 9 89 9Q100 9 106 17L112 27Q115 44 107 53L105 59H73Z"
            fill="#747e88"
            stroke="#c4c7c9"
            strokeWidth=".6"
          />
          <path d="M72 48V30Q72 17 89 17Q106 17 106 30V48L101 56H77Z" fill="#181a1c" />
          {[78, 83, 88, 93, 98].map((x) => (
            <g key={x}>
              <rect x={x - 1.1} y="24" width="2.4" height="3.2" fill="#aba895" />
              <rect x={x - 1.1} y="48" width="2.4" height="4.2" fill="url(#wf-brass)" />
            </g>
          ))}
          <rect x="82" y="30" width="14" height="13" fill="#09090a" stroke="#888" strokeWidth=".6" />
          {[75, 103].map((x) => (
            <g key={x}>
              <rect x={x - 1} y="36" width="3" height="5" fill="#c4b4c4" />
              <circle cx={x} cy="32" r="1.5" fill="#cceeb9" />
            </g>
          ))}
          <path
            d="M71 53Q62 44 66 27L72 17Q78 9 89 9Q100 9 106 17L112 27Q115 44 107 53L105 59H73Z"
            fill="url(#wf-frost)"
            stroke="#d5dee8"
            strokeWidth=".6"
          />
          <path
            d="M67 39Q65 30 73 19Q78 12 88 11M110 43L105 55H99"
            fill="none"
            stroke="#fcfdff"
            strokeOpacity=".64"
            strokeWidth="1.15"
          />
          <g data-encoder-axis="">
            <Screw x={89} y={40} r={4.7} bright />
          </g>
          <Screw x={89} y={15} r={3.3} />
          <CtrMark x={89} y={21} width={25} />
          {mounted && (
            <g transform="rotate(45 89 40)">
              <circle
                cx="89"
                cy="40"
                r="37"
                fill="#aec2d6"
                fillOpacity=".17"
                stroke="#d5deea"
                strokeWidth=".5"
              />
              <path
                d="M58 23A35 35 0 0 1 85 5M116 63A35 35 0 0 1 99 74"
                fill="none"
                stroke="#f5f9fd"
                strokeWidth="1.2"
                strokeOpacity=".6"
              />
              {[7, 73].map((y) => (
                <g key={y}>
                  <circle cx="89" cy={y} r="6" fill="#737880" stroke="#bdc5ce" strokeWidth=".5" />
                  <Screw x={89} y={y} r={4.4} />
                </g>
              ))}
            </g>
          )}
        </g>
      )}
    </g>
  )
}

function Terminator() {
  return (
    <g>
      <path d="M18 40h145" stroke={metal} strokeWidth="3" />
      <path
        d="M53 33l4-5h7l7 4h40l6-4h7l5 5v13l-5 5h-7l-6-4H71l-7 4h-7l-4-5Z"
        fill="url(#wf-brass)"
        stroke="#dcc7a2"
      />
      {['#79523e', '#bc4349', '#79523e', '#ccaf64'].map((c, i) => (
        <path key={i} d={`M${66 + [0, 11, 22, 47][i]} 32v15`} stroke={c} strokeWidth="5" />
      ))}
    </g>
  )
}

export const HardwarePortrait = memo(function HardwarePortrait({
  kind,
  architecture,
  breakerOpen = false,
  angle = 0,
  mounted = false,
}: {
  mounted?: boolean
  angle?: QuarterTurn
  breakerOpen?: boolean
  kind: DeviceKind
  architecture: Architecture
}) {
  const drawings: Record<DeviceKind, ReactNode> = {
    battery: <Battery />,
    breaker: <Breaker open={breakerOpen} />,
    pdh: <Distribution hub />,
    pdp: <Distribution hub={false} />,
    controller:
      architecture === 'systemcore' ? <Systemcore /> : <Rio second={architecture === 'rio2'} />,
    spark: <Spark />,
    talon: <Kraken />,
    neo: <Neo />,
    neo550: <Neo compact />,
    camera: <CameraModule />,
    rsl: <SignalLight />,
    radio: <Radio />,
    vision: <Vision />,
    pigeon2: <Sensor imu />,
    cancoder: <Sensor imu={false} mounted={mounted} />,
    terminator: <Terminator />,
  }
  const label =
    kind === 'controller' ? architectureProfiles[architecture].label : hardwareProfiles[kind].label
  const h = faceHeight(kind)
  const size = faceWindow(kind, angle, mounted)
  const mount =
    mounted && kind === 'cancoder'
      ? ` rotate(${encoderMount.degrees} ${encoderMount.x} ${encoderMount.y})`
      : ''
  return (
    <svg
      viewBox={`${size.x} ${size.y} ${size.width} ${size.height}`}
      role="img"
      aria-label={label + ' hardware drawing'}
      strokeLinejoin="miter"
      strokeLinecap="butt"
    >
      <g transform={turnTransform(faceWidth, h, angle) + mount}>
        {drawings[kind]}
        {Object.entries(hardwarePorts(kind, architecture)).map(([id, p]) => {
          const tinned = kind === 'spark' && (id === 'pos' || id === 'neg' || id.startsWith('phase-'))
          const round =
            (kind === 'talon' && !id.startsWith('can')) || kind === 'breaker' || kind === 'battery'
          const color = ['ethernet', 'aux1', 'aux2'].includes(id)
            ? '#70bfff'
            : id === 'rsl'
              ? amber
              : id === 'encoder'
                ? '#bc9acc'
                : id.endsWith('high')
                  ? '#e5bc58'
                  : id.endsWith('low')
                    ? '#6bc597'
                    : id === 'neg' || id.startsWith('return') || id === 'phase-b'
                      ? '#9da6aa'
                      : id === 'phase-c'
                        ? '#e1e3db'
                        : '#e3655d'
          const r = p.diameter / 2
          const jack = ['ethernet', 'aux1', 'aux2'].includes(id)
          const lever = kind === 'pdh' && !id.startsWith('can')
          const inset = lever || (jack && kind === 'radio')
          return (
            <g key={id} transform={`translate(${p.x} ${p.y})`}>
              <rect
                data-socket={id}
                x={-r}
                y={-r}
                width={2 * r}
                height={2 * r}
                rx={round ? r : 0}
                fill={inset ? 'transparent' : 'url(#wf-bore)'}
                stroke={color}
                strokeWidth={inset ? 0 : 0.78}
              />
              {jack ? (
                <g transform={kind === 'radio' ? 'scale(2 1.65)' : undefined}>
                  <path
                    d={`M${-r * 0.8} ${-r * 0.64}h${r * 1.6}v${r * 0.91}h${-r * 0.4}v${r * 0.37}h${-r * 0.8}v${-r * 0.37}h${-r * 0.4}Z`}
                    fill="#121b20"
                    stroke="#94afb8"
                    strokeWidth=".5"
                  />
                  {Array.from({ length: 8 }, (_, i) => (
                    <path
                      key={i}
                      d={`M${-r * 0.65 + i * r * 0.18} ${-r * 0.55}v${r * 0.48}`}
                      stroke="#d1b478"
                      strokeWidth=".45"
                    />
                  ))}
                </g>
              ) : lever ? (
                <circle r={r * 0.4} fill="#30180c" stroke="#dc6b10" strokeWidth=".32" />
              ) : id === 'encoder' ? (
                <>
                  <rect x={-r + 0.5} y={-r + 1} width={2 * r - 1} height={2 * r - 2} fill="#e4e0d5" />
                  {Array.from({ length: 6 }, (_, i) => (
                    <path
                      key={i}
                      d={`M${-r + 1.2 + (i * (2 * r - 2.4)) / 5} -1.7v3.4`}
                      stroke="#665e50"
                      strokeWidth=".65"
                    />
                  ))}
                </>
              ) : tinned ? (
                <g>
                  <rect x={-r * 0.67} y={-r * 0.95} width={r * 1.34} height={r * 1.9} fill="#b7b5a5" />
                  {[-0.6, 0, 0.6].map((k) => (
                    <path
                      key={k}
                      d={`M${k * r} ${-r * 0.72}l${r * 0.4} ${r * 1.42}`}
                      stroke="#e2ddc7"
                      strokeWidth=".6"
                    />
                  ))}
                </g>
              ) : round ? (
                <>
                  <Screw x={0} y={0} r={r * 0.77} bright />
                </>
              ) : (
                <>
                  <rect x={-r * 0.65} y={-r * 0.65} width={r * 1.3} height={r * 1.3} fill="#383c3c" />
                  <path d={`M${-r * 0.48} ${r * 0.25}h${r * 0.96}`} stroke="#c8ac7f" strokeWidth="1" />
                </>
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
})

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
const shell = '#364148'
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
      fontFamily="system-ui, sans-serif"
      letterSpacing=".6"
      textAnchor="middle"
    >
      {children}
    </text>
  )
}

function Screw({ x, y, r = 2 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={dark} stroke={edge} strokeWidth=".8" />
      <path d={`M${x - r / 2} ${y + r / 2}l${r} -${r}`} stroke={metal} strokeWidth=".7" />
    </g>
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
      <path d="M38 25 51 17h88l-13 8Z" fill="#babbb9" stroke="#666866" />
      <path d="M126 25l13-8v69l-13 9Z" fill="#707270" stroke="#505250" />
      <path d="M38 25h88v69l-2 2H40l-2-2Z" fill="#9c9e9c" stroke="#555755" />
      <path d="M37 25h90v7H37Zm90 0 13-8v7l-13 8Z" fill="#777977" stroke="#565856" />
      <path d="M40 33h83M41 92h81" stroke="#bec0bd" strokeWidth="1.2" />
      <path d="m39 21 7-5h15l-8 7Z" fill="#3c3f3d" />
      <path d="m105 21 9-6h16l-9 8Z" fill="#bc4843" />
      <path d="M41 21v-9l8-3h7v9l-8 4Z" fill="#bfc1be" stroke="#515451" />
      <path d="M109 20v-8l8-4h7v10l-8 4Z" fill="#c7c9c6" stroke="#515451" />
      <Label x={47} y={42} size={7} fill="#363936">
        −
      </Label>
      <Label x={117} y={42} size={7} fill="#842a27">
        +
      </Label>
      <rect x="46" y="48" width="71" height="29" fill="#e1e2de" stroke="#777a76" />
      <path d="M46 48h71v4H46Z" fill="#555956" />
      <Label x={81.5} y={64} size={10.5} fill="#303431">
        12 V SLA
      </Label>
      <Label x={81.5} y={72} size={4.1} fill="#3d413d">
        SEALED LEAD-ACID
      </Label>
    </g>
  )
}

function Breaker({ open }: { open: boolean }) {
  return (
    <g>
      <path d="M61 7h55l8 8v80l-8 14H62l-7-8V20Z" fill="#252c30" stroke={edge} />
      <path d="M58 24h66v66H56V34Z" fill="#151d21" stroke="#58636a" />
      <Screw x={68} y={15} r={4} />
      <Screw x={111} y={100} r={4} />
      {[
        [108, 17],
        [71, 100],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="9" fill="#697278" stroke={metal} />
          <path d={`M${x - 7} ${y}l3-6h8l3 6-3 6h-8Z`} fill="#343b3e" stroke={metal} />
        </g>
      ))}
      <Case x={55} y={31} w={70} h={48} fill="#303639" bevel={5} />
      {[
        [61, 37],
        [119, 37],
        [61, 73],
        [119, 73],
      ].map(([x, y]) => (
        <Screw key={x + '-' + y} x={x} y={y} r={2.6} />
      ))}
      <path d="M63 41h52l4 4v11l-5 4H66l-4-4Z" fill="#181e20" stroke="#646d72" />
      <path
        d={open ? 'M69 54l12-24 5-2 6 3-13 27Z' : 'M67 53h32l-4 5H68Z'}
        fill="#555d5d"
        stroke="#939b99"
      />
      <rect x="105" y="43" width="11" height="10" rx="2" fill="#d94f54" />
      <Label x={88} y={69} size={7} fill="#cabb7b">
        120 AMP
      </Label>
      <Label x={86} y={23} size={5.4}>
        BAT
      </Label>
      <Label x={93} y={99} size={5.4}>
        AUX
      </Label>
    </g>
  )
}

function Distribution({ hub }: { hub: boolean }) {
  const kind = hub ? 'pdh' : 'pdp'
  const pins = hardwarePorts(kind, 'systemcore')
  const height = faceHeight(kind)
  const channels = hub ? branchProfiles : legacyPdpBranches
  return (
    <g>
      <Case x={24} y={4} w={132} h={height - 13} fill="#2f3539" />
      {[29, 151].map((x) => (
        <g key={x}>
          <Screw x={x} y={9} />
          <Screw x={x} y={height - 14} />
        </g>
      ))}
      <Label x={90} y={hub ? 11 : 25} size={5}>
        {hub ? 'REV POWER DISTRIBUTION HUB' : 'CTRE POWER DISTRIBUTION PANEL'}
      </Label>
      {channels.map(({ channel, physicalChannel }) => {
        if (typeof physicalChannel !== 'number' || physicalChannel >= (hub ? 20 : 16)) return null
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
                  fill={i ? dark : '#aa474c'}
                />
                {hub && <path d={`M${pin.x - 6} ${pin.y - 2}h12l2 2-2 2h-12Z`} fill={amber} />}
              </g>
            ))}
            <rect
              x={left ? 47 : 101}
              y={y - 3}
              width="32"
              height="6"
              fill={hub ? '#b5bcb8' : '#92af71'}
            />
            <rect x={left ? 57 : 103} y={y - 1.8} width="20" height="3.6" fill={dark} />
            <Label x={left ? 52 : 128} y={y + 2} size={5.2} fill={dark}>
              {physicalChannel}
            </Label>
          </g>
        )
      })}
      {hub ? (
        <g>
          <path d="M29 145h46v31l-4 4H29Z" fill={dark} stroke={edge} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x="30" y={146 + i * 8} width="18" height="6" fill="#813d41" />
              <Label x={56} y={151 + i * 8} size={5}>
                {20 + i}
              </Label>
              <rect x="63" y={147 + i * 8} width="9" height="2" fill={metal} />
            </g>
          ))}
          <path d="M79 144h72v26h-49v20H79Z" fill="#252e33" stroke={edge} />
          <rect x="84" y="148" width="32" height="10" fill={dark} />
          <path d="M87 151h4v5h-4zm8 0h4v5h-4zm8 0h4v5h-4z" fill="none" stroke="#84a8dd" />
          {[112, 135].map((x, i) => (
            <g key={x}>
              <rect x={x - 10} y="171" width="20" height="22" fill={i ? dark : '#a94950'} />
              <path d={`M${x - 7} 173h14v14l-3 4h-8l-3-4Z`} fill={amber} />
            </g>
          ))}
          <Socket x={55} y={179} w={25} h={12} />
          <Label x={67} y={196} size={4.7}>
            CAN
          </Label>
        </g>
      ) : (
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
      )}
    </g>
  )
}

function Systemcore() {
  return (
    <g>
      <Case x={22} y={6} w={135} h={65} fill="#454d51" />
      {[27, 152].map((x) => (
        <g key={x}>
          <Screw x={x} y={11} />
          <Screw x={x} y={66} />
        </g>
      ))}
      <Socket x={39} y={7} w={20} h={17} />
      <path d="M43 19h5m3 0h5" stroke={edge} strokeWidth="2" />
      <Socket x={60} y={11} w={12} h={8} />
      {[76, 91, 106, 121, 136].map((x) => (
        <Socket key={x} x={x} y={10} w={15} h={13} />
      ))}
      <rect x="51" y="28" width="32" height="14" rx="2" fill={dark} stroke={edge} />
      {[green, amber, red].map((c, i) => (
        <rect key={c} x="54" y={30 + 4 * i} width="4" height="2.4" fill={c} />
      ))}
      <Label x={107} y={38} size={6.2}>
        SYSTEMCORE
      </Label>
      <Socket x={134} y={26} w={17} h={18} />
      <Socket x={27} y={53} w={7} h={9} />
      {Array.from({ length: 6 }, (_, i) => (
        <Socket key={i} x={40 + i * 7} y={56} w={6.7} h={10} />
      ))}
      {[94, 105, 116, 127].map((x) => (
        <Socket key={x} x={x} y={51} w={8} h={15} />
      ))}
      {[138, 145].map((x) => (
        <Socket key={x} x={x} y={51} w={6} h={11} />
      ))}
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
      <path d="M64 35l4-3h47l5 4v95l-4 4H68l-4-4Z" fill="#eceee8" />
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
      <Label x={92} y={77} size={4.35}>
        REV ROBOTICS
      </Label>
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
  // Looking at the controller end: the two large power terminals flank the smaller CAN pair.
  return (
    <g>
      <path d="M48 78a49 49 0 1 1 84 0l-15 23-6 6H69l-7-7Z" fill="#293337" stroke="#7b8b8d" />
      <path d="M49 77a47 47 0 1 1 82 0l-15 23-5 4H69l-5-4Z" fill="#24292a" stroke="#9ba5a2" />
      {[16, 21, 26, 31, 36].map((y, i) => (
        <path key={y} d={`M${73 - i * 4.8} ${y}H${107 + i * 4.8}`} stroke="#111719" strokeWidth="2.7" />
      ))}
      <Screw x={56} y={33} r={3} />
      <Screw x={124} y={33} r={3} />
      <path d="M43 44h94v21H43Z" fill="#202527" />
      <text
        x="90"
        y="57"
        textAnchor="middle"
        fontFamily="system-ui,sans-serif"
        fontStyle="italic"
        fontWeight="800"
        fontSize="11"
      >
        <tspan fill="#abcb55">TALON</tspan>
        <tspan fill="#e8eae6"> FX</tspan>
      </text>
      <path d="M46 66h13m62 0h13" stroke="#85bb71" strokeWidth="3" />
      <path d="M50 72h77l3 7-17 23H69L51 81Z" fill="#353c3c" stroke="#596166" />
      <Label x={53} y={84} size={9} fill="#a9b6b8">
        −
      </Label>
      <Label x={127} y={84} size={10} fill={red}>
        +
      </Label>
      <Label x={73} y={104} size={5.5} fill={amber}>
        H
      </Label>
      <Label x={108} y={104} size={5.5} fill={green}>
        L
      </Label>
    </g>
  )
}

function Neo({ compact = false }: { compact?: boolean }) {
  return (
    <g>
      <g transform={compact ? 'translate(21 9) scale(.78)' : undefined}>
        <circle cx="75" cy="39" r="31" fill="#b2babb" stroke={edge} />
        <path
          d="M53 19l12-8h21l12 8 7 14-2 18-10 13-16 5-18-5-11-14-2-18Z"
          fill="#252f32"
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
      <Case x={42} y={15} w={87} h={48} fill="#374349" />
      <path d="M47 22h70v33H47Z" fill="#273339" stroke={edge} />
      <circle cx="78" cy="38" r="17" fill="#172127" stroke={metal} />
      <circle cx="78" cy="38" r="11" fill="#253343" stroke="#626e79" />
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
      <path d="m38 42 38-34 67 6-23 35Z" fill="#394448" stroke={edge} />
      <path d="m120 49 23-35v15l-16 33-7 2Z" fill="#1e282d" stroke={edge} />
      <path d="m38 42 89 7v15l-89-8Z" fill="#293439" stroke={edge} />
      <path d="m46 39 20-18 4 1-20 19Z" fill={dark} />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={49 + i * 4} cy={38 - i * 3.4} r="1.2" fill={metal} />
      ))}
      <g transform="matrix(1 .08 0 1 42 43)">
        <Socket x={5} y={3} w={22} h={10} />
        <Socket x={35} y={3} w={22} h={10} />
      </g>
      <Socket x={111} y={51} w={18} h={11} />
      <Label x={98} y={38} size={6}>
        VH-109
      </Label>
    </g>
  )
}

function Vision() {
  return (
    <g>
      <path d="M133 19h9l3 4v16l-3 3h-9Z" fill={dark} stroke={edge} />
      <Case x={42} y={13} w={94} h={49} fill="#2c3336" />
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

function Sensor({ imu }: { imu: boolean }) {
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
          <Case x={61} y={7} w={55} h={50} fill="#adbac0" bevel={4} />
          <rect x="65" y="11" width="47" height="42" rx="1" fill="#222a2e" />
          <Screw x={68} y={15} r={3} />
          <Screw x={108} y={50} r={3} />
          <Label x={89} y={25} size={6}>
            PIGEON 2.0
          </Label>
          <path d="M77 42v-9m0 9h10" fill="none" stroke={metal} />
          <circle cx="103" cy="35" r="1.8" fill={green} />
        </g>
      ) : (
        <g>
          <path
            d="M73 50l-9-10 2-16 9-13 15-4 14 5 8 11-3 16-5 12v9H74Z"
            fill="#869491"
            stroke="#c0c9c6"
          />
          <path d="M78 54v-8l-9-8 2-12 8-11 10-3 13 5 5 10-5 23v6Z" fill="#62726c" stroke={edge} />
          <circle cx="88" cy="12" r="2.5" fill={green} />
          <g data-encoder-axis="">
            <Screw x={89} y={40} r={5} />
          </g>
          <Label x={89} y={29} size={5.2}>
            CANcoder
          </Label>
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
        fill="#bda685"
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
    rsl: (
      <g>
        <path d="M69 51V29a21 21 0 0 1 42 0v22Z" fill="#d38c2d" stroke="#ffc46a" strokeWidth="2" />
        {[24, 31, 38, 45].map((y) => (
          <path key={y} d={`M73 ${y}h34`} stroke="#a16523" />
        ))}
        <Case x={65} y={51} w={50} h={9} />
        <path d="M86 61v8m7-8v8" stroke={metal} strokeWidth="3" />
      </g>
    ),
    radio: <Radio />,
    vision: <Vision />,
    pigeon2: <Sensor imu />,
    cancoder: <Sensor imu={false} />,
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
          const round = kind === 'talon' || kind === 'breaker' || kind === 'battery'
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
          return (
            <g key={id} transform={`translate(${p.x} ${p.y})`}>
              <rect
                data-socket={id}
                x={-r}
                y={-r}
                width={2 * r}
                height={2 * r}
                rx={round ? r : 0}
                fill="#202529"
                stroke={color}
                strokeWidth="1.3"
              />
              {['ethernet', 'aux1', 'aux2'].includes(id) ? (
                <g>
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
                  <circle r={r * 0.7} fill={kind === 'breaker' ? '#b1a27d' : '#616e72'} />
                  <circle r={r * 0.37} fill="#232c30" stroke="#c5c9bf" strokeWidth=".55" />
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

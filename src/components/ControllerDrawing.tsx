import { useId } from 'react'
type Point = [number, number, number]
const project = ([x, y, z]: Point) => [84 + x * 1.05 + y * 0.65, 131 + x * 0.29 - y * 0.54 - z * 0.88]
const points = (...vertices: Point[]) => vertices.map((p) => project(p).join(',')).join(' ')
const outline = '#b9c1cc'
function Solid({
  x,
  y,
  w,
  d,
  z,
  h,
  fill = '#30343b',
  edge = outline,
}: {
  x: number
  y: number
  w: number
  d: number
  z: number
  h: number
  fill?: string
  edge?: string
}) {
  const a: Point = [x, y, z + h],
    b: Point = [x + w, y, z + h],
    c: Point = [x + w, y + d, z + h],
    e: Point = [x, y + d, z + h]
  return (
    <g stroke={edge} strokeWidth=".68" strokeLinejoin="round">
      <polygon points={points(a, b, [x + w, y, z], [x, y, z])} fill="#14171c" />
      <polygon points={points(b, c, [x + w, y + d, z], [x + w, y, z])} fill="#292d34" />
      <polygon points={points(a, b, c, e)} fill={fill} />
    </g>
  )
}
function TopText({
  x,
  y,
  z = 24,
  size = 6,
  children,
  fill = '#d6dce4',
}: {
  x: number
  y: number
  z?: number
  size?: number
  children: React.ReactNode
  fill?: string
}) {
  const [a, b] = project([x, y, z])
  return (
    <text
      transform={`matrix(1.05 .29 -.65 .54 ${a} ${b})`}
      fontFamily="monospace"
      fontSize={size}
      fill={fill}
    >
      {children}
    </text>
  )
}
function Port({
  x,
  y,
  w = 10,
  d = 15,
  h = 8,
  pins = 2,
  metal = false,
}: {
  x: number
  y: number
  w?: number
  d?: number
  h?: number
  pins?: number
  metal?: boolean
}) {
  return (
    <g>
      <polygon
        points={points([x - 3, y - 4, 24], [x + w, y - 4, 24], [x + w, y + d, 24], [x - 3, y + d, 24])}
        fill="#050609"
        opacity=".65"
      />
      <Solid x={x} y={y} w={w} d={d} z={24} h={h} fill={metal ? '#a6adb6' : '#4b515b'} />
      <Solid x={x + 1.5} y={y + 2} w={w - 3} d={d - 4} z={24 + h} h={0} fill="#07090e" edge="#69727e" />
      {Array.from({ length: pins }, (_, i) => (
        <Solid
          key={i}
          x={x + 2 + ((w - 4) * (i + 0.5)) / pins}
          y={y + 4}
          w={0.9}
          d={Math.max(1, d - 8)}
          z={24 + h}
          h={0.8}
          fill="#ddd0b5"
          edge="#c6b697"
        />
      ))}
    </g>
  )
}
// Use the same solids for the visible sockets and their interactive outlines.
const bridge = { x: 15, y: 90, w: 17, d: 15, h: 12, pins: 4 }
const can = Array.from({ length: 5 }, (_, i) => ({ x: 83 + i * 24, y: 91, w: 13, d: 16, h: 10 }))
const smart = Array.from({ length: 6 }, (_, i) => ({
  x: 14 + i * 12.4,
  y: 13,
  w: 9.5,
  d: 13,
  h: 9,
  pins: 3,
}))
const usb = Array.from({ length: 4 }, (_, i) => ({
  x: 111 + i * 14,
  y: 11,
  w: 9.5,
  d: 21,
  h: 16,
  pins: 1,
  metal: true,
}))
const fourPin = [184, 201].map((x) => ({ x, y: 11, w: 13, d: 16, h: 10, pins: 4 }))
const ethernet = { x: 197, y: 46, w: 23, d: 25, h: 17, pins: 8, metal: true }
const compute = { x: 29, y: 46, w: 45, d: 26, h: 2 }
const regions = [
  { label: 'Power / Bridge', sockets: [bridge] },
  { label: 'CAN', sockets: can },
  { label: 'Smart I/O', sockets: smart },
  { label: 'Ethernet', sockets: [ethernet] },
  { label: 'USB / I²C', sockets: [...usb, ...fourPin] },
  { label: 'Compute', sockets: [compute] },
]
function silhouette({ x, y, w, d, h }: typeof compute) {
  const z = 24 + h
  return points(
    [x, y, z],
    [x, y + d, z],
    [x + w, y + d, z],
    [x + w, y + d, 24],
    [x + w, y, 24],
    [x, y, 24],
  )
}
export default function ControllerDrawing({
  onInspect,
  selected,
}: { onInspect?: (index: number) => void; selected?: number } = {}) {
  const pattern = useId()
  return (
    <svg
      className="controller-drawing"
      viewBox={onInspect ? '0 0 480 245' : '32 16 428 210'}
      role={onInspect ? 'group' : 'img'}
      aria-label="Isometric study of the Systemcore controller with its CAN, Smart I/O and Ethernet interfaces"
    >
      <defs>
        <linearGradient id={pattern + '-plate'} x2=".75" y2="1">
          <stop stopColor="#555c67" />
          <stop offset=".28" stopColor="#373d45" />
          <stop offset=".7" stopColor="#23272e" />
          <stop offset="1" stopColor="#434851" />
        </linearGradient>
        <pattern id={pattern} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke="#b9c6b7" strokeOpacity=".13" strokeWidth=".7" />
        </pattern>
      </defs>
      <rect width="480" height="245" fill={`url(#${pattern})`} />
      <g stroke="#828c9b" strokeWidth=".6" strokeDasharray="3 4" fill="none">
        <path d="M56 123l319 88M138 59l301 83M58 153 190 43M302 218l131-109" />
      </g>
      <g>
        {[0, 3, 6].map((z) => (
          <Solid key={z} x={0} y={0} w={231} d={118} z={z} h={3} edge="#7e8794" />
        ))}
        <Solid x={1} y={1} w={229} d={116} z={9} h={12} />
        <Solid x={3} y={3} w={225} d={112} z={21} h={3} fill={`url(#${pattern}-plate)`} />
        {[
          [8, 9],
          [222, 9],
          [8, 108],
          [222, 108],
        ].map(([x, y]) => {
          const [a, b] = project([x, y, 24])
          return (
            <g key={x + ':' + y} transform={`translate(${a} ${b}) rotate(15)`}>
              <ellipse rx="4.4" ry="2.7" fill="#777f89" stroke="#e1e5ea" strokeWidth=".95" />
              <ellipse rx="2" ry="1.2" fill="#08090b" />
            </g>
          )
        })}
        <Port {...bridge} />
        <Port x={39} y={95} w={15} d={7} h={4} />
        {can.map((socket, i) => (
          <g key={i}>
            <Port {...socket} />
            <TopText x={87 + i * 24} y={84} size={5}>
              {i}
            </TopText>
          </g>
        ))}
        <TopText x={13} y={82} size={4}>
          BRIDGE
        </TopText>
        <TopText x={40} y={82} size={4}>
          LINK
        </TopText>
        <TopText x={124} y={77} size={5}>
          CAN BUS
        </TopText>
        <Solid {...compute} z={24} fill="#0a0c0f" />
        <Solid x={32} y={49} w={39} d={20} z={26} h={0} fill="#191d24" edge="#596270" />
        {Array.from({ length: 11 }, (_, i) => (
          <Solid
            key={i}
            x={34 + i * 3.25}
            y={50}
            w={1.9}
            d={18}
            z={26}
            h={0}
            fill="#393e46"
            edge="#5f6977"
          />
        ))}
        {[50, 56, 62].map((y) => {
          const [a, b] = project([19, y, 25])
          return <ellipse key={y} cx={a} cy={b} rx="2.1" ry="1.3" fill="#d2d8e1" />
        })}
        <TopText x={86} y={67} size={6}>
          LIMELIGHT
        </TopText>
        <TopText x={85} y={54} size={12} fill="#f5f6fc">
          SYSTEMCORE
        </TopText>
        {smart.map((socket) => (
          <Port key={socket.x} {...socket} />
        ))}
        <TopText x={33} y={32} size={4.5}>
          SMART I/O
        </TopText>
        {usb.map((socket) => (
          <Port key={socket.x} {...socket} />
        ))}
        <TopText x={123} y={38} size={5}>
          USB
        </TopText>
        {fourPin.map((socket) => (
          <Port key={socket.x} {...socket} />
        ))}
        <Port {...ethernet} />
        {Array.from({ length: 16 }, (_, i) => {
          const [a, b] = project([12 + i * 13, 0, 15])
          return <path key={i} d={`M${a} ${b}l0 4`} stroke="#8b94a1" strokeWidth=".7" />
        })}
      </g>
      <g stroke="#ec5157" strokeWidth="1" fill="none">
        <path d="M295 88l36-43h56M154 105l-41 69H48M350 124l42 46h56" />
        {[
          [295, 88],
          [154, 105],
          [350, 124],
        ].map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="5.2" fill="#ed394144" />
            <circle cx={x} cy={y} r="2.4" fill="#ff4d54" stroke="#ffdedf" strokeWidth=".6" />
          </g>
        ))}
      </g>
      <g
        className="controller-callouts"
        fontSize="10"
        letterSpacing=".55"
        fontFamily="monospace"
        fill={onInspect ? '#e3e7ef' : 'var(--text)'}
      >
        <text x="331" y="39">
          CAN BUS
        </text>
        <text x="48" y="188">
          SMART I/O
        </text>
        <text x="448" y="184" textAnchor="end">
          ETHERNET
        </text>
      </g>
      {onInspect &&
        regions.map(({ label, sockets }, index) => (
          <g
            key={label}
            fill="transparent"
            className="port-hotspot"
            stroke={selected === index ? '#f86568' : 'transparent'}
            strokeDasharray="3 2"
            tabIndex={0}
            role="button"
            aria-label={'Inspect ' + label}
            aria-pressed={selected === index}
            onClick={() => onInspect(index)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onInspect(index)
              }
            }}
          >
            <title>{label}</title>
            {sockets.map((socket) => (
              <polygon key={socket.x} points={silhouette(socket)} />
            ))}
          </g>
        ))}
    </svg>
  )
}

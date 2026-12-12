import { canCenters, ioCenters, usbCenters, i2cCenters } from '../hardware/systemcoreLayout'

// The simplified STEP has closed sockets. Draw their recesses, printed legends
// and indicator colours on the corresponding planes in both views.
export function SystemcoreDetails({ angled = false }: { angled?: boolean }) {
  const rise = (mm: number) => (angled ? `translate(0 ${-mm * 0.716})` : undefined)
  function socket(x: number, y: number, count: number) {
    const h = count * 2.55 + 1
    return (
      <g key={x} transform={`translate(${x} ${y})`}>
        <rect x="-3.25" y={-h / 2} width="6.5" height={h} fill="#17191d" />
        <rect x="-2.95" y={-h / 2 + 0.35} width="5.2" height={h - 0.6} fill="#07080a" />
        <path d="M2 -1.65h.85v3.3H2" fill="#a1a5ab" />
        {Array.from({ length: count }, (_, i) => (
          <rect key={i} x="-1" y={-h / 2 + 1.5 + i * 2.55} width=".6" height=".65" fill="#c6a359" />
        ))}
      </g>
    )
  }
  return (
    <g fill="#f6f6f5" fontSize="2.15" fontWeight="500" textAnchor="middle">
      <text x="17.75" y="13.5">
        CONF
      </text>
      <rect x="25.4" y="3.6" width="8.3" height="9" fill="#101114" />
      {[28, 31.1].map((x) => (
        <g key={x}>
          {[6.5, 9.5].map((y) => (
            <rect key={y} x={x - 0.35} y={y - 0.35} width=".7" height=".7" fill="#ba9e69" />
          ))}
        </g>
      ))}
      <text x="28.8" y="20.2">
        PWR/BRIDGE
      </text>
      <rect
        x="42.5"
        y="6.25"
        width="8"
        height="2.5"
        rx="1.25"
        fill="#101114"
        stroke="#d4d4d4"
        strokeWidth=".4"
      />
      <text x="46.5" y="16">
        LINK
      </text>
      {canCenters.map((x, i) => (
        <g key={x}>
          {socket(x, 7.2, 2)}
          <text x={x} y="15.8">
            S{i}
          </text>
        </g>
      ))}
      <text x="90.25" y="19.5">
        CAN BUS
      </text>
      {['PWR', 'MODE', 'STATUS'].map((label, i) => (
        <g key={label}>
          <text x="34.3" y={26 + 4.6 * i} textAnchor="end">
            {label}
          </text>
          <rect
            x="37.65"
            y={23.35 + 4.6 * i}
            width="5.8"
            height="3.5"
            rx=".6"
            fill={['#42af6a', '#f7db4c', '#cf4441'][i]}
          />
        </g>
      ))}
      <rect x="44.5" y="23.35" width="23.5" height="12.8" rx=".6" fill="#15171b" />
      <g transform={rise(5.44)}>
        <path fill="#cec94b" d="M121.7 23.5h9.4v3h1.8v5.8h-1.8v3.1h-9.4z" />
        <path fill="#66611b" d="M123 25h7v2h1v5h-1v2h-7z" />
        <path stroke="#53bb69" strokeWidth="1.2" d="M132.5 22v2.8" />
        <path stroke="#ebae29" strokeWidth="1.2" d="M132.5 34v2.8" />
      </g>
      <text x="8" y="50.6">
        RSL
      </text>
      {socket(8, 57.48, 2)}
      <text x="39" y="50.6">
        SMART I/O
      </text>
      {ioCenters.map((x, i) => (
        <g key={x}>
          <text x={x} y="55.1">
            {i}
          </text>
          <g transform={rise(1.42)}>{socket(x, 63.25, 3)}</g>
        </g>
      ))}
      <text x="93" y="44.3">
        USB
      </text>
      {usbCenters.map((x, i) => (
        <g key={x}>
          <text x={x} y="48">
            {i}
          </text>
          <g transform={rise(3.3)}>
            <rect
              x={x - 2.7}
              y="52.9"
              width="5.4"
              height="12.8"
              rx=".5"
              fill="#16171b"
              stroke="#afb2bb"
              strokeWidth=".55"
            />
            <rect
              x={x - 0.4}
              y="53.9"
              width="1.9"
              height="10.8"
              fill="#424dcc"
              stroke="#8189de"
              strokeWidth=".2"
            />
          </g>
        </g>
      ))}
      <text x="123.6" y="42.9">
        I2C
      </text>
      {i2cCenters.map((x, i) => (
        <g key={x}>
          <text x={x} y="46">
            {i}
          </text>
          <g transform={rise(1.42)}>{socket(x, 54.7, 4)}</g>
        </g>
      ))}
    </g>
  )
}

type Bounds = [number, number, number, number]
const targets = {
  'Power / Bridge': [[23, 1, 13, 16.6]],
  CAN: canCenters.map((x) => [x - 5.4, 1.5, 10.8, 11.5]),
  'Smart I/O': [[16, 56.4, 46, 13.5]],
  Ethernet: [[108.6, 17.8, 26, 23.4]],
  'USB / I²C': [
    [70.6, 50, 44.3, 18.5],
    [115.4, 46.7, 16.8, 16.2],
  ],
  Compute: [[72, 21, 35, 18]],
  LINK: [[37.6, 1, 17.8, 13]],
  RSL: [[2.6, 51.7, 11, 11.6]],
  'Status display': [[35, 20.7, 35.5, 18]],
  CONF: [[12, 2, 10.4, 10.4]],
} satisfies Record<string, Bounds[]>
export type InterfaceName = keyof typeof targets
type Props = { selected?: InterfaceName; onInspect?: (label: InterfaceName) => void }
export default function ControllerDrawing({ selected, onInspect }: Props) {
  if (!onInspect)
    return (
      <svg className="controller-drawing" aria-hidden="true" viewBox="0 0 152 100">
        <image width="152" height="100" href="/assets/systemcore-oblique.png" />
        {/* Orthographic render, -12° yaw and 35° tilt at the top surface. */}
        <g transform="matrix(.978148 -.170311 .207912 .801252 2.29766 26.479)">
          <SystemcoreDetails angled />
        </g>
      </svg>
    )
  return (
    <svg
      className="controller-drawing"
      viewBox="0 0 135.5 71.5"
      role="group"
      aria-label="Systemcore interface map"
    >
      <image width="135.5" height="71.5" href="/assets/systemcore-face.png" />
      <g aria-hidden="true">
        <SystemcoreDetails />
      </g>
      {(Object.keys(targets) as InterfaceName[]).map((label) => (
        <g
          key={label}
          className="port-hotspot"
          role="button"
          tabIndex={0}
          aria-label={'Inspect ' + label}
          aria-pressed={label === selected}
          onClick={() => onInspect(label)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              onInspect(label)
            }
          }}
        >
          {targets[label].map(([x, y, width, height]) => (
            <rect key={x} x={x} y={y} width={width} height={height} rx="1" />
          ))}
        </g>
      ))}
    </svg>
  )
}

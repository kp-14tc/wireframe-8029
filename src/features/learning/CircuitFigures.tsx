import { useId } from 'react'

const measuringSpans: Record<string, [string, string]> = {
  'safe-measurement': ['Load', 'DC volts across a working load'],
  'loaded-splice': ['Splice', 'DC voltage lost across a loaded splice'],
  'measure-return-loss': ['Return lead', 'DC voltage lost between device return and battery negative'],
  'loaded-voltage': ['Load', 'DC voltage available at the load terminals'],
  'trace-return-reference': ['Load', 'Device supply measured relative to its own return'],
}

export function CircuitFigure({ id }: { id: string }) {
  const title = useId()
  const meter = measuringSpans[id]
  let description
  let drawing
  if (meter) {
    description = meter[1]
    drawing = (
      <>
        <path d="M14 94H94 M206 94H286 M60 94V39H128 M172 39H240V94" />
        <rect x="94" y="79" width="112" height="30" />
        <circle cx="150" cy="39" r="22" />
        <circle className="connection" cx="60" cy="94" r="3" />
        <circle className="connection" cx="240" cy="94" r="3" />
        <text x="150" y="44">
          V
        </text>
        <text x="150" y="99">
          {meter[0]}
        </text>
        <text x="86" y="30">
          Red +
        </text>
        <text x="215" y="30">
          Black −
        </text>
        <text x="150" y="132">
          Measured segment under load
        </text>
      </>
    )
  } else if (id === 'can-wiring') {
    description = 'CAN High and Low run together. One 120 Ω terminator bridges the pair at each end.'
    drawing = (
      <>
        <path d="M49 43H251 M49 105H251 M49 43V60 M49 89V105 M251 43V60 M251 89V105" />
        <rect x="44" y="60" width="10" height="29" />
        <rect x="246" y="60" width="10" height="29" />
        <text x="150" y="34">
          CAN High
        </text>
        <text x="150" y="127">
          CAN Low
        </text>
        <text x="86" y="80">
          120 Ω
        </text>
        <text x="214" y="80">
          120 Ω
        </text>
      </>
    )
  } else if (id === 'harness-view-orientation') {
    description =
      'Latch-up views of the same imaginary connector. Cavity 1 moves from the left of the mating view to the right of the wire entry view.'
    drawing = (
      <>
        {[
          ['Mating face', '1', '2', '3'],
          ['Wire entry', '3', '2', '1'],
        ].map(([label, ...cavities], i) => (
          <g key={label} transform={`translate(${i * 156},0)`}>
            <rect x="12" y="50" width="120" height="48" rx="5" />
            <path d="M56 50V39H88V50" />
            {cavities.map((c, j) => (
              <g key={c}>
                <rect x={20 + 36 * j} y="60" width="30" height="28" />
                <text x={35 + 36 * j} y="80">
                  {c}
                </text>
              </g>
            ))}
            <text x="72" y="121">
              {label}
            </text>
          </g>
        ))}
      </>
    )
  } else if (id === 'protected-branches' || id === 'build-power-and-data') {
    description =
      'One PDH branch supplies a device through its protection. A separate conductor connects the device return to the PDH.'
    drawing = (
      <>
        <rect x="8" y="34" width="90" height="84" />
        <rect x="213" y="34" width="79" height="84" />
        <path d="M98 55H132 M170 55H213 M98 99H213" />
        <rect x="132" y="50" width="38" height="10" />
        <text x="51" y="80">
          PDH
        </text>
        <text x="251" y="80">
          Device
        </text>
        <text x="152" y="39">
          Protection
        </text>
        <text x="152" y="122">
          Return
        </text>
        <text x="86" y="60">
          +
        </text>
        <text x="86" y="104">
          −
        </text>
      </>
    )
  } else if (id === 'battery-estimate') {
    description =
      'Two measured load points on a voltage-current graph. An increase of 60 A corresponds to a decrease of 0.9 V.'
    drawing = (
      <>
        <path d="M47 17V112H278 M76 38L250 91" />
        <circle className="connection" cx="76" cy="38" r="3" />
        <circle className="connection" cx="250" cy="91" r="3" />
        <text x="108" y="28">
          12.4 V
        </text>
        <text x="246" y="77">
          11.5 V
        </text>
        <text x="76" y="132">
          10 A
        </text>
        <text x="250" y="132">
          70 A
        </text>
        <text x="24" y="30">
          V
        </text>
      </>
    )
  } else return null
  return (
    <svg viewBox="0 0 300 144" className="technical-inset" role="img" aria-labelledby={title}>
      <title id={title}>{description}</title>
      {drawing}
    </svg>
  )
}

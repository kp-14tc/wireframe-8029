export function ArchitectureDiagram() {
  return (
    <figure className="learning-figure">
      <svg
        viewBox="0 0 760 320"
        role="img"
        aria-labelledby="arch-title arch-desc"
        className="learning-diagram"
      >
        <title id="arch-title">Systemcore robot power and communication overview</title>
        <desc id="arch-desc">
          Battery positive passes through the main breaker to the PDH, then through protected branches to
          Systemcore, the radio, and the motor controller. Their negative wires return through the PDH to
          battery negative. The radio and Systemcore communicate by Ethernet. Systemcore sends messages
          to the motor controller on a separate CAN pair. The controller drives the motor from branch
          power.
        </desc>
        <g className="diagram-links">
          <path
            className="diagram-positive"
            d="M139 80H202 M335 80H393 M527 78H554V63H594 M527 90H566V158H594 M527 102H548V254H594"
          />
          <path
            className="diagram-return"
            d="M139 108H393 M527 109H586V84H594 M527 113H577V181H594 M527 121H560V277H594"
          />
          <path className="diagram-data" d="M390 238H415V197H594 M656 139V106" />
          <path className="diagram-can" d="M725 61H746V258H725 M725 68H739V266H725" />
          <path className="diagram-motor" d="M594 267H468 M594 277H468" />
        </g>
        <g className="diagram-components">
          <rect x="20" y="54" width="119" height="71" />
          <text x="79" y="85">
            Battery
          </text>
          <text className="diagram-detail" x="79" y="103">
            12 V nominal
          </text>
          <rect x="202" y="54" width="133" height="51" />
          <text x="268" y="83">
            Main breaker
          </text>
          <rect x="393" y="54" width="134" height="81" />
          <text x="460" y="86">
            Power hub
          </text>
          <text className="diagram-detail" x="460" y="105">
            Protected branches
          </text>
          <rect x="594" y="43" width="131" height="63" />
          <text x="659" y="72">
            Systemcore
          </text>
          <text className="diagram-detail" x="659" y="90">
            Robot code
          </text>
          <rect x="594" y="139" width="131" height="62" />
          <text x="659" y="167">
            Robot radio
          </text>
          <text className="diagram-detail" x="659" y="185">
            Ethernet uplink
          </text>
          <rect x="594" y="234" width="131" height="65" />
          <text x="659" y="261">
            Motor control
          </text>
          <text className="diagram-detail" x="659" y="281">
            Branch → motor
          </text>
          <rect x="355" y="248" width="113" height="48" />
          <text x="411" y="277">
            Motor
          </text>
          <rect x="222" y="192" width="168" height="55" />
          <text x="306" y="216">
            Driver Station
          </text>
          <text className="diagram-detail" x="306" y="233">
            Field / practice network
          </text>
        </g>
      </svg>
      <figcaption>
        <span>
          <i className="legend-positive" /> DC positive
        </span>
        <span>
          <i className="legend-return" /> DC return
        </span>
        <span>
          <i className="legend-can" /> CAN pair
        </span>
        <span>
          <i className="legend-data" /> Network link
        </span>
        <span>
          <i className="legend-motor" /> Motor output
        </span>
        <span className="learning-diagram-note">
          Functional architecture. Pin-level wiring belongs in the Wiring Workbench.
        </span>
      </figcaption>
    </figure>
  )
}

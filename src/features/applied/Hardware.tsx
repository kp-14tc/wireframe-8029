import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import ControllerDrawing, { type InterfaceName } from '../../components/ControllerDrawing'
import { hardwareSources } from '../../hardware/profiles'
const ports = [
  [
    'Power / Bridge',
    'Controller supply',
    'The production design receives power through the Molex Micro-Fit+ Bridge connector. FIRST supplies a power cable with each controller. The bare-power and combined Bridge cables populate different contacts. Match the cable identifier to its drawing.',
    'connectors',
  ],
  [
    'CAN',
    'Device networks',
    'Two-pin Molex SL connections carry CAN High and CAN Low. Identify the selected controller bus and check that both conductors reach each device. The workbench exposes these conductors separately.',
    'connectors',
  ],
  [
    'Smart I/O',
    'Sensors and control',
    'Reconfigurable I/O supports digital, analog-input and PWM functions. Check the sensor supply, signal range and configured mode before connecting a device. Production pull-bias documentation requires revision matching.',
    'systemcore',
  ],
  [
    'Ethernet',
    'Robot network',
    'Ethernet connects the controller to the robot network. Controller reachability and CAN peripheral discovery test different communication paths.',
    'systemcore',
  ],
  [
    'USB / I²C',
    'Peripheral interfaces',
    'USB and I²C serve compatible peripherals. A matching connector shape alone does not establish protocol, supply compatibility or software support.',
    'systemcore',
  ],
  [
    'Compute',
    'Robot code and I/O',
    'The processors are inside the enclosure, beneath the faceplate. The Raspberry Pi Compute Module 5 hosts the main application. An RP2350 handles reconfigurable I/O. Record the installed controller image and vendor software versions during commissioning.',
    'systemcore',
  ],
  [
    'LINK',
    'Recessed connector',
    'Find LINK between PWR/BRIDGE and the first CAN socket. The four numbered USB ports sit on the opposite edge.',
    'production',
  ],
  [
    'RSL',
    'Robot signal light',
    'Find the two-position RSL socket at the lower left, beside Smart I/O 0. Select the same connector on the realistic wiring workbench.',
    'production',
  ],
  [
    'Status display',
    'Controller indicators',
    'The three windows beside the screen are marked PWR, MODE and STATUS. The colours here illustrate the face markings and do not report live robot state.',
    'production',
  ],
  [
    'CONF',
    'Configuration button',
    'The recessed button marked CONF sits just left of the PWR/BRIDGE connector.',
    'production',
  ],
] as const satisfies readonly [InterfaceName, string, string, keyof typeof hardwareSources][]
const cableDetails: Record<
  number,
  { name: string; page: number; pins: string[]; note: string; lab: string; action: string }
> = {
  0: {
    name: 'MFP-R-4_BARE_POWER',
    page: 26,
    pins: ['Unpopulated', 'Unpopulated', 'Supply · red', 'Return · black'],
    note: 'Revision 1 shows a four-position Micro-Fit+ A-keyed receptacle with two populated cavities on this power lead. The combined device cable on page 25 also carries CAN. Check the molded cavity markings and the view on the original drawing.',
    lab: 'harness',
    action: 'Inspect a virtual harness',
  },
  1: {
    name: 'SL-R-2_SL-R-2_CAN',
    page: 20,
    pins: ['CAN High · yellow', 'CAN Low · green'],
    note: 'The housing arrow identifies cavity 1 in this cable drawing. Trace both conductors through to the selected controller bus.',
    lab: 'can',
    action: 'Trace a CAN pair',
  },
  2: {
    name: 'SL-R-3_SL-R-3_IO',
    page: 18,
    pins: ['Ground · black', 'Supply · red', 'Signal · white'],
    note: 'Use the dedicated Smart I/O lab to check the 3.3 V training sensor, signal role and configured input mode.',
    lab: 'smart-io',
    action: 'Test a Smart I/O port',
  },
  4: {
    name: 'SL-R-4_SL-R-4_I2CENC',
    page: 24,
    pins: ['Ground · black', 'Supply · red', 'SDA or encoder A · blue', 'SCL or encoder B · yellow'],
    note: 'This schedule belongs to the four-position I²C/encoder cable. Check the actual peripheral supply requirement and supported port function.',
    lab: 'harness',
    action: 'Compare connector views',
  },
}
export default function Hardware() {
  const [index, setIndex] = useState(0),
    port = ports[index],
    cable = cableDetails[index]
  return (
    <>
      <div className="applied-split inspector">
        <div className="hardware-study">
          <div className="instrument-plate">
            <div className="hardware-picture">
              <ControllerDrawing
                onInspect={(name) => setIndex(ports.findIndex(([label]) => label === name))}
                selected={port[0]}
              />
            </div>
            <div className="plate-key">
              <span>Top view · {port[0]}</span>
              <a
                href="https://docs.limelightvision.io/docs/resources/downloads#cad"
                target="_blank"
                rel="noreferrer"
              >
                Limelight CAD <ArrowUpRight />
              </a>
            </div>
          </div>
          <div className="applied-options" aria-label="Controller interfaces">
            {ports.map(([name], i) => (
              <button key={name} aria-pressed={i === index} onClick={() => setIndex(i)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="panel applied-panel">
          <h2 aria-live="polite">{port[0]}</h2>
          <h3>{port[1]}</h3>
          <p>{port[2]}</p>
          {cable && (
            <section className="connector-cavities">
              <h3>Cable cavity schedule</h3>
              <code>{cable.name}</code>
              <table>
                <thead>
                  <tr>
                    <th>Cavity</th>
                    <th>Electrical role</th>
                  </tr>
                </thead>
                <tbody>
                  {cable.pins.map((pin, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{pin}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>{cable.note}</p>
              <div className="button-row">
                <a
                  className="source-link"
                  href={hardwareSources.systemcoreCables + '#page=' + cable.page}
                  target="_blank"
                  rel="noreferrer"
                >
                  Cable drawing, page {cable.page} ↗
                </a>
                <Link to={'/simulators/' + cable.lab}>{cable.action} →</Link>
              </div>
            </section>
          )}
          <div className="button-row">
            {index === 3 && (
              <Link className="btn" to="/simulators/network">
                Test robot network reachability →
              </Link>
            )}
            {index === 5 && (
              <Link className="btn" to="/simulators/configuration">
                Open controller setup →
              </Link>
            )}
            <a className="source-link" href={hardwareSources[port[3]]} target="_blank" rel="noreferrer">
              Source documentation <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
      <Link className="btn" to="/simulators/wiring?view=realistic">
        Open wiring workbench
      </Link>
    </>
  )
}

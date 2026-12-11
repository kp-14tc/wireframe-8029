import { CircuitFigure } from './CircuitFigures'
import type { CourseLesson } from '../../content'

type Diagram = [caption: string, first: string, second: string, third: string]

// Each diagram models the relationships in the corresponding lesson's sourced example.
export const lessonDiagrams: Record<string, Diagram> = {
  'build-power-and-data': [
    'Independent checks on one controller',
    'Protected pair|Supply and return',
    'Controller online|Check local voltage',
    'CAN discovery|Check bus and ID',
  ],
  'trace-return-reference': [
    'Measuring one operating load',
    'Battery negative|Common reference',
    'Probe both load pins|Record each potential',
    'Voltage at load|V positive − V return',
  ],
  'build-radio-power-map': [
    'Tracing a powered radio uplink',
    'Protected supply|Power source',
    'Radio power input|Verify loaded voltage',
    'Ethernet link|Verify data separately',
  ],
  'production-controller': [
    'Identifying the correct connector drawing',
    'Controller label|Hardware revision',
    'Vendor drawing|Cable part and revision',
    'Connector face|Locate marked cavity 1',
  ],
  'controller-connectivity': [
    'Controller bring-up checkpoints',
    'Power|Controller boots',
    'Network|Dashboard reachable',
    'Application|Robot program runs',
  ],
  'verify-software-stack': [
    'Compatibility record for one robot',
    'Installed image|Read actual version',
    'Robot project|WPILib release',
    'Device library|Match vendor release',
  ],
  'controller-recovery-path': [
    'Choosing a recovery procedure',
    'Identify controller|Revision and image',
    'Check dashboard|Reachable or offline?',
    'Recovery method|Use revision-specific guide',
  ],
  'protected-branches': [
    'One protected branch circuit',
    'PDH channel|Protection in positive path',
    'Load terminals|Supply and return',
    'PDH return|Back to battery negative',
  ],
  'loaded-voltage': [
    'Loop voltage budget',
    'Loaded source|Measure at battery',
    'Feed and return|Drop = I × R loop',
    'Voltage at device|Source minus loop drop',
  ],
  'selecting-wire': [
    'Conductor selection checks',
    'Terminal|Wire type and gauge',
    'Branch protection|Match design and rules',
    'Loaded voltage|Check loop loss',
  ],
  'breaker-response': [
    'Distinguishing an overload from a trip',
    'Current trace|Peak and duration',
    'Breaker curve|Exact device family',
    'Branch voltage|Confirm interruption',
  ],
  'measure-return-loss': [
    'Loaded example with battery negative as reference',
    'Battery positive|11.8 V',
    'Actuator positive|11.3 V',
    'Actuator return|1.8 V → load sees 9.5 V',
  ],
  'pdh-terminal-selection': [
    'Reading a PDH terminal specification',
    'Channel group|Main, high or low current',
    'Conductor end|Bare or ferruled',
    'Terminal table|Gauge and strip length',
  ],
  'can-wiring': [
    'CAN trunk with two endpoints',
    'First end|120 Ω across H and L',
    'Trunk|Continuous H and L',
    'Far end|120 Ω across H and L',
  ],
  'multi-bus-discovery': [
    'Checking one isolated CAN network',
    'Controller port|Physical bus',
    'Continuous pair|Powered endpoints',
    'Discovery scan|Select matching bus',
  ],
  'bind-device-to-port': [
    'Resolving a CAN address',
    'Physical port|Trace the pair',
    'Software bus|Select that interface',
    'Device identity|Match vendor, type and ID',
  ],
  'can-identifiers': [
    'Interpreting a CAN device number',
    'Physical bus|Identify network',
    'Device class|Manufacturer and type',
    'Device number|One field of the frame ID',
  ],
  'can-traffic-budget': [
    'Estimating periodic CAN traffic',
    'Frame size|Bits per transmission',
    'Update rate|Frames per second',
    'Traffic demand|Sum bits/s on this bus',
  ],
  'can-error-patterns': [
    'Investigating a stale CAN signal',
    'Missing update|Observe signal age',
    'Bus evidence|Inspect error counters',
    'Node state|Distinguish timeout from bus-off',
  ],
  'controller-integration': [
    'Representative steering control chain',
    'Robot code|Target and feedback',
    'SPARK MAX|Brushless configuration',
    'NEO motor|Motor and sensor connections',
  ],
  'stator-vs-supply': [
    'Two distinct motor current measurements',
    'Battery side|Supply current',
    'Motor controller|PWM and losses',
    'Motor side|Stator current',
  ],
  'neutral-and-configuration': [
    'Verifying a persisted motor setting',
    'Apply setting|Read it back',
    'Restart device|Read stored value',
    'Start robot code|Check for override',
  ],
  'motor-load-diagnosis': [
    'Interpreting a low-speed event',
    'Command and speed|Locate time window',
    'Supply voltage|Check for sag',
    'Motor current|Compare against load',
  ],
  'harness-inspection': [
    'From connector drawing to finished harness',
    'Cavity map|Document both ends',
    'Contact inspection|Retention and crimp',
    'Isolated cable|Verify continuity and isolation',
  ],
  'revision-harness-selection': [
    'Selecting a harness for Systemcore',
    'Hardware revision|Identify the controller',
    'Cable drawing|Match exact part',
    'Pin schedule|Verify populated cavities',
  ],
  'crimp-tooling-record': [
    'Crimp qualification record',
    'Contact part|Wire range and plating',
    'Tool and die|Match the contact',
    'Sample termination|Inspect and test',
  ],
  'harness-view-orientation': [
    'Same fictional three-cavity plug, latch up in both views',
    'Mating face|①  ②  ③',
    'Turn plug over|Keep latch up',
    'Wire entry face|③  ②  ①',
  ],
  'moving-harness': [
    'Cable clearance through joint travel',
    'Retracted pose|Inspect pinch points',
    'Swept path|Support bend and slack',
    'Extended pose|Check strain at ends',
  ],
  'sensor-compatibility': [
    'Smart I/O interface checks',
    'Sensor supply|Allowed voltage and ground',
    'Signal pin|Range and pin mapping',
    'Controller mode|Matches signal function',
  ],
  'robot-network': [
    'Following vision data to robot code',
    'Vision processor|Power and address',
    'Ethernet network|Working links and route',
    'Application|Correct server and topic',
  ],
  'team-ip-address-plan': [
    'Separating three network checks',
    'Ethernet interface|Confirm link',
    'IP address|Check team subnet',
    'Host name|Test name resolution',
  ],
  'absolute-encoder-calibration': [
    'Calibrating steering feedback',
    'Wheel forward|Record raw angle',
    'Known rotation|Confirm increasing sign',
    'Restart at datum|Verify reported angle',
  ],
  'limit-switch-signal': [
    'Limit-switch interpretation',
    'Mechanism|Pressed or released',
    'Digital input|Read raw level',
    'Robot code|Map to at-limit state',
  ],
  'battery-or-wiring': [
    'Probe locations under the same load',
    'Battery posts|Source voltage',
    'Hub input|Main-path losses',
    'Device pins|Branch-path losses',
  ],
  'loaded-splice': [
    'Voltage loss across one loaded connection',
    'Red probe|Before splice',
    'Splice resistance|Current through joint',
    'Black probe|After splice',
  ],
  'battery-estimate': [
    'Two terminal measurements in the lesson fixture',
    '10 A load|12.4 V',
    '70 A load|11.5 V',
    'Effective R|0.9 V ÷ 60 A = 15 mΩ',
  ],
  'load-overlap': [
    'Shared supply during simultaneous loads',
    'First mechanism|Current vs time',
    'Second mechanism|Align timestamps',
    'Battery demand|Add at each instant',
  ],
  'electrical-handoff': [
    'Following one installed device through the documents',
    'Physical label|Identify device',
    'Branch and bus|Trace electrical records',
    'Verification|Match test to device',
  ],
  'service-envelope': [
    'Planning a removable connector',
    'Footprint|Installed device',
    'Extraction space|Plug and tool travel',
    'Adjacent equipment|Check interference',
  ],
  'as-built-schedule': [
    'Reconciling a branch schedule',
    'Installed channel|Trace both leads',
    'Destination|Identify actual load',
    'As-built record|Update label and schedule',
  ],
  'plan-wire-length': [
    'Paired run in the lesson fixture',
    'One-way route|0.72 m',
    'Add service length|0.08 m per lead',
    'Two cut leads|2 × 0.80 m = 1.60 m',
  ],
  'fault-isolation': [
    'Selecting a discriminating test',
    'Observed symptom|Name affected subsystem',
    'Boundary test|Compare upstream and downstream',
    'Repeat after repair|Same operating condition',
  ],
  'read-diagnostic-logs': [
    'Aligning a logged failure in time',
    'Before event|Baseline voltage and load',
    'At onset|First channel to change',
    'After repair|Repeat the same demand',
  ],
  'driver-station-status-chain': [
    'Following Driver Station status',
    'Communications|Controller reachable',
    'Robot code|Program running',
    'Enable state|Check inhibits',
  ],
  'fault-boundary': [
    'Comparing branches on the same hub',
    'Known-good neighbor|Common supply works',
    'Suspect branch|Measure at its terminals',
    'Fault boundary|Subdivide the failing path',
  ],
  'protect-match-evidence': [
    'Preserving an intermittent fault',
    'Match timestamp|Identify symptom',
    'Snapshot|Logs and as-found settings',
    'Retest|Compare after one change',
  ],
  'migration-review': [
    'Converting a legacy installation',
    'Legacy inventory|Devices and harnesses',
    'Systemcore design|Map new interfaces',
    'Staged bring-up|Power, network and I/O',
  ],
  'handoff-prerelease-migration': [
    'Tracking software migration evidence',
    'Baseline|Known working versions',
    'Target stack|Identify release status',
    'Handoff|Record tests and open items',
  ],
  'legacy-image-identity': [
    'Preparing a legacy controller spare',
    'Hardware label|Identify generation',
    'Storage medium|Match imaging procedure',
    'Booted spare|Verify identity and project',
  ],
  'capstone-review': [
    'Competition handoff workflow',
    'Design records|Power, CAN and layout',
    'Commissioning|Measure and repair',
    'Handoff|Export verified configuration',
  ],
  'capstone-address-ledger': [
    'Identifying a swerve endpoint',
    'Module position|Drive, steer or encoder',
    'Physical CAN bus|Follow harness',
    'Software address|Match class and device ID',
  ],
  'capstone-evidence-report': [
    'Evidence behind a commissioning result',
    'As-found symptom|Record test condition',
    'Repair|Identify changed connection',
    'Verification|Repeat measurement and document',
  ],
  'safe-measurement': [
    'Choosing a measurement mode',
    'Voltage|Probes across two points',
    'Resistance|Disconnect and isolate',
    'Continuity|Test isolated path',
  ],
  'circuit-foundations': [
    'Two branches feeding a common return in the lesson fixture',
    'First branch|30 A',
    'Second branch|20 A',
    'Common return|50 A × 0.012 Ω = 0.60 V',
  ],
}

export function LessonDiagram({ lesson }: { lesson: CourseLesson }) {
  const [caption, ...nodes] = lessonDiagrams[lesson.id]
  return (
    <figure className="learning-figure concept-figure" aria-label={caption}>
      <figcaption>{caption}</figcaption>
      <CircuitFigure id={lesson.id} />
      <div className="concept-path">
        {nodes.map((node, i) => {
          const [name, detail] = node.split('|')
          return (
            <div className="concept-node" key={name}>
              <strong>{name}</strong>
              <span>{detail}</span>
              {i < nodes.length - 1 && (
                <span aria-hidden className="concept-arrow">
                  {lesson.id === 'circuit-foundations'
                    ? i
                      ? '='
                      : '+'
                    : lesson.id === 'safe-measurement'
                      ? '·'
                      : '→'}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </figure>
  )
}

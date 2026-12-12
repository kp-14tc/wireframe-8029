import { memo } from 'react'
import { HardwareMaterials } from '../../hardware/HardwareMaterials'
import { Mk5iPlate } from '../../hardware/Mk5iPlate'
import { mk5iEnvelopeMm, mk5iScale } from '../../hardware/mk5iLayout'
import { deviceAngle } from '../../hardware/orientation'
import { signalStyle, terminalOptions } from './benchModel'
import { portraitGeometry, wiringBoard, workspaceModules } from './deviceGeometry'
import { HardwarePortrait } from './HardwarePortrait'
import { makeMk5iRobot } from './mk5iRobot'
import { planWires, svgWirePath } from './wireRouting'

// Square up the directory illustration only. Move each module as a unit so
// its motor and encoder positions stay registered with the mounting plate.
const robot = makeMk5iRobot()
const frames = [...workspaceModules(robot.devices).values()]
const left = Math.min(...frames.map((f) => f.x))
const top = Math.min(...frames.map((f) => f.y))
const span = Math.max(...frames.map((f) => f.x)) - left
const depth = Math.max(...frames.map((f) => f.y)) - top
const side = span + mk5iEnvelopeMm * mk5iScale
// Keep the small signal devices clear of the frame rails and corner hardware.
const panelY: Partial<Record<string, number>> = {
  rsl: 172,
  pdh: 410,
  radio: 945,
  'end-1': 1420,
  'end-2': 1420,
}
const devices = robot.devices.map((d) => ({
  ...d,
  x: d.x - left,
  y: d.mk5i
    ? d.y - top + (d.mk5i.corner?.startsWith('r') ? span - depth : 0)
    : (panelY[d.id] ?? ((d.y - top) * span) / depth),
}))
const { boxes, contacts, modules } = wiringBoard(devices, robot.architecture, true)
const { routes } = planWires(robot.wires, contacts, boxes)
const signals = new Map(terminalOptions(robot).map((pin) => [pin.address, pin.signal]))
const parts = devices.map((device, i) => {
  const face = portraitGeometry(device, robot.architecture)
  return {
    device,
    x: boxes[i].left,
    y: boxes[i].top + face.offset,
    width: face.width,
    height: face.height,
  }
})

// The anchor fractions refer to the visible case inside each portrait.
const labels = [
  ['battery', '12 V battery', 130, 0.26],
  ['breaker', 'Main breaker', 510, 0.27],
  ['controller', 'Systemcore', 830, 0.18],
  ['imu', 'Pigeon 2.0', 1140, 0.39],
  ['mk5i-rl-drive', 'Kraken X60', 1430, 0.32],
  ['rsl', 'Signal light', 130, 0.56],
  ['pdh', 'REV PDH', 550, 0.72],
  ['radio', 'VH-109 radio', 1000, 0.73],
  ['mk5i-rr-encoder', 'CANcoder', 1510, 0.72],
] as const

const rail = { x: 74, y: 74, width: side - 148, height: side - 148 }

export default memo(function FullRobotPreview() {
  return (
    <svg className="robot-plan" viewBox={`-20 -20 ${side + 40} ${side + 40}`}>
      <HardwareMaterials />
      <rect {...rail} fill="#191b1f" stroke="#73777b" strokeWidth="72" />
      <rect {...rail} fill="none" stroke="#41454a" strokeWidth="62" />
      <rect
        {...rail}
        fill="none"
        stroke="#191b1e"
        strokeWidth="16"
        strokeDasharray="1 46"
        strokeLinecap="round"
      />
      {[...modules].map(([id, frame]) => (
        <g key={id} transform={`translate(${frame.x} ${frame.y}) scale(${mk5iScale})`}>
          <Mk5iPlate angle={frame.angle} />
        </g>
      ))}
      {parts.map(({ device, ...position }) => (
        <svg key={device.id} data-device-id={device.id} {...position}>
          <HardwarePortrait
            kind={device.kind}
            architecture={robot.architecture}
            angle={deviceAngle(device)}
            mounted={!!device.mk5i}
            breakerOpen={device.breakerOpen}
          />
        </svg>
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {robot.wires.map((wire) => (
          <path
            key={wire.id}
            data-wire-id={wire.id}
            d={svgWirePath(routes.get(wire.id)!.points, 10)}
            stroke={signalStyle[signals.get(wire.a)!].color}
            strokeWidth={wire.awg <= 6 ? 10 : wire.awg <= 14 ? 6 : 4.5}
          />
        ))}
      </g>
      <g className="robot-labels" fill="var(--secondary)" fontSize="72" fontWeight="500">
        {labels.map(([id, name, y, anchor]) => {
          const part = parts.find((p) => p.device.id === id)!
          const right = part.x > side / 2
          const x = right ? side + 170 : -170
          const targetX = part.x + part.width * anchor
          const targetY = part.y + part.height / 2
          return (
            <g key={id}>
              <path
                d={`M${x} ${y}H${right ? side + 100 : -100}L${targetX} ${targetY}`}
                stroke="var(--muted)"
                strokeWidth="5"
                strokeDasharray="16 9"
                fill="none"
              />
              <circle cx={targetX} cy={targetY} r="13" fill="#fff" stroke="#0c0d0f" strokeWidth="5" />
              <text
                x={x + (right ? 32 : -32)}
                y={y}
                dominantBaseline="middle"
                textAnchor={right ? 'start' : 'end'}
              >
                {name}
              </text>
            </g>
          )
        })}
      </g>
    </svg>
  )
})

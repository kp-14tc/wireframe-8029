import type { Device, QuarterTurn } from '../types/contracts'

export type Side = 'left' | 'top' | 'right' | 'bottom'
const sides: Side[] = ['top', 'right', 'bottom', 'left']
export const nextTurn = (angle: QuarterTurn): QuarterTurn => ((angle + 90) % 360) as QuarterTurn
export const deviceAngle = (d: Pick<Device, 'rotation' | 'rotated'>) =>
  d.rotation ?? (d.rotated ? 180 : 0)
export const turnedSide = (side: Side, angle: QuarterTurn) =>
  sides[(sides.indexOf(side) + angle / 90) % 4]
export const turnedSize = (w: number, h: number, angle: QuarterTurn) =>
  angle === 90 || angle === 270 ? { width: h, height: w } : { width: w, height: h }

export function turnedPoint(x: number, y: number, w: number, h: number, angle: QuarterTurn) {
  switch (angle) {
    case 90:
      return { x: h - y, y: x }
    case 180:
      return { x: w - x, y: h - y }
    case 270:
      return { x: y, y: w - x }
    default:
      return { x, y }
  }
}

// SVG and CSS both rotate about the original upper-left corner.
export function turnTransform(w: number, h: number, angle: QuarterTurn, css = false) {
  const p = turnedPoint(0, 0, w, h, angle)
  return css
    ? `translate(${p.x}px,${p.y}px) rotate(${angle}deg)`
    : `translate(${p.x} ${p.y}) rotate(${angle})`
}

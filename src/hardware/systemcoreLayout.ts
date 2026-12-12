// Millimetres from the upper left of the Limelight STEP enclosure, viewed from above.
// See HARDWARE.md. These are housing centres, not cable cavity numbers.
export const canCenters = Array.from({ length: 5 }, (_, i) => 62.845 + 13.7 * i)
export const ioCenters = Array.from({ length: 6 }, (_, i) => 21.081 + 7.17 * i)
export const usbCenters = Array.from({ length: 4 }, (_, i) => 76.212 + 11.167 * i)
export const i2cCenters = [120.026, 127.196]
export const systemcoreFootprint = [135.5, 71.5] as const
export const faceOffset = { x: (180 - systemcoreFootprint[0]) / 2, y: (80 - systemcoreFootprint[1]) / 2 }

const families: Record<string, Record<string, number>> = {
  voltage: { V: 1, mV: 0.001 },
  current: { A: 1, mA: 0.001 },
  resistance: {
    Ω: 1,
    ohm: 1,
    ohms: 1,
    mΩ: 0.001,
    mohm: 0.001,
    mohms: 0.001,
    milliohm: 0.001,
    milliohms: 0.001,
    kΩ: 1000,
    kohm: 1000,
    kohms: 1000,
  },
  power: { W: 1, mW: 0.001, kW: 1000 },
  length: { m: 1, cm: 0.01, mm: 0.001 },
  time: { s: 1, ms: 0.001 },
  rotation: { turns: 1, turn: 1, rev: 1, '°': 1 / 360, deg: 1 / 360 },
  ratio: { '%': 1, percent: 1 },
}

export function quantityInUnit(text: string, expectedUnit: string): number | null {
  const match = text
    .trim()
    .replace(/^−/, '-')
    .match(/^(?<value>[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*(?<unit>[^\s\d].*)?$/i)
  if (!match?.groups) return null
  let value = Number(match.groups.value)
  const suppliedUnit = match.groups.unit?.trim() ?? ''
  if (suppliedUnit && suppliedUnit !== expectedUnit) {
    const family = Object.values(families).find((units) => Object.hasOwn(units, expectedUnit))
    if (!family || !Object.hasOwn(family, suppliedUnit)) return null
    value = (value * family[suppliedUnit]) / family[expectedUnit]
  }
  return Number.isFinite(value) ? value : null
}

export const moduleSources = {
  sds: 'https://www.swervedrivespecialties.com/products/mk5i-swerve-module',
  rev: 'https://docs.revrobotics.com/brushless/home/faq',
}
export const moduleMotors = [
  'Kraken X60',
  'Kraken X44',
  'NEO V1.1',
  'NEO Vortex',
  'NEO 550',
  'Kraken X80',
] as const
export interface ModuleChoice {
  role: 'drive' | 'steer'
  motor: (typeof moduleMotors)[number]
  adaptation: 'standard' | 'keyed' | 'shaft-screw'
  controller: 'integrated' | 'max' | 'flex'
  accessory: 'none' | 'solo' | 'dock'
}
export function evaluateModule(p: ModuleChoice) {
  const kraken = p.motor === 'Kraken X60' || p.motor === 'Kraken X44'
  const listed =
    ['Kraken X60', 'NEO V1.1', 'NEO Vortex'].includes(p.motor) ||
    (p.role === 'steer' && p.motor === 'Kraken X44')
  const requiredAdaptation =
    p.motor === 'NEO Vortex'
      ? 'keyed'
      : p.motor === 'NEO V1.1' && p.role === 'drive'
        ? 'shaft-screw'
        : 'standard'
  const mechanical = listed && p.adaptation === requiredAdaptation
  const control = kraken
    ? p.controller === 'integrated' && p.accessory === 'none'
    : p.motor === 'NEO Vortex'
      ? (p.controller === 'flex' && p.accessory === 'none') ||
        (p.controller === 'max' && p.accessory === 'solo')
      : ['NEO V1.1', 'NEO 550'].includes(p.motor) &&
        ((p.controller === 'max' && p.accessory === 'none') ||
          (p.controller === 'flex' && p.accessory === 'dock'))
  return { listed, mechanical, control }
}

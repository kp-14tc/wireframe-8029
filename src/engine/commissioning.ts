import type { Finding } from '../types/contracts'

const invalidPowerWarnings = new Set([
  'breaker-bypass',
  'branch-overload',
  'branch-protection',
  'pdh-terminal-gauge',
  'main-overload',
  'pdp-terminal-gauge',
])

export function blocksCommissioning(finding: Finding) {
  return finding.severity === 'error' || invalidPowerWarnings.has(finding.code)
}

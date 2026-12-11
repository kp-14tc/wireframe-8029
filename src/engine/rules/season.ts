import { hardwareSources } from '../../hardware/profiles'
import type { Project } from '../../types/contracts'
import { distributionBranches, isDistribution, type ElectricalDevice } from '../model'
export const ruleEditions = {
  2027: {
    title: '2027 · pre-Kickoff',
    source: hardwareSources.first2027,
    revision: 'FIRST announcement, November 17, 2026',
  },
  2026: { title: '2026 · historical', source: hardwareSources.legacy, revision: 'REBUILT manual, TU22' },
} as const
export type Edition = keyof typeof ruleEditions
export interface RuleReview {
  rule: string
  state: 'Matches documented scope' | 'Review design' | 'Physical check' | 'Pending publication'
  note: string
}
function check(rule: string, passed: boolean, note: string): RuleReview {
  return { rule, state: passed ? 'Matches documented scope' : 'Review design', note }
}
export function reviewRules(p: Project, edition: Edition): RuleReview[] {
  const controllers = p.devices.filter((d) => d.kind === 'controller')
  if (edition === 2027)
    return [
      check(
        'Main controller',
        controllers.length === 1 && p.architecture === 'systemcore',
        'FIRST announced Systemcore as the sole main controller for official 2027 FRC events.',
      ),
      {
        rule: '2027 electrical construction',
        state: 'Pending publication',
        note: 'This profile awaits the released 2027 manual and team updates. Preseason previews are tracked separately.',
      },
    ]
  const batteries = p.devices.filter((d) => d.kind === 'battery'),
    breakers = p.devices.filter((d) => d.kind === 'breaker'),
    hubs = p.devices.filter((d) => isDistribution(d.kind))
  const mainNodes = [
    batteries[0]?.id + ':pos',
    breakers[0]?.id + ':in',
    breakers[0]?.id + ':out',
    hubs[0]?.id + ':pos',
    hubs[0]?.id + ':neg',
    batteries[0]?.id + ':neg',
  ]
  function connection(a: string, b: string) {
    return p.wires.find((w) => (w.a === a && w.b === b) || (w.b === a && w.a === b))
  }
  const mainLeads = [0, 2, 4].map((i) => connection(mainNodes[i], mainNodes[i + 1]))
  const rows: RuleReview[] = [
    check(
      'R701 · controller identity',
      controllers.length === 1 && p.architecture !== 'systemcore',
      'The 2026 controller identity check covers one roboRIO or roboRIO 2.0. Verify the image separately.',
    ),
    check(
      'R609 · main architecture',
      batteries.length === 1 && breakers.length === 1 && hubs.length === 1,
      'The represented main circuit should contain one battery, one main breaker and one supported distribution device.',
    ),
    check(
      'R609 · main conductor schedule',
      mainLeads.every((w) => w !== undefined && w.awg <= 6) &&
        [mainNodes[0], mainNodes[1], mainNodes[2]].every(
          (node) => p.wires.filter((w) => w.a === node || w.b === node).length === 1,
        ),
      'The three modeled main leads must follow the main circuit drawing and use 6 AWG or larger copper. Material and SB connector inspection require physical evidence.',
    ),
  ]
  if (controllers.length === 1 && p.architecture !== 'systemcore') {
    const hub = hubs[0] as ElectricalDevice | undefined,
      c = controllers[0]
    const branch =
      hub &&
      distributionBranches(hub).find(
        (b) =>
          connection(hub.id + ':out' + b.channel, c.id + ':pos') &&
          connection(hub.id + ':return' + b.channel, c.id + ':neg'),
      )
    const count =
      branch && hub
        ? p.wires.filter(
            (w) => w.a === hub.id + ':out' + branch.channel || w.b === hub.id + ':out' + branch.channel,
          ).length
        : 0
    const actual =
      branch && hub
        ? branch.fixedProtection
          ? branch.defaultRatingA
          : (hub.branchProtection?.[branch.channel]?.ratingA ?? branch.defaultRatingA)
        : null
    const shared = p.wires.some(
      (w) =>
        [w.a, w.b].includes(c.id + ':pos') && ![w.a, w.b].includes(hub?.id + ':out' + branch?.channel),
    )
    rows.push(
      check(
        'R615 · dedicated controller supply',
        Boolean(branch && branch.physicalChannel !== 23 && actual === 10 && count === 1 && !shared),
        'Check the direct, dedicated 10 A, unswitched protected pair for the roboRIO supply.',
      ),
    )
  }
  rows.push({
    rule: 'R611–R613 · inspection',
    state: 'Physical check',
    note: 'Verify chassis isolation, exterior breaker access and inspection visibility on the actual robot.',
  })
  return rows
}

import type { CourseLesson } from './curriculum'
import type { CatalogSource } from './sources'
import { videoTopics, type PracticalVideo } from './practicalVideos'
import type { DeviceKind, Architecture } from '../types/contracts'

const aliases: Record<string, string> = {
  'harness-inspection':
    'pin backs out pin pulls out loose terminal good bad crimp inspect crimp stripping wire connector retention',
  'crimp-tooling-record': 'crimp crimping die jaws ratchet hand tool',
  'harness-view-orientation': 'remove terminal depin connector insert seat pin housing latch',
  'controller-integration': 'wire wiring a kraken x60 talon fx neo motor connection',
  'controller-connectivity': 'robot offline cannot connect controller dashboard',
  'protected-branches': 'which breaker fuse power distribution channel',
  'can-wiring': 'can wire wiring termination resistor missing device',
}
const sectionAliases: Record<string, string> = {
  'Worked example · Contact backs out': 'pin backs out pin pulls out loose terminal retaining latch',
  'Examine conductor and insulation zones': 'good bad crimp wire stripping inspect strands',
  'Identify what is integrated': 'wire wiring a kraken x60 motor',
}
const filler = new Set(
  'a an the my your i is are do does did how know if to for at of with why and what in on this keeps keep'.split(
    ' ',
  ),
)
function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
export function queryWords(query: string) {
  return normalize(query)
    .split(' ')
    .filter((w) => w && !filler.has(w))
    .map(
      (w) =>
        ({
          wiring: 'wir',
          wire: 'wir',
          wires: 'wir',
          stripping: 'strip',
          crimping: 'crimp',
          pins: 'pin',
          pulls: 'pull',
          backs: 'back',
          backing: 'back',
        })[w] ?? w,
    )
}
export function relevance(words: string[], title: string, aliases: string, body: string) {
  const fields = [title, aliases, body].map(normalize)
  let score = 1
  for (const word of words) {
    const match = fields.findIndex((field) => field.includes(word))
    if (match === -1) return 0
    score += [8, 5, 1][match]
  }
  return score
}
export function findTutorials(lessons: CourseLesson[], words: string[]) {
  return lessons
    .map((lesson) => {
      const sections = lesson.sections
        .map((s, i) => ({
          index: i,
          title: s.title,
          score: relevance(words, s.title, sectionAliases[s.title] ?? '', s.body),
        }))
        .sort((a, b) => b.score - a.score)
      const score = relevance(
        words,
        lesson.title,
        aliases[lesson.id] ?? '',
        [
          lesson.goal,
          lesson.problem,
          lesson.takeaway,
          lesson.exercise,
          ...lesson.sections.map((s) => s.title + ' ' + s.body),
        ].join(' '),
      )
      const section = words.length && sections[0]?.score ? sections[0] : undefined
      return { lesson, score, section }
    })
    .filter((item) => item.score)
    .sort((a, b) => b.score - a.score)
}
export function findDocs(sources: CatalogSource[], words: string[]) {
  return sources
    .map((source) => ({
      source,
      score: relevance(
        words,
        source.title,
        source.product ?? '',
        [
          source.org,
          source.topic,
          source.architecture,
          source.revision,
          source.season,
          source.software,
          ...source.claims,
        ].join(' '),
      ),
    }))
    .filter((item) => item.score)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.source)
}
export function findVideos(videos: PracticalVideo[], words: string[], sort = 'relevance') {
  return videos
    .map((video) => ({
      video,
      score: relevance(
        words,
        video.title,
        video.keywords,
        [video.publisher, video.equipment, video.prompt, videoTopics[video.topic]].join(' '),
      ),
    }))
    .filter((item) => item.score)
    .sort((a, b) => {
      if (sort === 'publisher') {
        const byPublisher = a.video.publisher.localeCompare(b.video.publisher, 'en')
        if (byPublisher) return byPublisher
      }
      if (sort === 'title' || sort === 'publisher')
        return a.video.title.localeCompare(b.video.title, 'en')
      // A stable sort keeps the curated order for topic browsing and equal scores.
      return sort === 'topic' ? 0 : b.score - a.score
    })
    .map((item) => item.video)
}

const quickDocs: Partial<Record<DeviceKind, [string, string][]>> = {
  talon: [
    ['kraken-wiring', 'Kraken X60 wiring'],
    ['kraken-mounting', 'Kraken X60 mounting drawing'],
    ['talon', 'Talon FX status indicators'],
    ['phoenix-config', 'Phoenix 6 configuration'],
  ],
  neo: [
    ['neo-11-specs', 'NEO V1.1 specifications'],
    ['spark', 'SPARK MAX wiring'],
  ],
  neo550: [
    ['neo-550-specs', 'NEO 550 specifications'],
    ['spark', 'SPARK MAX wiring'],
  ],
  spark: [
    ['spark', 'SPARK MAX wiring'],
    ['spark-config', 'SPARK configuration'],
  ],
  pdh: [
    ['pdh-specs', 'PDH terminal specifications'],
    ['pdh-breakers', 'PDH branch protection'],
  ],
  pdp: [['ctre-pdp', 'PDP wiring and protection']],
  radio: [['radio', 'Radio power and wiring']],
  vision: [['photon-network', 'Vision network setup']],
  cancoder: [['cancoder', 'CANcoder hardware reference']],
  pigeon2: [['pigeon-2', 'Pigeon 2.0 hardware reference']],
}
export function documentShortcuts(kind: DeviceKind, architecture: Architecture): [string, string][] {
  if (kind !== 'controller') return quickDocs[kind] ?? []
  if (architecture === 'systemcore')
    return [
      ['systemcore-cables', 'Systemcore cable drawings'],
      ['systemcore-network', 'Controller networking'],
    ]
  return [[architecture === 'rio2' ? 'rio2' : 'rio1', 'Controller imaging guide']]
}

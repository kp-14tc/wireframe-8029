import { expect, it } from 'vitest'
import { lessons, sources } from '../../src/content'
import {
  findDocs,
  findTutorials,
  findVideos,
  queryWords,
  documentShortcuts,
} from '../../src/content/resourceSearch'
import { practicalVideos, watchUrl } from '../../src/content/practicalVideos'

it('finds a useful tutorial, official wiring page and shop task in student language', () => {
  expect(findTutorials(lessons, queryWords('why does this pin keep backing out?'))[0].lesson.id).toBe(
    'harness-inspection',
  )
  expect(findDocs(sources, queryWords('how do I wire a Kraken?'))[0].id).toBe('kraken-wiring')
  expect(findVideos(practicalVideos, queryWords('how do I know if my crimp is good?'))[0].slug).toBe(
    'inspect-powerpole',
  )
  expect(findTutorials(lessons, queryWords('crimp')).some((item) => item.section)).toBe(true)
})
it('resolves each clip to a lesson and each Kraken shortcut to an official record', () => {
  for (const video of practicalVideos) {
    expect(lessons.some((l) => l.id === video.lesson)).toBe(true)
    expect(new URL(watchUrl(video)).searchParams.get('t')).toBe(video.start + 's')
  }
  for (const [id] of documentShortcuts('talon', 'systemcore'))
    expect(sources.some((source) => source.id === id)).toBe(true)
  expect(documentShortcuts('controller', 'rio2')[0][0]).toBe('rio2')
})

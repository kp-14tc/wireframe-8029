import { expect, it } from 'vitest'
import { lessons, sources } from '../../src/content'
import {
  findDocs,
  findTutorials,
  findVideos,
  queryWords,
  documentShortcuts,
} from '../../src/content/resourceSearch'
import { practicalVideos, videoTopics, watchUrl } from '../../src/content/practicalVideos'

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

it('keeps video chapter links unique and topics in learning order', () => {
  const chapters = findVideos(practicalVideos, [], 'topic')
  expect(new Set(chapters.map((v) => v.slug)).size).toBe(chapters.length)
  expect(new Set(chapters.map(watchUrl)).size).toBe(chapters.length)
  expect(chapters.filter((v, i) => chapters[i - 1]?.topic !== v.topic).map((v) => v.topic)).toEqual(
    Object.keys(videoTopics),
  )
  for (const v of chapters) {
    expect(v.youtubeId).toMatch(/^[\w-]{11}$/)
    expect(new URL(v.guide).protocol).toBe('https:')
  }
  const powerpole = findVideos(chapters, queryWords('powerpole'), 'topic')
  expect(powerpole.map((v) => v.slug)).toEqual([
    'crimp-powerpole',
    'inspect-powerpole',
    'kraken-adapter',
  ])
  expect(findVideos(chapters, queryWords('Edwin Yazbec'))).toHaveLength(3)
  expect(findVideos(chapters, queryWords('wire a kraken'))[0].slug).toBe('kraken-wiring')
})

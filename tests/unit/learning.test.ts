import { describe, expect, it } from 'vitest'
import { lessons, sources, units } from '../../src/content'
import { mixedCases } from '../../src/content/mixedCases'
import { makeDevice, makeProject } from '../../src/engine'
import {
  grade,
  knowledgeCheck,
  lessonCompleted,
  placementId,
  placementPassed,
  placementQuestions,
  prerequisitesReady,
  recordEvidence,
  recheckId,
  skillRecord,
  transferCheck,
  verificationPlan,
  verificationQuestions,
  voltageDrill,
} from '../../src/features/learning/assessment'
import { mergeProgress } from '../../src/features/learning/progressImport'
import { gradeWiringAssessment } from '../../src/features/learning/wiringAssessment'
import type { Attempt } from '../../src/types/contracts'

const date = '2026-12-11T00:00:00.000Z'
const lessonId = 'systemcore-robot-architecture'
function example(overrides: Partial<Attempt> = {}): Attempt {
  return {
    lesson: lessonId,
    mode: 'practice',
    passed: true,
    date,
    firstTry: true,
    question: 'different-application',
    ...overrides,
  }
}

describe('curriculum and source integrity', () => {
  it('has unique ids, valid prerequisites, working question definitions and inspected source records', () => {
    expect(lessons[0].id).toBe(lessonId)
    expect(new Set(lessons.map((item) => item.id)).size).toBe(lessons.length)
    expect(new Set(sources.map((source) => source.id)).size).toBe(sources.length)
    for (const lesson of lessons) {
      expect(units.some((unit) => unit.id === lesson.unit)).toBe(true)
      expect(lesson.sources.length).toBeGreaterThan(0)
      expect(lesson.sources.every((id) => sources.some((source) => source.id === id))).toBe(true)
      expect(
        lesson.prerequisites.every((id) => id !== lesson.id && lessons.some((item) => item.id === id)),
      ).toBe(true)
      const check = knowledgeCheck(lesson)
      expect(grade(check, lesson.check.answer)).toBe(true)
      expect(lesson.check.choices[lesson.check.answer]).toBeTruthy()
      const transfer = transferCheck(lesson)
      if (transfer.kind === 'number') expect(grade(transfer, String(transfer.answer))).toBe(true)
      if (transfer.kind === 'select') expect(grade(transfer, transfer.answers)).toBe(true)
      if (transfer.kind === 'sequence') expect(grade(transfer, transfer.order)).toBe(true)
    }
  })
})

describe('assessment grading', () => {
  it('matches unordered unique sets and exact sequences', () => {
    const select = transferCheck(lessons[0])
    expect(grade(select, [2, 0])).toBe(true)
    expect(grade(select, [0, 0])).toBe(false)
    expect(grade(select, [2])).toBe(false)
    const sequence = transferCheck(lessons.find((lesson) => lesson.id === 'build-power-and-data')!)
    expect(grade(sequence, [3, 1, 2, 0])).toBe(true)
    expect(grade(sequence, [3, 2, 1, 0])).toBe(false)
  })

  it('accepts finite numeric values within tolerance, rejecting partial and ambiguous input', () => {
    const calculation = transferCheck(lessons.find((lesson) => lesson.id === 'loaded-voltage')!)
    expect(grade(calculation, ' 0.72 ')).toBe(true)
    expect(grade(calculation, '0.72V')).toBe(true)
    expect(grade(calculation, '720 mV')).toBe(true)
    const wiringLoss = transferCheck(lessons.find((lesson) => lesson.id === 'battery-or-wiring')!)
    expect(grade(wiringLoss, '0.015 ohms')).toBe(true)
    expect(grade(wiringLoss, '15 mΩ')).toBe(true)
    expect(grade(calculation, '.725')).toBe(true)
    expect(grade(calculation, '0.7251')).toBe(false)
    for (const malformed of ['0.72 A', '0,72', '0x20', '1e9999', ''])
      expect(grade(calculation, malformed)).toBe(false)
    expect(voltageDrill(11)).toEqual(voltageDrill(11))
    expect(voltageDrill(11)).not.toEqual(voltageDrill(12))
  })

  it('requires an intact placement session and respects optional prerequisites', () => {
    const completed = placementQuestions.map((question) =>
      example({
        lesson: question.lesson,
        mode: 'placement',
        assessment: placementId + '/set',
        question: question.id,
      }),
    )
    expect(placementPassed(completed)).toBe(true)
    expect(placementPassed(completed.slice(1))).toBe(false)
    expect(placementPassed([{ ...completed[0], lesson: 'loaded-voltage' }, ...completed.slice(1)])).toBe(
      false,
    )
    expect(
      placementPassed([
        { ...completed[0], assessment: placementId + '/different' },
        ...completed.slice(1),
      ]),
    ).toBe(false)
    const batteryLesson = lessons.find((lesson) => lesson.id === 'battery-or-wiring')!
    const loadedDone = example({ lesson: 'loaded-voltage', mode: 'lesson' })
    expect(prerequisitesReady(batteryLesson, [loadedDone])).toBe(false)
    expect(prerequisitesReady(batteryLesson, [...completed, loadedDone])).toBe(true)
  })

  it('keeps lesson completion, coaching, and distinct independent evidence separate', () => {
    const guided = example({ mode: 'lesson' })
    expect(lessonCompleted([example()], lessonId)).toBe(false)
    expect(skillRecord([guided], lessonId).level).toBe('Familiar')
    expect(skillRecord([example({ hints: 1 })], lessonId).level).toBe('Practiced')
    expect(skillRecord([guided, example(), example()], lessonId).level).toBe('Proficient')
    expect(
      skillRecord([guided, example(), example({ question: 'new-application' })], lessonId).level,
    ).toBe('Mastered')
    expect(skillRecord([example(), example({ passed: false })], lessonId).needsReview).toBe(true)
    expect(recordEvidence(example(), [example({ passed: false })]).firstTry).toBe(false)
  })

  it('grades distinct mixed-case evidence and flags old or conflicting evidence for review', () => {
    const focused = transferCheck(lessons[0])
    const mixed = mixedCases[0][0]
    expect(focused.id).not.toBe(mixed.id)
    expect(mixed.lesson).toBe(focused.lesson)
    expect(grade(mixed, [0, 2])).toBe(true)
    const passed = [example({ question: focused.id }), example({ question: mixed.id })]
    expect(skillRecord(passed, lessonId, Date.parse(date)).level).toBe('Mastered')
    expect(skillRecord(passed, lessonId, Date.parse(date)).needsReview).toBe(false)
    expect(skillRecord(passed, lessonId, Date.parse('2027-03-11T00:00:00Z')).reviewReason).toBe(
      'Refresh older evidence',
    )
    const failed = [...passed, example({ passed: false }), example({ mode: 'lesson' })]
    expect(skillRecord(failed, lessonId, Date.parse(date)).reviewReason).toBe(
      'More practice recommended',
    )
    const questionIds = new Set<string>()
    for (const item of mixedCases.flat()) {
      expect(lessons.some((lesson) => lesson.id === item.lesson)).toBe(true)
      expect(questionIds.has(item.id)).toBe(false)
      questionIds.add(item.id)
    }
  })

  it('gives every skill two distinct verification forms with gradeable answers', () => {
    const questionIds = new Set<string>()
    for (const lesson of lessons) {
      const bank = verificationQuestions(lesson)
      expect(bank.length, lesson.id).toBeGreaterThanOrEqual(2)
      for (const question of bank) {
        expect(question.lesson).toBe(lesson.id)
        expect(questionIds.has(question.id)).toBe(false)
        questionIds.add(question.id)
        expect(question.prompt).not.toBe(lesson.transfer.prompt)
        const response =
          question.kind === 'number'
            ? String(question.answer)
            : question.kind === 'choice'
              ? question.answer
              : question.kind === 'select'
                ? question.answers
                : question.order
        expect(grade(question, response)).toBe(true)
      }
    }
  })

  it('offers unseen verification after a miss and counts rechecks only after different successful work', () => {
    const lesson = lessons.find((item) => item.id === 'production-controller')!
    const transfer = transferCheck(lesson)
    const initial = [example({ lesson: lesson.id, question: transfer.id, passed: false })]
    const first = verificationPlan(lesson, initial)
    expect(first.recheck).toBe(false)
    expect(first.question.id).not.toBe(transfer.id)
    const passed = [...initial, example({ lesson: lesson.id, question: first.question.id })]
    const second = verificationPlan(lesson, passed)
    expect(second.question.id).not.toBe(first.question.id)
    expect(
      skillRecord([...passed, example({ lesson: lesson.id, question: second.question.id })], lesson.id)
        .level,
    ).toBe('Mastered')

    const exhausted = [transfer, first.question, second.question].map((question) =>
      example({ lesson: lesson.id, question: question.id, passed: false }),
    )
    expect(verificationPlan(lesson, exhausted)).toMatchObject({ ready: false, recheck: true })
    const coachedPractice = example({
      lesson: lesson.id,
      question: transfer.id,
      assessment: recheckId,
      firstTry: false,
    })
    expect(skillRecord([...exhausted, coachedPractice], lesson.id).level).toBe('Practiced')
    const reviewed = [
      ...exhausted,
      example({ lesson: lesson.id, question: knowledgeCheck(lesson).id, mode: 'lesson' }),
    ]
    const next = verificationPlan(lesson, reviewed)
    expect(next).toMatchObject({ ready: true, recheck: true })
    const recovered = [
      ...reviewed,
      example({ lesson: lesson.id, question: next.question.id, assessment: recheckId, firstTry: false }),
    ]
    expect(skillRecord(recovered, lesson.id).level).toBe('Proficient')
    const nextDistinct = verificationPlan(lesson, recovered)
    expect(nextDistinct.question.id).not.toBe(next.question.id)
    const recheck = example({
      lesson: lesson.id,
      question: nextDistinct.question.id,
      assessment: recheckId,
      firstTry: false,
    })
    expect(skillRecord([...recovered, recheck], lesson.id).level).toBe('Mastered')
    const hinted = { ...recheck, hints: 1 }
    expect(skillRecord([...recovered, hinted], lesson.id)).toMatchObject({
      level: 'Proficient',
      needsReview: true,
    })
  })

  it('merges valid progress idempotently and rejects malformed input', () => {
    const saved = JSON.stringify({ product: 'Wireframe 8029', version: 1, attempts: [example()] })
    expect(mergeProgress([example()], saved)).toEqual([example()])
    expect(mergeProgress([], saved)).toEqual([example()])
    expect(mergeProgress([], '{')).toBeNull()
    expect(mergeProgress([], '{"product":"Other","version":1,"attempts":[]}')).toBeNull()
  })

  it('grades actual wiring and rejects the unchanged reference or an open conductor', () => {
    const project = makeProject()
    expect(gradeWiringAssessment(project).every((item) => item.passed)).toBe(false)
    project.devices.find((device) => device.kind === 'spark')!.canId = 17
    project.devices.find((device) => device.kind === 'talon')!.canId = 24
    project.devices.push(makeDevice('terminator', 's1-end', 0, 0))
    project.wires = project.wires.filter(
      (wire) => !wire.id.startsWith('spark-talon-') && !wire.id.startsWith('talon-pdh-'),
    )
    for (const signal of ['high', 'low']) {
      for (const [id, a, b] of [
        ['spark-pdh', `spark:can1-${signal}`, `pdh:can1-${signal}`],
        ['s1-talon', `controller:can2-${signal}`, `talon:can1-${signal}`],
        ['talon-end', `talon:can1-${signal}`, `s1-end:can1-${signal}`],
      ])
        project.wires.push({ id: `${id}-${signal}`, a, b, lengthM: 0.3, awg: 22, extraOhms: 0 })
    }
    const grade = gradeWiringAssessment(project)
    expect(grade.filter((item) => !item.passed)).toEqual([])
    project.wires = project.wires.filter((wire) => wire.id !== 's1-talon-low')
    expect(gradeWiringAssessment(project).every((item) => item.passed)).toBe(false)
  })
})

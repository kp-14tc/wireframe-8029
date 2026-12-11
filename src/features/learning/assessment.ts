import { lessons, type CourseLesson, type TransferQuestion } from '../../content'
import type { Attempt } from '../../types/contracts'
import { mixedCases } from '../../content/mixedCases'
import { verificationCases } from '../../content/verificationCases'
import { quantityInUnit } from './quantity'

export type AssessmentQuestion = TransferQuestion & { id: string; lesson: string }
export type Response = number | number[] | string | undefined
export const placementId = 'foundations-placement-v1'
export const recheckId = 'verification-after-review'

export function knowledgeCheck(lesson: CourseLesson): AssessmentQuestion {
  return { ...lesson.check, kind: 'choice', id: `lesson-${lesson.id}`, lesson: lesson.id }
}

export function transferCheck(lesson: CourseLesson): AssessmentQuestion {
  return { ...lesson.transfer, id: `transfer-${lesson.id}`, lesson: lesson.id }
}

function rotateChoices(question: AssessmentQuestion): AssessmentQuestion {
  if (question.kind !== 'choice') return question
  const offset =
    [...question.id].reduce((sum, character) => sum + character.charCodeAt(0), 0) %
    question.choices.length
  return {
    ...question,
    choices: [...question.choices.slice(offset), ...question.choices.slice(0, offset)],
    answer: (question.answer - offset + question.choices.length) % question.choices.length,
  }
}

export function verificationQuestions(lesson: CourseLesson): AssessmentQuestion[] {
  return [
    ...(verificationCases[lesson.id] ?? []).map((question, index) =>
      rotateChoices({
        ...question,
        id: `verification-${lesson.id}-${index + 1}`,
        lesson: lesson.id,
      }),
    ),
    ...mixedCases.flat().filter((question) => question.lesson === lesson.id),
  ]
}

function reviewedSince(attempts: Attempt[], lesson: string, question: string): boolean {
  const evidence = attempts.filter((attempt) => attempt.lesson === lesson)
  const previous = evidence.map((attempt) => attempt.question).lastIndexOf(question)
  return (
    previous >= 0 &&
    evidence
      .slice(previous + 1)
      .some((attempt) => attempt.passed && attempt.question !== question && !attempt.hints)
  )
}

export function verificationPlan(lesson: CourseLesson, attempts: Attempt[]) {
  const bank = verificationQuestions(lesson)
  if (!bank.length) throw new Error(`Missing verification cases for ${lesson.id}`)
  const unseen = bank.find((question) => !attempts.some((attempt) => attempt.question === question.id))
  if (unseen) return { question: unseen, recheck: false, ready: true }
  const transfer = transferCheck(lesson)
  if (!attempts.some((attempt) => attempt.question === transfer.id))
    return { question: transfer, recheck: false, ready: true }

  const candidates = [transfer, ...bank].map((question) => {
    const history = attempts.filter((attempt) => attempt.question === question.id)
    return {
      question,
      ready: reviewedSince(attempts, lesson.id, question.id),
      passed: history.some(
        (attempt) =>
          attempt.passed && !attempt.hints && (attempt.firstTry || attempt.assessment === recheckId),
      ),
      latest: history.at(-1)?.date ?? '',
    }
  })
  candidates.sort(
    (a, b) =>
      Number(b.ready) - Number(a.ready) ||
      Number(a.passed) - Number(b.passed) ||
      a.latest.localeCompare(b.latest),
  )
  return { question: candidates[0].question, recheck: true, ready: candidates[0].ready }
}

export const placementQuestions: AssessmentQuestion[] = [
  {
    kind: 'select',
    id: 'placement-meter',
    lesson: 'safe-measurement',
    prompt:
      'A student plans to check the resistance of an unplugged harness. Select the two steps that make the reading interpretable.',
    choices: [
      'Verify the harness is isolated from batteries and stored energy.',
      'Keep the robot enabled so the wire has a signal.',
      'Confirm probe points against the harness diagram.',
      'Use the meter’s current mode directly across the power terminals.',
    ],
    answers: [0, 2],
    explanation: 'Use an isolated, de-energized harness and the intended measurement endpoints.',
  },
  {
    kind: 'choice',
    id: 'placement-reference',
    lesson: 'safe-measurement',
    prompt:
      'Meter red is on the battery return; black is on battery positive. What reading should you expect from a healthy 12.6 V source?',
    choices: ['+12.6 V', '−12.6 V', '0 V', 'A resistance reading of 12.6 Ω'],
    answer: 1,
    explanation: 'Voltage is the potential at the red probe minus the potential at the black probe.',
  },
  {
    kind: 'number',
    id: 'placement-shared-current',
    lesson: 'circuit-foundations',
    prompt:
      'The drive branch draws 28 A and the intake branch draws 12 A. How much current flows through their shared return?',
    unit: 'A',
    answer: 40,
    tolerance: 0.05,
    explanation: 'The common return carries 28 A + 12 A = 40 A.',
  },
  {
    kind: 'number',
    id: 'placement-voltage-drop',
    lesson: 'circuit-foundations',
    prompt:
      'The supply and return conductors measure 0.015 Ω combined. At 40 A, what drop should appear across the pair to the nearest 0.01 V?',
    unit: 'V',
    answer: 0.6,
    tolerance: 0.005,
    explanation: 'The total loop resistance is given. Multiply 40 A × 0.015 Ω to get 0.60 V.',
  },
]

/** Generate repeatable arithmetic drills from positive, bounded training loads. */
export function voltageDrill(seed: number): AssessmentQuestion {
  const index = Math.abs(Math.trunc(seed)) % 24
  const amps = 20 + (index % 6) * 10
  const milliOhms = 5 + Math.floor(index / 6) * 5
  return {
    kind: 'number',
    id: `voltage-drill-${index}`,
    lesson: 'loaded-voltage',
    prompt: `The virtual branch carries ${amps} A through a ${milliOhms} mΩ round-trip path. Calculate the path’s voltage drop to the nearest 0.01 V.`,
    unit: 'V',
    answer: (amps * milliOhms) / 1000,
    tolerance: 0.005,
    explanation: `Convert ${milliOhms} mΩ to ${milliOhms / 1000} Ω, then multiply by ${amps} A using ΔV = IR.`,
  }
}

export function isAnswered(question: AssessmentQuestion, response: Response): boolean {
  switch (question.kind) {
    case 'choice':
      return typeof response === 'number'
    case 'number':
      return typeof response === 'string' && quantityInUnit(response, question.unit) !== null
    case 'select':
      return Array.isArray(response) && response.length > 0
    case 'sequence':
      return Array.isArray(response) && response.length === question.choices.length
  }
}

export function grade(question: AssessmentQuestion, response: Response): boolean {
  switch (question.kind) {
    case 'choice':
      return response === question.answer
    case 'number': {
      const value = typeof response === 'string' ? quantityInUnit(response, question.unit) : null
      const roundingSlack = Number.EPSILON * Math.max(Math.abs(question.answer), 1) * 4
      return value !== null && Math.abs(value - question.answer) <= question.tolerance + roundingSlack
    }
    case 'select':
      return (
        Array.isArray(response) &&
        response.length === question.answers.length &&
        new Set(response).size === response.length &&
        response.every((choice) => question.answers.includes(choice))
      )
    case 'sequence':
      return (
        Array.isArray(response) &&
        response.length === question.order.length &&
        response.every((choice, index) => choice === question.order[index])
      )
  }
}

export function recordEvidence(attempt: Omit<Attempt, 'firstTry'>, previous: Attempt[]): Attempt {
  return {
    ...attempt,
    firstTry: previous.every(
      (entry) => entry.lesson !== attempt.lesson || entry.question !== attempt.question,
    ),
  }
}

export function lessonCompleted(attempts: Attempt[], lesson: string): boolean {
  return attempts.some(
    (attempt) => attempt.lesson === lesson && attempt.mode === 'lesson' && attempt.passed,
  )
}

export function placementPassed(attempts: Attempt[]): boolean {
  const placementSessions = new Map<string, Set<string>>()
  for (const attempt of attempts) {
    if (
      attempt.mode !== 'placement' ||
      !attempt.passed ||
      !attempt.assessment?.startsWith(`${placementId}/`) ||
      !attempt.question
    )
      continue
    if (
      !placementQuestions.some(
        (question) => question.id === attempt.question && question.lesson === attempt.lesson,
      )
    )
      continue
    const session = placementSessions.get(attempt.assessment) ?? new Set<string>()
    session.add(attempt.question)
    placementSessions.set(attempt.assessment, session)
  }
  return [...placementSessions.values()].some((session) =>
    placementQuestions.every((question) => session.has(question.id)),
  )
}

export function prerequisitesReady(lesson: CourseLesson, attempts: Attempt[]): boolean {
  const foundationsPlaced = placementPassed(attempts)
  return lesson.prerequisites.every(
    (id) =>
      lessonCompleted(attempts, id) ||
      (foundationsPlaced && lessons.some((item) => item.id === id && item.unit === 0)),
  )
}

export type SkillLevel = 'Not started' | 'Familiar' | 'Practiced' | 'Proficient' | 'Mastered'

const reviewAfterMs = 60 * 24 * 60 * 60 * 1000

export function skillRecord(attempts: Attempt[], lesson: string, now = Date.now()) {
  const evidence = attempts.filter((attempt) => attempt.lesson === lesson)
  const independentPasses = evidence.filter((attempt, index) => {
    if (!attempt.passed || !attempt.question || attempt.mode === 'lesson' || attempt.hints) return false
    if (attempt.firstTry) return true
    return (
      attempt.assessment === recheckId &&
      reviewedSince(evidence.slice(0, index), lesson, attempt.question)
    )
  })
  const independent = new Set(
    independentPasses.map((attempt) =>
      attempt.question!.startsWith('voltage-drill-') ? 'voltage-drills' : attempt.question!,
    ),
  )
  const coached = evidence.some((attempt) => attempt.passed && attempt.mode !== 'lesson')
  let level: SkillLevel = 'Not started'
  if (independent.size >= 2) level = 'Mastered'
  else if (independent.size === 1) level = 'Proficient'
  else if (coached) level = 'Practiced'
  else if (lessonCompleted(evidence, lesson)) level = 'Familiar'
  const mostRecent = evidence.at(-1)
  const lastApplication = evidence.filter((attempt) => attempt.mode !== 'lesson').at(-1)
  const lastIndependentPass = independentPasses.at(-1)
  const recentDifficulty = [mostRecent, lastApplication].some(
    (attempt) => attempt && (!attempt.passed || attempt.hints),
  )
  const olderEvidence = Boolean(
    lastIndependentPass && now - Date.parse(lastIndependentPass.date) >= reviewAfterMs,
  )
  const reviewReason = recentDifficulty
    ? 'More practice recommended'
    : olderEvidence
      ? 'Refresh older evidence'
      : null
  return {
    level,
    independent: independent.size,
    total: evidence.length,
    correct: evidence.filter((attempt) => attempt.passed).length,
    hints: evidence.reduce((count, attempt) => count + (attempt.hints ?? 0), 0),
    needsReview: reviewReason !== null,
    reviewReason,
  }
}

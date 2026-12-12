import { z } from 'zod'
import type { Attempt } from '../../types/contracts'

// Keep the v1 file identifier stable so older builds can also import new exports.
const product = 'Wireframe 8029'
const progressFile = z.object({
  product: z.literal(product),
  version: z.literal(1),
  attempts: z
    .array(
      z.object({
        lesson: z.string().min(1).max(150),
        passed: z.boolean(),
        date: z.iso.datetime(),
        mode: z.enum(['lesson', 'practice', 'placement', 'lab']),
        assessment: z.string().max(200).optional(),
        question: z.string().max(200).optional(),
        hints: z.number().int().nonnegative().optional(),
        firstTry: z.boolean().optional(),
      }),
    )
    .max(10000),
})

export function mergeProgress(existing: Attempt[], json: string): Attempt[] | null {
  try {
    const file = progressFile.safeParse(JSON.parse(json))
    if (!file.success) return null
    const unique = new Map<string, Attempt>()
    for (const attempt of [...existing, ...file.data.attempts]) {
      const key = JSON.stringify([
        attempt.lesson,
        attempt.date,
        attempt.mode,
        attempt.assessment,
        attempt.question,
        attempt.passed,
        attempt.hints,
        attempt.firstTry,
      ])
      if (!unique.has(key)) unique.set(key, attempt)
    }
    return [...unique.values()].sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
  } catch {
    return null
  }
}

export function downloadProgress(attempts: Attempt[]) {
  const body = JSON.stringify({ product, version: 1, attempts }, null, 2)
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'wireFrame8029-progress.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import type { Attempt } from '../types/contracts'

const prefix = 'wireframe8029.v1.'
const changed = 'wireframe8029:change'
const attemptSchema = z.object({
  lesson: z.string(),
  passed: z.boolean(),
  date: z.iso.datetime(),
  mode: z.enum(['lesson', 'practice', 'placement', 'lab']),
  assessment: z.string().optional(),
  question: z.string().optional(),
  hints: z.number().nonnegative().optional(),
  firstTry: z.boolean().optional(),
})
const memory = new Map<string, string>()
let volatile = false
function raw(key: string): string | null {
  if (volatile) return memory.get(key) ?? null
  try {
    const value = window.localStorage.getItem(prefix + key)
    if (value !== null) memory.set(key, value)
    return value
  } catch {
    return memory.get(key) ?? null
  }
}
export function readStored<T>(key: string, fallback: T): T {
  const value = raw(key)
  if (value === null) return fallback
  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}
export function writeStored<T>(key: string, value: T) {
  const serialized = JSON.stringify(value)
  memory.set(key, serialized)
  try {
    window.localStorage.setItem(prefix + key, serialized)
  } catch {
    volatile = true
  }
  window.dispatchEvent(new Event(changed))
}
// Only remove this app's training records. Other apps may share the origin.
export function clearTrainingData() {
  const preferences = new Set(['theme', 'component-view', 'walkthrough-seen', 'sidebar-collapsed'])
  for (const key of memory.keys()) if (!preferences.has(key)) memory.delete(key)
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(prefix) && !preferences.has(key.slice(prefix.length))) {
        window.localStorage.removeItem(key)
      }
    }
    return true
  } catch {
    return false
  } finally {
    window.dispatchEvent(new Event(changed))
  }
}
function subscribe(update: () => void) {
  window.addEventListener(changed, update)
  window.addEventListener('storage', update)
  return () => {
    window.removeEventListener(changed, update)
    window.removeEventListener('storage', update)
  }
}
let lastRaw: string | null | undefined
let cached: Attempt[] = []
function attempts() {
  const value = raw('attempts')
  if (value !== lastRaw) {
    lastRaw = value
    const parsed = attemptSchema.array().safeParse(readStored<unknown>('attempts', []))
    cached = parsed.success ? parsed.data : []
  }
  return cached
}
export function recordAttempt(attempt: Attempt) {
  writeStored('attempts', [...attempts(), attemptSchema.parse(attempt)])
}
export function useAttempts() {
  return useSyncExternalStore(subscribe, attempts)
}
export function useStorageLimited() {
  return useSyncExternalStore(subscribe, () => volatile)
}

import type { BeforeSendEvent } from '@vercel/analytics/react'

// Search text, simulator options and in-page anchors belong in the browser.
export function redactPageUrl(event: BeforeSendEvent) {
  return { ...event, url: event.url.split(/[?#]/, 1)[0] }
}

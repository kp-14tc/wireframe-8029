import { useEffect, useState } from 'react'
export default function OfflinePanel() {
  const supported = import.meta.env.PROD && 'serviceWorker' in navigator
  const [message, setMessage] = useState(
    'Download the lessons, simulators and source summaries on this device. External documentation links require a connection.',
  )
  const [working, setWorking] = useState(false)
  const [ready, setReady] = useState(false)
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null)
  useEffect(() => {
    if (!supported) return
    let live = true
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (live && reg?.active) {
          setReady(true)
          setMessage('Training content is available offline.')
          setWaiting(reg.waiting)
        }
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [supported])
  async function install() {
    setWorking(true)
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      await reg.update()
      const pending = reg.installing
      if (pending && pending.state !== 'installed' && pending.state !== 'activated') {
        await new Promise<void>((resolve, reject) => {
          const check = () => {
            if (pending.state === 'installed' || pending.state === 'activated') {
              pending.removeEventListener('statechange', check)
              resolve()
            } else if (pending.state === 'redundant') {
              pending.removeEventListener('statechange', check)
              reject(new Error('Offline download failed.'))
            }
          }
          pending.addEventListener('statechange', check)
          check()
        })
      }
      setWaiting(reg.waiting)
      setReady(true)
      setMessage(
        reg.waiting
          ? 'Updated training content is ready. Save your work before reloading.'
          : 'Training content is available offline.',
      )
    } catch {
      setMessage('The offline download could not finish. Reconnect and try again.')
    } finally {
      setWorking(false)
    }
  }
  return (
    <>
      <hr />
      <h2>Offline training</h2>
      <p role="status">
        {supported ? message : 'Offline downloads are available in the production build.'}
      </p>
      {supported &&
        (waiting ? (
          <button
            className="btn"
            onClick={() => {
              navigator.serviceWorker.addEventListener(
                'controllerchange',
                () => window.location.reload(),
                { once: true },
              )
              waiting.postMessage('apply-update')
            }}
          >
            Apply update and reload
          </button>
        ) : (
          <button className="btn" disabled={working} onClick={install}>
            {working
              ? 'Checking download…'
              : ready
                ? 'Check for content updates'
                : 'Download for offline training'}
          </button>
        ))}
    </>
  )
}

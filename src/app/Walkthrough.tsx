import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react'
import type { TourStep } from './walkthroughs'
import './walkthrough.css'

export function FirstVisitGuide({ onStart, onDismiss }: { onStart: () => void; onDismiss: () => void }) {
  return (
    <section className="tour-welcome" aria-label="Welcome to Wireframe 8029">
      <Compass size={22} aria-hidden />
      <div>
        <strong>Welcome to Wireframe 8029</strong>
        <p>
          Find lessons in Learn, build a robot in Simulators, and look up wiring guides and videos in
          Reference library.
        </p>
      </div>
      <button type="button" className="btn" onClick={onStart}>
        Take the tour <ArrowRight size={15} aria-hidden />
      </button>
      <button type="button" className="tour-dismiss" onClick={onDismiss} aria-label="Dismiss welcome">
        <X size={17} />
      </button>
    </section>
  )
}

export function Walkthrough({
  name,
  steps,
  onClose,
}: {
  name: string
  steps: TourStep[]
  onClose: () => void
}) {
  const [index, setIndex] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null),
    heading = useRef<HTMLHeadingElement>(null)
  const step = steps[index]

  useLayoutEffect(() => {
    const el = dialog.current!
    const previousScroll = { left: window.scrollX, top: window.scrollY }
    const url = location.href
    el.showModal()
    return () => {
      el.close()
      if (url === location.href) {
        document.querySelector<HTMLButtonElement>('.walkthrough-launch')?.focus({ preventScroll: true })
        window.scrollTo({ ...previousScroll, behavior: 'instant' })
      }
    }
  }, [])

  useLayoutEffect(() => {
    const el = dialog.current!
    let active: Element | null = null
    const mobile = window.matchMedia('(max-width: 840px)')
    function locate() {
      const selector =
        mobile.matches && step.target.startsWith('.nav-link') ? '.menu-button' : step.target
      const target = document.querySelector(selector)
      if (!target || target === active) return
      active?.removeAttribute('data-walkthrough-target')
      active = target
      active.setAttribute('data-walkthrough-target', '')
      const box = active.getBoundingClientRect()
      active.scrollIntoView({
        block: box.height > innerHeight * 0.6 ? 'start' : 'center',
        inline: 'nearest',
        behavior: 'instant',
      })
      const rect = active.getBoundingClientRect()
      el.dataset.position = rect.top + Math.min(rect.height, 64) / 2 > innerHeight / 2 ? 'top' : 'bottom'
      el.dataset.anchored = 'true'
    }
    locate()
    // A deep link can start its guide while its lazy route is still opening.
    const observer = new MutationObserver(locate)
    observer.observe(document.querySelector('main')!, { subtree: true, childList: true })
    mobile.addEventListener('change', locate)
    heading.current?.focus({ preventScroll: true })
    return () => {
      observer.disconnect()
      mobile.removeEventListener('change', locate)
      active?.removeAttribute('data-walkthrough-target')
      delete el.dataset.anchored
    }
  }, [step])

  return (
    <dialog
      ref={dialog}
      className="tour-dialog"
      aria-labelledby="tour-title"
      aria-describedby="tour-description"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <header>
        <span>
          <Compass size={15} aria-hidden /> {name}
        </span>
        <button className="tour-dismiss" aria-label="Close walkthrough" onClick={onClose}>
          <X size={17} />
        </button>
      </header>
      <h2 tabIndex={-1} ref={heading} id="tour-title">
        {step.title}
      </h2>
      <p id="tour-description">{step.text}</p>
      {step.href && (
        <Link className="tour-destination" to={step.href} onClick={onClose}>
          Open{' '}
          {step.href === '/progress'
            ? 'My progress'
            : step.href === '/reference'
              ? 'Reference library'
              : step.href === '/learn'
                ? 'Learn'
                : 'Simulators'}{' '}
          <ArrowRight size={14} aria-hidden />
        </Link>
      )}
      <footer>
        <span aria-label={`Step ${index + 1} of ${steps.length}`}>
          {index + 1} / {steps.length}
        </span>
        <button className="btn" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
          <ArrowLeft size={14} aria-hidden /> Back
        </button>
        <button
          className="btn primary"
          onClick={() => (index + 1 === steps.length ? onClose() : setIndex((i) => i + 1))}
        >
          {index + 1 === steps.length ? 'Finish' : 'Next'} <ArrowRight size={14} aria-hidden />
        </button>
      </footer>
    </dialog>
  )
}

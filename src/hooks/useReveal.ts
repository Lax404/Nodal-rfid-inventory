import { useLayoutEffect } from 'react'

/**
 * Progressive scroll-reveal for [data-reveal] elements. Runs when the view
 * changes so each newly mounted screen enters with a soft, staggered rise.
 * Content is never left hidden if motion is reduced or observation fails, and
 * each element is settled to its resting state once the entry transition ends.
 */
export function useReveal(key: unknown) {
  useLayoutEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (elements.length === 0) return

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced || !('IntersectionObserver' in window)) {
      elements.forEach((element) => {
        element.classList.remove('is-armed')
        element.classList.add('is-revealed')
      })
      return
    }

    const settleTimers = new Set<number>()

    const settle = (element: HTMLElement) => {
      // Drop the transition state after the entry finishes. If animation frames
      // were throttled, this still guarantees a fully visible resting element.
      const timer = window.setTimeout(() => {
        element.classList.remove('is-armed')
        settleTimers.delete(timer)
      }, 1250)
      settleTimers.add(timer)
    }

    const reveal = (element: HTMLElement) => {
      if (element.classList.contains('is-revealed')) return
      element.classList.add('is-revealed')
      settle(element)
    }

    elements.forEach((element) => {
      element.classList.remove('is-revealed')
      element.classList.add('is-armed')
    })

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target as HTMLElement)
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.06, rootMargin: '0px 0px -4% 0px' },
    )

    const frame = requestAnimationFrame(() => {
      elements.forEach((element) => observer.observe(element))
    })

    // Watchdog: IntersectionObserver can be throttled in occluded tabs, but
    // content must never rest in its dimmed entry state. Poll only while some
    // element is still armed, and rescue everything after a generous window.
    const checkViewport = () => {
      let pending = false
      elements.forEach((element) => {
        if (!element.classList.contains('is-armed')) return
        pending = true
        const bounds = element.getBoundingClientRect()
        if (bounds.top < window.innerHeight && bounds.bottom > 0) {
          reveal(element)
        }
      })
      if (!pending) {
        window.clearInterval(watchdog)
        window.clearTimeout(rescue)
      }
    }

    const watchdog = window.setInterval(checkViewport, 800)
    const rescue = window.setTimeout(() => {
      elements.forEach(reveal)
      window.clearInterval(watchdog)
    }, 30_000)

    return () => {
      cancelAnimationFrame(frame)
      window.clearInterval(watchdog)
      window.clearTimeout(rescue)
      settleTimers.forEach((timer) => window.clearTimeout(timer))
      observer.disconnect()
    }
  }, [key])
}

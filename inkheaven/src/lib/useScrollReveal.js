import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import './useScrollReveal.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

// this hook shows elements when they come into view
export default function useScrollReveal(options = {}) {
  const ref = useRef(null)
  const stagger = options.stagger || 0.1
  const y = options.y || 50
  const duration = options.duration || 0.9
  const start = options.start || 'top 90%'

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return

      const mm = gsap.matchMedia()

      // only run animation on bigger screens
      mm.add('(min-width: 768px)', () => {
        const targets = root.querySelectorAll('[data-reveal]')
        if (!targets.length) return

        gsap.set(targets, { opacity: 0, y: y })

        targets.forEach((target, index) => {
          gsap.to(target, {
            opacity: 1,
            y: 0,
            duration: duration,
            delay: index * stagger,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: target,
              start: start,
              toggleActions: 'play none none none',
            },
          })
        })
      })

      return () => {
        mm.revert()
      }
    },
    { scope: ref },
  )

  return ref
}

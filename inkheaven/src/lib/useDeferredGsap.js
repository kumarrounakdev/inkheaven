import { useLayoutEffect, useRef } from 'react'

// load gsap later so page loads faster
let gsapPromise = null

export const loadGsap = () => {
  if (!gsapPromise) {
    gsapPromise = Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]).then(([gsapMod, stMod]) => {
      gsapMod.gsap.registerPlugin(stMod.ScrollTrigger)
      return { gsap: gsapMod.gsap, ScrollTrigger: stMod.ScrollTrigger }
    })
  }

  return gsapPromise
}

export function useDeferredGsap(callback, deps = [], scope) {
  const cbRef = useRef(callback)

  useLayoutEffect(() => {
    cbRef.current = callback

    let ctx = null
    let isMounted = true

    loadGsap().then(({ gsap, ScrollTrigger }) => {
      if (!isMounted) return

      ctx = gsap.context(() => {
        cbRef.current(gsap, ScrollTrigger)
      }, scope)
    })

    return () => {
      isMounted = false
      if (ctx) {
        ctx.revert()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

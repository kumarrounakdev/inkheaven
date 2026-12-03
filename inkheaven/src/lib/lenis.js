import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import './lenis.css'

gsap.registerPlugin(ScrollTrigger)

// had some issue on mobile resize so turned this on
if (typeof window !== 'undefined') {
  ScrollTrigger.config({ ignoreMobileResize: true })
}

let lenis = null
let onTick = null

function handleAnchorClick(event) {
  const anchor = event.target.closest('a[href^="#"]')
  if (!anchor) return

  const hash = anchor.getAttribute('href')
  if (!hash || hash === '#') return

  const target = document.querySelector(hash)
  if (!target) return

  event.preventDefault()
  lenis.scrollTo(target, { offset: 0 })
}

export function enableSmoothScroll() {
  if (lenis) {
    return lenis
  }

  lenis = new Lenis({
    duration: 2.5,
    smoothWheel: true,
    syncTouch: false,
    touchMultiplier: 1.2,
    wheelMultiplier: 0.8,
    autoRaf: false,
  })

  // update scrolltrigger when lenis scrolls
  lenis.on('scroll', ScrollTrigger.update)

  // use gsap ticker for lenis
  onTick = (time) => {
    lenis.raf(time * 1000)
  }
  gsap.ticker.add(onTick)
  gsap.ticker.lagSmoothing(0)

  requestAnimationFrame(() => {
    ScrollTrigger.refresh()
  })

  document.addEventListener('click', handleAnchorClick)

  return lenis
}

export function disableSmoothScroll() {
  document.removeEventListener('click', handleAnchorClick)

  if (onTick) {
    gsap.ticker.remove(onTick)
    onTick = null
  }

  if (lenis) {
    lenis.destroy()
    lenis = null
  }
}

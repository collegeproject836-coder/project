const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Parts below the screen rise into place, once, when you scroll to them. Returns a function that stops it. */
export function riseOnScroll(selector) {
  if (calm()) return () => {}
  const waiting = new Map()
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting && boundingClientRect.top > 0) continue
        waiting.get(target)?.play()
        waiting.delete(target)
        seen.unobserve(target)
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  )
  for (const el of document.querySelectorAll(selector)) {
    const box = el.getBoundingClientRect()
    if (box.top < innerHeight) continue // already on the screen, so leave it alone
    // Things next to each other follow one another.
    const delay = Math.max(0, Math.min(3, Math.round((box.left / innerWidth) * 3))) * 90
    const rise = el.animate([{ opacity: 0, translate: '0 36px' }, { opacity: 1, translate: '0 0' }], {
      duration: 650,
      delay,
      easing: 'cubic-bezier(.2,.7,.2,1)',
      fill: 'backwards',
    })
    rise.pause()
    waiting.set(el, rise)
    seen.observe(el)
  }
  return () => {
    seen.disconnect()
    waiting.forEach((rise) => rise.cancel())
  }
}

/** Flies the paper plane across `svg` as the page scrolls. Without motion it is shown at the end of its trail. */
export function flyOnScroll(svg) {
  const [trail, cover] = svg.querySelectorAll('.way')
  const plane = svg.querySelector('g.flyer')
  const still = calm()
  let at = still ? 1 : 0
  let raf = 0
  let last = 0

  const measure = () => {
    const w = svg.clientWidth
    const h = svg.clientHeight
    const p = (x, y) => `${Math.round(x)} ${Math.round(y * h)}`
    const mid = w * 0.38 // the loop keeps its shape on every screen width
    const r = h * 0.2
    const end = Math.min(w * 0.92, w - 40)
    const way = `M${p(-20, 0.86)}C${p(w * 0.2, 0.98)} ${p(mid + r * 0.4, 0.8)} ${p(mid + r, 0.46)}C${p(mid + r * 1.4, 0.06)} ${p(mid - r * 1.2, 0.06)} ${p(mid - r, 0.42)}C${p(mid - r * 0.6, 0.9)} ${p(w * 0.66, 0.86)} ${p(end, 0.24)}`
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    trail.setAttribute('d', way)
    cover.setAttribute('d', way)
  }
  const goal = () => {
    if (still) return 1
    const { top } = svg.getBoundingClientRect()
    return Math.max(0, Math.min(1, (innerHeight * 0.92 - top) / (innerHeight * 0.62)))
  }
  const draw = () => {
    const length = trail.getTotalLength()
    const here = trail.getPointAtLength(at * length)
    const before = trail.getPointAtLength(Math.max(0, at * length - 4))
    const after = trail.getPointAtLength(Math.min(length, at * length + 4))
    const angle = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI
    plane.setAttribute('transform', `translate(${here.x} ${here.y}) rotate(${angle}) scale(1.5)`)
    cover.style.strokeDasharray = `${Math.max(0, at * length - 16)} ${length + 20}`
  }
  const frame = (now) => {
    raf = 0
    const gap = goal() - at
    at += Math.abs(gap) < 0.001 ? gap : gap * Math.min(1, ((now - last) / 1000) * 6)
    last = now
    draw()
    if (goal() !== at) raf = requestAnimationFrame(frame)
  }
  const wake = () => {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
  const resize = new ResizeObserver(() => {
    measure()
    draw()
    wake()
  })
  resize.observe(svg)
  addEventListener('scroll', wake, { passive: true })
  return () => {
    cancelAnimationFrame(raf)
    resize.disconnect()
    removeEventListener('scroll', wake)
  }
}

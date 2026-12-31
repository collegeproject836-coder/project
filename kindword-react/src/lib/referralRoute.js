/**
 * Moves the paper plane along the referral route as the page scrolls. Down goes forward,
 * up goes back, and it rests when scrolling stops. Returns a function that stops it.
 */
export function animateRoute(route) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}

  const all = (selector) => [...route.querySelectorAll(selector)]
  const [nums, stops, cards, marks] = ['.num', '.stop', '.pass', '.track span'].map(all)
  const him = route.querySelector('.lanes .pic:not(.her)')
  const her = route.querySelector('.lanes .pic.her')
  const line = route.querySelector('.trail > path')
  const plane = route.querySelector('.trail > g')
  const wasOn = marks.map((m) => m.className)
  let points = [], lengths = [], total = 1, last = 0, angle = 0, raf = 0
  let at = 0 // 0 is step 1, 1 is step 6

  const measure = () => {
    const box = route.getBoundingClientRect()
    points = nums.map((n) => {
      const stop = n.parentNode.getBoundingClientRect()
      return [stop.left - box.left + n.offsetLeft + n.offsetWidth / 2, stop.top - box.top + n.offsetTop + n.offsetHeight / 2]
    })
    lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]) || 1)
    total = lengths.reduce((a, b) => a + b)
  }

  // Starts when step 1 is mid-screen, ends when step 6 is in the upper part of it.
  const goal = () => {
    const top = route.getBoundingClientRect().top + scrollY
    const from = Math.max(0, top + points[0][1] - innerHeight * 0.45)
    const end = Math.max(from + 300, top + points[5][1] - innerHeight * (innerWidth > 860 ? 0.3 : 0.45))
    const to = Math.min(end, document.documentElement.scrollHeight - innerHeight)
    return Math.max(0, Math.min(1, (scrollY - from) / Math.max(1, to - from)))
  }

  /** Draws the current position. Returns true while the plane is still turning. */
  const draw = () => {
    let distance = at * total, i = 0
    while (i < 4 && distance > lengths[i]) distance -= lengths[i++]
    const part = Math.min(1, distance / lengths[i])
    const step = at > 0.999 ? 5 : i + part
    const [a, b] = [points[i], points[i + 1]]
    const x = a[0] + (b[0] - a[0]) * part
    const y = a[1] + (b[1] - a[1]) * part
    line.setAttribute('d', 'M' + points.slice(0, i + 1).concat([[x, y]]).map((p) => p.join(' ')).join('L'))

    let turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - angle
    turn = ((turn + 540) % 360) - 180
    angle += Math.abs(turn) < 1 ? turn : turn * 0.25
    plane.setAttribute('transform', `translate(${x} ${y}) rotate(${angle}) scale(1.3)`)
    plane.style.opacity = step === 5 || at < 0.008 ? 0 : 1

    stops.forEach((s, k) => s.classList.toggle('in', step >= k))
    cards.forEach((c, k) => c.classList.toggle('in', step >= k * 2 + 0.34))
    const reached = step === 5 ? 3 : step >= 4.7 ? 2 : step >= 4.52 ? 1 : step >= 4.34 ? 0 : -1
    marks.forEach((m, k) => {
      m.classList.toggle('on', k <= reached)
      m.classList.toggle('now', k === reached)
    })
    const staff = stops[Math.floor(step)].classList.contains('staff')
    him.classList.toggle('now', staff && step < 5)
    her.classList.toggle('now', !staff && step < 5)
    route.classList.toggle('done', step === 5)
    return Math.abs(turn) >= 1
  }

  const frame = (now) => {
    raf = 0
    if (!route.offsetWidth) return
    if (!points.length) measure()
    const seconds = Math.min(0.05, (now - last) / 1000)
    last = now
    const gap = goal() - at
    const most = (2600 / total) * seconds
    at += Math.abs(gap) < 0.0008 ? gap : Math.max(-most, Math.min(most, gap * Math.min(1, seconds * 9)))
    if (draw() || goal() !== at) raf = requestAnimationFrame(frame)
  }
  const wake = () => {
    if (raf || !route.offsetWidth) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const resize = new ResizeObserver(() => {
    measure()
    wake()
  })
  route.classList.add('live')
  resize.observe(route)
  addEventListener('scroll', wake, { passive: true })
  addEventListener('resize', wake)
  return () => {
    cancelAnimationFrame(raf)
    resize.disconnect()
    removeEventListener('scroll', wake)
    removeEventListener('resize', wake)
    route.classList.remove('live', 'done')
    marks.forEach((m, i) => (m.className = wasOn[i]))
  }
}

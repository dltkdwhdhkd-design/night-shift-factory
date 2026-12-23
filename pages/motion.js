// Predict the local sprite only. Jobs, inventory, clock, and points always
// come from the teacher. The private player copy never runs a queued action.
class LocalMotion {
  constructor() {
    this.serial = 0
    this.rtt = 80
  }
  input(m) {
    if (!this.state || !['go', 'use', 'move', 'dash'].includes(m.op)) return
    const { g, b } = this.state
    const point = this.sample(performance.now()) || g.ps[b]
    const axis = m.op === 'move' ? [m.x, m.y, !!m.blur].join('/') : null
    if (axis && this.axis === axis) return
    this.axis = axis
    const at = performance.now()
    m.trace = ++this.serial
    this.waiting = { at, trace: m.trace, id: m.op === 'go' ? m.id : null }
    const p = this.copy(point.x, point.y)
    if (m.op === 'go') E.go(g, p, m.id, m.uid)
    if (m.op === 'move') {
      p.dx = m.x
      p.dy = m.y
    }
    if (m.op === 'dash' || m.op === 'use') {
      this.samples = null
      return
    }
    this.plan(p, at, 0)
  }
  copy(x, y) {
    return { x, y, dx: 0, dy: 0, h: [], queue: [], idle: 0 }
  }
  update(s) {
    const now = performance.now()
    if (!s.g || s.phase !== 'work' || s.paused || s.resume || !s.nav) {
      this.state = this.waiting = this.samples = this.axis = null
      return
    }
    this.state = s
    const [trace, dx, dy, route] = s.nav
    const p = s.g.ps[s.b]
    if (this.waiting) {
      const age = now - this.waiting.at
      if (trace !== this.waiting.trace && age < 900) return
      if (trace === this.waiting.trace) {
        const estimate = Math.min(450, Math.max(0, age - 25))
        this.rtt = this.measured ? this.rtt * 0.75 + estimate * 0.25 : estimate
        this.measured = true
      }
      this.waiting = null
    }
    if (p.dash) {
      this.samples = null
      return
    }
    const current = this.sample(now)
    const player = this.copy(p.x, p.y)
    player.dx = dx
    player.dy = dy
    if (p.auto && Array.isArray(route) && Object.hasOwn(E.devices, p.auto)) {
      player.auto = {
        id: p.auto,
        uid: E.line(s.g, p.auto)?.uid,
        route: route.slice(),
      }
    }
    this.plan(player, now, this.rtt, current)
  }
  plan(p, now, lead, from) {
    const { g, up } = this.state
    const view = { ...g, up }
    const samples = [[p.x, p.y]]
    // At most 0.9 seconds without a new snapshot, even if the network stalls.
    for (let i = 0; i < 18 && (p.auto || p.dx || p.dy); i++) {
      E.move(view, p)
      samples.push([p.x, p.y])
    }
    this.samples = samples
    this.at = now
    this.lead = lead
    this.offsetX = this.offsetY = 0
    if (from) {
      const to = this.sample(now)
      if (Math.hypot(from.x - to.x, from.y - to.y) < 2.5) {
        this.offsetX = from.x - to.x
        this.offsetY = from.y - to.y
      }
    }
  }
  sample(now) {
    if (!this.samples) return
    const t = Math.max(0, now - this.at)
    const tick = Math.min((t + this.lead) / 50, this.samples.length - 1)
    const i = Math.floor(tick)
    const [x, y] = this.samples[i],
      [nx, ny] = this.samples[i + 1] || this.samples[i]
    const dx = nx - x,
      dy = ny - y
    const ease = Math.max(0, 1 - t / 110)
    return {
      x: x + dx * (tick - i) + this.offsetX * ease,
      y: y + dy * (tick - i) + this.offsetY * ease,
      moving: !!(dx || dy),
      dx,
      dy,
      pending: this.waiting?.id,
    }
  }
}

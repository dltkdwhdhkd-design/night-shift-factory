// Estimate when this simulation tick normally arrives. A packet that is
// 90 ms late represents 90 ms older positions. Advance along the confirmed
// route by that amount instead of slowing down, then racing to catch up.
class MotionClock {
  drift(tick, now) {
    const phase = now - tick * 50
    if (this.phase == null || Math.abs(phase - this.phase) > 450)
      this.phase = phase
    else {
      const drift = phase - this.phase
      this.phase += Math.max(-10, Math.min(6, drift * 0.08))
    }
    return Math.max(-120, Math.min(180, phase - this.phase))
  }
}

class MotionPath {
  copy(x, y) {
    return { x, y, dx: 0, dy: 0, h: [], queue: [], idle: 0 }
  }
  plan(p, now, lead, from, limit = 18) {
    const { g, up } = this.state
    const view = { ...g, up, t: 0 } // Do not run bot decision logic in a preview.
    const samples = [[p.x, p.y]]
    // At most 0.9 seconds without a new snapshot, even if the network stalls.
    for (let i = 0; i < limit && (p.auto || p.dx || p.dy || p.dash); i++) {
      E.move(view, p)
      samples.push([p.x, p.y])
    }
    this.samples = samples
    this.at = now
    this.lead = lead
    this.offsetX = this.offsetY = 0
    this.blend = 110
    if (from) {
      const to = this.sample(now)
      if (Math.hypot(from.x - to.x, from.y - to.y) < 2.5) {
        this.offsetX = from.x - to.x
        this.offsetY = from.y - to.y
        if (this.remote) {
          // Bleed off error over several frames, without stopping a walker
          // just because one position update arrived later than expected.
          const distance = Math.hypot(this.offsetX, this.offsetY)
          this.blend = to.moving
            ? Math.min(290, Math.max(105, distance * 400))
            : 90
        }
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
    const ease = Math.max(0, 1 - t / this.blend)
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

// Predict the local sprite only. Jobs, inventory, clock, and points always
// come from the teacher. The private player copy never runs a queued action.
class LocalMotion extends MotionPath {
  constructor() {
    super()
    this.serial = 0
    this.rtt = 80
    this.clock = new MotionClock()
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
  update(s) {
    const now = performance.now()
    if (!s.g || s.phase !== 'work' || s.paused || s.resume || !s.nav) {
      this.state = this.waiting = this.samples = this.axis = null
      this.clock.phase = null
      return
    }
    if (s.g.race && this.state?.g.level !== s.g.level) {
      this.waiting = this.samples = this.axis = null
    }
    this.state = s
    const [trace, dx, dy, route] = s.nav
    const drift = this.clock.drift(s.g.t, now)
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
    this.plan(player, now, Math.max(0, this.rtt + drift), current)
  }
}

// Every observed player has an independent path. Advance along confirmed
// waypoints, short-lived keyboard directions or dashes, never through walls.
class TeamMotion {
  constructor() {
    this.paths = []
  }
  update(s) {
    const now = performance.now()
    if (
      !s.g ||
      !Array.isArray(s.tracks) ||
      s.phase !== 'work' ||
      s.paused ||
      s.resume
    ) {
      this.paths = []
      this.clock = null
      return
    }
    if (
      this.team !== s.a ||
      this.code !== s.code ||
      this.shift !== s.shift ||
      (s.g.race && this.level !== s.g.level) ||
      s.g.t < this.tick
    ) {
      this.paths = []
      this.clock = null
    }
    this.clock ??= new MotionClock()
    const base = s.teacher ? 0 : s.viaRelay ? 45 : 20
    const lead = Math.max(0, base + this.clock.drift(s.g.t, now))
    this.team = s.a
    this.code = s.code
    this.shift = s.shift
    this.level = s.g.level
    this.tick = s.g.t
    for (const [i, p] of s.g.ps.entries()) {
      const track = s.tracks[i]
      if (i === s.b || !Array.isArray(track)) {
        this.paths[i] = null
        continue
      }
      const path = (this.paths[i] ??= new MotionPath())
      const current = path.sample(now)
      path.state = s
      path.remote = true
      const actor = path.copy(p.x, p.y)
      actor.bot = p.bot
      if (p.dash && track.length === 2) {
        actor.dash = p.dash
        ;[actor.dashX, actor.dashY] = track
      } else if (p.auto && Object.hasOwn(E.devices, p.auto)) {
        const route = track
          .slice(0, 6)
          .filter((k) => Number.isInteger(k) && k >= 0 && k < 336)
          .map((k) => [(k % 24) + 0.5, Math.floor(k / 24) + 0.5])
        actor.auto = { id: p.auto, uid: E.line(s.g, p.auto)?.uid, route }
      } else if (
        track.length === 2 &&
        track.every((v) => v === 0 || v === 1 || v === -1)
      ) {
        ;[actor.dx, actor.dy] = track
      }
      // Shorter cap for manual input, so a disconnected player stops.
      path.plan(actor, now, lead, current, actor.auto ? 18 : 8)
    }
  }
  sample(i, now) {
    return this.paths[i]?.sample(now)
  }
}

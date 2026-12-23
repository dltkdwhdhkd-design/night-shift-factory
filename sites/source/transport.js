return class GameLink {
  constructor() {
    this.readyState = 1
    this.queue = []
    this.serial = 0
    queueMicrotask(() => this.onopen())
  }
  send(msg) {
    const m = JSON.parse(msg)
    if (!this.session && m.op === 'practice') {
      this.local = simulation(null, null, Date.now())
      this.localWs = this.local.connect(m)
      this.local.exportState()
      this.onmessage({
        data: JSON.stringify({ auth: 'practice', code: 'local' }),
      })
      this.session = 'practice'
      this.localWs.messages = []
      this.poll()
      return
    }
    if (m.op === 'restore' && m.code === 'local') {
      this.onmessage({ data: JSON.stringify({ closed: true }) })
      return
    }
    if (!this.session && this.busy) return
    if (
      m.op === 'move' &&
      this.queue.at(-1)?.op === 'move' &&
      this.queue.at(-1).x === m.x &&
      this.queue.at(-1).y === m.y
    )
      this.queue.pop()
    this.queue.push(m)
    if (!this.busy) this.poll()
  }
  async poll() {
    clearTimeout(this.timer)
    if (this.busy) return
    this.busy = true
    let start = Date.now(),
      delay = 100
    try {
      const packet = {
        code: this.code,
        session: this.session,
        coordinator: !!this.teacher,
        serial: ++this.serial,
        ops: this.queue.splice(0, 12),
      }
      let result
      if (this.local) {
        this.local.until(start)
        this.local.run(this.localWs, packet)
        result = this.local.output(this.localWs)
      } else {
        const response = await fetch('/api/play', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(packet),
          signal: AbortSignal.timeout(5500),
        })
        if (!response.ok) throw new Error('연결 오류')
        result = await response.json()
      }
      for (let m of result.messages) {
        if (m.auth) {
          this.session = result.session
          this.code = m.code
        }
        if (m.closed || m.replaced) {
          this.session = null
          this.local = null
          this.queue = []
        }
        if (m.phase) this.teacher = m.teacher
        if (m.phase)
          delay =
            m.phase === 'work' && !m.paused
              ? this.local
                ? 65
                : m.teacher
                  ? 88
                  : 110
              : m.phase === 'count' || m.resume
                ? 140
                : m.phase === 'result'
                  ? 850
                  : 360
        this.onmessage({ data: JSON.stringify(m) })
      }
    } catch (err) {
      this.readyState = 3
      this.onclose()
      return
    } finally {
      this.busy = false
    }
    if (this.session || this.queue.length)
      this.timer = setTimeout(
        () => this.poll(),
        this.queue.length ? 0 : Math.max(5, delay - (Date.now() - start)),
      )
  }
}

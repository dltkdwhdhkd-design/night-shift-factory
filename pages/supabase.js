// Supabase publishes these two values for use in untrusted web clients.
// Privileges are enforced by the two RPCs in supabase/migrations.
const seoulURL = 'https://shhmyedidbcjhbacghqw.supabase.co'
const publishableKey = 'sb_publishable_jUihrd1aNGv_zPDRcb5Kig_0lq-T7wG'
const useSeoul =
  typeof location !== 'undefined' &&
  (location.hostname === 'dltkdwhdhkd-design.github.io' ||
    (['127.0.0.1', 'localhost'].includes(location.hostname) &&
      new URLSearchParams(location.search).get('seoul') === '1'))

async function classroomRPC(action, params, timeout = 3500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const r = await fetch(seoulURL + '/rest/v1/rpc/factory_' + action, {
      method: 'POST',
      signal: controller.signal,
      headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
      credentials: 'omit',
      cache: 'no-store',
      keepalive: !!params.p_close,
      body: JSON.stringify(params),
    })
    if (!r.ok) throw Error('Classroom service ' + r.status)
    return await r.json()
  } finally {
    clearTimeout(timer)
  }
}
const findClass = (code, client = null) =>
  classroomRPC('join', { p_code: code, p_client: client })
function reportFor(m) {
  return {
    phase: m.phase,
    round: m.round,
    teams: m.list.map((v) => [
      v.num,
      v.score,
      v.ships,
      v.lost,
      v.hits,
      Number(!!v.active),
    ]),
  }
}
function resultMatches(m, report) {
  return (
    m.phase === 'result' &&
    report?.phase === 'result' &&
    m.round === report.round &&
    m.list.length === report.teams?.length &&
    reportFor(m).teams.every((team, i) =>
      team.slice(1).every((v, j) => v === report.teams[i]?.[j + 1]),
    )
  )
}

// Serialize writes. Coalesce scores while a request is in flight and never
// wait for the database in the simulation, animation frame or movement path.
class ClassRecord {
  constructor(room, onReady) {
    this.code = room.code
    this.onReady = onReady
    this.key = crypto.subtle
      .digest('SHA-256', utf8.encode('factory:record:' + room.host))
      .then((buf) =>
        Array.from(new Uint8Array(buf), (b) =>
          b.toString(16).padStart(2, '0'),
        ).join(''),
      )
    this.last = 0
    this.next = 0
  }
  async sync(m, live = [], close = false) {
    if (this.stopped || this.busy) return
    const now = Date.now()
    if (
      !close &&
      (now < this.next ||
        (now - this.last < 8000 && this.saved === JSON.stringify(reportFor(m))))
    )
      return
    this.busy = true
    const report = close ? null : reportFor(m)
    try {
      const r = await classroomRPC('host', {
        p_code: this.code,
        p_key: await this.key,
        p_report: report,
        p_live: live,
        p_close: close,
      })
      if (this.stopped || close) return
      if (r?.busy) {
        this.stopped = true
        return 'conflict'
      }
      if (!r?.id || r.paths?.length !== 4) throw Error('Missing room')
      this.saved = JSON.stringify(report)
      this.last = Date.now()
      this.next = this.last + 650
      if (this.id !== r.id) {
        this.id = r.id
        this.onReady(r.paths)
      }
    } catch {
      this.next = Date.now() + 3000
    } finally {
      this.busy = false
      if (this.closing && !close) this.sync(null, [], true)
    }
  }
  close() {
    if (this.closing) return
    this.closing = true
    if (!this.busy) this.sync(null, [], true)
  }
}

// Supabase Realtime protocol v1. Use one socket on the host, one opaque
// broadcast topic per leased student. The same encrypted seat protocol runs
// over either relay. No roster or seat key is present in a Broadcast envelope.
class SeoulBus extends EncryptedBus {
  constructor(paths, teacher, accept, onReady, id = ID()) {
    super()
    this.paths = paths.map((p) => 'realtime:ns3:' + p)
    this.teacher = teacher
    this.id = id
    this.accept = accept
    this.onReady = onReady
    this.root = 'ns3'
    this.hello = this.root + '/hello'
    this.realtime = true
    this.channels = new Map()
    this.pending = new Set()
    this.frames = new Map()
    this.routes = new Map()
    this.lanes = new Map()
    this.connect()
  }
  connect() {
    if (this.stopped) return
    const socket = (this.socket = new WebSocket(
      seoulURL.replace('https:', 'wss:') +
        '/realtime/v1/websocket?apikey=' +
        publishableKey +
        '&vsn=1.0.0',
    ))
    this.ref = 0
    this.joined = new Set()
    this.deadline = setTimeout(() => socket.close(), 6500)
    socket.onopen = () => {
      for (const topic of this.paths)
        this.write(topic, 'phx_join', {
          config: {
            broadcast: { self: false, ack: false },
            presence: { enabled: false },
            postgres_changes: [],
            private: false,
          },
        })
      this.heartbeat = setInterval(() => {
        if (this.ping) return socket.close()
        this.ping = this.write('phoenix', 'heartbeat', {})
      }, 20000)
    }
    socket.onmessage = (e) => {
      if (this.stopped || typeof e.data !== 'string' || e.data.length > 95000)
        return
      try {
        this.receive(JSON.parse(e.data))
      } catch {}
    }
    socket.onerror = () => socket.close()
    socket.onclose = () => {
      this.cleanup()
      if (this.teacher && !this.stopped)
        this.retry = setTimeout(() => this.connect(), 3500)
    }
  }
  write(topic, event, payload) {
    if (this.socket.readyState !== 1) return
    const ref = String(++this.ref)
    const join_ref =
      topic === 'phoenix' ? undefined : String(this.paths.indexOf(topic) + 1)
    this.socket.send(JSON.stringify({ topic, event, payload, ref, join_ref }))
    return ref
  }
  receive({ event, topic, payload, ref }) {
    if (topic === 'phoenix' && event === 'phx_reply' && ref === this.ping) {
      this.ping = null
      return
    }
    if (!this.paths.includes(topic)) return
    if (
      event === 'phx_error' ||
      event === 'phx_close' ||
      payload?.status === 'error'
    )
      return this.socket.close()
    if (event === 'phx_reply' && payload.status === 'ok') {
      this.joined.add(topic)
      if (this.ready || this.joined.size !== this.paths.length) return
      clearTimeout(this.deadline)
      this.ready = true
      if (this.teacher) this.onReady()
      else this.greet().catch(() => this.socket.close())
      return
    }
    if (!this.ready || event !== 'broadcast') return
    const { event: kind, payload: body } = payload
    if (typeof body !== 'string' || body.length > (this.teacher ? 4000 : 90000))
      return
    if (kind === (this.teacher ? 'hello' : 'reply')) {
      if (body.length > 512) return
      const { id } = JSON.parse(body)
      if (!/^[-a-f0-9]{36}$/.test(id)) return
      if (this.teacher) {
        for (const [other, path] of this.routes)
          if (
            other !== id &&
            path === topic &&
            (this.channels.has(other) || this.pending.has(other))
          )
            return
        if (this.routes.has(id) && this.routes.get(id) !== topic) return
        this.routes.set(id, topic)
      }
      this.handshake(utf8.encode(body))
        .catch(() => {})
        .finally(() => {
          if (!this.channels.has(id)) this.routes.delete(id)
        })
      return
    }
    if (kind !== 'data') return
    const ch = this.teacher
      ? [...this.channels.values()].find((c) => this.routes.get(c.id) === topic)
      : this.channels.get(this.id)
    if (!ch) return
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
    ch.read(this.teacher ? ch.up : ch.down, bytes)
  }
  async greet() {
    this.pair = await exchange()
    if (!this.ready || this.stopped) return
    const greet = () =>
      this.publish(
        this.hello,
        JSON.stringify({ id: this.id, pub: this.pair.pub }),
      )
    this.repeat = setInterval(greet, 1400)
    greet()
  }
  publish(destination, bytes, reliable, kind) {
    if (!this.ready || this.stopped) return
    const topic = this.teacher
      ? this.routes.get(destination.split('/').pop())
      : this.paths[0]
    if (!topic) return
    let event = 'data',
      body = bytes
    if (typeof bytes === 'string') event = this.teacher ? 'reply' : 'hello'
    else {
      let binary = ''
      for (let i = 0; i < bytes.length; i += 8192)
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
      body = btoa(binary)
    }
    let lane = this.lanes.get(topic)
    if (!lane) this.lanes.set(topic, (lane = { times: [], queue: [] }))
    if (
      kind === 'alive' &&
      (lane.queue.length || Date.now() - lane.times.at(-1) < 800)
    )
      return
    if (kind === 'state' || kind === 'move')
      lane.queue = lane.queue.filter((e) => e.kind !== kind)
    if (lane.queue.length >= 30) return this.socket.close()
    lane.queue.push({ kind, event, body })
    this.drain(topic, lane)
  }
  // One publish and one delivery per packet. Across four leases, max
  // 4 * (6 downstream + 5 upstream) * 2 = 88 broadcast events per second.
  drain(topic, lane) {
    if (lane.timer || !this.ready) return
    const t = Date.now()
    lane.times = lane.times.filter((sent) => t - sent < 1010)
    while (lane.queue.length && lane.times.length < (this.teacher ? 6 : 5)) {
      const { event, body } = lane.queue.shift()
      this.write(topic, 'broadcast', {
        type: 'broadcast',
        event,
        payload: body,
      })
      lane.times.push(t)
    }
    if (lane.queue.length)
      lane.timer = setTimeout(
        () => {
          lane.timer = null
          this.drain(topic, lane)
        },
        Math.max(1, 1010 + lane.times[0] - t),
      )
  }
  cleanup() {
    this.ready = false
    clearTimeout(this.deadline)
    clearTimeout(this.retry)
    clearInterval(this.repeat)
    clearInterval(this.heartbeat)
    this.ping = null
    for (const lane of this.lanes.values()) clearTimeout(lane.timer)
    this.lanes.clear()
    this.routes.clear()
    for (const c of this.channels.values()) c.close()
  }
  stop() {
    if (this.stopped) return
    this.stopped = true
    this.cleanup()
    this.socket.close()
  }
}

// Only the teacher owns an instance of the shared simulation in a class.
// A student's DataChannel is bound to one server-side seat, never to the host.
const prefix = 'nsfactory-27820-v1-'
const rtcOptions = {
  config: {
    iceServers: [
      {
        urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'],
      },
    ],
  },
}
const savedRoom = 'ns-classroom-v1'
const pendingSeat = 'ns-pending-seat'
const ID = () => crypto.randomUUID()
const time = () => Date.now()
// No HTML or quoted attributes belong to the game protocol. Treat remote hosts
// as untrusted even when a student received a plausible-looking room number.
function validMessage(msg, code) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return false
  const wire = JSON.stringify(msg)
  if (wire.length > 64000 || /[<>&'\x60]|\\["]/.test(wire)) return false
  if (msg.auth && (typeof msg.auth !== 'string' || msg.code !== code))
    return false
  if (
    msg.phase &&
    (!['lobby', 'work', 'count', 'vote', 'result'].includes(msg.phase) ||
      msg.teacher ||
      msg.code !== code ||
      !Number.isInteger(msg.a) ||
      !Number.isInteger(msg.b))
  )
    return false
  return true
}

return class FactoryLink {
  constructor() {
    this.readyState = 1
    this.links = new Map()
    this.samples = new WeakMap()
    this.nextTick = 0
    this.loop = setInterval(() => this.pulse(), 50)
    this.count = 0
    this.serial = 0
    this.epoch = 0
    this.online = () => {
      if (this.recoverable) this.retryStudent()
      else if (!this.teacher && this.joined && time() - this.lastRx > 1500)
        this.lost?.()
      else if (this.resumePending) this.resumePending()
    }
    window.addEventListener('online', this.online)
    this.pageExit = () => {
      this.backup()
      this.stop()
    }
    window.addEventListener('pagehide', this.pageExit, { once: true })
    queueMicrotask(() => this.onopen?.())
  }
  message(m) {
    if (m.phase && typeof document !== 'undefined') {
      this.teamMotion ??= new TeamMotion()
      this.teamMotion.update(m)
    }
    this.onmessage?.({ data: JSON.stringify(m) })
  }
  notify(notice) {
    this.message({ notice })
  }
  teardown() {
    this.epoch++
    clearTimeout(this.deadline)
    clearTimeout(this.retry)
    clearTimeout(this.fallback)
    clearTimeout(this.cloudDelay)
    clearTimeout(this.leaseRetry)
    this.recoverable = this.resumePending = null
    this.confirmed = false
    this.sample = null
    clearTimeout(this.fetchResult)
    clearInterval(this.readyRetry)
    this.place = this.readyValue = this.desiredReady = undefined
    if (this.record && !this.record.closing) this.record.stopped = true
    this.record =
      this.cloud =
      this.roomID =
      this.verified =
      this.checkRound =
        null
    clearInterval(this.resend)
    this.hadStudents = false
    this.autoPaused = false
    for (const bus of this.buses || []) bus.stop()
    this.buses = null
    this.peer?.destroy()
    this.peer = null
    for (const conn of this.links.keys())
      if (conn.pc && !conn.relay) conn.close()
    if (this.channel?.pc && !this.channel.relay) this.channel.close()
    this.links.clear()
    this.lastMove = null
    this.motion = this.teamMotion = null
    this.channel = null
    this.host = null
    this.game = null
    this.busy = false
    this.joined = false
    this.studentKey = undefined
    this.teacher = false
    this.pending = null
  }
  cancelPending() {
    if (!this.host && !this.joined) this.teardown()
  }
  stop() {
    this.readyState = 3
    clearInterval(this.loop)
    window.removeEventListener('online', this.online)
    window.removeEventListener('pagehide', this.pageExit)
    this.teardown()
  }
  fail(text, restore = false) {
    this.teardown()
    if (restore) this.message({ replaced: true })
    this.message({ error: text })
  }
  backup() {
    if (!this.teacher || !this.host?.r) return
    const data = this.game.exportState()
    if (!data) return
    try {
      sessionStorage.setItem(savedRoom, JSON.stringify(data))
    } catch {
      if (!this.warned)
        this.notify('이 브라우저에서는 새로고침 복구를 지원하지 않습니다.')
      this.warned = true
    }
  }
  send(raw) {
    const m = JSON.parse(raw)
    if (this.host?.r) {
      this.game.until(time())
      this.game.run(this.host, { serial: ++this.serial, ops: [m] })
      if (['resume', 'start', 'again', 'end'].includes(m.op))
        this.autoPaused = false
      this.flush()
      if (['seat', 'kick', 'release', 'lockSeats', 'unblock'].includes(m.op))
        this.backup()
      return
    }
    if (this.channel?.open && this.joined) {
      // Direction changes go straight out. A held key only needs enough
      // repeats to maintain the simulation's 350 ms input lease.
      if (this.channel.relay && m.op === 'move' && !m.blur && (m.x || m.y)) {
        const t = time()
        if (
          this.lastMove?.x === m.x &&
          this.lastMove.y === m.y &&
          t - this.lastMove.at < 170
        )
          return
        this.lastMove = { x: m.x, y: m.y, at: t }
      } else this.lastMove = null
      // Only teachers advertising explicit state support can safely
      // receive retries. Older builds toggle instead of setting a value.
      if (m.op === 'ready' && this.readyValue !== undefined) {
        m.value = this.desiredReady = !this.readyValue
        clearInterval(this.readyRetry)
        let left = 5
        this.readyRetry = setInterval(() => {
          if (!left-- || !this.channel?.open)
            return clearInterval(this.readyRetry)
          this.channel.send(m)
        }, 850)
      }
      this.motion?.input(m)
      this.channel.send(m)
      return
    }
    if (this.busy) return
    if (m.op === 'practice') {
      this.teardown()
      this.game = simulation(null, null, time())
      this.host = this.game.connect(m)
      this.game.exportState()
      this.host.messages = [{ auth: 'practice', code: 'local' }]
      this.flush()
    } else if (m.op === 'create') {
      this.teardown()
      this.startHost(m)
    } else if (m.op === 'restore' && m.code === 'local')
      this.message({ closed: true })
    else if (['join', 'lookup', 'restore'].includes(m.op)) {
      if (!/^\d{4}(?:\d{2})?$/.test(m.code))
        return this.message({
          error: '방 번호를 확인하세요. 새 방은 여섯 자리입니다.',
        })
      if (m.op === 'join') {
        // Keep the request identity until the grant arrives. Even a second
        // form submission or reload after a lost grant must reuse one seat.
        m.ticket = ID()
        try {
          const old = JSON.parse(sessionStorage.getItem(pendingSeat) || 'null')
          if (
            old?.code === m.code &&
            old.name === m.name &&
            time() - old.at < 120000
          )
            m.ticket = old.ticket
          sessionStorage.setItem(
            pendingSeat,
            JSON.stringify({
              code: m.code,
              name: m.name,
              ticket: m.ticket,
              at: time(),
            }),
          )
        } catch {}
      }
      if (this.channel?.open && this.code === m.code && m.op !== 'restore') {
        return this.requestSeat(m)
      }
      if (m.op === 'restore') {
        let saved
        try {
          saved = JSON.parse(sessionStorage.getItem(savedRoom))
        } catch {}
        if (saved?.room.host === m.key && saved.room.code === m.code) {
          this.teardown()
          return this.startHost(m, saved)
        }
        if (m.owner)
          return this.fail('교사 탭의 저장 기록을 찾지 못했습니다.', true)
      }
      this.teardown()
      this.connectStudent(m)
    }
  }
  async startHost(m, saved, attempt = 0) {
    const t = time()
    if (saved) {
      saved.room.time = t
      saved.room.paused = ['work', 'vote', 'count'].includes(saved.room.phase)
      saved.room.resume = 0
    }
    const game = simulation(saved, null, t)
    if (saved) for (const seat of [...game.clients.values()]) game.detach(seat)
    const host = game.connect(m)
    if (!host.r) return this.fail('방 복구에 실패했습니다.', true)
    const epoch = ++this.epoch
    const current = () => epoch === this.epoch
    this.busy = true
    this.buses = []
    this.notify(
      saved
        ? '같은 방과 자리를 복구하고 있어요…'
        : '수업 방을 열고 연결 상태를 확인하고 있어요…',
    )
    // A verified broker is enough to open a room even if the PeerJS
    // directory is unreachable. Never allocate seats on a half-open route.
    const activate = () => {
      if (!current() || this.host) return
      clearTimeout(this.deadline)
      this.busy = false
      this.teacher = true
      this.game = game
      this.host = host
      host.r.time = time()
      this.flush()
      this.backup()
    }
    const accept = (conn) => {
      if (!current() || !host.r || this.links.size >= 144) return conn.close()
      activate()
      this.accept(conn)
    }
    this.deadline = setTimeout(() => {
      if (current() && !this.host)
        this.fail(
          '수업 방을 열 수 없어요. 네트워크를 확인하고 다시 시도하세요.',
          !!saved,
        )
    }, 14000)
    if (useSeoul && host.r.code.length === 6) {
      const record = (this.record = new ClassRecord(host.r, (paths) => {
        if (!current() || record.closing) return
        this.cloud?.stop()
        this.buses = this.buses.filter((b) => !b.realtime)
        this.cloud = new SeoulBus(paths, true, accept, activate)
        this.buses.push(this.cloud)
      }))
      const initial = {
        phase: host.r.phase,
        round: host.r.round,
        list: game.standings(),
      }
      const status = await record.sync(initial)
      if (!current()) return
      if (status === 'conflict') {
        if (saved || attempt >= 4)
          return this.fail(
            '이미 사용 중인 방 번호입니다. 새 수업 방을 열어 주세요.',
            !!saved,
          )
        this.teardown()
        return this.startHost(m, null, attempt + 1)
      }
    }
    if (typeof mqtt !== 'undefined') {
      for (const url of gateways) {
        try {
          this.buses.push(
            new RelayBus(url, host.r.code, true, accept, activate),
          )
        } catch {}
      }
    }
    if (typeof Peer === 'undefined') return
    const directory = () => {
      if (!current()) return
      let peer
      try {
        peer = this.peer = new Peer(prefix + host.r.code, rtcOptions)
      } catch {
        return
      }
      const active = () => current() && peer === this.peer
      peer.on('open', () => {
        if (active()) activate()
      })
      peer.on('connection', (conn) => (active() ? accept(conn) : conn.close()))
      peer.on('error', (err) => {
        if (!active()) return
        if (
          err.type === 'unavailable-id' &&
          !saved &&
          !this.host &&
          attempt < 4
        ) {
          this.teardown()
          this.startHost(m, null, attempt + 1)
          return
        }
        if (peer.destroyed || peer.disconnected) retry()
      })
      function retry() {
        if (!active()) return
        clearTimeout(link.retry)
        link.retry = setTimeout(() => {
          if (!active()) return
          if (peer.destroyed) return directory()
          if (peer.disconnected) {
            try {
              peer.reconnect()
            } catch {
              retry()
            }
          }
        }, 2500)
      }
      peer.on('disconnected', retry)
    }
    const link = this
    directory()
  }
  // Report only from visible gameplay. Pauses, lobbies and hidden tabs
  // must not count towards a phone's frame rate or its update gaps.
  heartbeat(t) {
    const msg = { op: 'alive' }
    const s = this.sample
    if (s && t - s.start >= 800 && !document.hidden) {
      msg.fps = Math.round((1000 * s.frames) / (t - s.start))
      msg.gap = Math.max(s.gap, t - s.last)
      s.start = t
      s.frames = s.gap = 0
    }
    this.channel.send(msg)
  }
  // Keep these observations on the teacher tab, outside saved game state.
  quality() {
    const live = new Map()
    for (const [conn, client] of this.links) {
      if (client.ws?.r && !client.waitSeat)
        live.set(client.ws.key, [conn, client])
    }
    const rows = []
    this.host?.r?.teams.forEach((team, i) =>
      team.seats.forEach((seat, j) => {
        if (!seat.name) return
        const [conn, client] = live.get(seat.key) || []
        const sample = this.samples.get(seat)
        rows.push({
          team: i + 1,
          seat: j + 1,
          name: seat.name,
          route: !conn
            ? '끊김'
            : time() - client.last > 4500
              ? '응답 대기'
              : !conn.relay
                ? '직접'
                : conn.bus?.realtime
                  ? '서울'
                  : '보조',
          fps: sample?.fps,
          gap: sample?.gap,
          returns: sample?.returns || 0,
        })
      }),
    )
    return rows
  }
  accept(conn) {
    const client = { last: time(), rate: 0, window: time(), serial: 0 }
    this.links.set(conn, client)
    const drop = () => {
      if (!this.links.delete(conn)) return
      if (client.ws) this.game?.detach(client.ws)
      conn.close()
    }
    conn.on('close', drop)
    conn.on('error', drop)
    conn.on('data', (m) => {
      if (!this.links.has(conn) || !this.host?.r) return
      if (!m || typeof m.op !== 'string' || JSON.stringify(m).length > 2048)
        return drop()
      if (m.op === 'join' && typeof m.name !== 'string') return drop()
      if (m.op === 'ping' && m.n !== undefined && m.n !== 0 && m.n !== 1) return
      const t = time()
      if (t - client.window >= 1000) {
        client.rate = 0
        client.window = t
      }
      if (++client.rate > 60) return drop()
      client.last = t
      if (m.op === 'alive') {
        if (
          client.ws?.r &&
          client.sample &&
          Number.isInteger(m.fps) &&
          m.fps >= 0 &&
          m.fps <= 240 &&
          Number.isInteger(m.gap) &&
          m.gap >= 0 &&
          m.gap <= 60000
        ) {
          client.sample.fps = m.fps
          client.sample.gap = Math.max(client.sample.gap || 0, m.gap)
        }
        return
      }
      if (!client.ws) {
        if (
          !['lookup', 'join', 'restore'].includes(m.op) ||
          m.code !== this.host.r.code ||
          (m.roomID && this.record?.id && m.roomID !== this.record.id) ||
          m.key === this.host.key
        )
          return drop()
        const seat = this.game.connect(m)
        if (seat.r) {
          client.ws = seat
          const slot = seat.r.teams[seat.view].seats.find(
            (s) => s.key === seat.key,
          )
          if (slot) {
            const stats = this.samples.get(slot)
            client.sample = stats || { returns: 0 }
            if (stats) stats.returns++
            this.samples.set(slot, client.sample)
          }
          client.ticket = m.ticket
          // Avoid sending a newer position before the student receives
          // their reliable seat grant. Different MQTT QoS levels can race.
          client.waitSeat = conn.relay && m.confirmSeat === 1
          this.hadStudents = true
          this.backup()
        } else client.lookup = true
        for (const msg of seat.messages.splice(0)) conn.send(msg)
        if (seat.r && !client.waitSeat)
          conn.send(this.game.output(seat).messages.at(-1))
      } else if (client.ws.r) {
        // A lost acknowledgement is retried on the same channel. Never
        // execute an input twice or create another seat for a retry.
        if (m.op === 'join' || m.op === 'restore') {
          if (
            (m.op === 'restore' && m.key === client.ws.key) ||
            (m.op === 'join' && client.ticket && m.ticket === client.ticket)
          ) {
            conn.send({ auth: client.ws.key, code: client.ws.r.code })
            if (!client.waitSeat)
              conn.send(this.game.output(client.ws).messages.at(-1))
          }
          return
        }
        if (m.op === 'seated') {
          if (client.waitSeat) {
            conn.seated = true
            client.waitSeat = false
            conn.send(this.game.output(client.ws).messages.at(-1))
          }
          return
        }
        this.game.until(t)
        this.game.run(client.ws, { serial: ++client.serial, ops: [m] })
        if (Number.isSafeInteger(m.trace)) client.ws.trace = m.trace
        if (this.host.r?.phase === 'work') {
          if (m.op === 'move') {
            const axis = [m.x, m.y, !!m.blur].join('/')
            if (axis !== client.axis) client.fast = true
            client.axis = axis
          } else if (['go', 'use', 'dash', 'return', 'ping'].includes(m.op)) {
            client.fast = true
            client.axis = null
          }
        }
        if (!client.ws.r) {
          for (const msg of client.ws.messages.splice(0)) conn.send(msg)
          setTimeout(drop, conn.relay ? 2200 : 200)
        }
      }
    })
  }
  // Reuse the original join ticket if the first seat confirmation was lost.
  requestSeat(m) {
    this.busy = true
    this.pending = m
    if (this.roomID) m.roomID = this.roomID
    else delete m.roomID
    this.notify(
      m.op === 'restore'
        ? '기존 자리를 확인하고 있어요…'
        : '교사에게 입장을 요청했어요…',
    )
    clearTimeout(this.deadline)
    this.deadline = setTimeout(this.lost, 6500)
    clearInterval(this.resend)
    this.resend = setInterval(() => {
      if (this.busy && this.channel?.open) this.channel.send(m)
    }, 1600)
    this.channel.send(m)
  }
  retryStudent() {
    const request = this.recoverable
    if (!request || this.joined || this.host) return
    this.teardown()
    this.connectStudent(request)
  }
  connectStudent(m, attempt = 0) {
    const epoch = ++this.epoch
    const current = () => epoch === this.epoch
    this.busy = true
    this.code = m.code
    this.pending = m
    this.buses = []
    if (!attempt)
      this.notify(
        m.op === 'restore'
          ? '자리에 다시 연결하고 있어요…'
          : '교사와 연결할 수 있는 경로를 찾고 있어요…',
      )
    const lost = () => {
      if (!current()) return
      const joined = this.joined,
        key = this.studentKey
      const request = joined
        ? { op: 'restore', key, code: m.code }
        : this.pending
      const resume = request.op === 'restore'
      const next = this.confirmed ? 0 : attempt + 1
      const tries = resume ? 4 : 3
      this.teardown()
      if (next < tries) {
        this.busy = true
        this.notify(
          (resume ? '기존 자리로 복귀 중' : '다른 경로로 다시 연결 중') +
            ' · ' +
            (next + 1) +
            '/' +
            tries,
        )
        // Spread classroom retries out when the access point comes back.
        this.resumePending = () => {
          clearTimeout(this.retry)
          this.resumePending = null
          this.connectStudent(request, next)
        }
        this.retry = setTimeout(
          this.resumePending,
          250 + next * 270 + Math.random() * 500,
        )
      } else {
        this.recoverable = request
        this.message({ connectionTimeout: true, resume })
      }
    }
    const seoul = useSeoul && m.code.length === 6
    if (seoul && typeof Peer !== 'undefined')
      findClass(m.code)
        .then((r) => {
          if (current() && r?.id) this.roomID = r.id
        })
        .catch(() => {})
    this.lost = lost
    this.deadline = setTimeout(lost, attempt ? 12000 : 9500)
    // Probe with a read-only lookup first. A WebSocket open or public-key
    // response alone does not mean commands can reach the teacher.
    const probe = (conn) => {
      if (!current() || this.channel) return conn.close()
      const dropped = () => {
        if (this.channel === conn) lost()
      }
      conn.on('close', dropped)
      conn.on('error', dropped)
      conn.on('data', (msg) => {
        if (!current() || !msg || (this.channel && this.channel !== conn))
          return
        if (!validMessage(msg, this.code)) {
          if (this.channel === conn)
            this.fail('수업 방의 응답이 올바르지 않습니다.', true)
          else conn.close()
          return
        }
        if (!this.channel) {
          if (!Array.isArray(msg.choices)) return
          this.channel = conn
          clearTimeout(this.cloudDelay)
          clearTimeout(this.leaseRetry)
          clearTimeout(this.fallback)
          for (const bus of this.buses) if (bus !== conn.bus) bus.stop()
          if (conn.relay) this.peer?.destroy()
          this.lastRx = time()
          if (m.op !== 'lookup') return this.requestSeat(m)
        }
        this.lastRx = time()
        if (msg.phase && !this.joined) return
        if (
          msg.phase ||
          msg.error ||
          (msg.choices && this.pending.op === 'lookup')
        ) {
          clearTimeout(this.deadline)
          clearInterval(this.resend)
          this.busy = false
        }
        if (msg.closed || msg.replaced) {
          if (msg.kicked) {
            try {
              sessionStorage.removeItem(pendingSeat)
            } catch {}
          }
          this.teardown()
          this.message(msg)
          return
        }
        if (msg.auth) {
          if (conn.relay) conn.send({ op: 'seated' })
          if (this.joined) return
          if (conn.bus?.realtime) {
            try {
              sessionStorage.setItem('ns-seoul', JSON.stringify(this.lease))
            } catch {}
          }
          try {
            sessionStorage.removeItem(pendingSeat)
          } catch {}
          this.studentKey = msg.auth
          this.joined = true
          if (conn.relay && seoul) {
            conn.seated = true
            conn.negotiate().catch(() => {})
          }
          msg.student = true
        }
        if (msg.choices && this.pending.op !== 'lookup') return
        if (msg.phase) {
          const place = msg.a * 4 + msg.b
          if (this.place !== undefined && this.place !== place) {
            clearInterval(this.readyRetry)
            this.desiredReady = undefined
            this.lastMove = this.motion = this.teamMotion = null
          }
          this.place = place
          this.confirmed = true
          if (
            typeof document !== 'undefined' &&
            !document.hidden &&
            msg.phase === 'work' &&
            !msg.paused &&
            !msg.resume
          ) {
            const t = time()
            const s = (this.sample ??= { start: t, last: t, frames: 0, gap: 0 })
            s.gap = Math.max(s.gap, t - s.last)
            s.last = t
          } else this.sample = null
          this.readyValue =
            msg.phase === 'lobby' && msg.readySet
              ? msg.seats?.[msg.a]?.[msg.b]?.[2]
              : undefined
          if (
            this.readyValue === undefined ||
            this.readyValue === this.desiredReady
          ) {
            clearInterval(this.readyRetry)
            this.desiredReady = undefined
          }
          msg.viaRelay = !!conn.relay
          msg.seoulRelay = !!(conn.relay && conn.bus?.realtime)
          if (seoul && msg.phase === 'result') {
            this.checkResult(msg, current)
            msg.synced = this.verified === msg.round
          } else if (msg.phase !== 'result') {
            this.verified = null
            this.checkRound = null
            clearTimeout(this.fetchResult)
          }
          if (typeof document !== 'undefined') {
            this.motion ??= new LocalMotion()
            this.motion.update(msg)
          }
        }
        this.message(msg)
      })
      const lookup = () => {
        if (!current() || this.channel || !conn.open) return
        conn.send({ op: 'lookup', code: m.code, roomID: this.roomID })
        setTimeout(lookup, 1600)
      }
      lookup()
    }
    const backup = () => {
      if (
        !current() ||
        this.channel ||
        this.buses.some((b) => !b.realtime) ||
        typeof mqtt === 'undefined'
      )
        return
      this.notify('다른 중계 경로로 교사 응답을 확인하고 있어요…')
      for (const url of gateways) {
        try {
          this.buses.push(new RelayBus(url, m.code, false, probe))
        } catch {}
      }
    }
    let requested = false
    const relay = () => {
      if (!current() || this.channel || requested) return
      requested = true
      if (!seoul) return backup()
      // A new admission after removal can reuse this tab's relay lane,
      // even after reload. The lane grants no seat or restore permissions.
      let previous = this.lease
      if (previous?.code !== m.code)
        try {
          previous = JSON.parse(sessionStorage.getItem('ns-seoul'))
        } catch {}
      const id = previous?.code === m.code && previous.id ? previous.id : ID()
      this.lease = { id, code: m.code }
      this.notify('서울 중계 서버로 교사에게 연결하고 있어요…')
      this.cloudDelay = setTimeout(backup, attempt ? 100 : 850)
      // A previous classroom or tab can briefly hold all four leases.
      // Recheck while MQTT and WebRTC are being probed, without requiring
      // a new room, socket identity or a full timeout first.
      const reserve = async (count) => {
        if (!current() || this.channel) return
        let r
        try {
          r = await findClass(m.code, id)
        } catch {}
        if (!current() || this.channel) return
        if (r?.id) this.roomID = r.id
        if (r?.path) {
          try {
            this.buses.push(new SeoulBus([r.path], false, probe, null, id))
            return
          } catch {}
        }
        backup()
        if (count < 3)
          this.leaseRetry = setTimeout(
            () => reserve(count + 1),
            850 * 2 ** count + Math.random() * 380,
          )
      }
      reserve(0)
    }
    this.fallback = setTimeout(relay, attempt ? 0 : seoul ? 300 : 420)
    if (typeof Peer === 'undefined') return relay()
    try {
      const peer = (this.peer = new Peer('nsplayer-' + ID(), rtcOptions))
      peer.on('error', relay)
      peer.on('open', () => {
        if (!current() || this.channel) return
        const conn = peer.connect(prefix + m.code, {
          serialization: 'json',
          reliable: true,
        })
        if (!conn) return relay()
        conn.on('open', () => probe(conn))
        conn.on('error', relay)
        conn.on('close', relay)
      })
    } catch {
      relay()
    }
  }
  checkResult(m, current) {
    if (this.checkRound === m.round) return
    this.checkRound = m.round
    const check = async () => {
      let room
      try {
        room = await findClass(m.code)
      } catch {}
      if (!current() || this.checkRound !== m.round) return
      if (
        room &&
        (!this.roomID || room.id === this.roomID) &&
        resultMatches(m, room.report)
      ) {
        this.verified = m.round
        this.message({ ...m, synced: true })
        return
      }
      if (tries < 7)
        this.fetchResult = setTimeout(
          check,
          Math.min(15000, 1000 * 2 ** tries++),
        )
    }
    let tries = 0
    this.fetchResult = setTimeout(check, 650 + Math.random() * 900)
  }
  flush(partial = false) {
    if (!this.host) return
    const t = time()
    let standings
    const idle =
      this.host.r &&
      (this.host.r.paused || ['lobby', 'result'].includes(this.host.r.phase))
    // Forward turns, starts, arrivals, inventory changes and job starts to
    // the whole affected team. Normal position refreshes stay rate limited.
    const actions =
      !idle && this.host.r?.phase === 'work'
        ? this.host.r.teams.map((team) =>
            team.g?.ps
              .map((p) =>
                [
                  p.dx,
                  p.dy,
                  p.auto?.id,
                  p.job?.id,
                  p.h.join(''),
                  !!p.dash,
                ].join('/'),
              )
              .join('|'),
          )
        : null
    for (const [conn, client] of this.links) {
      const seat = client.ws
      if (!seat || !conn.open || (client.waitSeat && seat.r)) continue
      const action = actions?.[seat.view]
      const changed = action && action !== client.action
      const fast =
        (client.fast && t - client.sentAt >= 45) ||
        (changed && t - client.sentAt >= 85)
      if (partial && !fast && (!conn.relay || idle || t - client.sentAt < 185))
        continue
      if (
        conn.relay &&
        !idle &&
        seat.r &&
        !fast &&
        t - client.sentAt < 185 &&
        client.lastPhase === seat.r.phase
      )
        continue
      if (conn.dataChannel?.bufferedAmount > 32000 && seat.r) continue
      client.action = action
      client.fast = false
      client.lastPhase = seat.r?.phase
      if (!idle) client.sentAt = t
      if (seat.r) standings ??= this.game.standings()
      for (const m of this.game.output(seat, standings).messages) {
        // Send changes immediately. When idle, refresh unchanged snapshots
        // once every two seconds to keep both ends aware of the connection.
        if (m.phase && idle) {
          const snapshot = JSON.stringify(m)
          if (snapshot === client.lastSnapshot && t - client.sentAt < 2000)
            continue
          client.lastSnapshot = snapshot
          client.sentAt = t
        } else client.lastSnapshot = null
        if (conn.relay) conn.send(m, !!changed && m.phase === 'work')
        else conn.send(m)
        if (m.kicked)
          setTimeout(
            () => {
              if (this.links.delete(conn)) conn.close()
            },
            conn.relay ? 2200 : 200,
          )
      }
    }
    if (partial) return
    for (const m of this.game.output(this.host, standings).messages) {
      if (m.phase && this.teacher) {
        const seats = [...this.links.entries()].filter(([_, v]) => v.ws?.r)
        const seoul = seats.filter(([c]) => c.relay && c.bus?.realtime)
        if (this.record) {
          this.record.sync(m, this.cloud ? [...this.cloud.channels.keys()] : [])
          m.synced =
            this.record.saved === JSON.stringify(reportFor(m)) &&
            t - this.record.last < 20000
        }
        m.network = {
          seoul: seoul.length,
          synced: !!this.record?.last && t - this.record.last < 20000,
          seoulReady: !!this.cloud?.ready,
          direct: !!this.peer?.open,
          relays: this.buses.filter((bus) => bus.ready).length,
          viaRelay: seats.filter(([c]) => c.relay).length,
          online: seats.length,
          autoPaused: this.autoPaused,
        }
      }
      if (m.auth && this.teacher) m.owner = true
      this.message(m)
    }
    if (!this.host.r) {
      this.record?.close()
      sessionStorage.removeItem(savedRoom)
      setTimeout(
        () => {
          if (this.host && !this.host.r) this.teardown()
        },
        this.teacher ? 2400 : 180,
      )
    }
  }
  // Timers may be delayed for seconds under browser scheduling pressure.
  // Let animation frames share the same deadline. No catch-up broadcasts.
  pulse() {
    const t = time()
    if (t < this.nextTick && this.nextTick - t < 1000) return
    this.nextTick = Math.max(t + 10, Math.min(t + 50, this.nextTick + 50))
    this.tick()
  }
  tick() {
    const t = time()
    this.count++
    if (this.host?.r) {
      const room = this.host.r
      if (
        this.teacher &&
        this.hadStudents &&
        !room.paused &&
        ['work', 'vote', 'count'].includes(room.phase) &&
        ![...this.links.values()].some((c) => c.ws?.r && t - c.last < 8000)
      ) {
        this.autoPaused = true
        this.game.run(this.host, {
          serial: ++this.serial,
          ops: [{ op: 'pause' }],
        })
        this.backup()
      }
      this.game.until(t)
      this.flush(this.teacher && this.count % 2 === 1)
      if (this.count % 20 === 0) {
        this.backup()
        for (const [conn, client] of this.links)
          if (
            t - client.last >
            (client.ws ? 12000 : client.lookup ? 45000 : 12000)
          ) {
            if (client.ws) this.game.detach(client.ws)
            this.links.delete(conn)
            conn.close()
          }
      }
    } else if (!this.joined && this.channel?.open && !this.busy) {
      if (this.count % 40 === 0) this.channel.send({ op: 'alive' })
    } else if (this.joined && this.channel?.open) {
      if (t - this.lastRx > 6200) this.lost()
      else if (this.count % 30 === 0) this.heartbeat(t)
    }
  }
}

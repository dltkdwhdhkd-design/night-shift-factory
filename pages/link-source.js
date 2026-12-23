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
const offline =
  '입장 실패 · 교사가 최신 화면에서 새 방을 열었는지 확인하고 방 번호를 다시 입력하세요. 계속 안 되면 다른 네트워크를 사용해 보세요.'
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
    this.loop = setInterval(() => this.tick(), 50)
    this.count = 0
    this.serial = 0
    this.epoch = 0
    this.pageExit = () => {
      this.backup()
      this.stop()
    }
    window.addEventListener('pagehide', this.pageExit, { once: true })
    queueMicrotask(() => this.onopen?.())
  }
  message(m) {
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
    for (const bus of this.buses || []) bus.stop()
    this.buses = null
    this.peer?.destroy()
    this.peer = null
    this.links.clear()
    this.channel = null
    this.host = null
    this.game = null
    this.busy = false
    this.joined = false
    this.studentKey = undefined
    this.teacher = false
    this.pending = null
  }
  stop() {
    this.readyState = 3
    clearInterval(this.loop)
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
      this.flush()
      return
    }
    if (this.channel?.open && (this.joined || this.code === m.code)) {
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
      if (!/^\d{4}$/.test(m.code))
        return this.message({ error: '방 번호 네 자리를 확인하세요.' })
      if (m.op === 'restore') {
        let saved
        try {
          saved = JSON.parse(sessionStorage.getItem(savedRoom))
        } catch {}
        if (saved?.room.host === m.key && saved.room.code === m.code) {
          this.teardown()
          return this.startHost(m, saved)
        }
      }
      this.teardown()
      this.connectStudent(m)
    }
  }
  startHost(m, saved, attempt = 0) {
    if (typeof Peer === 'undefined')
      return this.fail('연결 모듈을 다시 불러오려면 새로고침하세요.')
    const t = time()
    if (saved) {
      saved.room.time = t
      saved.room.paused = ['work', 'vote', 'count'].includes(saved.room.phase)
      saved.room.resume = 0
    }
    const game = simulation(saved, null, t)
    if (saved) for (let seat of [...game.clients.values()]) game.detach(seat)
    const host = game.connect(m)
    if (!host.r) return this.fail('방 복구에 실패했습니다.', true)
    this.busy = true
    const epoch = ++this.epoch
    const peer = (this.peer = new Peer(prefix + host.r.code, rtcOptions))
    if (!attempt)
      this.notify(
        saved
          ? '수업 방을 복구하는 중입니다.'
          : '수업 방 번호를 발급하고 있어요.',
      )
    this.deadline = setTimeout(() => {
      if (epoch === this.epoch) this.fail(offline, !!saved)
    }, 16000)
    peer.on('open', () => {
      if (epoch !== this.epoch || this.host) return
      clearTimeout(this.deadline)
      this.busy = false
      this.teacher = true
      this.game = game
      this.host = host
      this.buses = []
      if (typeof mqtt !== 'undefined')
        for (const url of gateways) {
          try {
            this.buses.push(
              new RelayBus(url, host.r.code, true, (conn) => {
                if (
                  epoch !== this.epoch ||
                  !this.host?.r ||
                  this.links.size >= 96
                )
                  return conn.close()
                this.accept(conn)
              }),
            )
          } catch {}
        }
      host.r.time = time()
      host.r.paused =
        (saved && ['work', 'vote', 'count'].includes(host.r.phase)) || false
      this.flush()
      this.backup()
    })
    peer.on('connection', (conn) => {
      if (epoch !== this.epoch || !this.host || this.links.size >= 96) {
        conn.close()
        return
      }
      this.accept(conn)
    })
    peer.on('error', (err) => {
      if (epoch !== this.epoch) return
      if (this.host) {
        if (err.type === 'network')
          this.notify('신호 서버 재연결 중 · 기존 연결은 계속됩니다.')
        return
      }
      if (err.type === 'unavailable-id' && attempt < 5) {
        this.teardown()
        this.busy = true
        this.retry = setTimeout(
          () => this.startHost(m, saved, attempt + 1),
          saved ? 1100 : 120,
        )
      } else
        this.fail(
          '수업 방을 열지 못했습니다. PeerJS 연결을 확인하고 다시 시도하세요.',
          !!saved,
        )
    })
    peer.on('disconnected', () => {
      if (epoch !== this.epoch || peer.destroyed || !this.host) return
      this.retry = setTimeout(() => {
        if (this.peer === peer && peer.disconnected && !peer.destroyed)
          peer.reconnect()
      }, 1800)
    })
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
      if (m.op === 'alive') return
      if (!client.ws) {
        if (
          !['lookup', 'join', 'restore'].includes(m.op) ||
          m.code !== this.host.r.code ||
          m.key === this.host.key
        )
          return drop()
        const seat = this.game.connect(m)
        if (seat.r) client.ws = seat
        else client.lookup = true
        for (const msg of seat.messages.splice(0)) conn.send(msg)
        if (seat.r) conn.send(this.game.output(seat).messages.at(-1))
      } else if (client.ws.r) {
        this.game.until(t)
        this.game.run(client.ws, { serial: ++client.serial, ops: [m] })
        if (!client.ws.r) {
          for (const msg of client.ws.messages.splice(0)) conn.send(msg)
          setTimeout(drop, 200)
        }
      }
    })
  }
  connectStudent(m, attempt = 0) {
    const epoch = ++this.epoch
    this.busy = true
    this.code = m.code
    if (!attempt) this.notify('방 번호를 확인하고 있어요…')
    const lost = () => {
      if (epoch !== this.epoch) return
      const key = this.studentKey
      const resume = this.joined || m.op === 'restore'
      const next = this.joined ? 0 : attempt + 1
      this.teardown()
      if (resume && next < 4) {
        this.busy = true
        this.notify('교사와 재연결 중입니다.')
        this.retry = setTimeout(
          () =>
            this.connectStudent(
              { op: 'restore', key: key || m.key, code: m.code },
              next,
            ),
          900 + next * 400,
        )
      } else this.fail(offline, resume)
    }
    this.lost = lost
    const choose = (conn) => {
      if (epoch !== this.epoch || this.channel) {
        conn.close()
        return
      }
      this.channel = conn
      clearTimeout(this.fallback)
      for (const bus of this.buses || []) if (bus !== conn.bus) bus.stop()
      if (conn.relay) this.peer?.destroy()
      conn.on('close', lost)
      conn.on('error', lost)
      conn.on('data', (msg) => {
        if (epoch !== this.epoch || !msg) return
        if (!validMessage(msg, this.code))
          return this.fail('수업 방의 응답이 올바르지 않습니다.', true)
        this.lastRx = time()
        if (msg.phase && !this.joined) return
        if (msg.phase || msg.error || (msg.choices && m.op === 'lookup')) {
          clearTimeout(this.deadline)
          this.busy = false
        }
        if (msg.closed || msg.replaced) {
          this.teardown()
          this.message(msg)
          return
        }
        if (msg.auth) {
          this.studentKey = msg.auth
          this.joined = true
          msg.student = true
        }
        this.message(msg)
      })
      this.notify('교사에게 입장을 요청했어요…')
      conn.send(m)
    }
    const relay = () => {
      if (epoch !== this.epoch || this.channel || this.buses) return
      this.notify('직접 연결이 지연돼 중계 서버로 연결 중입니다…')
      this.buses = []
      if (typeof mqtt !== 'undefined')
        for (const url of gateways) {
          try {
            this.buses.push(new RelayBus(url, m.code, false, choose))
          } catch {}
        }
    }
    this.deadline = setTimeout(lost, 19500)
    this.fallback = setTimeout(relay, 1800)
    if (typeof Peer === 'undefined') return relay()
    try {
      const peer = (this.peer = new Peer('nsplayer-' + ID(), rtcOptions))
      peer.on('error', relay)
      peer.on('open', () => {
        if (epoch !== this.epoch || this.channel) return
        const conn = peer.connect(prefix + m.code, {
          serialization: 'json',
          reliable: true,
        })
        if (!conn) return relay()
        conn.on('open', () => choose(conn))
        conn.on('error', relay)
        conn.on('close', relay)
      })
    } catch {
      relay()
    }
  }
  flush() {
    if (!this.host) return
    const t = time()
    const idle =
      this.host.r &&
      (this.host.r.paused || ['lobby', 'result'].includes(this.host.r.phase))
    for (const [conn, client] of this.links) {
      const seat = client.ws
      if (!seat || !conn.open) continue
      if (conn.relay && !idle && seat.r && t - client.sentAt < 185) continue
      if (conn.relay && !idle) client.sentAt = t
      if (conn.dataChannel?.bufferedAmount > 32000 && seat.r) continue
      for (const m of this.game.output(seat).messages) {
        // Send changes immediately. When idle, refresh unchanged snapshots
        // once every two seconds to keep both ends aware of the connection.
        if (m.phase && idle) {
          const snapshot = JSON.stringify(m)
          if (snapshot === client.lastSnapshot && t - client.sentAt < 2000)
            continue
          client.lastSnapshot = snapshot
          client.sentAt = t
        } else client.lastSnapshot = null
        conn.send(m)
      }
    }
    for (const m of this.game.output(this.host).messages) this.message(m)
    if (!this.host.r) {
      sessionStorage.removeItem(savedRoom)
      setTimeout(() => {
        if (this.host && !this.host.r) this.teardown()
      }, 180)
    }
  }
  tick() {
    const t = time()
    this.count++
    if (this.host?.r) {
      this.game.until(t)
      if (this.count % 2 === 0 || !this.teacher) this.flush()
      if (this.count % 20 === 0) {
        this.backup()
        for (const [conn, client] of this.links)
          if (
            t - client.last >
            (client.ws ? 12000 : client.lookup ? 90000 : 16000)
          ) {
            if (client.ws) this.game.detach(client.ws)
            this.links.delete(conn)
            conn.close()
          }
      }
    } else if (this.joined && this.channel?.open) {
      if (t - this.lastRx > 10000) this.lost()
      else if (this.count % 30 === 0) this.channel.send({ op: 'alive' })
    }
  }
}

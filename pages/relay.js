// A browser-to-browser fallback for networks where ICE cannot find a route.
// Only ephemeral public keys and random connection IDs are sent in clear.
// One MQTT connection on the teacher device serves the entire classroom.
const gateways = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
]
const utf8 = new TextEncoder(),
  decode = new TextDecoder()
const curve = { name: 'ECDH', namedCurve: 'P-256' }
async function exchange() {
  const keys = await crypto.subtle.generateKey(curve, false, ['deriveKey'])
  const pub = await crypto.subtle.exportKey('jwk', keys.publicKey)
  return {
    pub,
    async derive(other) {
      const key = await crypto.subtle.importKey('jwk', other, curve, false, [])
      return crypto.subtle.deriveKey(
        { name: 'ECDH', public: key },
        keys.privateKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
      )
    },
  }
}
// Every delta refers to a complete image, never to another delta. A missed
// QoS 0 message cannot corrupt the next position. The receiver never merges
// arbitrary object paths from the network.
function fields(m) {
  const { left, nav, tracks, g, ...room } = m
  const { t, lines, ps, ...game } = g
  const xy = []
  const players = ps.map(({ x, y, ...actor }) => {
    xy.push(x, y)
    return actor
  })
  return [[left, t, nav, xy, tracks], room, game, ...lines, ...players]
}
function compact(channel, m, n, now) {
  if (m.phase !== 'work' || m.paused || m.resume || !m.g) {
    if (m.phase) channel.anchor = null
    return m
  }
  const base = channel.anchor
  const values = fields(m)
  const encoded = values.map((v) => JSON.stringify(v))
  if (!base || now - base.at >= 1000) {
    channel.anchor = { n, encoded, at: now }
    return { frame: values }
  }
  const diff = values.map((v, i) => (encoded[i] === base.encoded[i] ? null : v))
  return { ref: base.n, diff }
}
function expand(channel, packet, n) {
  if (!packet?.frame && !packet?.diff) return packet
  if (packet.frame) {
    if (!Array.isArray(packet.frame) || packet.frame.length !== 9) return
    channel.anchor = { n, values: packet.frame }
  } else if (
    !channel.anchor ||
    packet.ref !== channel.anchor.n ||
    !Array.isArray(packet.diff) ||
    packet.diff.length !== 9
  )
    return
  const [moving, room, game, a, b, ...actors] = channel.anchor.values.map(
    (v, i) => packet.diff?.[i] ?? v,
  )
  const [left, t, nav, xy, tracks] = moving
  const ps = actors.map((actor, i) => ({
    ...actor,
    x: xy[i * 2],
    y: xy[i * 2 + 1],
  }))
  return {
    ...room,
    left,
    nav,
    ...(tracks ? { tracks } : {}),
    g: { ...game, t, ps, lines: [a, b] },
  }
}

class RelayChannel {
  constructor(bus, id, key) {
    this.bus = bus
    this.id = id
    this.key = key
    this.open = true
    this.relay = true
    this.events = {}
    this.sent = 0
    this.received = 0
    this.out = this.input = Promise.resolve()
    this.up = bus.root + '/up/' + id
    this.down = bus.root + '/down/' + id
    bus.channels.set(id, this)
  }
  on(name, cb) {
    this.events[name] = cb
  }
  close() {
    if (!this.open) return
    this.open = false
    this.bus.channels.delete(this.id)
    this.events.close?.()
  }
  send(msg) {
    if (!this.open) return
    const topic = this.bus.teacher ? this.down : this.up
    const final = !!(msg.closed || msg.replaced)
    const reliable =
      final ||
      !!(msg.auth || msg.error || msg.choices) ||
      [
        'join',
        'lookup',
        'restore',
        'ready',
        'go',
        'use',
        'vote',
        'leave',
      ].includes(msg.op)
    const n = ++this.sent
    // Opt in on the seat request, so old and new Pages builds interoperate.
    if (!this.bus.teacher && (msg.op === 'join' || msg.op === 'restore'))
      msg = { ...msg, compact: 1 }
    if (this.bus.teacher && this.compact)
      msg = compact(this, msg, n, Date.now())
    const data = utf8.encode(JSON.stringify([n, msg]))
    this.out = this.out
      .then(async () => {
        if (!this.open) return
        const iv = crypto.getRandomValues(new Uint8Array(12))
        const cipher = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv, additionalData: utf8.encode(topic) },
          this.key,
          data,
        )
        const bytes = new Uint8Array(12 + cipher.byteLength)
        bytes.set(iv)
        bytes.set(new Uint8Array(cipher), 12)
        this.bus.publish(topic, bytes, reliable)
        // Repeat the exact final packet while the host drains its socket.
        // The receiver deduplicates by sequence and stops on the first copy.
        if (final)
          for (const ms of [400, 1100])
            setTimeout(() => this.bus.publish(topic, bytes, true), ms)
      })
      .catch(() => this.close())
  }
  read(topic, bytes) {
    if (topic !== (this.bus.teacher ? this.up : this.down) || bytes.length < 29)
      return
    this.input = this.input
      .then(async () => {
        const data = await crypto.subtle.decrypt(
          {
            name: 'AES-GCM',
            iv: bytes.subarray(0, 12),
            additionalData: utf8.encode(topic),
          },
          this.key,
          bytes.subarray(12),
        )
        const [n, msg] = JSON.parse(decode.decode(data))
        if (!this.open || !Number.isSafeInteger(n) || n <= this.received) return
        this.received = n
        if (this.bus.teacher && (msg?.op === 'join' || msg?.op === 'restore'))
          this.compact = msg.compact === 1
        const decoded = this.bus.teacher ? msg : expand(this, msg, n)
        if (decoded) this.events.data?.(decoded)
      })
      .catch(() => {}) // Ignore forged or malformed public broker traffic.
  }
}
class RelayBus {
  constructor(url, code, teacher, accept, onReady) {
    this.root = 'nsfactory/v2/' + code
    this.teacher = teacher
    this.channels = new Map()
    this.pending = new Set()
    this.accept = accept
    this.id = ID()
    this.hello = this.root + '/hello'
    this.answer = this.root + '/reply/' + this.id
    const check = this.root + '/check/' + this.id
    // A broker is usable only after an authenticated TLS subscription can
    // both send and receive. The check contains no room or player data.
    const probe = () => {
      if (this.stopped || !this.client.connected) return
      if (this.probe) this.ready = false
      this.probe = ID()
      this.publish(check, this.probe)
    }
    this.client = mqtt.connect(url, {
      clientId: 'ns' + this.id.slice(0, 20),
      clean: true,
      connectTimeout: 6000,
      keepalive: 20,
      reconnectPeriod: teacher ? 2500 : 1800,
      resubscribe: false,
      queueQoSZero: false,
    })
    const client = this.client
    client.on('error', () => {})
    client.on('close', () => {
      this.ready = false
      clearInterval(this.repeat)
      for (const ch of this.channels.values()) ch.close()
    })
    client.on('connect', () => {
      const topics = teacher
        ? [this.hello, this.root + '/up/+', check]
        : [this.answer, this.root + '/down/' + this.id]
      client.subscribe(topics, { qos: 1 }, async (error, granted) => {
        if (error || this.stopped || granted?.some((v) => v.qos === 128)) return
        if (teacher) {
          clearInterval(this.repeat)
          this.repeat = setInterval(probe, 2000)
          probe()
        } else {
          const pair = await exchange()
          if (this.stopped || !client.connected) return
          this.pair = pair
          this.ready = true
          const greet = () =>
            this.publish(
              this.hello,
              JSON.stringify({ id: this.id, pub: this.pair.pub }),
            )
          clearInterval(this.repeat)
          this.repeat = setInterval(greet, 1400)
          greet()
        }
      })
    })
    client.on('message', (topic, bytes, packet) => {
      if (
        this.stopped ||
        packet.retain ||
        bytes.length > (teacher ? 2800 : 65536)
      )
        return
      if (teacher && topic === check && decode.decode(bytes) === this.probe) {
        clearInterval(this.repeat)
        this.probe = null
        this.ready = true
        this.repeat = setInterval(probe, 15000)
        onReady?.()
        return
      }
      if (topic === this.hello || topic === this.answer) {
        this.handshake(bytes).catch(() => {})
      } else this.channels.get(topic.split('/').at(-1))?.read(topic, bytes)
    })
  }
  publish(topic, bytes, reliable = false) {
    if (!this.stopped && this.client.connected)
      this.client.publish(topic, bytes, { qos: reliable ? 1 : 0 })
  }
  async handshake(bytes) {
    if (bytes.length > 512) return
    const { id, pub } = JSON.parse(decode.decode(bytes))
    if (
      typeof id !== 'string' ||
      !/^[-a-f0-9]{36}$/.test(id) ||
      this.pending.has(id)
    )
      return
    if (!this.teacher && (this.id !== id || !this.pair || this.channels.size))
      return
    const old = this.channels.get(id)
    if (old) {
      if (this.teacher && old.reply)
        this.publish(this.root + '/reply/' + id, old.reply)
      return
    }
    if (this.pending.size + this.channels.size >= 128) return
    this.pending.add(id)
    try {
      const pair = this.teacher ? await exchange() : this.pair
      const key = await pair.derive(pub)
      if (this.stopped || !this.ready) return
      if (!this.teacher) clearInterval(this.repeat)
      const ch = new RelayChannel(this, id, key)
      this.accept(ch)
      if (this.teacher && ch.open) {
        ch.reply = JSON.stringify({ id, pub: pair.pub })
        this.publish(this.root + '/reply/' + id, ch.reply)
      }
    } finally {
      this.pending.delete(id)
    }
  }
  stop() {
    if (this.stopped) return
    this.stopped = true
    clearInterval(this.repeat)
    for (const ch of this.channels.values()) ch.close()
    this.client.end(true)
  }
}

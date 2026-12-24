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
// Each update is a complete, independently decodable state. Field order is
// fixed for this protocol version. The mask distinguishes null from absent.
const schemas = [
  'phase left shift mode lesson round paused resume rotate teacher a b code recovered warn up total nav tracks race',
  'shift practice up t heat lock cool events points streak best ships lost hits tries wait hot pings log bots lesson level levelAt nextLevel quick pairs duo race',
  'id n stage m next uid toy nextToy limit end need power box hit op progress owner ship scan secondPack deckAt rail travel fitted part feed cargo',
  'x y role h bot job dash auto target cd ret ping recall msg',
].map((keys) => keys.split(' '))
function packRow(obj, index) {
  const keys = schemas[index]
  const row = [0]
  for (let i = 0; i < keys.length; i++) {
    const v = obj[keys[i]]
    if (v === undefined) continue
    row[0] |= 1 << i
    row.push(v)
  }
  return row
}
function unpackRow(row, index) {
  if (!Array.isArray(row) || !Number.isSafeInteger(row[0]))
    throw Error('invalid state')
  const keys = schemas[index],
    obj = {}
  let j = 1
  for (let i = 0; i < keys.length; i++)
    if (row[0] & (1 << i)) obj[keys[i]] = row[j++]
  if (j !== row.length) throw Error('invalid state length')
  return obj
}
function compact(m) {
  if (m.phase !== 'work' || m.paused || m.resume || !m.g) return m
  return {
    state2: [
      packRow(m, 0),
      packRow(m.g, 1),
      ...m.g.lines.map((l) => packRow(l, 2)),
      ...m.g.ps.map((p) => packRow(p, 3)),
    ],
  }
}
function expand(packet) {
  if (!packet?.state2) return packet
  if (!Array.isArray(packet.state2) || packet.state2.length !== 8) return
  const [room, game, a, b, ...ps] = packet.state2
  return {
    ...unpackRow(room, 0),
    g: {
      ...unpackRow(game, 1),
      lines: [unpackRow(a, 2), unpackRow(b, 2)],
      ps: ps.map((p) => unpackRow(p, 3)),
    },
  }
}

class RelayChannel {
  constructor(bus, id, key) {
    this.bus = bus
    this.id = id
    this.address = utf8.encode(id)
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
    clearTimeout(this.iceLimit)
    this.pc?.close()
    if (this.bus.channels.get(this.id) === this)
      this.bus.channels.delete(this.id)
    this.events.close?.()
  }
  // If the public PeerJS directory is unreachable, use the encrypted seat
  // for a second WebRTC negotiation. The original seat keeps playing during
  // ICE gathering. Only switch once both ends have a working DataChannel.
  async negotiate(sdp) {
    if (
      !this.open ||
      !this.relay ||
      !this.seated ||
      typeof RTCPeerConnection === 'undefined'
    )
      return
    const teacher = this.bus.teacher
    if (sdp !== undefined) {
      if (
        typeof sdp !== 'string' ||
        sdp.length > 2200 ||
        !/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel\r?$/m.test(
          sdp,
        ) ||
        sdp.match(/^m=/gm)?.length !== 1
      )
        return
      if (!teacher) {
        if (this.pc?.signalingState === 'have-local-offer')
          await this.pc.setRemoteDescription({ type: 'answer', sdp })
        return
      }
    }
    if (this.pc || (teacher && !sdp)) return
    const pc = (this.pc = new RTCPeerConnection(rtcOptions.config))
    this.iceLimit = setTimeout(() => {
      if (this.relay) pc.close()
    }, 11000)
    const bind = (dc) => {
      if (this.candidate || !this.open || dc.label !== 'ns3') return dc.close()
      this.candidate = dc
      dc.binaryType = 'arraybuffer'
      dc.onopen = () => dc.send(new Uint8Array([1]))
      dc.onmessage = ({ data }) => {
        if (
          !this.open ||
          !(data instanceof ArrayBuffer) ||
          data.byteLength > (teacher ? 2800 : 65536)
        )
          return
        const bytes = new Uint8Array(data)
        if (bytes.length === 1 && bytes[0] === 1 && this.relay) {
          clearTimeout(this.iceLimit)
          this.dataChannel = dc
          this.relay = false
          this.bus.frames.delete(this.id)
          this.bus.channels.delete(this.id)
          if (!teacher) this.bus.stop()
        } else this.read(teacher ? this.up : this.down, bytes)
      }
      dc.onclose = () => {
        if (!this.relay) this.close()
      }
      if (dc.readyState === 'open') dc.onopen()
    }
    if (teacher) {
      pc.ondatachannel = (e) => bind(e.channel)
      await pc.setRemoteDescription({ type: 'offer', sdp })
    } else bind(pc.createDataChannel('ns3'))
    await pc.setLocalDescription(
      teacher ? await pc.createAnswer() : await pc.createOffer(),
    )
    if (pc.iceGatheringState !== 'complete')
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 1450)
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') {
            clearTimeout(timer)
            resolve()
          }
        }
      })
    const local = pc.localDescription?.sdp
    if (
      this.open &&
      this.relay &&
      local?.includes('a=candidate:') &&
      local.length <= 2200
    )
      this.send({ rtc: local }, true)
  }
  send(msg, urgent = false) {
    if (!this.open) return
    const topic = this.bus.teacher ? this.down : this.up
    const final = !!(msg.closed || msg.replaced)
    const reliable =
      urgent ||
      final ||
      !!(msg.auth || msg.error || msg.choices) ||
      [
        'seated',
        'join',
        'lookup',
        'restore',
        'ready',
        'go',
        'use',
        'vote',
        'leave',
      ].includes(msg.op)
    const kind = msg.phase ? 'state' : msg.op
    const n = ++this.sent
    // Opt in on the seat request, so old and new Pages builds interoperate.
    if (!this.bus.teacher && (msg.op === 'join' || msg.op === 'restore'))
      msg = { ...msg, compact: 2, batch: 1, confirmSeat: 1 }
    if (this.bus.teacher && this.compact) msg = compact(msg)
    const grouped =
      this.bus.teacher &&
      this.batch &&
      !msg.paused &&
      !!(msg.state2 || msg.phase === 'count' || msg.phase === 'vote')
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
        if (!this.relay) return this.dataChannel.send(bytes)
        if (grouped) return this.bus.enqueue(this, bytes, reliable, n)
        if (this.bus.teacher) this.bus.frames.delete(this.id)
        this.bus.publish(topic, bytes, reliable, kind)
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
        if (this.bus.teacher && (msg?.op === 'join' || msg?.op === 'restore')) {
          this.compact = msg.compact === 2
          this.batch = !this.bus.realtime && this.compact && msg.batch === 1
        }
        if (msg?.rtc && this.seated && this.relay) {
          this.negotiate(msg.rtc).catch(() => {})
          return
        }
        const decoded = this.bus.teacher ? msg : expand(msg)
        if (decoded) this.events.data?.(decoded)
      })
      .catch(() => {}) // Ignore forged or malformed public broker traffic.
  }
}
class EncryptedBus {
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
    const reconnect =
      old && this.realtime && this.teacher && pub?.x && old.peerX !== pub.x
    if (old && !reconnect) {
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
      // A restored lease uses a fresh key. Keep the old channel until
      // the new key has been validated.
      if (reconnect) old.close()
      const ch = new RelayChannel(this, id, key)
      ch.peerX = pub.x
      this.accept(ch)
      if (this.teacher && ch.open) {
        ch.reply = JSON.stringify({ id, pub: pair.pub })
        this.publish(this.root + '/reply/' + id, ch.reply)
      }
    } finally {
      this.pending.delete(id)
    }
  }
}
class RelayBus extends EncryptedBus {
  constructor(url, code, teacher, accept, onReady) {
    super()
    this.root = 'nsfactory/v2/' + code
    this.teacher = teacher
    this.channels = new Map()
    this.pending = new Set()
    this.accept = accept
    this.id = ID()
    this.frameTopic = this.root + '/frames'
    this.lastFrameAt = 0
    this.frames = new Map()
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
      clearTimeout(this.timer)
      this.timer = null
      this.frames.clear()
      this.ready = false
      clearInterval(this.repeat)
      for (const ch of this.channels.values()) ch.close()
    })
    client.on('connect', () => {
      const topics = teacher
        ? [this.hello, this.root + '/up/+', check]
        : [this.answer, this.root + '/down/' + this.id, this.frameTopic]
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
      if (!teacher && topic === this.frameTopic) return this.receiveFrame(bytes)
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
  // The relay sees one publication per classroom update, not a burst of
  // separate publishes. Each entry is still sealed for its original channel.
  // Queue at most one independently decodable state per seat.
  enqueue(channel, bytes, urgent, n) {
    this.frames.set(channel.id, { channel, bytes, urgent, n })
    if (this.timer) return
    const delay = Math.max(8, 110 - (Date.now() - this.lastFrameAt))
    this.timer = setTimeout(() => this.drain(), delay)
  }
  drain() {
    this.timer = null
    this.lastFrameAt = Date.now()
    let size = 0,
      batch = [],
      urgent = false
    const flush = () => {
      if (!size) return
      const bytes = new Uint8Array(size)
      let i = 0
      for (const item of batch) {
        bytes.set(item.channel.address, i)
        bytes[i + 36] = item.bytes.length >> 8
        bytes[i + 37] = item.bytes.length & 255
        bytes.set(item.bytes, i + 38)
        i += 38 + item.bytes.length
      }
      this.publish(this.frameTopic, bytes, urgent)
      size = 0
      batch = []
      urgent = false
    }
    for (const item of this.frames.values()) {
      if (!item.channel.open) continue
      const length = 38 + item.bytes.length
      if (size + length > 60000) flush()
      if (length > 60000) {
        this.publish(item.channel.down, item.bytes, item.urgent)
        continue
      }
      batch.push(item)
      size += length
      urgent ||= item.urgent
    }
    flush()
    this.frames.clear()
  }
  receiveFrame(bytes) {
    const channel = this.channels.get(this.id)
    if (!channel) return
    let i = 0
    while (i + 38 <= bytes.length) {
      const end = i + 38 + bytes[i + 36] * 256 + bytes[i + 37]
      if (end > bytes.length) return
      if (decode.decode(bytes.subarray(i, i + 36)) === this.id) {
        channel.read(channel.down, bytes.subarray(i + 38, end))
        return
      }
      i = end
    }
  }
  publish(topic, bytes, reliable = false) {
    if (!this.stopped && this.client.connected)
      this.client.publish(topic, bytes, { qos: reliable ? 1 : 0 })
  }
  stop() {
    if (this.stopped) return
    this.stopped = true
    clearTimeout(this.timer)
    this.frames.clear()
    clearInterval(this.repeat)
    for (const ch of this.channels.values()) ch.close()
    this.client.end(true)
  }
}

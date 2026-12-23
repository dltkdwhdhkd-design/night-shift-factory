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
    const data = utf8.encode(JSON.stringify([++this.sent, msg]))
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
        this.bus.publish(topic, bytes)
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
        this.events.data?.(msg)
      })
      .catch(() => {}) // Ignore forged or malformed public broker traffic.
  }
}
class RelayBus {
  constructor(url, code, teacher, accept) {
    this.root = 'nsfactory/v2/' + code
    this.teacher = teacher
    this.channels = new Map()
    this.pending = new Set()
    this.accept = accept
    this.id = ID()
    this.hello = this.root + '/hello'
    this.answer = this.root + '/reply/' + this.id
    this.client = mqtt.connect(url, {
      clientId: 'ns' + this.id.slice(0, 20),
      clean: true,
      connectTimeout: 6000,
      keepalive: 20,
      reconnectPeriod: teacher ? 3500 : 0,
      resubscribe: false,
      queueQoSZero: false,
    })
    const client = this.client
    client.on('error', () => {})
    client.on('close', () => {
      this.ready = false
      for (const ch of this.channels.values()) ch.close()
    })
    client.on('connect', () => {
      const topics = teacher
        ? [this.hello, this.root + '/up/+']
        : [this.answer, this.root + '/down/' + this.id]
      client.subscribe(topics, async (error, granted) => {
        if (error || this.stopped || granted?.some((v) => v.qos === 128)) return
        this.ready = true
        if (!teacher) {
          this.pair = await exchange()
          const greet = () =>
            this.publish(
              this.hello,
              JSON.stringify({ id: this.id, pub: this.pair.pub }),
            )
          clearInterval(this.repeat)
          this.repeat = setInterval(greet, 2000)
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
      if (topic === this.hello || topic === this.answer) {
        this.handshake(bytes).catch(() => {})
      } else this.channels.get(topic.split('/').at(-1))?.read(topic, bytes)
    })
  }
  publish(topic, bytes) {
    if (!this.stopped && this.client.connected)
      this.client.publish(topic, bytes)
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
    if (this.pending.size + this.channels.size >= 48) return
    this.pending.add(id)
    try {
      const pair = this.teacher ? await exchange() : this.pair
      const key = await pair.derive(pub)
      if (this.stopped || !this.ready) return
      clearInterval(this.repeat)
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
    this.stopped = true
    clearInterval(this.repeat)
    for (const ch of this.channels.values()) ch.close()
    this.client.end(true)
  }
}

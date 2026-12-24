// Exercise the real encrypted/fallback and WebRTC code. Stub only the hosted
// database and Broadcast wire. No public service or STUN entry is contacted.
const assert = require('node:assert/strict')
const wrtc = require('@roamhq/wrtc')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function until(fn, ms = 12000) {
  const end = Date.now() + ms
  while (!fn()) {
    if (Date.now() > end) throw Error(String(fn))
    await sleep(30)
  }
}
const paths = Array.from({ length: 4 }, () => crypto.randomUUID()),
  id = crypto.randomUUID()
const subscribers = new Set()
const waiting = new Set()
let assigned = 0,
  report,
  closed = false
class Socket {
  constructor() {
    subscribers.add(this)
    this.readyState = 1
    this.topics = new Set()
    this.dates = []
    queueMicrotask(() => this.onopen())
  }
  emit(m) {
    setTimeout(() => {
      if (this.readyState === 1) this.onmessage({ data: JSON.stringify(m) })
    }, 10)
  }
  send(data) {
    const m = JSON.parse(data)
    if (m.event === 'broadcast') {
      assert.ok(!data.includes('테스트'))
      const now = Date.now()
      this.dates = this.dates.filter((item) => now - item.t < 1000)
      this.dates.push({ topic: m.topic, t: now })
      assert.ok(
        this.dates.filter((item) => item.topic === m.topic).length <=
          (this.topics.size === 4 ? 6 : 5),
      )
      for (const s of subscribers)
        if (s !== this && s.topics.has(m.topic)) s.emit(m)
    } else {
      if (m.event === 'phx_join') this.topics.add(m.topic)
      this.emit({ ...m, event: 'phx_reply', payload: { status: 'ok' } })
    }
  }
  close() {
    if (this.readyState !== 1) return
    subscribers.delete(this)
    this.readyState = 3
    queueMicrotask(() => this.onclose())
  }
}
const storage = new Map()
Object.assign(global, {
  window: global,
  location: { hostname: '127.0.0.1', search: '?seoul=1' },
  addEventListener() {},
  removeEventListener() {},
  sessionStorage: {
    getItem: (k) => storage.get(k),
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  },
  WebSocket: Socket,
  RTCPeerConnection: class extends wrtc.RTCPeerConnection {
    constructor() {
      super({ iceServers: [] })
    }
  },
  fetch: async (url, opts) => {
    const m = JSON.parse(opts.body)
    if (url.endsWith('factory_host')) {
      assert.ok(!opts.body.includes('테스트'))
      if (m.p_close) closed = true
      else report = m.p_report
      return Response.json({ id, paths })
    }
    // All four lanes are occupied on the first lookup. The same clients
    // should retry without waiting for a whole connection deadline.
    if (m.p_client && !waiting.has(m.p_client)) {
      waiting.add(m.p_client)
      return Response.json({ id, report })
    }
    return Response.json({
      id,
      report,
      path: m.p_client ? paths[assigned++] : undefined,
    })
  },
})
require('../../docs/link.js')
function make() {
  const link = new FactoryLink()
  link.act = (op, data = {}) => link.send(JSON.stringify({ op, ...data }))
  link.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.error) throw Error(m.error)
    if (m.auth) link.key = m.auth
    if (m.phase) link.state = m
    if (m.closed) link.closed = true
  }
  return link
}
async function test() {
  const h = make()
  h.act('create', { n: 1, quick: true })
  await until(() => h.state?.network?.seoulReady)
  const players = Array.from({ length: 4 }, make)
  // Leave one student permanently on the relay.
  const init = players[3].requestSeat.bind(players[3])
  players[3].requestSeat = (m) => {
    players[3].channel.negotiate = async () => {}
    init(m)
  }
  players.forEach((c, b) =>
    c.act('join', { a: 0, b, code: h.state.code, name: '테스트' + b }),
  )
  await until(() => players.every((c) => c.joined))
  assert.equal(waiting.size, 4)
  assert.equal(assigned, 4)
  console.log('PASS · reclaimed four busy relay lanes with original leases')
  const keys = players.map((c) => c.key)
  players.forEach((c) => c.act('ready'))
  await until(
    () =>
      h.state.network.seoul === 1 &&
      h.state.seats[0].every((s) => s[2]) &&
      players
        .slice(0, 3)
        .every((c) => c.channel.dataChannel?.readyState === 'open'),
  )
  assert.equal(h.state.network.online, 4)
  assert.equal(h.state.network.viaRelay, 1)
  assert.equal(subscribers.size, 2)
  assert.deepEqual(
    players.map((c) => c.key),
    keys,
  )
  console.log(
    'PASS · WebRTC promotion on existing seats and one relay-only student',
  )
  h.act('start')
  await until(() => players.every((c) => c.state?.phase === 'work'))
  const t = h.state.g.t
  for (let i = 0; i < 28; i++) {
    for (const c of players) c.act('move', { x: i % 2 ? 1 : -1, y: 0 })
    await sleep(65)
  }
  await until(() => players.every((c) => c.state.g.t > t + 30))
  // Advance the host simulation in bounded chunks. Both routes must
  // receive the same level and the same in-flight order identifiers.
  assert.equal(h.state.g.level, 1)
  for (const [level, tick] of [
    [2, 500],
    [3, 1300],
    [4, 2300],
    [4, 3200],
  ]) {
    const r = h.host.r
    while (r.teams[0].g.t < tick) {
      const ticks = Math.min(120, tick - r.teams[0].g.t)
      h.game.until(r.time + ticks * 50)
    }
    r.time = Date.now()
    h.flush()
    await until(() =>
      players.every((c) => c.state.g.t >= tick && c.state.g.level === level),
    )
    for (const c of players) {
      for (const key of [
        'uid',
        'toy',
        'scan',
        'secondPack',
        'feed',
        'cargo',
        'rail',
        'travel',
        'part',
        'fitted',
      ])
        assert.deepEqual(
          c.state.g.lines.map((l) => l[key]),
          h.state.g.lines.map((l) => l[key]),
        )
    }
  }
  console.log('PASS · all four levels on simultaneous direct and relay routes')
  h.act('end')
  await until(() =>
    players.every((c) => c.state?.phase === 'result' && c.state.synced),
  )
  h.act('close')
  await until(() => closed && players.every((c) => c.closed))
  assert.equal(h.links.size <= 4, true)
  console.log(
    'PASS · relay rate budget, mixed gameplay, result verification, close',
  )
}
test().then(
  () => process.exit(0),
  (err) => {
    console.error(err)
    process.exit(1)
  },
)

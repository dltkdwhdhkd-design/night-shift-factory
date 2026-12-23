// Use the published transport, real MQTT/WebSocket brokers on loopback and no
// PeerServer. No data or load-test connections go to public infrastructure.
const assert = require('node:assert/strict')
const { WebSocketServer, createWebSocketStream } = require('ws')
const broker = require('aedes')
const mqttClient = require('mqtt')
const sleep = (n) => new Promise((r) => setTimeout(r, n))
async function until(check, n = 16000) {
  const stop = Date.now() + n
  while (!check()) {
    if (Date.now() > stop) throw Error(String(check))
    await sleep(40)
  }
}
const storage = {}
Object.assign(global, {
  window: global,
  addEventListener() {},
  removeEventListener() {},
  sessionStorage: {
    setItem: (k, v) => (storage[k] = v),
    getItem: (k) => storage[k],
    removeItem: (k) => delete storage[k],
  },
})
const bytes = [0, 0]
async function endpoint(i) {
  const a = broker()
  const wss = new WebSocketServer({ host: '127.0.0.1', port: 0 })
  wss.on('connection', (ws) => a.handle(createWebSocketStream(ws)))
  a.on('publish', (packet) => {
    if (packet.topic.startsWith('nsfactory/')) {
      bytes[i] += packet.payload.length
      assert.ok(!packet.payload.includes(Buffer.from('시험학생')))
    }
  })
  await new Promise((res) => wss.once('listening', res))
  return wss
}
function user() {
  const p = new FactoryLink()
  p.act = (op, fields = {}) => p.send(JSON.stringify({ op, ...fields }))
  p.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.error) throw Error(m.error)
    if (m.auth) p.auth = m.auth
    if (m.phase) p.state = m
    if (m.closed) p.closed = true
    if (m.choices) p.choices = m.choices
  }
  return p
}
async function test() {
  const brokers = await Promise.all([endpoint(0), endpoint(1)])
  let enabled = 0
  global.mqtt = {
    connect(url, opts) {
      const i = Number(url.includes('hivemq'))
      if (i !== enabled && opts.reconnectPeriod !== 2500)
        throw Error('simulated blocked route')
      return mqttClient.connect(
        'ws://127.0.0.1:' + brokers[i].address().port + '/mqtt',
        opts,
      )
    },
  }
  require('../../docs/link.js')
  let h = user()
  h.act('create', { n: 8, rotate: true })
  await until(() => h.state?.teacher)
  const code = h.state.code
  assert.match(code, /^\d{6}$/)
  await until(() => h.state.network.relays === 2)
  const players = Array.from({ length: 32 }, user)
  // Discard exactly one seat grant, so the teacher has allocated a seat
  // but the learner must retry the original operation.
  let discarded = false
  const accept = h.accept.bind(h)
  h.accept = (c) => {
    const send = c.send.bind(c)
    c.send = (m) => {
      if (m.auth && !discarded) {
        discarded = true
        return
      }
      send(m)
    }
    accept(c)
  }
  players[0].act('lookup', { code })
  await until(() => players[0].choices)
  for (const [i, p] of players.entries())
    p.act('join', {
      code,
      name: '시험학생' + i,
      a: Math.floor(i / 4),
      b: i % 4,
    })
  await until(() => players.every((p) => p.state?.phase === 'lobby'), 21000)
  assert.ok(discarded)
  assert.equal(new Set(players.map((p) => p.auth)).size, 32)
  assert.equal(h.state.seats.flat().filter((s) => s[0]).length, 32)
  assert.ok(players.every((p) => p.state.viaRelay))
  console.log(
    'PASS · relay only, 32 seats, lost initial auth, no duplicate seats',
  )
  // Lose one readiness message and deliver another twice.
  let lostReady = false
  for (const [i, p] of players.entries()) {
    const send = p.channel.send.bind(p.channel)
    p.channel.send = (msg, ...args) => {
      if (msg.op === 'ready') {
        if (!i && !lostReady) {
          lostReady = true
          return
        }
        if (i === 1) send(msg, ...args)
      }
      return send(msg, ...args)
    }
    p.act('ready')
  }
  assert.ok(lostReady)
  await until(() => h.state.seats.flat().every((v) => v[2]))
  h.act('start')
  await until(() => players.every((p) => p.state.phase === 'work'))
  const t0 = Date.now(),
    base = bytes[0]
  for (const [i, p] of players.entries()) {
    const id = ['P', 'PRESS_A', 'GEN', 'BOX_S'][i % 4]
    p.act('go', { id, seq: 1, uid: id === 'PRESS_A' ? 'A1' : undefined })
  }
  await until(() => players.every((p) => p.state.g?.ps[0].h[0] === 'P'))
  await sleep(2000)
  console.log(
    '32 students, active payload KiB/s',
    Math.round((bytes[0] - base) / (Date.now() - t0)),
  )
  const seats = players.map((p) => [p.state.a, p.state.b])
  const first = h.state.left
  enabled = 1
  // Drop every transport connection and keep the first endpoint unavailable.
  for (const ws of brokers[0].clients) ws.terminate()
  h.buses[0].stop()
  // The second broker was unreachable from the student devices at first.
  await until(
    () =>
      h.state.network.relays === 1 &&
      h.state.network.online === 32 &&
      players.every(
        (p) =>
          p.joined &&
          p.channel.bus === p.buses[0] &&
          Number(p.channel.bus.client.options.port) ===
            brokers[1].address().port,
      ),
    25000,
  )
  assert.deepEqual(
    players.map((p) => [p.state.a, p.state.b]),
    seats,
  )
  assert.ok(bytes[1] > 0)
  assert.ok(h.state.left <= first)
  console.log('PASS · broker outage and 32 reconnects')
  h.backup()
  const token = h.auth
  h.stop()
  h = user()
  h.act('restore', { key: token, owner: true, code })
  await until(() => h.state?.teacher && h.state.paused)
  const paused = h.state.left
  await until(
    () => h.state.network.online === 32 && players.every((p) => p.state.paused),
    25000,
  )
  assert.deepEqual(
    players.map((p) => [p.state.a, p.state.b]),
    seats,
  )
  assert.ok(players.every((p) => p.state.left === paused))
  h.act('resume')
  await until(() => players.every((p) => p.state.left < paused))
  console.log('PASS · host refresh, paused clock, same seats, resume')
  // Skip wall-clock waiting, but simulate every tick and require all 32
  // seats to agree with the teacher after each work/vote transition.
  for (const [level, shift] of [
    [2, 1],
    [3, 2],
    [4, 3],
  ]) {
    const room = h.host.r
    for (
      let i = 0;
      i < 50 && !(room.phase === 'work' && room.teams[0].g.level === level);
      i++
    ) {
      h.game.until(room.time + 5000)
    }
    room.time = Date.now()
    assert.equal(room.teams[0].g.level, level)
    h.flush()
    await until(() =>
      players.every(
        (p) =>
          p.state.phase === 'work' &&
          p.state.shift === shift &&
          p.state.g.level === level,
      ),
    )
    assert.equal(h.state.network.online, 32)
  }
  console.log('PASS · 32 seats follow four levels across the three shifts')
  h.act('end')
  await until(() => players.every((p) => p.state.phase === 'result'))
  h.act('close')
  await until(() => players.every((p) => p.closed))
  console.log('PASS · result and close')
}
test().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    process.exit(1)
  },
)

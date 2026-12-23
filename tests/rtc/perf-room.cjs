// A private broker and 31 headless input clients. Browser #32 and the
// teacher use the normal Pages build. Never run the load on public brokers.
const { WebSocketServer, createWebSocketStream } = require('ws')
const mqttClient = require('mqtt')
const broker = require('aedes')()
const { createInterface } = require('node:readline')
const wss = new WebSocketServer({ host: '127.0.0.1', port: 0 })
let url,
  started = 0,
  bytes = 0,
  packets = 0
wss.on('connection', (ws) => broker.handle(createWebSocketStream(ws)))
wss.on('listening', () => {
  url = 'ws://127.0.0.1:' + wss.address().port + '/mqtt'
  console.log(url)
})
broker.on('publish', (packet) => {
  if (
    started &&
    (packet.topic.includes('/down/') || packet.topic.endsWith('/frames'))
  ) {
    bytes += packet.payload.length
    packets++
  }
})
Object.assign(global, {
  window: global,
  addEventListener() {},
  removeEventListener() {},
  mqtt: {
    connect(address, opts) {
      if (!address.includes('emqx')) throw Error('testing one local broker')
      const client = mqttClient.connect(url, opts)
      const publish = client.publish.bind(client)
      client.publish = (...args) => {
        if (started && process.env.DELAY)
          setTimeout(() => publish(...args), +process.env.DELAY)
        else publish(...args)
        return client
      }
      return client
    },
  },
})
require(process.env.BUILD_LINK || '../../docs/link.js')
let actors = [],
  errors = 0
function enter(i, code) {
  const l = new FactoryLink()
  const act = (op, obj = {}) => l.send(JSON.stringify({ op, ...obj }))
  const x = { commands: [], n: 0, updates: 0, worst: 0 }
  actors.push(x)
  l.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.error) {
      console.error(m.error)
      errors++
    }
    if (m.phase === 'lobby' && !x.joined) {
      x.joined = true
      act('ready')
    }
    if (m.phase === 'work' && !m.paused) {
      const now = Date.now()
      if (x.last) x.worst = Math.max(x.worst, now - x.last)
      x.last = now
      x.updates++
      if (!x.timer) {
        if (!started) started = now
        const step = () => {
          if (process.env.TEAM && i < 4) {
            const period = 14 + i
            if (x.n++ % period !== 0) return
            const side = (x.commands.length + (i === 1 ? 0 : 1)) % 2
            const id = side ? 'G' : 'TRUCK'
            x.commands.push([Date.now(), id])
            act('go', { id, seq: 100000 * i + x.n })
            return
          }
          x.n++
          const v = (x.n + i) % 20 < 10 ? 1 : -1
          act('move', { x: i % 3 ? v : 0, y: i % 3 ? 0 : v, blur: false })
        }
        step()
        x.timer = setInterval(step, 100)
      }
    }
  }
  act('join', { code, name: '학생' + i, a: i >> 2, b: i % 4 })
}
createInterface({ input: process.stdin }).on('line', (line) => {
  if (line === 'stats') {
    console.log(
      JSON.stringify({
        clients: actors.length,
        commands: actors.slice(0, 3).map((a) => a.commands),
        inputs: actors.reduce((s, x) => s + x.n, 0),
        minInputs: Math.min(...actors.map((x) => x.n)),
        maxGap: Math.max(...actors.map((x) => x.worst)),
        downKiBs: Math.round((bytes * 1000) / 1024 / (Date.now() - started)),
        packets,
        errors,
      }),
    )
  } else if (line === 'quit') process.exit(0)
  else for (let i = 1; i < 32; i++) setTimeout(() => enter(i, line), i * 120)
})

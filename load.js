// Run against a local test instance only.
const WS = require('ws'),
  assert = require('node:assert/strict')
const url = 'ws://127.0.0.1:' + (process.env.PORT || 3000) + '/play'
const sleep = (n) => new Promise((r) => setTimeout(r, n))
async function until(fn) {
  for (let n = 0; n < 120; n++) {
    if (fn()) return
    await sleep(50)
  }
  throw Error('시간 초과 ' + fn)
}
function client(m) {
  let c = { frames: 0, bytes: 0 },
    w = new WS(url)
  c.send = (op, data = {}) => w.send(JSON.stringify({ op, ...data }))
  w.on('open', () => w.send(JSON.stringify(m)))
  w.on('message', (d) => {
    let s = JSON.parse(d)
    if (s.error) throw Error(s.error)
    if (s.closed) {
      c.closed = true
      w.close()
    }
    if (s.phase) {
      c.state = s
      if (s.phase === 'work') {
        c.frames++
        c.bytes += d.length
      }
    }
  })
  return c
}
async function run(n) {
  let teams = Math.ceil(n / 4),
    h = client({ op: 'create', n: teams, quick: true })
  await until(() => h.state)
  let ps = Array.from({ length: n }, (_, i) =>
    client({
      op: 'join',
      code: h.state.code,
      name: '친구' + i,
      a: i >> 2,
      b: i % 4,
    }),
  )
  await until(() => ps.every((p) => p.state))
  h.send('start')
  await until(() => ps.every((p) => p.state.phase === 'work'))
  ps[0].send('pause')
  let at = Date.now()
  for (let i = 0; i < 60; i++) {
    for (let p of ps) p.send('move', { x: i % 20 < 10 ? 1 : -1, y: 0 })
    if (i % 10 === 0) h.send('view', { a: (i / 10) % teams })
    await sleep(100)
  }
  let duration = (Date.now() - at) / 1000
  assert(!h.state.paused)
  h.send('pause')
  await until(() => [h, ...ps].every((p) => p.state.paused))
  assert.equal(new Set([h, ...ps].map((p) => p.state.left)).size, 1)
  assert(ps.every((p) => p.frames > 45))
  console.log(
    n + '+1',
    teams + '팀',
    Math.min(...ps.map((p) => p.frames)) + ' frames',
    Math.round(ps.reduce((a, p) => a + p.bytes, 0) / n / duration) +
      ' bytes/sec before compression',
  )
  h.send('end')
  await until(() => ps.every((p) => p.state.phase === 'result'))
  h.send('close')
  await until(() => ps.every((p) => p.closed))
}
run(15)
  .then(() => run(32))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })

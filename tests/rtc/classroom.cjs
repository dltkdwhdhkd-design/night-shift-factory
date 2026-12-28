const wrtc = require('@roamhq/wrtc')
global.window = global
Object.assign(global, {
  WebSocket: require('ws'),
  ...wrtc,
  location: { protocol: 'https:', host: 'localhost' },
  addEventListener() {},
  removeEventListener() {},
})
require('../../docs/peerjs.min.js')

const assert = require('node:assert/strict')
{
  const { PeerServer } = require('peer')
  PeerServer({ host: '127.0.0.1', port: 9130, path: '/' })
  const Original = Peer
  global.Peer = class extends Original {
    constructor(id) {
      super(id, {
        host: '127.0.0.1',
        port: 9130,
        secure: false,
        config: { iceServers: [] },
      })
    }
  }
}
const storage = {}
global.sessionStorage = {
  getItem: (k) => storage[k],
  setItem: (k, v) => (storage[k] = v),
  removeItem: (k) => delete storage[k],
}
require('../../docs/link.js')
function init() {
  let l = new FactoryLink()
  l.onmessage = (e) => {
    let m = JSON.parse(e.data)
    if (m.error) throw Error(m.error)
    if (m.notice) console.log(m.notice)
    if (m.auth) l.auth = m.auth
    if (m.phase) l.state = m
    if (m.closed) l.closed = true
  }
  l.act = (op, params = {}) => l.send(JSON.stringify({ op, ...params }))
  return l
}
const sleep = (n) => new Promise((r) => setTimeout(r, n))
async function until(fn, n = 16000) {
  let t = Date.now()
  while (!fn()) {
    if (Date.now() - t > n) throw Error(String(fn))
    await sleep(30)
  }
}
async function test() {
  let h = init()
  h.act('create', { n: 8, rotate: true })
  await until(() => h.state?.teacher)
  const code = h.state.code
  assert.match(code, /^\d{6}$/)
  console.log('Host connected')
  let list = Array.from({ length: 32 }, () => init())
  for (let [i, p] of list.entries())
    p.act('join', { code, name: '테스트' + i, a: Math.floor(i / 4), b: i % 4 })
  await until(() => list.every((p) => p.state?.phase === 'lobby'), 22000)
  assert.equal(h.links.size, 32)
  assert.equal(h.state.seats.length, 8)
  assert.equal(
    list.every((p) => p.state.teacher === false),
    true,
  )
  console.log('All players joined', list.length)
  for (let p of list) p.act('ready')
  await until(
    () => h.state.seats.flat().filter((s) => s[2]).length === list.length,
  )
  h.act('start')
  await until(() => list.every((p) => p.state?.phase === 'work'))
  const [p1, p2, p3, p4] = list
  let seq = 0
  const work = require('./walk.cjs')
  p1.act('go', { id: 'P', seq: 1 })
  p1.act('use', { id: 'P', seq: ++seq })
  await sleep(450)
  assert.deepEqual([p1.state.g.ps[0].x, p1.state.g.ps[0].y], [3.5, 6.5])
  assert.deepEqual(p1.state.g.ps[0].h, [])
  await Promise.all([
    work(p1, 'P', ++seq),
    work(p3, 'GEN', ++seq),
    work(p4, 'BOX_S', ++seq),
  ])
  await until(() => p1.state.g.ps[0].h.length === 1)
  await work(p1, 'G', ++seq)
  {
    await until(() => p4.state.g.ps[3].h.length === 1)
    await work(p4, 'PACK_A', ++seq)
  }
  await until(() => p1.state.g.ps[0].h.length === 2)
  await work(p1, 'IN_A', ++seq)
  {
    await until(() => p3.state.g.ps[2].h.length === 1)
    await work(p3, 'POWER_A', ++seq)
  }
  await until(
    () => p2.state.g.lines[0].power && !p2.state.g.lines[0].need.length,
  )
  await work(p2, 'PRESS_A', ++seq)
  await until(() => p2.state.g.lines[0].progress >= 36)
  p2.act('use', { id: 'PRESS_A', uid: 'A1', seq: ++seq })
  await until(() => p2.state.g.hits === 1)
  {
    await until(() => p4.state.g.lines[0].stage === 4)
    await work(p4, 'PACK_A', ++seq)
    await until(() => p4.state.g.ps[3].h[0] === 'A')
    await work(p4, 'TRUCK', ++seq)
  }
  await until(() => h.state.g.ships === 1)
  console.log(
    'class size',
    h.links.size,
    'seat count',
    h.state.seats.flat().filter((s) => s[1]).length,
  )
  h.act('pause')
  await until(() => list.every((p) => p.state.paused))
  for (let p of list) assert.equal(p.state.left, h.state.left)
  console.log('shipped', p1.state.g.points, 'paused', h.state.left)
  assert.equal(p1.state.g.points, h.state.g.points)
  assert.equal(list[4].state.g.points, 0)
  assert.ok(h.state.g.points > 0)
  // No free seats. Swap the first and last students without moving either
  // team's score, held items or role, then restore on the new team.
  const [src, dst] = [h.state.seats[0][0], h.state.seats[7][3]]
  const change = {
    from: 0,
    index: 0,
    a: 7,
    b: 3,
    name: src[0],
    number: src[5],
    toName: dst[0],
    toNumber: dst[5],
  }
  const before = h.state.list.map((v) => v.score)
  h.act('seat', change)
  await until(() => p1.state.a === 7 && list[31].state.a === 0)
  assert.equal(p1.state.b, 3)
  assert.equal(list[31].state.b, 0)
  assert.equal(p1.state.g.points, before[7])
  assert.equal(list[31].state.g.points, before[0])
  assert.equal(h.state.network.online, 32)
  assert.deepEqual(
    h.state.list.map((v) => v.score),
    before,
  )
  let key = p1.auth
  p1.stop()
  let re = init()
  list[0] = re
  re.act('restore', { code, key })
  await until(() => re.state?.paused)
  assert.deepEqual([re.state.a, re.state.b], [7, 3])
  console.log('PASS · full classroom swap, scores preserved, new seat restored')
  {
    h.act('view', { a: 1 })
    await until(() => h.state.a === 1)
  }
  const kick = { a: 7, b: 3, name: src[0], number: src[5] }
  const run = (op, data) =>
    h.game.run(h.host, { serial: ++h.serial, ops: [{ op, ...data }] })
  // A delayed kick for the previous occupant cannot target the new one.
  run('kick', { ...kick, name: dst[0], number: dst[5] })
  assert.ok(h.host.messages.pop().error)
  assert.equal(h.game.clients.size, 33)
  h.act('kick', kick)
  await until(() => re.closed && h.state.network.online === 31)
  assert.ok(h.host.r.teams[7].g.ps[3].bot)
  assert.equal(h.game.connect({ op: 'restore', code, key }).r, undefined)
  const denied = h.game.connect({ op: 'join', code, name: src[0] })
  assert.ok(denied.messages.at(-1).kicked)
  assert.equal(denied.r, undefined)
  assert.equal(h.state.blocked[0], src[0])
  assert.equal(p2.state.blocked, undefined)
  assert.equal(h.game.clients.size, 32)
  console.log(
    'PASS · stale kick refused, revoked key, helper takeover, 31 still connected',
  )
  h.act('end')
  await until(() => list.slice(1).every((p) => p.state.phase === 'result'))
  assert.equal(h.state.all.length, 8)
  console.log('result', h.state.all.length)
  h.act('close')
  await until(() => list.every((p) => p.closed))
  console.log('passed')
}
test().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    process.exit(1)
  },
)

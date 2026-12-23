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
  assert.match(code, /^\d{4}$/)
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
  let go = (p, id) =>
    p.act('go', { id, seq: ++seq, uid: id.endsWith('_A') ? 'A1' : undefined })
  go(p1, 'P')
  go(p3, 'GEN')
  go(p4, 'BOX_S')
  await until(() => p1.state.g.ps[0].h.length === 1)
  go(p1, 'G')
  {
    await until(() => p4.state.g.ps[3].h.length === 1)
    go(p4, 'PACK_A')
  }
  await until(() => p1.state.g.ps[0].h.length === 2)
  go(p1, 'IN_A')
  {
    await until(() => p3.state.g.ps[2].h.length === 1)
    go(p3, 'POWER_A')
  }
  await until(
    () => p2.state.g.lines[0].power && !p2.state.g.lines[0].need.length,
  )
  go(p2, 'PRESS_A')
  await until(() => p2.state.g.lines[0].progress >= 36)
  p2.act('use', { id: 'PRESS_A', uid: 'A1', seq: ++seq })
  await until(() => p2.state.g.hits === 1)
  {
    await until(() => p4.state.g.lines[0].stage === 4)
    go(p4, 'PACK_A')
    await until(() => p4.state.g.ps[3].h[0] === 'A')
    go(p4, 'TRUCK')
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
  let key = p1.auth
  p1.stop()
  let re = init()
  list[0] = re
  re.act('restore', { code, key })
  await until(() => re.state?.paused)
  console.log('student restored')
  {
    h.act('view', { a: 1 })
    await until(() => h.state.a === 1)
  }
  h.act('end')
  await until(() => list.every((p) => p.state.phase === 'result'))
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

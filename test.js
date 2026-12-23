const assert = require('node:assert/strict')
const E = require('./engine'),
  S = require('./server'),
  map = require('./map.json')
const game = () => E.create(1, [], 0)
function step(g, n) {
  for (let i = 0; i < n; i++) E.step(g)
}
function act(g, i, id) {
  let p = g.ps[i]
  p.queue.push({ id, uid: E.line(g, id)?.uid })
  E.step(g)
}
for (let p of game().ps)
  for (let id in E.devices) assert.ok(E.path(p, id).length, id)
let g = game(),
  l = g.lines[0],
  p = g.ps[0]
p.x = 4.5
p.y = 4.5
p.h = ['G', 'C']
act(g, 0, 'IN_A')
assert.deepEqual(p.h, ['C'])
assert.deepEqual(l.need, ['P'])
p.h = ['P', 'P']
act(g, 0, 'IN_A')
assert.deepEqual(p.h, ['P'])
function press(g, i = 1) {
  let p = g.ps[i]
  p.x = 8.5
  p.y = 5.5
  Object.assign(g.lines[0], { need: [], power: true })
  act(g, i, 'PRESS_A')
}
for (let i of [0, 1])
  for (let n of [27, 28, 31, 32, 48, 49, 52, 53]) {
    g = game()
    press(g, i)
    step(g, n - 1)
    act(g, i, 'PRESS_A')
    assert.equal(g.lines[0].hit, Math.abs(n - 40) <= (i ? 12 : 8))
  }
g = game()
step(g, 139)
press(g)
step(g, 39)
act(g, 1, 'PRESS_A')
step(g, 80)
assert.equal(g.lines[0].stage, 4)
p = g.ps[3]
p.x = 16.5
p.y = 5.5
g.lines[0].box = true
act(g, 3, 'PACK_A')
step(g, 24)
assert.deepEqual(p.h, ['A'])
p.x = 21.5
p.y = 6.5
step(g, 339 - g.t)
act(g, 3, 'TRUCK')
assert.equal(g.points, 128)
act(g, 3, 'TRUCK')
assert.equal(g.ships, 1)
g = game()
step(g, 120)
g.heat = 80
for (let l of g.lines) {
  l.stage = 2
  l.progress = 79
}
E.step(g)
assert.equal(g.heat, 100)
assert.ok(g.lock)
g.ps[2].x = 13.5
g.ps[2].y = 7.5
act(g, 2, 'COOL')
step(g, 32)
assert.ok(!g.lock && g.heat <= 60)
g = game()
step(g, 2790)
press(g)
step(g, 9)
assert.ok(g.events.power)
step(g, 100)
assert.equal(g.lines[0].progress, 9)
g = game()
step(g, 999)
l = g.lines[0]
l.stage = 6
l.owner = 3
p = g.ps[3]
p.h = ['A']
p.x = 21.5
p.y = 6.5
act(g, 3, 'TRUCK')
assert.equal(g.points, 100)
assert.equal(g.lost, 0)
let r = { mode: 'full', teams: [S.team()], round: 0, rotate: true }
r.teams[0].seats[0].key = 'test'
S.clients.set('test', {})
S.start(r)
for (let i = 0; i < 599 * 20 - 1; i++) S.advance(r)
assert.equal(r.phase, 'work')
S.advance(r)
assert.equal(r.phase, 'result')
assert.deepEqual(r.teams[0].up, [3, 1])
assert.equal(r.teams[0].history.length, 3)
for (let shift of [1, 2, 3]) {
  g = E.create(shift, [], 0)
  g.ps.forEach((p) => (p.bot = true))
  step(g, 3600)
  assert.ok(g.ships > 0)
}
console.log(
  'PASS · 이동 경로, 투입, 정밀 경계, 128점, 중복, 열, 정전, 마감, 599초, 투표, 도우미',
)
r.mode = 'quick'
S.start(r)
for (let i = 0; i < 183 * 20; i++) S.advance(r)
assert.equal(r.phase, 'result')
assert.equal(r.teams[0].up.length, 0)
g = E.create(1, [], 0, true)
for (let p of g.ps) p.bot = true
step(g, 599)
assert.equal(g.lines[1].stage, 0)
step(g, 1)
assert.ok(g.lines[1].stage)
step(g, 600)
assert.ok(g.events.jamA)
step(g, 300)
assert.ok(g.heat >= 85)
console.log('PASS · 단판 183초, 연습 시각표')

// The learner may stop to read at any point, even after the usual shift ends.
g = E.create(1, [], 0, true, true)
step(g, 2500)
assert.equal(g.lesson.step, 0)
assert.deepEqual(g.events, {})
assert.equal(g.lines[1].stage, 0)
const route = [
  'P',
  'G',
  'IN_A',
  'GEN',
  'POWER_A',
  'PRESS_A',
  'PRESS_A',
  'BOX_S',
  'PACK_A',
  'PACK_A',
  'TRUCK',
]
for (const [index, id] of route.entries()) {
  const role = [0, 0, 0, 2, 2, 1, 1, 3, 3, 3, 3][index]
  assert.deepEqual(g.lesson, { step: index, role, id })
  p = g.ps[role]
  if (index === 6) {
    step(g, 500)
    assert.equal(g.lines[0].progress, 40)
    act(g, role, id)
  } else {
    if (index === 9) step(g, 100)
    if (index === 10) step(g, 200)
    E.go(g, p, id, E.line(g, id)?.uid)
    for (let tick = 0; tick < 220 && g.lesson.step === index; tick++) {
      if (p.job) E.go(g, p, id, E.line(g, id)?.uid)
      E.step(g)
    }
  }
  assert.equal(g.lesson.step, index + 1, id)
}
assert.equal(g.ships, 1)
assert.equal(g.hits, 1)
assert.equal(g.points, 0)
assert.equal(g.lost, 0)
assert.equal(E.create(1, [], 0, false, true).lesson, undefined)
g = game()
for (const [event, device] of [
  ['power', 'FUSE'],
  ['jamA', 'FIX_A'],
]) {
  g.events[event] = 100
  assert.equal(E.hint(g, g.lines[0]), device)
  delete g.events[event]
}
console.log(
  'PASS · 첫 출고 11단계, 정밀 대기, 자동 회수 방지, 재입력, 도움 요청',
)

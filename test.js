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
step(g, 700)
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
// Leave a live order in the press across the second shift's outage.
g = E.create(2, [], 0)
g.t = 1990
g.lines[0].end = g.t + g.lines[0].limit
g.lines[0].m = g.lines[0].toy.mold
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
    if (index === 0) {
      p.auto = { id, route: E.path(p, id) }
      step(g, 30)
      assert.equal(p.auto, null)
      assert.deepEqual([p.x, p.y], [3.5, 6.5])
    }
    // Direction inputs alone must never trigger the machine.
    for (const [x, y] of E.path(p, id)) {
      for (let n = 0; n < 12 && !E.reach(p, id); n++) {
        p.dx = Math.abs(x - p.x) > 0.101 ? Math.sign(x - p.x) : 0
        p.dy = Math.abs(y - p.y) > 0.101 ? Math.sign(y - p.y) : 0
        if (!p.dx && !p.dy) break
        E.step(g)
      }
    }
    p.dx = p.dy = 0
    assert.ok(E.reach(p, id), id)
    assert.equal(g.lesson.step, index)
    act(g, role, id)
    for (let n = 0; n < 80 && p.job; n++) E.step(g)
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

// Timed progression is the same for every team, independent of throughput.
g = game()
assert.equal(g.level, 1)
assert.equal(g.lines[0].toy.id, 'D')
assert.equal(E.valid(g, g.ps[0], 'C'), false)
assert.equal(E.valid(g, g.ps[3], 'BOX_H'), false)
step(g, 699)
assert.equal(g.lines[1].stage, 0)
const first = g.lines[0].uid
step(g, 1)
assert.equal(g.level, 2)
assert.equal(g.lines[0].uid, first)
assert.equal(g.lines[1].toy.id, 'R')
assert.equal(E.valid(g, g.ps[0], 'C'), true)
assert.equal(E.valid(g, g.ps[3], 'BOX_H'), true)
g = E.create(1, [], 0, false, false, true)
for (const [tick, level] of [
  [499, 1],
  [500, 2],
  [1299, 2],
  [1300, 3],
  [2299, 3],
  [2300, 4],
]) {
  step(g, tick - g.t)
  assert.equal(g.level, level)
}
assert.equal(E.create(2, [], 0).lines[0].toy.id, 'V')
assert.equal(E.create(3, [], 0).lines[0].toy.id, 'K')
console.log('PASS · 한 줄 시작, B라인 개방, 진행 중인 주문 보존, 단판 네 단계')

// The power inlet is reachable from this diagonal tile in the path planner.
assert.equal(E.reach({ x: 11.5, y: 5.499999999999998 }, 'POWER_A'), true)
g = E.create(3, [], 0)
l = g.lines[0]
const tech = g.ps[2]
tech.x = 10.5
tech.y = 5.5
for (const n of [1, 2]) {
  tech.h = ['PACK']
  act(g, 2, 'POWER_A')
  assert.equal(l.power, n === 2)
  assert.equal(l.secondPack, false)
  assert.equal(tech.h.length, 0)
}
function productAtDock(g, n) {
  const l = g.lines[n]
  const p = g.ps[3]
  Object.assign(l, { stage: 6, owner: 3 })
  Object.assign(p, { x: 21.5, y: 6.5, h: [l.id] })
  return p
}
p = productAtDock(g, 0)
act(g, 3, 'TRUCK')
assert.equal(g.ships, 0)
assert.equal(E.hint(g, l), 'SCAN')
assert.equal(E.goal(g, p), 'SCAN')
p.x = 20.5
p.y = 8.5
act(g, 3, 'SCAN')
step(g, 23)
assert.equal(l.scan, true)
step(g, 1)
assert.equal(l.scan, false)
assert.equal(E.goal(g, p), 'TRUCK')
p.x = 21.5
p.y = 6.5
act(g, 3, 'TRUCK')
assert.equal(g.ships, 1)
assert.equal(g.duo.end, g.t + 240)
// An expired order must not complete a subsequent inspection.
g = E.create(2, [], 0)
p = productAtDock(g, 0)
p.x = 20.5
p.y = 8.5
g.lines[0].end = 10
act(g, 3, 'SCAN')
step(g, 30)
assert.equal(p.job, null)
assert.deepEqual(p.h, [])
assert.equal(g.ships, 0)
assert.equal(g.lost, 1)
function pairedDelivery(gap, second) {
  const g = E.create(3, [], 0)
  step(g, 70)
  for (const n of [0, second]) {
    productAtDock(g, n)
    const l = g.lines[n]
    l.scan = false
    l.end = g.t + l.limit
    act(g, 3, 'TRUCK')
    if (g.ships === 1) step(g, gap - 1)
  }
  return g
}
const onTime = pairedDelivery(240, 1)
const late = pairedDelivery(241, 1)
assert.equal(onTime.pairs, 1)
assert.equal(late.pairs, 0)
assert.equal(onTime.points - late.points, 60)
assert.equal(pairedDelivery(120, 0).pairs, 0)
console.log(
  'PASS · 로켓 이중 충전, 검수 누락 차단, 검수 중 만료, 두 라인 12초 보너스',
)

// Each cart stops for exactly the prescribed parts, even with the speed upgrade.
const assembly = require('./rules.json')
const fits = { D: '', R: 'C', F: 'F', V: 'WM', T: 'MW', K: 'CFM', S: 'MFC' }
assert.deepEqual(
  Object.fromEntries(assembly.recipes.map((r) => [r.id, r.fit])),
  fits,
)
for (const toy of assembly.recipes) {
  for (const upgrades of [[], [4]]) {
    g = E.create(3, upgrades, 0)
    l = g.lines[0]
    p = g.ps[1]
    Object.assign(l, { toy, stage: 3, progress: 0 })
    for (const [n, part] of Array.from(toy.fit).entries()) {
      const id = 'FIT' + part + '_A'
      const stop = Math.ceil((l.travel * (n + 1)) / (toy.fit.length + 1))
      step(g, stop - l.progress)
      assert.equal(l.part, part)
      assert.equal(l.fitted, n)
      p.x = E.devices[id][0]
      p.y = 5.5
      assert.equal(
        E.valid(g, p, 'FIT' + (part === 'C' ? 'M' : 'C') + '_A'),
        false,
      )
      p.h = ['G']
      act(g, 1, id)
      p.h = []
      for (const event of ['power', 'jamA']) {
        g.events[event] = g.t + 10
        act(g, 1, id)
        delete g.events[event]
      }
      assert.equal(l.fitted, n)
      assert.equal(l.progress, stop)
      assert.ok(E.valid(g, p, id))
      // A double tap or simultaneous helper must not skip a station.
      p.queue.push({ id, uid: l.uid })
      act(g, 1, id)
      assert.equal(l.fitted, n + 1)
      assert.equal(l.part, null)
    }
    step(g, l.travel - l.progress)
    assert.equal(l.stage, 4)
    assert.equal(l.fitted, toy.fit.length)
  }
}
g = E.create(2, [], 0)
p = g.ps[1]
Object.assign(p, { x: 9.5, y: 5.5, fx: 1, fy: 0 })
assert.equal(E.target(g, p), 'PRESS_A')
p = g.ps[0]
l = g.lines[0]
Object.assign(p, { x: 5.5, y: 5.5, h: ['P', 'G'] })
act(g, 0, 'IN_A')
p.h = ['G']
act(g, 0, 'IN_A')
Object.assign(l, { power: true, m: 3 })
assert.equal(l.cargo, 'PGG')
const initial = l.feed
g.events.jamA = 100
step(g, 4)
assert.equal(l.feed, initial)
delete g.events.jamA
step(g, initial - 1)
assert.equal(E.valid(g, g.ps[1], 'PRESS_A'), false)
step(g, 1)
assert.equal(l.cargo, '')
assert.equal(E.valid(g, g.ps[1], 'PRESS_A'), true)
console.log('PASS · 7종 조립 순서, 중복·정전·고장 차단, 원료 레일과 금형 선택')

const delivered = new Set()
for (const shift of [1, 2, 3]) {
  g = E.create(shift, [], 0)
  g.ps.forEach((p) => (p.bot = true))
  for (let n = 0; n < 3600; n++) {
    const cargo = g.lines.filter((l) => l.stage === 6).map((l) => [l, l.toy.id])
    const ships = g.ships
    E.step(g)
    if (g.ships > ships)
      for (const [l, id] of cargo) if (!l.stage) delivered.add(id)
  }
}
assert.deepEqual(delivered, new Set(Object.keys(fits)))
console.log('PASS · 세 근무에서 일곱 완구 모두 조립·출고')

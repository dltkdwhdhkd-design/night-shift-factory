const assert = require('node:assert/strict')
const E = require('../engine')
const S = require('../server')
const fs = require('node:fs')
const R = require('../rules.json')
const race = () => E.create(1, [], 0, false, false, false, true)
function run(n, fn) {
  for (let i = 0; i < n; i++) fn()
}
function room(count) {
  const r = {
    mode: 'race',
    round: 0,
    teams: Array.from({ length: count + 1 }, S.team),
  }
  r.teams.slice(0, count).forEach((t, i) => {
    t.seats[0].key = 'r' + i
    S.clients.set(t.seats[0].key, {})
  })
  S.start(r)
  assert.equal(r.phase, 'count')
  run(60, () => S.advance(r))
  assert.equal(r.left, 12000)
  return r
}
// Simulate a carried, inspected product at the loading dock. No direct
// writes to completion counters, time penalties, podiums or ranks.
function truck(g, n) {
  const l = g.lines[n],
    p = g.ps[n]
  assert.ok(l.stage)
  Object.assign(l, { owner: n, stage: 6, scan: false })
  Object.assign(p, { x: 21.5, y: 6.5, h: [l.id] })
  p.queue.push({ id: 'TRUCK' })
}
function send(g, n) {
  truck(g, n)
  E.step(g)
}
const g = race()
assert.equal(g.lines[0].toy.id, 'D')
assert.equal(g.lines[1].stage, 0)
run(1000, () => E.step(g))
assert.equal(g.lost, 1)
assert.equal(g.level, 1)
run(40, () => E.step(g))
assert.equal(g.lines[0].toy.id, 'D')
for (let i = 0; i < 3; i++) {
  send(g, 0)
  if (i < 2) run(40, () => E.step(g))
}
assert.equal(g.level, 2)
assert.deepEqual(g.race.laps, [g.t + 100])
assert.deepEqual(g.race.faults, [1, 0])
assert.deepEqual(
  g.lines.map((l) => l.toy.id),
  ['R', 'F'],
)
assert.equal(g.events.jamA, undefined)
run(499, () => E.step(g))
assert.equal(g.events.jamA, undefined)
E.step(g)
assert.ok(g.events.jamA)
send(g, 0)
run(40, () => E.step(g))
send(g, 0)
run(55, () => E.step(g))
assert.equal(g.lines[0].stage, 0, 'surplus orders must not be opened')
assert.deepEqual(g.race.counts, [2, 0])
send(g, 1)
run(40, () => E.step(g))
send(g, 1)
assert.equal(g.level, 3)
assert.deepEqual(g.events, {})
assert.deepEqual(
  g.lines.map((l) => l.toy.id),
  ['V', 'T'],
)
for (let i = 0; i < 3; i++) {
  truck(g, 0)
  truck(g, 1)
  E.step(g)
  if (i < 2) run(40, () => E.step(g))
}
assert.equal(g.level, 4)
assert.deepEqual(
  g.lines.map((l) => l.toy.id),
  ['K', 'S'],
)
for (let i = 0; i < 2; i++) {
  truck(g, 0)
  truck(g, 1)
  E.step(g)
  run(40, () => E.step(g))
}
g.t = 11999
truck(g, 0)
truck(g, 1)
E.step(g)
assert.ok(g.race.finished)
assert.equal(g.ships, 19)
assert.equal(
  g.race.laps.reduce((a, b) => a + b),
  12100,
)
const saved = JSON.stringify(g)
run(20, () => E.step(g))
assert.equal(JSON.stringify(g), saved)
console.log(
  'PASS · quota, repeat, +5s once, stage incidents, two deliveries on final tick',
)

// Run a real race with one team delayed. Room time must continue past
// the regular three-minute boundary, and the first finish must freeze.
const r = room(3)
const [a, b, c] = r.teams.map((t) => t.g)
for (const team of [a, b, c]) team.ps.forEach((p) => (p.bot = true))
r.paused = true
run(400, () => S.advance(r))
assert.equal(a.t, 0)
r.paused = false
r.resume = 60
run(60, () => S.advance(r))
assert.equal(a.t, 0)
c.ps.forEach((p) => (p.bot = false))
run(900, () => S.advance(r))
assert.equal(a.level, 2)
assert.equal(c.level, 1)
const mid = S.summary(r)
assert.deepEqual(
  mid.map((v) => v.rank),
  [1, 1, 3, undefined],
)
assert.ok(mid[2].gap > 0)
c.ps.forEach((p) => (p.bot = true))
while (r.phase === 'work' && !a.race.finished) S.advance(r)
assert.ok(a.race.finished)
assert.ok(a.t > 3600)
assert.equal(r.phase, 'work')
const finish = a.t
while (r.phase === 'work') S.advance(r)
assert.equal(r.phase, 'result')
assert.equal(a.t, finish)
assert.ok(c.race.finished)
assert.deepEqual(
  S.summary(r).map((v) => v.rank),
  [1, 1, 3, undefined],
)
for (const v of S.summary(r).filter((v) => v.active)) {
  assert.equal(v.ships, 19)
  assert.equal(
    v.score,
    v.laps.reduce((sum, t) => sum + t, 0),
  )
  assert.equal(r.teams[v.i].history.length, 1)
}
console.log(
  'PASS · independent team clocks, pause, freeze, ties, real 19-toy finishes',
)
const d = room(3)
for (const t of d.teams.slice(1, 3)) t.g.ps.forEach((p) => (p.bot = false))
d.teams[0].g.ps.forEach((p) => (p.bot = true))
truck(d.teams[1].g, 0)
run(11999, () => S.advance(d))
assert.equal(d.phase, 'work')
assert.equal(d.left, 1)
S.advance(d)
assert.equal(d.phase, 'result')
assert.deepEqual(
  S.summary(d).map((v) => v.rank),
  [1, 2, 3, undefined],
)
assert.deepEqual(
  S.summary(d).map((v) => v.ships),
  [19, 1, 0, 0],
)
assert.equal(d.teams[2].g.level, 1)
console.log('PASS · 10-minute cutoff and incomplete teams ordered by progress')

// Run the same compact wire format as the deployed relay.
const { compact, expand } = new Function(
  fs.readFileSync(__dirname + '/../pages/relay.js', 'utf8') +
    ';return {compact,expand}',
)()
const packet = {
  phase: 'work',
  mode: 'race',
  race: [[0, 1, 9, 1, 1023, 0, [253, 652]]],
  g: { level: 3, race: [1, 1], lines: [{}, {}], ps: [{}, {}, {}, {}] },
}
assert.deepEqual(expand(compact(packet)), packet)
assert.equal(
  R.race.stages.reduce((n, x) => n + x.count * (x.B ? 2 : 1), 0),
  19,
)
console.log('PASS · relay roundtrip for the whole race board')

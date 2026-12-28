// Deterministic checks for the Pages transport and the purely visual player.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const E = require('../engine.js')
const source = (name) =>
  fs.readFileSync(__dirname + '/../pages/' + name + '.js', 'utf8')
let now = 1000
const Motion = new Function(
  'E',
  'performance',
  source('motion') + '; return LocalMotion',
)(E, { now: () => now })
const { compact, expand } = new Function(
  source('relay') + '; return {compact,expand}',
)()
const data = () => ({
  phase: 'work',
  left: 3600,
  up: [],
  b: 0,
  g: E.create(1, [], 0),
  nav: [0, 0, 0, null],
})
const clean = (m) => JSON.parse(JSON.stringify(m))
function wire(m) {
  return clean(compact(m))
}
const s = data()
// Use the wire player fields, not the internal simulation queues.
for (const p of s.g.ps)
  for (const k of ['i', 'dx', 'dy', 'fx', 'fy', 'idle', 'stats', 'ai', 'queue'])
    delete p[k]
const original = clean(s)
const first = wire(s)
assert.deepEqual(expand(first), original)
s.g.t++
s.g.lines[1].stage = 1
s.g.ps[2].h.push('P')
wire(s) // discard the update
s.g.t++
s.g.ps[2].x += 0.2
assert.deepEqual(expand(wire(s)), clean(s))
s.g.ps[2].h = []
s.g.lines[1].stage = 0
s.g.lines[0].hit = null
s.g.ps[2].job = { id: 'GEN', left: 12, total: 30 }
assert.deepEqual(expand(wire(s)), clean(s))
assert.deepEqual(expand(first), original)
assert.equal(wire({ ...s, paused: true }).paused, true)
const motion = new Motion()
const state = data()
const untouched = clean(state)
motion.update(state)
const rejected = { op: 'go', id: 'TRUCK' }
motion.input(rejected)
assert.equal(rejected.trace, undefined)
const p = state.g.ps[0]
now += 50
assert.equal(motion.sample(now).x, p.x)
const m = { op: 'move', x: 1, y: 0 }
motion.input(m)
assert.ok(m.trace)
now += 50
assert.ok(motion.sample(now).x > p.x)
motion.update(state)
assert.ok(motion.sample(now).x > p.x)
now += 200
const other = { op: 'move', x: -1, y: 0 }
motion.input(other)
const pos = motion.sample(now)
motion.update({ ...state, nav: [m.trace, 0, 0, []] })
now += 50
assert.ok(motion.sample(now).x < pos.x)
motion.update({ ...state, nav: [other.trace, -1, 0, null] })
assert.deepEqual(clean(state), untouched)
assert.deepEqual(motion.sample(now + 1100), motion.sample(now + 2000))
motion.update({ ...state, paused: true })
assert.equal(motion.sample(now), undefined)
motion.update(state)
motion.input({ op: 'move', x: 1, y: 0 })
motion.update({ phase: 'result' })
assert.equal(motion.sample(now), undefined)
assert.deepEqual(clean(state), untouched)
console.log(
  'PASS · local motion, late directions, stopped updates, pause and loss recovery',
)

const Team = new Function(
  'E',
  'performance',
  source('motion') + '; return TeamMotion',
)(E, { now: () => now })
const remote = new Team()
const team = data()
team.a = 0
team.tracks = [null, [1, 0], [181, 182, 183, 184], [-1, 0]]
team.g.ps[2].bot = true
team.g.ps[2].auto = 'TRUCK'
const orig = clean(team)
remote.update(team)
assert.equal(remote.sample(0, now), undefined)
for (const [index, dir] of [
  [1, 1],
  [2, 1],
  [3, -1],
]) {
  const x = remote.sample(index, now).x
  assert.ok((remote.sample(index, now + 270).x - x) * dir > 0.7)
}
assert.deepEqual(clean(team), orig)
for (const p of team.g.ps)
  for (const k of ['i', 'dx', 'dy', 'fx', 'fy', 'idle', 'stats', 'ai', 'queue'])
    delete p[k]
assert.deepEqual(expand(wire(team)), clean(team))
team.tracks[1] = [-1, 0]
assert.deepEqual(expand(wire(team)), clean(team))
now += 260
remote.update(team)
assert.ok(remote.sample(1, now + 350).x < remote.sample(1, now).x)
team.g.ps[2].job = { id: 'GEN', left: 20, total: 30 }
delete team.g.ps[2].auto
team.tracks[2] = []
remote.update(team)
assert.equal(remote.sample(2, now + 400).x, team.g.ps[2].x)
remote.update({ ...team, a: 1, tracks: [null, [], [], []] })
assert.equal(remote.sample(1, now).x, team.g.ps[1].x)
remote.update({ ...team, paused: true })
assert.equal(remote.sample(3, now), undefined)
assert.ok(E.path({ x: 5.92, y: 6.5 }, 'TRUCK')[0][0] > 5.92)
console.log(
  'PASS · three independent teammate routes, turns, work, spectating, pause',
)
// Even on a constant frame rate, packet jitter must not make a straight
// walk speed up and slow down. Deliver one snapshot every four game ticks,
// with 0-140ms of extra delay, then observe the same walk at 60 Hz.
function jitterWalk(auto) {
  const team = data()
  team.a = 0
  team.viaRelay = true
  const actor = team.g.ps[1]
  actor.bot = auto
  const speed = auto ? 3.4 : 4
  actor.y = 8.5
  if (auto) actor.auto = 'TRUCK'
  const relay = new Team()
  const arrivals = [
    50, 120, 0, 110, 60, 140, 5, 100, 0, 130, 50, 10, 110, 0, 95, 50, 130, 10,
  ]
  let next = 0,
    before
  const errors = []
  for (let frame = 0; frame < 210; frame++) {
    now = frame * (1000 / 60)
    if (next < arrivals.length && now >= next * 200 + arrivals[next]) {
      team.g.t = next * 4
      actor.x = 3.5 + (team.g.t * speed) / 20
      const cell = Math.floor(actor.x - 0.5) + 1 + 24 * 8
      team.tracks = [
        null,
        auto
          ? [cell, cell + 1, cell + 2, cell + 3, cell + 4, cell + 5]
          : [1, 0],
        [],
        [],
      ]
      relay.update(team)
      next++
    }
    const point = relay.sample(1, now)
    if (before) errors.push(Math.abs((point.x - before.x) * 60 - speed) / speed)
    before = point
  }
  const variation = errors.reduce((s, e) => s + e, 0) / errors.length
  assert.ok(variation < 0.06, 'visible speed varied during a constant walk')
  assert.ok(Math.max(...errors) < 0.25)
  // No unlimited movement on a broken connection.
  for (const dt of [1000, 3000])
    assert.deepEqual(relay.sample(1, now + dt), relay.sample(1, now + 900))
  console.log(
    'Jitter ·',
    auto ? 'route' : 'keyboard',
    'mean speed error',
    (variation * 100).toFixed(2) + '%',
    'max',
    (Math.max(...errors) * 100).toFixed(2) + '%',
  )
}
jitterWalk(true)
jitterWalk(false)

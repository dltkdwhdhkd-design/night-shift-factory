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
const m = { op: 'go', id: 'TRUCK' }
motion.input(m)
assert.ok(m.trace)
const p = state.g.ps[0]
now += 50
const step = motion.sample(now)
assert.equal(step.pending, m.id)
assert.ok(Math.hypot(step.x - p.x, step.y - p.y) > 0)
motion.update(state) // late frame for the previous direction
assert.equal(motion.sample(now).pending, m.id)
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
motion.input({ op: 'go', id: 'G' })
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

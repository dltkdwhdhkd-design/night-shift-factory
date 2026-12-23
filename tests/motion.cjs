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
const sender = {},
  receiver = {}
function wire(m, n, at) {
  return clean(compact(sender, m, n, at))
}
const s = data()
const original = clean(s)
const first = wire(s, 1, 0)
assert.deepEqual(expand(receiver, first, 1), original)
s.g.t++
s.g.lines[1].stage = 1
s.g.ps[2].h.push('P')
wire(s, 2, 200) // lost packet
s.g.t++
s.g.ps[2].x += 0.2
const changed = wire(s, 3, 400)
assert.equal(changed.ref, 1)
assert.deepEqual(expand(receiver, changed, 3), clean(s))
assert.equal(expand({}, changed, 3), undefined)
s.g.ps[2].h = []
s.g.lines[1].stage = 0
assert.deepEqual(expand(receiver, wire(s, 4, 600), 4), clean(s))
const refresh = wire(s, 5, 1100)
assert.ok(refresh.frame)
assert.deepEqual(expand({}, refresh, 5), clean(s))
assert.deepEqual(expand(receiver, first, 1), original)
assert.equal(wire({ ...s, paused: true }, 6, 1200).paused, true)
assert.ok(wire(s, 7, 1400).frame)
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

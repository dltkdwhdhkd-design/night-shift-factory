// Exercise the public input protocol with held directions and a separate
// work command. There is no navigation command or state injection.
const E = require('../../engine')
const assert = require('node:assert/strict')
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function walk(p, axis, sign, end) {
  const start = Date.now()
  const pos = () => p.state.g.ps[p.state.b]
  const fields = { x: 0, y: 0, [axis]: sign }
  while (sign * (pos()[axis] - end) < 0) {
    assert.ok(
      Date.now() - start < 4000,
      JSON.stringify([axis, sign, end, pos()]),
    )
    p.act('move', fields)
    await delay(105)
  }
  p.act('move', { x: 0, y: 0 })
  await delay(220)
}
async function work(p, id, seq) {
  const route = {
    P: [
      ['x', -1, 2.85],
      ['y', -1, 4.1],
    ],
    G: [['y', 1, 6]],
    IN_A: [
      ['x', 1, 5.15],
      ['y', -1, 5.72],
    ],
    POWER_A: [
      ['x', -1, 10.75],
      ['y', -1, 5.72],
    ],
    PRESS_A: [['y', -1, 5.72]],
    PACK_A: [
      ['x', -1, 16.9],
      ['y', -1, 5.72],
    ],
    TRUCK: [['x', 1, 21.95]],
  }
  for (const a of route[id] || []) await walk(p, ...a)
  const worker = p.state.g.ps[p.state.b]
  assert.ok(E.reach(worker, id), JSON.stringify([worker, id]))
  assert.ok(!worker.auto)
  p.act('use', { id, seq, uid: id.endsWith('_A') ? 'A1' : undefined })
}
module.exports = work

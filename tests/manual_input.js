// Simulated students steer through directions and separately operate a
// nearby machine. This file is only loaded in local test browser contexts.
let lastAction = '',
  lastTime = -Infinity,
  moving = false,
  previousDir = ''
window.testInput = (time, fast = false) => {
  if (!active() || !state.g) return
  const g = state.g,
    worker = g.ps[state.b],
    id = task(g, worker).id
  if (worker.auto) throw Error('Unexpected automatic player route')
  const steer = (x, y) => {
    const dir = x + '/' + y
    if (moving || x || y) {
      if (!fast || previousDir !== dir || g.t % 4 === 0) send('move', { x, y })
      previousDir = dir
    }
    moving = !!(x || y)
  }
  if (!id || worker.job) return steer(0, 0)
  if (!reach(worker, id)) {
    const pos = fast ? worker : ws.motion?.sample(performance.now()) || worker
    const route = path(pos, id)
    const tolerance = fast ? 0.13 : 0.32
    let goal = route.find(
      ([x, y]) =>
        Math.max(Math.abs(x - pos.x), Math.abs(y - pos.y)) > tolerance,
    )
    if (!fast) {
      // Stay in the lane through successive snapshots. Steering back to
      // each tile centre can cause oscillation with delayed snapshots.
      if (reach(pos, id)) return steer(0, 0)
      if (
        route.length > 1 &&
        Math.floor(route[0][0]) === Math.floor(pos.x) &&
        Math.floor(route[0][1]) === Math.floor(pos.y)
      )
        goal = route[1]
      if (!goal) goal = devices[id]
    }
    if (!goal) return steer(0, 0)
    const d = (n) => (Math.abs(n) > tolerance ? Math.sign(n) : 0)
    steer(d(goal[0] - pos.x), d(goal[1] - pos.y))
    return
  }
  if (moving) {
    steer(0, 0)
    return
  }
  if (state.nav?.[1] || state.nav?.[2]) return
  const press =
    id.startsWith('PRESS') && document.querySelector('#pressControl')
  if (press && !press.matches('.ready')) return
  const mold =
    id.startsWith('PRESS') && document.querySelector('#bottom .needed')
  const key = id + !!press + !!mold
  if (key === lastAction && time - lastTime < 850) return
  lastAction = key
  lastTime = time
  if (press) press.click()
  else if (mold) mold.click()
  else if (worker.target === id) operate()
  else command('use', id)
  return { id, press: !!press }
}

// Observe real draw calls, the player's yellow ring and network-confirmed
// destinations on the normal game canvas. No simulation data is modified.
() => {
  const frames = [],
    renders = [],
    updates = [],
    taps = [],
    longTasks = []
  const accepted = []
  if (state.teacher && ws.game) {
    const run = ws.game.run
    ws.game.run = function (seat, packet) {
      const res = run(seat, packet)
      for (const op of packet.ops)
        if (op.op === 'go' && op.seq < 100000) accepted.push(op.seq)
      return res
    }
  }
  let lastTick = -1,
    lastPos = null,
    pending = null
  const now = () => performance.now()
  let downAt
  $('factory').addEventListener(
    'pointerdown',
    (e) => {
      downAt = e.timeStamp
    },
    true,
  )
  const oldDraw = draw,
    oldOval = oval,
    oldRender = render,
    oldBox = box
  const point = () => state?.g?.ps[state.b]
  const observer = new PerformanceObserver((list) => {
    for (const item of list.getEntries()) longTasks.push(item.duration)
  })
  observer.observe({ entryTypes: ['longtask'] })
  $('factory').addEventListener(
    'click',
    (e) => {
      pending = {
        at: now(),
        downAt,
        id: hitMachine(e),
        start: lastPos,
        eventLag: now() - e.timeStamp,
      }
      taps.push(pending)
    },
    true,
  )
  box = function (...args) {
    if (
      pending &&
      args[6] === 5 &&
      args[7] === '#fff' &&
      c.canvas.id === 'factory'
    ) {
      const [x, y] = spots[pending.id] || []
      if (args[0] === x - 27 && args[1] === y - 27) pending.selected = true
    }
    return oldBox(...args)
  }
  oval = function (...args) {
    if (args[2] === 32 && args[3] === 14 && c.canvas.id === 'factory')
      lastPos = args.slice(0, 2)
    return oldOval(...args)
  }
  draw = function (...args) {
    const start = now()
    oldDraw(...args)
    const t = now(),
      p = point()
    frames.push([t, t - start, ...(lastPos || [0, 0]), p?.auto])
    if (pending?.selected) {
      pending.feedback ??= t - pending.at
      if (
        pending.start &&
        lastPos &&
        (lastPos[0] - pending.start[0]) * (pending.id === 'G' ? -1 : 1) >= 1
      )
        pending.forward ??= t - pending.at
      if (
        pending.start &&
        lastPos &&
        Math.hypot(
          lastPos[0] - pending.start[0],
          lastPos[1] - pending.start[1],
        ) >= 0.5
      )
        pending.motion ??= t - pending.at
    }
    if (pending && p?.auto === pending.id && !pending.draw)
      pending.draw = t - pending.at
  }
  render = function (...args) {
    let start = now()
    if (pending && point()?.auto === pending.id && !pending.ack)
      pending.ack = start - pending.at
    if (state.g && state.g.t !== lastTick) {
      lastTick = state.g.t
      updates.push([start, lastTick])
    }
    oldRender(...args)
    renders.push(now() - start)
  }
  const start = now()
  const q = (a, n) =>
    a.length
      ? Number(
          a
            .slice()
            .sort((x, y) => x - y)
            [Math.ceil(n * a.length) - 1].toFixed(1),
        )
      : null
  const gaps = (arr) => arr.slice(1).map((v, i) => v[0] - arr[i][0])
  window.measure = () => {
    const end = now(),
      dt = end - start,
      fg = gaps(frames),
      ug = gaps(updates),
      allGaps = gaps([[start], ...frames, [end]])
    let still = 0,
      walking = 0,
      freeze = 0,
      maxFreeze = 0
    frames.slice(1).forEach(([t, _, x, y, id], i) => {
      if (id && id === frames[i][4]) {
        walking += fg[i]
        if (x === frames[i][2] && y === frames[i][3]) {
          still += fg[i]
          freeze += fg[i]
          maxFreeze = Math.max(maxFreeze, freeze)
        } else freeze = 0
      } else freeze = 0
    })
    const latency = (key) =>
      taps.filter((a) => a[key] != null).map((a) => a[key])
    const forward = latency('forward')
    const touch = taps
      .filter((t) => t.motion != null && t.downAt != null)
      .map((t) => t.at - t.downAt + t.motion)
    const move = latency('motion'),
      input = latency('eventLag'),
      feedback = latency('feedback')
    const ack = latency('ack'),
      shown = latency('draw')
    return {
      received: accepted.length,
      distinct: new Set(accepted).size,
      seconds: +(dt / 1000).toFixed(1),
      fps: +((1000 * frames.length) / dt).toFixed(1),
      frame95: q(fg, 0.95),
      frameMax: q(allGaps, 1),
      over100: allGaps.filter((v) => v > 100).length,
      over250: allGaps.filter((v) => v > 250).length,
      draw95: q(
        frames.map((f) => f[1]),
        0.95,
      ),
      render95: q(renders, 0.95),
      longTasks: longTasks.length,
      updateHz: +((updates.length * 1000) / dt).toFixed(1),
      update95: q(ug, 0.95),
      updateMax: q(ug, 1),
      walkingSeconds: +(walking / 1000).toFixed(1),
      stillPct: walking ? +((still * 100) / walking).toFixed(1) : null,
      maxStill: Math.round(maxFreeze),
      towardsTarget: forward.length,
      forward50: q(forward, 0.5),
      forward95: q(forward, 0.95),
      forwardMax: q(forward, 1),
      touch50: q(touch, 0.5),
      touch95: q(touch, 0.95),
      touchMax: q(touch, 1),
      localMotion: move.length,
      feedback95: q(feedback, 0.95),
      event95: q(input, 0.95),
      motion50: q(move, 0.5),
      motion95: q(move, 0.95),
      motionMax: q(move, 1),
      tapped: taps.length,
      confirmed: ack.length,
      drawn: shown.length,
      ack50: q(ack, 0.5),
      ack95: q(ack, 0.95),
      drawAfterTap50: q(shown, 0.5),
      drawAfterTap95: q(shown, 0.95),
      drawAfterTapMax: q(shown, 1),
      taps: taps.map((t) => [
        t.id,
        Math.round(t.ack || 0),
        Math.round(t.draw || 0),
        Math.round(t.motion || 0),
      ]),
    }
  }
}

let r = data?.room
serial = data?.serial || 0
const socket = (props = {}) => ({
  readyState: 1,
  bufferedAmount: 0,
  messages: [],
  entries: 10,
  seq: 0,
  lag: 2,
  view: 0,
  send(d) {
    this.messages.push(JSON.parse(d))
  },
  ...props,
})
if (r) {
  rooms.set(r.code, r)
  for (const info of data.links) clients.set(info.key, socket({ ...info, r }))
}
function connect(m) {
  const ws = socket({ session: token(), last: instant, serial: 0 })
  // A join acknowledgement can be lost after the teacher allocated a seat.
  // Bind the retry to the original ticket, never to a display name alone.
  const joining =
    m.op === 'join' &&
    r &&
    m.code === r.code &&
    typeof m.ticket === 'string' &&
    /^[a-f0-9-]{36}$/.test(m.ticket)
  const seat =
    joining &&
    r.teams.flatMap((t) => t.seats).find((s) => s.ticket === m.ticket && s.key)
  if (seat) attach(ws, r, seat.key)
  else enter(ws, m)
  if (joining && ws.r) locate(ws.r, ws.key).s.ticket = m.ticket
  if (ws.r) r = ws.r
  return ws
}
function until(time) {
  if (!r) return
  let due = Math.floor((time - r.time) / 50)
  if (r.paused || r.phase === 'lobby' || r.phase === 'result') r.time = time
  else {
    if (due > 140) {
      if (r.mode !== 'practice') stop(r)
      r.time = time
    } else
      for (let n = 0; n < due; n++) {
        r.time += 50
        instant = r.time
        advance(r)
      }
  }
  instant = time
}
function run(ws, packet) {
  if (!ws?.r || ws.serial >= packet.serial) return
  ws.last = instant
  ws.serial = packet.serial
  for (const action of packet.ops) {
    if (!ws.r) break
    handle(ws, action)
  }
}
function expire() {
  for (const ws of clients.values()) if (instant - ws.last > 6500) detach(ws)
}
function output(ws, list) {
  let messages = ws.messages.splice(0)
  if (ws.r) {
    const m = snapshot(r, ws, list || summary(r))
    if (m.phase === 'work' && m.g && r.mode !== 'practice') {
      const ps = r.teams[m.a].g.ps
      if (!m.teacher) {
        const p = ps[m.b]
        m.nav = [ws.trace || 0, p.dx, p.dy, p.auto?.route.slice(0, 6)]
      }
      // Only this team. Waypoints are tile indices, not a list of every
      // rendered position. One cell is 48 pixels, the grid is 24 cells wide.
      m.tracks = ps.map((p, i) => {
        if (i === m.b) return null
        if (p.dash) return [p.dashX, p.dashY]
        if (p.auto)
          return p.auto.route
            .slice(0, 6)
            .map(([x, y]) => Math.floor(y) * 24 + Math.floor(x))
        return p.dx || p.dy ? [p.dx, p.dy] : []
      })
    }
    messages.push(m)
  }
  return { session: ws.session, messages }
}
function exportState() {
  if (!r || !rooms.has(r.code)) return null
  r.time ??= instant
  const links = Array.from(
    clients.values(),
    ({ key, seq, view, last, session, serial }) => ({
      key,
      seq,
      view,
      last,
      session,
      serial,
    }),
  )
  return { room: r, links, serial }
}
return {
  standings: () => summary(r),
  connect,
  clients,
  run,
  output,
  expire,
  exportState,
  until,
  detach,
}

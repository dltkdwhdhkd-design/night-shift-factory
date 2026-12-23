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
  enter(ws, m)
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
function output(ws) {
  let messages = ws.messages.splice(0)
  if (ws.r) messages.push(snapshot(r, ws, summary(r)))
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
return { connect, clients, run, output, expire, exportState, until, detach }

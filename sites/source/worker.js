const error = (error) => ({ messages: [{ error }] })
const closed = { messages: [{ closed: true }] }
const json = (data) =>
  Response.json(data, { headers: { 'Cache-Control': 'no-store' } })
async function play(env, packet, ctx) {
  const { code, ops, session, serial } = packet
  const first = ops[0]
  const db = env.DB
  const query = (s, ...values) => db.prepare(s).bind(...values)
  let time = Date.now()
  if (!session && first?.op === 'create') {
    if (!env.TEACHER_PIN || env.TEACHER_PIN !== first.pin)
      return error('교사 개설 암호를 확인하세요')
    await query('DELETE FROM rooms WHERE expiry<?', time).run()
    for (let i = 0; i < 6; i++) {
      const game = simulation(null, env.TEACHER_PIN, time),
        ws = game.connect(first)
      let data = game.exportState()
      if (!data) return game.output(ws)
      let inserted = await query(
        'INSERT OR IGNORE INTO rooms VALUES (?,0,?,?)',
        data.room.code,
        time + 3600000,
        JSON.stringify(data),
      ).run()
      if (inserted.meta.changes) return game.output(ws)
    }
    return error('잠시 후 다시 시도하세요')
  }
  const id = session ? code : first?.code
  if (typeof id !== 'string' || !/^\d{4}$/.test(id))
    return error('방 번호 네 자리를 확인해 주세요')
  if (!session && !['restore', 'join', 'lookup'].includes(first?.op))
    return error('입장부터 해 주세요')
  for (let attempt = 0; attempt < 10; attempt++) {
    const sync =
      packet.coordinator ||
      !session ||
      ops.some(
        (o) => !['move', 'go', 'use', 'ping', 'dash', 'return'].includes(o.op),
      )
    const record = await query(
      sync
        ? `SELECT rooms.*, (SELECT json_group_array(json_object('id',id,'session',session,'sent',sent,'serial',serial,'payload',payload)) FROM (SELECT * FROM actions WHERE code=rooms.code AND id>COALESCE(json_extract(rooms.data,'$.room.processed'),0) ORDER BY id LIMIT 512)) AS pending FROM rooms WHERE code=?`
        : 'SELECT * FROM rooms WHERE code=?',
      id,
    ).first()
    time = Date.now()
    if (!record || record.expiry <= time) {
      if (record)
        await query(
          'DELETE FROM rooms WHERE code=? AND expiry<=?',
          id,
          time,
        ).run()
      return session ? closed : error('방 번호 네 자리를 확인해 주세요')
    }
    let data = JSON.parse(record.data),
      r = data.room,
      game = simulation(data, env.TEACHER_PIN, r.time)
    let ws =
      session &&
      Array.from(game.clients.values()).find((w) => w.session === session)
    if (session && !ws) return { messages: [{ replaced: true }] }
    const teacher = ws?.key === r.host
    const fast =
      ws &&
      !teacher &&
      time - r.time < 1800 &&
      ops.every((o) =>
        ['move', 'go', 'use', 'ping', 'dash', 'return'].includes(o.op),
      )
    if (fast) {
      if (ops.length || time - ws.last > 1800) {
        await query(
          'INSERT OR IGNORE INTO actions(code,session,serial,sent,payload) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM rooms WHERE code=?)',
          id,
          session,
          serial,
          time,
          JSON.stringify(ops),
          id,
        ).run()
      }
      return game.output(ws)
    }
    const pending = record.pending
      ? { results: JSON.parse(record.pending) }
      : await query(
          'SELECT * FROM actions WHERE code=? AND id>? ORDER BY id LIMIT 512',
          id,
          r.processed || 0,
        ).all()
    for (const row of pending.results) {
      const actor = Array.from(game.clients.values()).find(
        (w) => w.session === row.session,
      )
      game.until(Math.max(r.time, Math.min(time, row.sent)))
      if (actor)
        game.run(actor, { serial: row.serial, ops: JSON.parse(row.payload) })
      r.processed = row.id
    }
    game.until(time)
    if (ws) ws.last = time
    game.expire()
    if (!ws) {
      ws = game.connect(first)
      if (!ws.r) return game.output(ws)
    } else game.run(ws, packet)
    let updated = game.exportState()
    const expiry = r.off
      ? r.off + 600000
      : ['lobby', 'result'].includes(r.phase)
        ? r.last + 3600000
        : time + 3600000
    const change = updated
      ? query(
          'UPDATE rooms SET data=?, rev=rev+1,expiry=? WHERE code=? AND rev=?',
          JSON.stringify(updated),
          expiry,
          id,
          record.rev,
        )
      : query('DELETE FROM rooms WHERE code=? AND rev=?', id, record.rev)
    let result = await change.run()
    if (!result.meta.changes) continue
    if (updated && pending.results.length) {
      const cleanup = query(
        'DELETE FROM actions WHERE code=? AND id<=?',
        id,
        r.processed,
      ).run()
      if (ctx) ctx.waitUntil(cleanup)
      else await cleanup
    }
    return game.output(ws)
  }
  return error('좌석 요청이 많습니다. 다시 시도해 주세요')
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname === '/api/play' && request.method === 'POST') {
      if (!request.headers.get('content-type')?.includes('application/json'))
        return new Response(null, { status: 415 })
      const body = await request.text()
      if (body.length > 4096) return new Response(null, { status: 413 })
      let p
      try {
        p = JSON.parse(body)
      } catch {
        return new Response(null, { status: 400 })
      }
      if (
        !Array.isArray(p?.ops) ||
        p.ops.length > 12 ||
        !p.ops.every((m) => typeof m?.op === 'string') ||
        !Number.isSafeInteger(p.serial) ||
        (p.session != null && typeof p.session !== 'string')
      )
        return new Response(null, { status: 400 })
      return json(await play(env, p, ctx))
    }
    let path = url.pathname === '/index.html' ? '/' : url.pathname
    if (!Object.hasOwn(assets, path)) return new Response(null, { status: 404 })
    return new Response(assets[path], {
      headers: {
        'Content-Type':
          (path === '/'
            ? 'text/html'
            : path.endsWith('.js')
              ? 'text/javascript'
              : path.endsWith('.css')
                ? 'text/css'
                : 'application/json') + '; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  },
}

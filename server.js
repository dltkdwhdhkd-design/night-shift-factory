const http = require('http'),
  fs = require('fs'),
  crypto = require('crypto'),
  { WebSocketServer } = require('ws'),
  E = require('./engine'),
  R = require('./rules.json')
const token = () => crypto.randomBytes(20).toString('hex'),
  now = () => Date.now()
const rooms = new Map(),
  clients = new Map(),
  port = +process.env.PORT || 3000,
  file = '.rooms-' + port + '.json'
const send = (ws, data) => {
  if (ws?.readyState === 1 && ws.bufferedAmount < 250000)
    ws.send(JSON.stringify(data))
}
const err = (ws, error) => send(ws, { error })
const empty = () => ({ name: '', ready: false, open: false })
const team = () => ({
  seats: Array.from({ length: 4 }, empty),
  up: [],
  history: [],
  votes: [],
})
const live = (s) => !!s.key && clients.has(s.key),
  present = (t) => t.seats.some(live)
let dirty = false,
  serial = 0
function save() {
  try {
    fs.writeFileSync(
      file + '.tmp',
      JSON.stringify([...rooms.values()].filter((r) => r.mode !== 'practice')),
      { mode: 0o600 },
    )
    fs.renameSync(file + '.tmp', file)
    dirty = false
  } catch (e) {
    console.error('저장 오류', e.message)
  }
}
function stop(r) {
  r.paused = true
  r.resume = 0
  for (let t of r.teams)
    for (let p of t.g?.ps || []) {
      p.dx = p.dy = 0
      p.queue = []
      p.holding = p.boost = false
    }
}
if (fs.existsSync(file))
  for (let r of JSON.parse(fs.readFileSync(file))) {
    r.off = now()
    r.recovered = true
    stop(r)
    for (let t of r.teams) for (let s of t.seats) if (s.name) s.off = now()
    rooms.set(r.code, r)
  }
function closeRoom(r) {
  rooms.delete(r.code)
  dirty = true
  for (let k of [
    r.host,
    ...r.teams.flatMap((t) => t.seats.map((s) => s.key)),
  ]) {
    let ws = clients.get(k)
    if (ws) {
      send(ws, { closed: true })
      clients.delete(k)
      ws.r = null
    }
  }
}
function locate(r, key) {
  for (let [a, t] of r.teams.entries())
    for (let [b, s] of t.seats.entries())
      if (s.key === key && key) {
        const control = t.g?.lesson?.role ?? b
        return { a, b: control, t, s, p: t.g?.ps[control] }
      }
}
function detach(ws) {
  let r = ws.r
  if (!r || clients.get(ws.key) !== ws) return
  clients.delete(ws.key)
  ws.r = null
  if (r.host === ws.key) {
    r.off = now()
    stop(r)
  }
  let seat = locate(r, ws.key)
  if (seat) {
    let { s, p, t } = seat
    s.off = now()
    s.ready = false
    if (p) {
      E.reset(p)
      E.recall(t.g, p)
      p.bot = true
    }
    if (r.mode === 'practice') stop(r)
  }
  dirty = true
}
function attach(ws, r, key) {
  let old = clients.get(key)
  if (old && old !== ws) {
    send(old, { replaced: true })
    old.r = null
  }
  ws.r = r
  ws.key = key
  ws.view = 0
  clients.set(key, ws)
  let seat = locate(r, key)
  if (seat) {
    seat.s.off = 0
    ws.view = seat.a
    if (seat.p) {
      E.reset(seat.p)
      seat.p.bot = false
    }
    if (r.mode === 'practice') r.paused = false
  } else {
    r.off = 0
    if (r.phase !== 'lobby' && !r.teams[0].active)
      ws.view = Math.max(
        0,
        r.teams.findIndex((t) => t.active),
      )
  }
  send(ws, { auth: key, code: r.code })
  dirty = true
}
function phase(r, state, ticks) {
  r.phase = state
  r.left = ticks
  r.paused = false
  r.resume = 0
  r.last = now()
  dirty = true
}
function shift(r) {
  for (let t of r.teams)
    if (t.active) {
      t.g = E.create(
        r.shift,
        t.up,
        r.rotate ? r.shift - 1 : 0,
        r.mode === 'practice',
        r.lesson,
        r.mode === 'quick',
        r.mode === 'race',
      )
      t.g.ps.forEach((p, i) => (p.bot = !r.lesson && !live(t.seats[i])))
      t.votes = Array(4).fill(0)
    }
  if (r.mode === 'practice') phase(r, 'work', 2400)
  else phase(r, 'count', 60)
}
function start(r) {
  r.shift = 1
  r.round++
  for (let t of r.teams) {
    t.active = present(t)
    t.up = []
    t.history = []
    t.g = null
    for (let s of t.seats) s.open = false
  }
  shift(r)
}
const causes = [
  '사고',
  '과열',
  '원료 부족',
  '팩 부족',
  '금형 불일치',
  '가동 대기',
  '상자 부족',
  '포장 대기',
  '트럭 인계',
]
function record(r, t) {
  let g = t.g,
    m = Math.max(...g.wait)
  t.history.push({
    round: r.round,
    shift: r.shift,
    points: g.points,
    ships: g.ships,
    lost: g.lost,
    hits: g.hits,
    tries: g.tries,
    best: g.best,
    pairs: g.pairs || 0,
    wait: g.wait.slice(),
    cause: m ? causes[g.wait.indexOf(m)] : '대기 없음',
    delay: m / 20,
    hot: g.hot / 20,
    ratio: g.t ? +((100 * g.bots) / (4 * g.t)).toFixed(1) : null,
    up: t.up.slice(),
    stats: g.ps.map((p) => [p.role, ...p.stats]),
    ai: g.ps.map((p) => p.ai),
  })
}
function settle(r, early) {
  if (r.phase === 'work') for (let t of r.teams) if (t.active) record(r, t)
  if (!early && r.mode === 'full' && r.shift < 3) phase(r, 'vote', 500)
  else phase(r, 'result', 0)
}
function advance(r) {
  if (r.paused || ['lobby', 'result'].includes(r.phase)) return
  if (r.resume) {
    r.resume--
    return
  }
  if (r.phase === 'work')
    for (let t of r.teams)
      if (t.active && !t.g.race?.finished) {
        for (let p of t.g.ps)
          if (!p.bot && now() - p.moveAt > 350) p.dx = p.dy = 0
        E.step(t.g, present(t))
      }
  if (r.lesson) {
    const g = r.teams[0].g
    if (g.ships && g.t - g.log[0][0] >= 30) settle(r, true)
    return
  }
  if (
    r.mode === 'race' &&
    r.phase === 'work' &&
    r.teams.every((t) => !t.active || t.g.race.finished)
  )
    return settle(r, false)
  if (--r.left) return
  if (r.phase === 'count')
    phase(r, 'work', r.mode === 'race' ? E.raceTicks : 3600)
  else if (r.phase === 'work') settle(r, false)
  else if (r.phase === 'vote') {
    for (let t of r.teams)
      if (t.active) {
        let count = (n) => t.votes.filter((v) => v === n).length
        t.up.push(
          [3, 1, 5, 4, 6, 2]
            .filter((n) => !t.up.includes(n))
            .sort((a, b) => count(b) - count(a))[0],
        )
      }
    r.shift++
    shift(r)
  }
}
function summary(r) {
  let list = r.teams.map((t, i) => {
    let g = t.g,
      tot = (k) =>
        t.history.reduce((a, h) => a + h[k], 0) +
        (r.phase === 'work' && g ? g[k] : 0)
    return {
      i,
      active: t.active,
      num: t.seats.filter(live).length,
      // In a race the existing integer score field carries corrected ticks
      // at the last delivery, also verified by the Seoul classroom record.
      score: g?.race
        ? (g.race.marks.at(-1) || 0) + g.lost * E.penalty
        : tot('points'),
      ...(g?.race
        ? {
            laps: g.race.laps,
            faults: g.race.faults,
            finished: g.race.finished,
          }
        : {}),
      ships: tot('ships'),
      lost: tot('lost'),
      hits: tot('hits'),
      heat: g?.heat,
      events: g && Object.keys(g.events),
      lock: g?.lock,
      prev: t.prev,
    }
  })
  const cmp =
    r.mode === 'race'
      ? (a, b) =>
          b.laps.length - a.laps.length ||
          b.ships - a.ships ||
          a.score - b.score
      : (a, b) =>
          b.score - a.score ||
          b.ships - a.ships ||
          a.lost - b.lost ||
          b.hits - a.hits
  for (let a of list)
    if (a.active)
      a.rank = 1 + list.filter((b) => b.active && cmp(b, a) < 0).length
  if (r.mode === 'race' && r.phase !== 'lobby') {
    const lead = list.find((v) => v.rank === 1)
    if (lead)
      for (const v of list)
        if (v.active) {
          // With unequal progress this is a lower bound: the leader has
          // already passed the very next checkpoint the chaser still needs.
          if (v.ships < lead.ships) {
            const marker = r.teams[lead.i].g.race.marks[v.ships]
            v.gap = Math.max(0, r.teams[v.i].g.t - marker)
          } else v.gap = Math.max(0, v.score - lead.score)
        }
  }
  return list
}
function snapshot(r, ws, list) {
  let teacher = ws.key === r.host,
    loc = locate(r, ws.key),
    a = teacher ? ws.view : loc?.a,
    b = loc?.b
  let t = r.teams[a] || r.teams[0],
    g = t.g
  let data = {
    phase: r.phase,
    left: r.left,
    shift: r.shift,
    mode: r.mode,
    lesson: r.lesson || undefined,
    round: r.round,
    paused: r.paused,
    resume: r.resume,
    rotate: r.rotate,
    teacher,
    a,
    b,
    code: r.code,
    recovered: r.recovered,
    warn: now() - r.last >= 3300000,
    up: t.up,
  }
  if (teacher) data.blocked = (r.blocked || []).map((v) => v.name)
  if (r.phase === 'lobby') {
    data.readySet = true
    data.lockSeats = !!r.lockSeats
  }
  if (teacher || r.phase === 'lobby' || r.phase === 'result') data.list = list
  else data.total = list[a].score
  if (teacher || r.phase === 'lobby')
    data.seats = r.teams.map((v) =>
      v.seats.map((s) => [
        s.name,
        live(s),
        s.ready,
        s.open,
        s.off ? Math.floor((now() - s.off) / 1000) : 0,
        // A public roster number for compare-and-swap, never the seat key.
        ...(teacher ? [s.number || 0] : []),
      ]),
    )
  if (r.phase === 'result' || r.phase === 'vote') {
    data.history = t.history
    data.votes = t.votes.map(
      (_, i) => t.votes.filter((n) => n === i + 1).length,
    )
    data.votes.push(...[5, 6].map((k) => t.votes.filter((n) => n === k).length))
    data.mine = t.votes[b]
    if (teacher && r.phase === 'result')
      data.all = r.teams.map((t) => t.history)
  } else if (g && r.phase !== 'lobby') {
    data.g = {
      ...g,
      wait: undefined,
      race: g.race?.counts,
      lines: g.lines.map((l) => ({ ...l, toy: l.toy?.id })),
      ps: g.ps.map((p) => ({
        x: +p.x.toFixed(3),
        y: +p.y.toFixed(3),
        role: p.role,
        h: p.h,
        bot: p.bot,
        job: p.job,
        dash: p.dash || undefined,
        auto: p.auto?.id,
        ...(b === p.i
          ? {
              target: g.lesson
                ? g.lesson.id && E.reach(p, g.lesson.id)
                  ? g.lesson.id
                  : undefined
                : E.target(g, p),
              cd: p.cd,
              ret: p.ret,
              ping: p.ping || undefined,
              recall:
                ['A', 'B'].includes(p.h[0]) && !g.lesson
                  ? Math.max(0, 160 - p.idle)
                  : undefined,
              msg: p.until > g.t ? p.msg : undefined,
            }
          : {}),
      })),
    }
  }
  if (g?.race && data.g) {
    data.race = list
      .filter((v) => v.active)
      .sort((a, b) => a.rank - b.rank)
      .map((v) => [v.i, v.rank, v.ships, v.lost, v.score, v.gap, v.laps])
  }
  return data
}
function enter(ws, m) {
  let r = rooms.get(m.code)
  if (m.op === 'create' || m.op === 'practice') {
    if (
      m.op === 'create' &&
      process.env.TEACHER_PIN &&
      m.pin !== process.env.TEACHER_PIN
    )
      return err(ws, '교사 개설 암호를 확인하세요')
    if (rooms.size >= 200) return err(ws, '방이 가득 찼어요')
    let practice = m.op === 'practice',
      code
    do {
      code = String(crypto.randomInt(10000)).padStart(4, '0')
    } while (rooms.has(code))
    let n = practice
      ? 1
      : Number.isInteger(m.n) && m.n > 0 && m.n <= 8
        ? m.n
        : 4
    r = {
      code,
      mode: practice
        ? 'practice'
        : m.race === true
          ? 'race'
          : m.quick
            ? 'quick'
            : 'full',
      lesson: practice && m.lesson === true,
      rotate: !practice && m.race !== true && !!m.rotate,
      host: token(),
      teams: Array.from({ length: n }, team),
      round: 0,
    }
    rooms.set(code, r)
    phase(r, 'lobby', 0)
    if (practice) {
      let s =
        r.teams[0].seats[
          !r.lesson && [0, 1, 2, 3].includes(m.role) ? m.role : 0
        ]
      s.name = '나'
      s.key = token()
      attach(ws, r, s.key)
      start(r)
    } else attach(ws, r, r.host)
    return
  }
  if (!r) return err(ws, '방 번호 네 자리를 확인해 주세요')
  if (m.op === 'restore') {
    if (
      typeof m.key !== 'string' ||
      !m.key ||
      (m.key !== r.host && !locate(r, m.key))
    )
      return err(ws, '복귀 권한이 만료됐어요')
    return attach(ws, r, m.key)
  }
  if (r.mode === 'practice' || !['join', 'lookup'].includes(m.op))
    return err(ws, '입장할 수 없는 방입니다')
  let seats = r.teams.map((t) =>
    t.seats.map(
      (s) =>
        !s.name &&
        (r.phase === 'lobby' || (t.active && s.open && r.phase !== 'result')),
    ),
  )
  send(ws, { choices: seats })
  if (m.op === 'lookup') return
  let name = String(m.name || '')
    .trim()
    .normalize('NFC')
  if (!/^[가-힣A-Za-z0-9]{2,8}$/.test(name))
    return err(ws, '별명은 한글·영문·숫자 2~8자예요')
  const pass =
    typeof m.pass === 'string' && /^[a-f0-9-]{36}$/.test(m.pass)
      ? m.pass
      : undefined
  if (
    r.blocked?.some(
      (v) =>
        v.name.toLowerCase() === name.toLowerCase() ||
        (pass && pass === v.pass) ||
        (v.ticket && m.ticket === v.ticket),
    )
  )
    return send(ws, { closed: true, kicked: true })
  if (
    r.teams.some((t) =>
      t.seats.some((s) => s.name.toLowerCase() === name.toLowerCase()),
    )
  )
    return err(ws, '이미 사용 중인 별명이에요')
  let a = m.a,
    b = m.b
  if (a === undefined) {
    a = seats
      .map((v, i) => i)
      .sort(
        (x, y) =>
          seats[y].filter(Boolean).length - seats[x].filter(Boolean).length,
      )[0]
    b = seats[a].indexOf(true)
  }
  if (!Number.isInteger(a) || !Number.isInteger(b) || !seats[a]?.[b])
    return err(ws, '빈자리를 다시 선택하세요')
  let s = r.teams[a].seats[b]
  r.admissions = (r.admissions || 0) + 1
  Object.assign(s, {
    name,
    key: token(),
    open: false,
    pass,
    number: r.admissions,
  })
  attach(ws, r, s.key)
}
// Change who controls a station, keeping the factory, inventory, stats and
// active jobs at that station. Never carry a movement command to a new team.
function assignSeat(r, a, b, s) {
  const t = r.teams[a]
  t.seats[b] = s.name ? s : empty()
  s.ready = false
  s.open = false
  const player = clients.get(s.key)
  if (player) player.view = a
  if (t.g) {
    const p = t.g.ps[b]
    p.bot = !player
    p.auto = null
    p.dx = p.dy = p.dash = p.ret = 0
    p.holding = p.boost = false
    p.queue = []
    p.until = 0
    if (!player) E.recall(t.g, p)
  }
  if (r.phase === 'vote') t.votes[b] = 0
  dirty = true
}
function moveSeat(r, ws, m, loc) {
  const host = ws.key === r.host
  if (!host && (!loc || r.lockSeats || r.phase !== 'lobby')) return
  const a = host ? m.from : loc.a,
    b = host ? m.index : loc.b
  if (![a, b, m.a, m.b].every(Number.isInteger)) return
  const s = r.teams[a]?.seats[b],
    d = r.teams[m.a]?.seats[m.b]
  if (!s?.name || !d || s === d) return
  if (!host && d.name) return
  if (
    host &&
    (!matchesSeat(s, m.name, m.number) || !matchesSeat(d, m.toName, m.toNumber))
  )
    return err(ws, '자리가 바뀌었어요. 학생을 다시 선택하세요.')
  if (
    r.phase !== 'lobby' &&
    (r.phase === 'result' || !r.teams[a].active || !r.teams[m.a].active)
  )
    return err(ws, '경기 중에는 참가 모둠 사이에서만 옮길 수 있어요.')
  assignSeat(r, a, b, d)
  assignSeat(r, m.a, m.b, s)
}
function matchesSeat(s, name, number) {
  return s && s.name === name && (s.number || 0) === number
}
function handle(ws, m) {
  let r = ws.r
  if (!r) {
    if (--ws.entries < 0) return err(ws, '잠시 후 다시 시도하세요')
    return enter(ws, m)
  }
  let host = ws.key === r.host,
    loc = locate(r, ws.key),
    op = m.op
  if (op === 'leave') {
    if (host || r.mode === 'practice') closeRoom(r)
    else {
      detach(ws)
      r.teams[loc.a].seats[loc.b] = empty()
      send(ws, { closed: true })
    }
    return
  }
  if (!host && m.place !== undefined && m.place !== loc?.a * 4 + loc?.b) return
  if (op === 'seat') return moveSeat(r, ws, m, loc)
  if (host) {
    r.last = now()
    if (op === 'lockSeats' && r.phase === 'lobby') r.lockSeats = !!m.lock
    if (op === 'unblock')
      r.blocked = (r.blocked || []).filter((v) => v.name !== m.name)
    if (op === 'kick' && Number.isInteger(m.a) && Number.isInteger(m.b)) {
      const s = r.teams[m.a]?.seats[m.b]
      if (!s?.name || !matchesSeat(s, m.name, m.number))
        return err(ws, '학생이 바뀌었어요. 다시 선택하세요.')
      const student = clients.get(s.key)
      if (student) {
        send(student, { closed: true, kicked: true })
        detach(student)
      }
      r.blocked ??= []
      r.blocked.push({ name: s.name, pass: s.pass, ticket: s.ticket })
      assignSeat(r, m.a, m.b, empty())
    }
    if (op === 'close') return closeRoom(r)
    if (op === 'view' && Number.isInteger(m.a) && r.teams[m.a]) ws.view = m.a
    if (op === 'start' && r.phase === 'lobby') {
      if (!r.teams.some(present)) return err(ws, '학생 한 명 이상이 필요해요')
      start(r)
      ws.view = r.teams.findIndex((t) => t.active)
    }
    if (op === 'resize' && r.phase === 'lobby') {
      if (m.add && r.teams.length < 8) r.teams.push(team())
      if (
        !m.add &&
        r.teams.length > 1 &&
        !r.teams.at(-1).seats.some((s) => s.name)
      ) {
        r.teams.pop()
        ws.view = 0
      }
    }
    if (op === 'release' && Number.isInteger(m.a) && Number.isInteger(m.b)) {
      let s = r.teams[m.a]?.seats[m.b]
      if (s && !live(s) && matchesSeat(s, m.name, m.number))
        r.teams[m.a].seats[m.b] = { ...empty(), open: !!m.open }
    }
    if (op === 'again' && r.phase === 'result') {
      for (let v of summary(r)) {
        let t = r.teams[v.i]
        if (r.mode === 'full') t.prev = v.score
        t.active = false
        t.history = []
        t.g = null
        t.up = []
        t.seats.forEach((s) => (s.ready = false))
      }
      phase(r, 'lobby', 0)
    }
    if (['work', 'count', 'vote'].includes(r.phase)) {
      if (op === 'pause') stop(r)
      if (op === 'resume' && r.paused) {
        r.paused = false
        r.resume = 60
        r.recovered = false
      }
      if (op === 'end') settle(r, true)
    }
    dirty = true
  }
  if (host || !loc) return
  let { s, t, p, b } = loc,
    g = t.g
  if (r.lesson && op !== 'move') {
    if (op === 'restartLesson') return start(r)
    if (r.phase !== 'work' || r.paused || !g.lesson.id || p.job || p.auto)
      return
    if (
      op !== 'use' ||
      m.id !== g.lesson.id ||
      m.mold ||
      m.step !== g.lesson.step ||
      p.queue.length
    )
      return
    const l = g.lines[0]
    if (g.lesson.step === 6 && l.progress < 28) return
    if (g.lesson.step === 9 && l.stage < 4) return
  }
  if (r.phase === 'lobby' && op === 'ready')
    s.ready = typeof m.value === 'boolean' ? m.value : !s.ready
  if (r.paused || r.resume) return
  if (
    r.phase === 'vote' &&
    op === 'vote' &&
    Number.isInteger(m.n) &&
    m.n >= 1 &&
    m.n <= 6 &&
    !t.up.includes(m.n)
  )
    t.votes[b] = m.n
  if (r.phase !== 'work' || !p || g.race?.finished) return
  if (op === 'move') {
    // Stay beside the machine through a guided job or timing exercise.
    if (g.lesson && (p.job || g.lesson.step === 6)) return
    p.dx = [1, -1].includes(m.x) ? m.x : 0
    p.dy = [1, -1].includes(m.y) ? m.y : 0
    p.moveAt = now()
    if (p.dx || p.dy || m.blur) p.auto = null
    if (m.blur) {
      p.holding = false
      p.boost = false
      p.dash = 0
    }
  }
  if (op === 'dash') {
    p.boost = true
    p.auto = null
  }
  if (op === 'return') p.holding = !!m.down
  if (op === 'ping' && !p.ping) {
    let id = E.hint(g, g.lines[m.n]) || E.target(g, p)
    if (id) {
      g.pings = g.pings.filter((q) => q.id !== id && q.by !== p.role)
      g.pings.push({ id, by: p.role, end: g.t + 60 })
      p.ping = 40
    }
  }
  if (op === 'use' && Number.isSafeInteger(m.seq) && m.seq > ws.seq) {
    ws.seq = m.seq
    if (
      typeof m.id !== 'string' ||
      !Object.hasOwn(E.devices, m.id) ||
      m.uid !== E.line(g, m.id)?.uid
    )
      return
    if (p.queue.length < 4 && E.reach(p, m.id)) {
      p.auto = null
      p.lag = r.mode === 'practice' ? 0 : ws.lag
      p.queue.push({
        id: m.id,
        uid: m.uid,
        mold: [1, 2, 3, 4].includes(m.mold) ? m.mold : 0,
        seq: ++serial,
      })
    }
  }
}
function serve() {
  const app = http.createServer((req, res) => {
    let f = req.url.split('?')[0].slice(1) || 'index.html'
    if (
      ![
        'index.html',
        'app.js',
        'style.css',
        'rules.json',
        'map.json',
        'art.js',
        'assets/night.webp',
        'assets/duck.svg',
        'assets/title.woff',
        'assets/jua.woff',
      ].includes(f)
    ) {
      res.writeHead(404)
      return res.end()
    }
    res.setHeader(
      'Content-Type',
      {
        html: 'text/html',
        webp: 'image/webp',
        svg: 'image/svg+xml',
        woff: 'font/woff',
        js: 'text/javascript',
        css: 'text/css',
        json: 'application/json',
      }[f.split('.').pop()] + '; charset=utf-8',
    )
    res.setHeader('Cache-Control', 'no-store')
    fs.readFile(f, (e, d) => {
      if (e) res.statusCode = 404
      res.end(d)
    })
  })
  const wss = new WebSocketServer({
    server: app,
    maxPayload: 2048,
    perMessageDeflate: { threshold: 400 },
    path: '/play',
  })
  wss.on('connection', (ws, req) => {
    if (req.headers.origin) {
      let origin = URL.canParse(req.headers.origin)
        ? new URL(req.headers.origin)
        : null
      if (
        !origin ||
        ![
          req.headers.host,
          req.headers['x-forwarded-host'],
          process.env.PUBLIC_HOST,
        ].includes(origin.host)
      )
        return ws.close()
    }
    ws.last = now()
    ws.seq = 0
    ws.quota = 100
    ws.entries = 10
    ws.on('pong', () => {
      ws.last = now()
      ws.lag = Math.min(3, Math.round((now() - ws.sent) / 100))
    })
    ws.on('error', () => detach(ws))
    ws.on('close', () => detach(ws))
    ws.on('message', (buf) => {
      if (--ws.quota < 0) return
      try {
        let m = JSON.parse(buf)
        if (m && typeof m.op === 'string') handle(ws, m)
      } catch (e) {
        err(ws, '요청을 확인하세요')
      }
    })
  })
  setInterval(() => {
    for (let ws of wss.clients) {
      if (now() - ws.last > 6000) {
        detach(ws)
        ws.terminate()
      } else {
        ws.entries = Math.min(10, ws.entries + 2)
        ws.quota = 100
        ws.sent = now()
        ws.ping()
      }
    }
  }, 2000)
  let tick = 0,
    next = performance.now() + 50
  setInterval(() => {
    if (performance.now() < next) return
    next += 50
    tick++
    if (performance.now() - next > 1000) next = performance.now() + 50
    for (let r of rooms.values()) {
      if (
        (r.off && now() - r.off > 600000) ||
        (['lobby', 'result'].includes(r.phase) && now() - r.last > 3600000) ||
        (r.mode === 'practice' &&
          !present(r.teams[0]) &&
          now() - r.teams[0].seats.find((s) => s.name).off > 120000)
      ) {
        closeRoom(r)
        continue
      }
      advance(r)
      if (tick % (r.phase === 'work' ? 2 : 5) === 0) {
        let list = summary(r)
        for (let k of [
          r.host,
          ...r.teams.flatMap((t) => t.seats.map((s) => s.key)),
        ]) {
          let ws = clients.get(k)
          if (ws) send(ws, snapshot(r, ws, list))
        }
      }
    }
    if (dirty || (tick % 100 === 0 && rooms.size)) save()
  }, 5)
  app.listen(port, '0.0.0.0', () => console.log('Night Shift', port))
}
if (require.main === module) serve()
module.exports = { advance, start, team, summary, clients }

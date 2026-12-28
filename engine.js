const map = require('./map.json'),
  R = require('./rules.json')
const devices = Object.fromEntries(
  map.devices.filter((d) => d.label).map((d) => [d.id, [d.x + 0.5, d.y + 0.5]]),
)
for (const k of ['oilW', 'oilE']) devices[k] = [map[k][0] + 0.5, 6.5]
const blocks = new Set(map.devices.map((d) => d.y * 24 + d.x))
const wall = (x, y) =>
  x < 1 ||
  x >= 23 ||
  y < 1 ||
  y >= 13 ||
  blocks.has(Math.floor(y) * 24 + Math.floor(x))
const oil = (p, k) =>
  map[k] && p.x >= map[k][0] && p.x < map[k][2] + 1 && p.y >= 5 && p.y < 9
function reach(p, id) {
  if (id.startsWith('oil')) return oil(p, id)
  const [x, y] = devices[id],
    dx = x - p.x,
    dy = y - p.y
  if (Math.hypot(dx, dy) > 1.55001) return false
  for (let i = 1; i < 20; i++) {
    // Use the same tile for a ray through an exact grid corner whether
    // approached by repeated movement or by a grid-centred path search.
    let a = p.x + (i * dx) / 20 + 1e-8,
      b = p.y + (i * dy) / 20 + 1e-8
    if (Math.floor(a) === Math.floor(x) && Math.floor(b) === Math.floor(y))
      return true
    if (wall(a, b)) return false
  }
  return true
}
function path(p, id) {
  const start = Math.floor(p.y) * 24 + Math.floor(p.x),
    q = [start],
    prev = new Map([[start, null]])
  for (const n of q) {
    let x = (n % 24) + 0.5,
      y = Math.floor(n / 24) + 0.5
    if (reach({ x, y }, id)) {
      let a = []
      for (let k = n; k !== null; k = prev.get(k))
        a.unshift([(k % 24) + 0.5, Math.floor(k / 24) + 0.5])
      // Already aligned with the outgoing corridor. A new destination
      // should not pull a moving worker backwards to the tile centre.
      if (
        a.length > 1 &&
        (Math.abs(p.x - a[1][0]) < 0.001 || Math.abs(p.y - a[1][1]) < 0.001)
      )
        a.shift()
      return a
    }
    for (const m of [n - 1, n + 1, n - 24, n + 24])
      if (!prev.has(m) && !wall(m % 24, Math.floor(m / 24))) {
        q.push(m)
        prev.set(m, n)
      }
  }
  return []
}
const incident = {
  FUSE: 'power',
  FIX_A: 'jamA',
  FIX_B: 'jamB',
  oilW: 'oilW',
  oilE: 'oilE',
}
const raw = ['P', 'G', 'C'],
  product = (p) => ['A', 'B'].includes(p.h[0])
// All teams share the simulation clock. Level changes replace the upcoming
// deck, never a partially assembled or carried product.
function updateLevel(g) {
  g.pairs ??= 0
  const levels = R.progression
  const schedule = g.practice
    ? levels.practice
    : g.quick
      ? levels.quick
      : levels.full[g.shift - 1]
  const i = schedule.findLastIndex(([start]) => start * 20 <= g.t)
  g.level = schedule[i][1]
  g.levelAt = schedule[i][0] * 20
  g.nextLevel = schedule[i + 1] ? schedule[i + 1][0] * 20 : null
  for (const l of g.lines) {
    l.deckAt = 0
    l.nextToy = deck(g, l)[0]
  }
}
function deck(g, l) {
  if (g.level === 1) return 'D'
  const r = R.shifts[R.progression.levels[g.level - 1].deck - 1]
  return r[l.id]
}
function create(
  shift,
  up,
  rotation,
  practice = false,
  lesson = false,
  quick = false,
  race = false,
) {
  const g = {
    shift,
    quick,
    practice,
    pairs: 0,
    up,
    t: 0,
    heat: 0,
    lock: false,
    cool: 0,
    events: {},
    lines: [],
    ps: [],
    points: 0,
    streak: 0,
    best: 0,
    ships: 0,
    lost: 0,
    hits: 0,
    tries: 0,
    wait: Array(9).fill(0),
    hot: 0,
    pings: [],
    log: [],
    bots: 0,
  }
  for (let i = 0; i < 4; i++) {
    let role = (i + rotation) % 4,
      s = map.spawn[role]
    g.ps.push({
      i,
      role,
      x: s.x + 0.5,
      y: s.y + 0.5,
      h: [],
      dx: 0,
      dy: 0,
      fx: 0,
      fy: 1,
      dash: 0,
      cd: 0,
      ret: 0,
      idle: 0,
      stats: Array(10).fill(0),
      ai: Array(10).fill(0),
      queue: [],
      ping: 0,
    })
  }
  updateLevel(g)
  if (lesson) g.nextLevel = null
  const bOpen =
    g.nextLevel ?? (R.progression.levels[g.level - 1].bDelay || 0) * 20
  g.lines = ['A', 'B'].map((id, i) => ({
    id,
    n: 0,
    stage: 0,
    m: 1,
    deckAt: 0,
    next: i ? (lesson ? null : bOpen) : 0,
  }))
  if (race) {
    g.race = { laps: [], faults: [], marks: [], finished: false }
    raceStart(g)
  } else open(g, g.lines[0])
  if (practice && lesson) g.lesson = lessonStep(g)
  return g
}
// Derive each hand-off from the actual duck order, never from elapsed time
// or a tap count. The single learner controls one of the four workers at a time.
function lessonStep(g) {
  const [line] = g.lines,
    [carrier, , tech, shipper] = g.ps
  const goal = (step, role, id) => ({ step, role, id })
  if (g.ships) return goal(11, 3, null)
  if (line.need.length) {
    if (!carrier.h.includes('P')) return goal(0, 0, 'P')
    if (!carrier.h.includes('G')) return goal(1, 0, 'G')
    return goal(2, 0, 'IN_A')
  }
  if (line.stage === 1) {
    if (!line.power)
      return tech.h.length ? goal(4, 2, 'POWER_A') : goal(3, 2, 'GEN')
    return goal(5, 1, 'PRESS_A')
  }
  if (line.stage === 2 && line.hit === null) return goal(6, 1, 'PRESS_A')
  if (!line.box)
    return shipper.h.length ? goal(8, 3, 'PACK_A') : goal(7, 3, 'BOX_S')
  if (line.stage !== 6) return goal(9, 3, 'PACK_A')
  return goal(10, 3, 'TRUCK')
}
// Split times use the authoritative 20 Hz clock. The round clock never
// jumps, even when a team advances while its opponents are still playing.
const raceTicks = R.race.seconds * 20,
  penalty = R.race.penaltySeconds * 20
const mission = (g) => R.race.stages[g.level - 1]
const quota = (g, l) => (mission(g)[l.id] ? mission(g).count : 0)
function raceStart(g) {
  g.level = g.race.laps.length + 1
  g.levelAt = g.t
  g.nextLevel = null
  g.race.counts = [0, 0]
  g.race.faults.push(0)
  g.heat = g.cool = 0
  g.lock = false
  g.events = {}
  g.pings = []
  for (const p of g.ps) {
    reset(p)
    const start = map.spawn[p.role]
    Object.assign(p, {
      x: start.x + 0.5,
      y: start.y + 0.5,
      fx: 0,
      fy: 1,
      h: [],
      idle: 0,
      cd: 0,
      ping: 0,
      until: 0,
      boost: false,
    })
  }
  for (const l of g.lines) {
    // Keep monotonically increasing order IDs so old taps cannot cross stages.
    Object.assign(l, { stage: 0, m: 1, deckAt: 0, next: null })
    if (quota(g, l)) open(g, l)
  }
}
function raceStep(g) {
  const race = g.race
  if (!g.lines.every((l, i) => race.counts[i] === quota(g, l))) return
  race.laps.push(g.t - g.levelAt + race.faults.at(-1) * penalty)
  if (race.laps.length === R.race.stages.length) {
    race.finished = true
    for (const p of g.ps) reset(p)
    return
  }
  raceStart(g)
}
function open(g, l) {
  let r = R.shifts[R.progression.levels[g.level - 1].deck - 1],
    seq = g.race ? mission(g)[l.id] : deck(g, l)
  // In a short session one old order may occupy A until the next level.
  // Give the new model to the first free line, without removing old work.
  if (
    (g.quick || g.practice) &&
    g.level >= 3 &&
    l.id === 'B' &&
    g.lines.every((line) => line.deckAt === 0)
  ) {
    const a = g.lines[0]
    l.deckAt = seq.indexOf(R.progression.levels[g.level - 1].toy)
    a.deckAt = 1
    a.nextToy = deck(g, a)[1]
  }
  const toy = R.recipes.find((v) => v.id === seq[l.deckAt % seq.length])
  let limit = (toy.weight === 'heavy' ? r.heavySeconds : r.lightSeconds) * 20
  Object.assign(l, {
    n: l.n + 1,
    uid: l.id + (l.n + 1),
    toy,
    nextToy: seq[(l.deckAt + 1) % seq.length],
    deckAt: l.deckAt + 1,
    // A change of level never changes a cart already on the production line.
    rail: g.level,
    travel: Math.round(
      R.assembly.ticks[g.level - 1] * (g.up.includes(4) ? 0.6 : 1),
    ),
    feed: 0,
    cargo: '',
    fitted: 0,
    part: null,
    scan: toy.weight === 'heavy',
    secondPack: toy.id === 'K' && R.production.rocketPacks === 2,
    limit,
    end: g.practice ? null : g.t + limit,
    stage: 1,
    need: raw.flatMap((k) => Array(toy[k]).fill(k)),
    power: false,
    box: false,
    hit: null,
    op: -1,
    progress: 0,
    owner: -1,
  })
}
const line = (g, id) => g.lines.find((l) => id.endsWith('_' + l.id))
const ready = (l) =>
  l.stage === 1 && !l.feed && !l.need.length && l.power && l.m === l.toy.mold
const heat = (g, l) => l.toy.heat - (g.up.includes(3) ? 6 : 0)
const busy = (g, id) => g.ps.some((p) => p.job?.id === id)
function message(g, p, s) {
  p.msg = s
  p.until = g.t + 40
}
function log(g, s) {
  g.log.unshift([g.t, s])
  g.log.length = Math.min(g.log.length, 4)
}
function recall(g, p) {
  if (product(p)) {
    let l = g.lines.find((l) => l.id === p.h[0])
    l.stage = 5
    l.owner = -1
    p.h = []
  }
}
function reset(p) {
  Object.assign(p, {
    dx: 0,
    dy: 0,
    dash: 0,
    job: null,
    auto: null,
    ret: 0,
    queue: [],
    holding: false,
  })
}
function requiresScan(g, p) {
  return product(p) && g.lines.some((l) => l.id === p.h[0] && l.scan)
}
function assemblyTarget(g, l) {
  return l?.stage === 3 && l.part && !g.events.power && !g.events['jam' + l.id]
    ? 'FIT' + l.part + '_' + l.id
    : null
}
function valid(g, p, id) {
  let l = line(g, id),
    h = p.h[0],
    empty = !h
  if (incident[id]) return !!g.events[incident[id]] && empty
  if (g.level === 1 && (id === 'C' || id === 'BOX_H')) return false
  if (raw.includes(id))
    return empty || (p.role === 0 && raw.includes(h) && p.h.length === 1)
  if (id.startsWith('BOX')) return empty
  if (id === 'SCAN') return requiresScan(g, p) && !busy(g, 'SCAN')
  if (id === 'TRUCK') return product(p) && !requiresScan(g, p)
  if (id === 'GEN' || id === 'COOL')
    return empty && !g.events.power && (id === 'GEN' || (g.heat > 0 && !g.cool))
  if (!l?.stage) return false
  if (id.startsWith('FIT')) return empty && assemblyTarget(g, l) === id
  if (id.startsWith('IN'))
    return l.stage === 1 && p.h.some((k) => l.need.includes(k))
  if (id.startsWith('POWER')) return l.stage === 1 && !l.power && h === 'PACK'
  if (id.startsWith('PACK'))
    return empty
      ? l.stage === 5 || (l.stage === 4 && l.box)
      : !l.box && h === l.toy.box
  if (id.startsWith('PRESS'))
    return l.stage === 2
      ? l.op === p.i && l.hit === null
      : empty && ready(l) && !g.lock && !g.events.power
  return false
}
function target(g, p) {
  let candidates = Object.keys(devices).filter(
    (id) =>
      (!id.startsWith('FIT') || valid(g, p, id)) &&
      !(id === 'SCAN' && g.level < 3) &&
      !(g.level === 1 && id.endsWith('_B')) &&
      reach(p, id) &&
      (!incident[id] || g.events[incident[id]]),
  )
  function rank(id) {
    let [x, y] = devices[id],
      dx = x - p.x,
      dy = y - p.y,
      d = Math.hypot(dx, dy)
    // On a diagonal approach the empty power socket can be just as
    // close as the press. Prefer an actionable mould change when empty.
    const setup =
      id.startsWith('PRESS') &&
      !p.h.length &&
      line(g, id).stage === 1 &&
      line(g, id).m !== line(g, id).toy.mold
    return (
      (valid(g, p, id) || setup
        ? id.startsWith('PRESS') && line(g, id).stage === 2
          ? 0
          : p.h.length && !raw.includes(id)
            ? 1
            : incident[id]
              ? 2
              : 3
        : 4) *
        10 -
      (dx * p.fx + dy * p.fy) / (d || 1) +
      d * 0.001
    )
  }
  return candidates.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))[0]
}
function mark(p, i, n = 1) {
  ;(p.bot ? p.ai : p.stats)[i] += n
}
function job(g, p, id, sec) {
  if (busy(g, id)) return message(g, p, '다른 작업자가 사용 중')
  p.job = { id, left: Math.round(sec * 20), total: Math.round(sec * 20) }
}
function use(g, p, id, uid, mold) {
  if (p.job) {
    p.job = null
    return
  }
  if (!Object.hasOwn(devices, id) || !reach(p, id))
    return message(g, p, '설비 가까이 이동하세요')
  let l = line(g, id),
    h = p.h[0],
    tech = p.role === 2
  p.until = 0
  if (l && uid !== l.uid) return message(g, p, '주문이 바뀌었어요')
  if (mold && id.startsWith('PRESS') && l.stage === 1) {
    if (!g.lesson && mold > g.level)
      return message(g, p, '아직 열리지 않은 금형이에요')
    l.m = mold
    return
  }
  if (!valid(g, p, id)) {
    let reason = h
      ? '다른 짐은 반납을 길게 눌러 돌려주세요'
      : '지금 사용할 수 없어요'
    if (g.level === 1 && (id === 'C' || id === 'BOX_H'))
      reason = '로봇 주문이 열리면 사용할 수 있어요'
    else if (l && !l.stage) reason = '다음 주문 대기'
    else if (id.startsWith('FIT'))
      reason = h
        ? '빈손으로 조립하세요'
        : g.events.power
          ? '차단기를 복구하세요'
          : g.events['jam' + l.id]
            ? '레일을 수리하세요'
            : l.part
              ? l.id + ' · ' + R.assembly.parts[l.part] + '부터 조립하세요'
              : '조립 신호를 기다리세요'
    else if (id.startsWith('PRESS') && l.feed)
      reason = '원료가 레일로 이동 중이에요'
    else if (id === 'SCAN')
      reason = requiresScan(g, p)
        ? '검수대 사용 중'
        : '금형 3·4번 완제품을 가져오세요'
    else if (requiresScan(g, p)) reason = '먼저 오른쪽 아래 검수대에 들르세요'
    else if (product(p)) reason = '완제품은 오른쪽 트럭으로 옮기세요'
    else if (id === 'TRUCK') reason = '포장대에서 완제품을 먼저 가져오세요'
    else if (id === 'COOL' && !h)
      reason = g.events.power
        ? '차단기를 먼저 복구하세요'
        : g.cool
          ? '냉각기 충전 중'
          : '이미 시원해요'
    else if (id === 'GEN' && !h) reason = '정전 중 · 차단기를 복구하세요'
    else if (id.startsWith('IN'))
      reason = l.need.length
        ? '필요한 원료 · ' + l.need.map((k) => R.materials[k]).join(' ')
        : '원료 투입 완료'
    else if (id.startsWith('POWER'))
      reason =
        l.power || l.stage > 1
          ? '이미 전원이 연결됐어요'
          : '충전기에서 팩을 가져오세요'
    else if (id.startsWith('PRESS'))
      reason =
        l.stage !== 1
          ? '가공 중이거나 완료됨'
          : h
            ? '빈손으로 가동하세요'
            : g.lock
              ? '냉각이 필요해요'
              : g.events.power
                ? '정전 중'
                : l.m !== l.toy.mold
                  ? '숫자 ' + l.toy.mold + '번으로 금형 변경'
                  : l.need.length
                    ? '원료 부족'
                    : '충전팩 필요'
    else if (id.startsWith('PACK'))
      reason = l.box
        ? '제품 도착 대기'
        : (l.toy.box === 'H' ? '완충' : '일반') + ' 상자 필요'
    message(g, p, reason)
    return
  }
  p.ret = 0
  p.holding = false
  p.idle = 0
  if (incident[id]) {
    let s =
      id === 'FUSE' ? [2.5, 4] : id.startsWith('FIX') ? [1.8, 3] : [1.5, 2.5]
    job(g, p, id, s[tech ? 0 : 1] - (g.up.includes(6) ? 0.6 : 0))
  } else if (raw.includes(id)) p.h.push(id)
  else if (id.startsWith('BOX')) p.h.push(id.at(-1))
  else if (id.startsWith('FIT')) {
    l.fitted++
    const name = R.assembly.parts[l.part]
    l.part = null
    message(g, p, name + ' 장착! ' + l.fitted + '/' + l.toy.fit.length)
    if (l.fitted === l.toy.fit.length)
      log(g, l.id + ' ' + l.toy.label + ' 조립 완료')
  } else if (id === 'SCAN') job(g, p, id, R.production.scanSeconds)
  else if (id === 'GEN') job(g, p, id, tech ? 1.5 : 2.4)
  else if (id === 'COOL') job(g, p, id, tech ? 1.6 : 2.6)
  else if (id.startsWith('IN')) {
    let batch = ''
    p.h = p.h.filter((k) => {
      let j = l.need.indexOf(k)
      if (j < 0) return true
      l.need.splice(j, 1)
      batch += k
      mark(p, 1)
      return false
    })
    if (l.rail >= 3) {
      l.cargo = (l.feed ? l.cargo : '') + batch
      l.feed = R.assembly.feedTicks[l.rail - 1]
    }
  } else if (id.startsWith('POWER')) {
    if (l.secondPack) {
      l.secondPack = false
      message(g, p, '로켓 충전 1/2 · 팩 하나 더!')
    } else l.power = true
    p.h = []
    mark(p, 4)
  } else if (id.startsWith('PRESS')) {
    if (l.stage === 1) {
      l.stage = 2
      l.op = p.i
      l.power = false
      mark(p, 2)
    } else if (!p.bot && !g.events.power && l.progress >= 10) {
      let v = l.progress - Math.min(3, p.lag || 0)
      if (v < 10) return
      l.hit =
        Math.abs(v - 40) <= (p.role === 1 ? 12 : 8) + (g.up.includes(2) ? 4 : 0)
      g.tries++
      mark(p, 9)
      if (l.hit) {
        g.hits++
        mark(p, 3)
      }
      message(
        g,
        p,
        l.hit
          ? '★ 정밀 성공'
          : v < 40
            ? '조금 빨랐어요 · 다음엔 늦게!'
            : '조금 늦었어요 · 다음엔 빨리!',
      )
    }
  } else if (id.startsWith('PACK')) {
    if (h) {
      p.h = []
      l.box = true
    } else if (l.stage === 5) {
      l.stage = 6
      l.owner = p.i
      p.h = [l.id]
    } else
      job(
        g,
        p,
        id,
        g.up.includes(5) ? (p.role === 3 ? 0.8 : 1.4) : p.role === 3 ? 1.2 : 2,
      )
  } else if (id === 'TRUCK') {
    let o = g.lines.find((x) => x.id === h)
    if (o.stage === 6 && o.owner === p.i) o.ship = true
  }
}
function finish(g, p) {
  let id = p.job.id
  p.job = null
  if (id === 'SCAN') {
    const l = g.lines.find(
      (l) => l.id === p.h[0] && l.stage === 6 && l.owner === p.i,
    )
    if (l?.scan) {
      l.scan = false
      message(g, p, '검수 통과 · 트럭으로!')
    }
  } else if (id === 'GEN') p.h = ['PACK']
  else if (id === 'COOL') {
    g.heat = Math.max(0, g.heat - 40)
    g.cool = 120
    mark(p, 5)
  } else if (incident[id]) {
    if (g.events[incident[id]]) {
      delete g.events[incident[id]]
      mark(p, 6)
      log(g, '수리 완료')
    }
  } else {
    let l = line(g, id)
    l.stage = 6
    l.owner = p.i
    p.h = [l.id]
    p.idle = 0
    mark(p, 7)
  }
}
function close(g, l) {
  if (l.ship) {
    let points =
      g.practice || g.race
        ? 0
        : l.toy.basePoints +
          Math.floor((20 * (l.end - g.t)) / l.limit) +
          (l.hit ? 15 : 0) +
          5 * Math.min(5, g.streak)
    const paired = g.level === 4 && g.duo?.id !== l.id && g.duo?.end >= g.t
    if (!g.race && g.level === 4) {
      if (paired) {
        g.pairs++
        if (!g.practice) points += R.score.pairBonus
        g.duo = null
      } else g.duo = { id: l.id, end: g.t + R.score.pairWindow * 20 }
    }
    g.points += points
    g.best = Math.max(g.best, ++g.streak)
    g.ships++
    if (g.race) {
      g.race.counts[l.id === 'B' ? 1 : 0]++
      g.race.marks.push(g.t)
    }
    mark(g.ps[l.owner], 8)
    log(
      g,
      (paired ? '★ 묶음' : l.id + ' ' + l.toy.label) +
        ' 출고 ' +
        (g.practice || g.race ? '완료' : '+' + points),
    )
  } else {
    g.lost++
    g.streak = 0
    g.points = Math.max(0, g.points - 20)
    if (g.race) g.race.faults[g.level - 1]++
    log(
      g,
      l.id + ' 주문 만료' + (g.race ? ' +' + R.race.penaltySeconds + '초' : ''),
    )
  }
  for (let p of g.ps) {
    if (p.h[0] === l.id) {
      if (p.job?.id === 'SCAN') p.job = null
      if (p.auto?.id === 'SCAN' || p.auto?.id === 'TRUCK') p.auto = null
      p.h = []
    }
    if (p.job?.id === 'PACK_' + l.id) p.job = null
  }
  l.ship = false
  l.part = null
  l.feed = 0
  l.cargo = ''
  l.stage = 0
  l.next =
    g.race && g.race.counts[l.id === 'B' ? 1 : 0] >= quota(g, l)
      ? null
      : g.t + 40
}
function goal(g, p) {
  let h = p.h[0],
    ls = g.lines.filter((l) => l.stage).sort((a, b) => a.end - b.end),
    jobs = ls.filter((l) => l.stage === 1)
  if (product(p)) return requiresScan(g, p) ? 'SCAN' : 'TRUCK'
  if (raw.includes(h) || (!h && p.role === 0)) {
    for (let l of jobs) {
      let need = l.need.slice(),
        matched = false
      for (let k of p.h)
        if (need.includes(k)) {
          need.splice(need.indexOf(k), 1)
          matched = true
        }
      if (need.length && valid(g, p, need[0]) && (!h || matched)) return need[0]
      if (matched) return 'IN_' + l.id
    }
  }
  if (h) {
    for (let l of ls)
      for (let k of ['IN_', 'PACK_', 'POWER_'])
        if (valid(g, p, k + l.id)) return k + l.id
    return 'return'
  }
  let fixes = Object.keys(incident).filter(
    (id) =>
      valid(g, p, id) &&
      !busy(g, id) &&
      !(g.practice && id === 'FIX_A' && g.t < 1360),
  )
  let pending =
    g.heat + ls.reduce((a, l) => a + (l.stage === 2 ? heat(g, l) : 0), 0)
  let risk = jobs.some((l) => pending + heat(g, l) >= 100)
  let cool = valid(g, p, 'COOL') && !busy(g, 'COOL')
  if (p.role === 1) {
    for (const l of ls) if (assemblyTarget(g, l)) return assemblyTarget(g, l)
    for (let l of jobs) {
      if (l.m !== l.toy.mold) return 'PRESS_' + l.id
      if (ready(l) && !g.events.power && !g.lock && pending + heat(g, l) < 100)
        return 'PRESS_' + l.id
    }
    if ((g.lock || risk) && cool && p.idle >= 80) return 'COOL'
  }
  if (p.role === 2) {
    if (fixes.includes('FUSE')) return 'FUSE'
    if (cool && (g.lock || risk)) return 'COOL'
    for (let l of ls)
      if ((l.stage === 3 || l.feed) && fixes.includes('FIX_' + l.id))
        return 'FIX_' + l.id
    if (jobs.some((l) => !l.power) && valid(g, p, 'GEN') && !busy(g, 'GEN'))
      return 'GEN'
    if (fixes.length) return fixes[0]
    if (cool && g.heat >= 70) return 'COOL'
  }
  if (p.role === 3) {
    for (let n of [5, 4])
      for (let l of ls)
        if (
          l.stage === n &&
          valid(g, p, 'PACK_' + l.id) &&
          !busy(g, 'PACK_' + l.id)
        )
          return 'PACK_' + l.id
    for (let l of ls) if (!l.box) return 'BOX_' + l.toy.box
  }
  if (p.idle >= 60) {
    let request = g.pings.find(
      (q) => valid(g, p, q.id) && !busy(g, q.id) && !incident[q.id],
    )
    if (request) return request.id
    if (fixes.length) return fixes[0]
    if (!g.practice) {
      for (const l of ls) {
        const id = assemblyTarget(g, l)
        if (id && !g.ps.some((q) => q !== p && q.auto?.id === id)) return id
      }
      let l = jobs.find(
        (l) =>
          l.need.length &&
          !g.ps.some(
            (a) =>
              a.h.some((k) => l.need.includes(k)) || a.auto?.id === l.need[0],
          ),
      )
      if (l) return l.need[0]
      l = ls.find(
        (l) =>
          !l.box &&
          !g.ps.some(
            (a) => a.h[0] === l.toy.box || a.auto?.id === 'BOX_' + l.toy.box,
          ),
      )
      if (l) return 'BOX_' + l.toy.box
    }
  }
}
function routeHelper(g, p, id, uid) {
  if (!p.bot || !Object.hasOwn(devices, id)) return
  if (p.job?.id === id || (p.auto?.id === id && p.auto.uid === uid)) return
  p.auto = { id, uid, route: path(p, id) }
  p.dx = p.dy = 0
  p.holding = false
  p.job = null
}
function walk(p, x, y) {
  for (let a = Math.floor(x - 0.3); a <= Math.floor(x + 0.3); a++)
    for (let b = Math.floor(y - 0.3); b <= Math.floor(y + 0.3); b++) {
      if (
        wall(a, b) &&
        Math.hypot(
          Math.max(a - x, 0, x - a - 1),
          Math.max(b - y, 0, y - b - 1),
        ) < 0.29999
      )
        return false
    }
  p.x = x
  p.y = y
  return true
}
function move(g, p) {
  p.idle++
  if (p.cd) p.cd--
  if (p.ping) p.ping--
  if (p.bot && !g.lesson && !p.job && g.t % 6 === 1) {
    let id = goal(g, p)
    p.holding = id === 'return'
    if (!id || p.holding) p.auto = null
    else if (p.auto?.id !== id || p.auto.uid !== line(g, id)?.uid)
      routeHelper(g, p, id, line(g, id)?.uid)
  }
  let dx = p.dx,
    dy = p.dy,
    speed = ((g.up.includes(1) ? 4.6 : 4) * (p.bot ? 0.85 : 1)) / 20
  let oily = () => ['oilW', 'oilE'].some((k) => g.events[k] && oil(p, k))
  // Discard legacy routes on restored seats. Humans only move with input.
  if (!p.bot) p.auto = null
  if (p.auto) {
    let { route, id, uid } = p.auto
    if (reach(p, id)) {
      p.auto = null
      let l = line(g, id)
      p.queue.push({
        id,
        uid,
        mold:
          p.bot &&
          id.startsWith('PRESS') &&
          l?.stage === 1 &&
          l.m !== l.toy.mold
            ? l.toy.mold
            : 0,
      })
    } else {
      while (
        route.length &&
        Math.hypot(route[0][0] - p.x, route[0][1] - p.y) < 0.01
      )
        route.shift()
      if (!route.length) p.auto = null
      else {
        // Keep helpers at walking speed across collinear cell centres.
        // At a corner the exact waypoint still matters for collision.
        if (
          route.length > 1 &&
          Math.hypot(route[0][0] - p.x, route[0][1] - p.y) < speed
        ) {
          const [[x, y], [nx, ny]] = route
          if (
            (x === nx && Math.abs(x - p.x) < 0.001) ||
            (y === ny && Math.abs(y - p.y) < 0.001)
          )
            route.shift()
        }
        dx = route[0][0] - p.x
        dy = route[0][1] - p.y
        speed = Math.min(speed, Math.hypot(dx, dy))
      }
    }
  }
  let d = Math.hypot(dx, dy)
  if (d) {
    p.fx = dx / d
    p.fy = dy / d
  }
  if (p.boost && !p.cd && !oily()) {
    p.dash = 4
    p.cd = 80
    p.dashX = p.fx
    p.dashY = p.fy
  }
  p.boost = false
  if (d || p.dash) {
    p.job = null
    p.ret = 0
    let dash = p.dash > 0
    if (dash) {
      p.fx = p.dashX
      p.fy = p.dashY
      p.dash--
      speed = 0.4
    } else if (oily()) speed *= 0.55
    let x = p.x,
      y = p.y
    for (let i = 0; i < 4; i++) {
      if (dash) {
        if (
          !walk(p, p.x + (p.fx * speed) / 4, p.y + (p.fy * speed) / 4) ||
          oily()
        ) {
          p.dash = 0
          break
        }
      } else {
        walk(p, p.x + (p.fx * speed) / 4, p.y)
        walk(p, p.x, p.y + (p.fy * speed) / 4)
      }
    }
    if (x !== p.x || y !== p.y) p.idle = 0
  } else if (p.holding && p.h.length && !product(p)) {
    if (++p.ret >= 14) {
      p.until = 0
      p.h.pop()
      p.ret = 0
      p.holding = false
    }
  } else p.ret = 0
}
function hint(g, l) {
  if (!l?.stage) return
  if (g.events.power) return 'FUSE'
  if (g.events['jam' + l.id]) return 'FIX_' + l.id
  if (g.lock && l.stage === 1) return 'COOL'
  if (l.stage === 1)
    return l.need.length
      ? 'IN_' + l.id
      : !l.power
        ? 'POWER_' + l.id
        : 'PRESS_' + l.id
  if (assemblyTarget(g, l)) return assemblyTarget(g, l)
  if (l.stage === 6) return l.scan ? 'SCAN' : 'TRUCK'
  return 'PACK_' + l.id
}
function step(g, live = true) {
  if (g.race?.finished || (g.race && g.t >= raceTicks)) return
  g.t++
  if (!g.lesson && (!g.level || g.t === g.nextLevel)) updateLevel(g)
  if (g.duo && g.duo.end < g.t) g.duo = null
  let power = !g.events.power
  if (g.cool) g.cool--
  g.pings = g.pings.filter((q) => q.end > g.t)
  if (live)
    for (let p of g.ps) {
      mark(p, 0)
      if (p.bot) g.bots++
      move(g, p)
      if (p.job && p.queue.length) {
        p.job = null
        p.queue = []
      }
      if (p.job && --p.job.left <= 0) finish(g, p)
    }
  if (power && g.t % 20 === 0) g.heat = Math.max(0, g.heat - 1)
  for (let l of g.lines) {
    if (!power) continue
    if (l.stage === 1 && l.feed && !g.events['jam' + l.id] && --l.feed === 0)
      l.cargo = ''
    // Let a first-time operator read the prompt without missing the bonus.
    if (g.lesson && l.stage === 2 && l.hit === null && l.progress >= 40)
      continue
    if (l.stage === 2 && ++l.progress === 80) {
      l.stage = 3
      l.progress = 0
      g.heat += heat(g, l)
    } else if (l.stage === 3 && !g.events['jam' + l.id] && !l.part) {
      const travel = l.travel ?? (g.up.includes(4) ? 24 : 40)
      const parts = l.toy.fit || ''
      l.progress++
      if (
        l.fitted < parts.length &&
        l.progress >= Math.ceil((travel * (l.fitted + 1)) / (parts.length + 1))
      ) {
        // Pause on each module until a free-handed player at the right
        // station fits it. Repeated commands cannot skip the next stop.
        l.part = parts[l.fitted]
      } else if (l.progress >= travel) {
        l.stage = 4
        l.progress = 0
      }
    }
  }
  if (!g.lesson && g.practice && g.t === 1500) g.heat = Math.max(g.heat, 85)
  g.heat = Math.min(100, g.heat)
  if (g.heat === 100) g.lock = true
  if (g.heat <= 60) g.lock = false
  if (g.lock) g.hot++
  for (let k in g.events) if (g.events[k] <= g.t) delete g.events[k]
  let schedule = g.race
    ? mission(g).events
    : g.lesson
      ? []
      : g.practice
        ? [{ event: 'jamA', atSecond: 60 }]
        : g.quick
          ? R.progression.quickEvents
          : R.shifts[g.shift - 1].events
  for (let { atSecond, event } of schedule)
    if (atSecond * 20 + (g.race ? g.levelAt : 0) === g.t)
      g.events[event] =
        g.t + (event === 'power' ? 360 : event.startsWith('jam') ? 440 : 400)
  for (let p of g.ps)
    if (
      p.job &&
      ((incident[p.job.id] && !g.events[incident[p.job.id]]) ||
        (g.events.power && ['GEN', 'COOL'].includes(p.job.id)))
    )
      p.job = null
  if (live) {
    let actions = g.ps
      .flatMap((p) => p.queue.splice(0).map((a) => ({ p, a })))
      .sort((x, y) => (x.a.seq || Infinity) - (y.a.seq || Infinity))
    for (let { p, a } of actions) use(g, p, a.id, a.uid, a.mold)
  }
  const end = g.race ? raceTicks : g.practice ? 2400 : 3600
  for (let l of g.lines) if (l.ship) close(g, l)
  if (g.race) raceStep(g)
  if (g.lesson) {
    const next = lessonStep(g)
    const worker = g.ps[g.lesson.role]
    if (worker.job || next.step === 6) worker.dx = worker.dy = 0
    if (g.lesson.role !== next.role) reset(worker)
    g.lesson = next
    // No deadlines, additional orders, incidents or automatic product returns.
    return
  }
  for (let l of g.lines) {
    if (g.t === end && !g.race) {
      l.stage = 0
      continue
    }
    if (l.stage && l.end && l.end <= g.t) close(g, l)
    if (
      !l.stage &&
      l.next != null &&
      l.next <= g.t &&
      live &&
      (g.race ? end > g.t : end - g.t >= R.clock.minNewOrderTime * 20)
    )
      open(g, l)
    let i =
      l.stage === 1
        ? ready(l) && !power
          ? 0
          : ready(l) && g.lock
            ? 1
            : l.need.length
              ? 2
              : !l.power
                ? 3
                : l.m !== l.toy.mold
                  ? 4
                  : 5
        : (l.stage === 2 && !power) ||
            (l.stage === 3 && (!power || g.events['jam' + l.id]))
          ? 0
          : l.stage === 4
            ? !l.box
              ? 6
              : !busy(g, 'PACK_' + l.id)
                ? 7
                : -1
            : l.stage === 5
              ? 8
              : -1
    if (i >= 0) g.wait[i]++
  }
  for (let p of g.ps) if (product(p) && p.idle >= 160) recall(g, p)
}
module.exports = {
  raceTicks,
  penalty,
  create,
  step,
  move,
  devices,
  reach,
  path,
  valid,
  reset,
  recall,
  target,
  line,
  hint,
  goal,
}

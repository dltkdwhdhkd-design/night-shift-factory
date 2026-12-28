const $ = (id) => document.getElementById(id),
  modal = $('modal'),
  btn = (s, f, cls = '', disabled = false) =>
    '<button class="' +
    cls +
    '" onclick="' +
    f +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    s +
    '</button>'
let ws,
  map,
  rules,
  state,
  previous,
  since = 0,
  blendFrom = [],
  lastPaint = [],
  blendMs = 100,
  seq = 0,
  retry = true,
  keys = {},
  auto = false,
  lastView = 0,
  lastUI = '',
  seatFrom = null,
  low = window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  audio,
  vol = 0,
  toastTimer,
  choices = [],
  oldPhase = ''
const send = (op, fields = {}) => {
  // A late command from the former seat must not operate the new station.
  const place =
    state && !state.teacher && state.mode !== 'practice'
      ? state.a * 4 + state.b
      : undefined
  if (ws?.readyState === 1) ws.send(JSON.stringify({ op, place, ...fields }))
  else toast('연결을 기다려 주세요')
}
const sec = (n) => Math.ceil(n / 20),
  clock = (n) =>
    Math.floor(sec(n) / 60) + ':' + String(sec(n) % 60).padStart(2, '0')
function portrait(i) {
  return '<i class="avatar role' + i + '" aria-hidden="true"></i>'
}
const help = [
  '판재와 기어를 집고 A 투입구 옆에서 사용하세요.',
  'A 프레스를 가동하고 아래 바늘이 초록색에 오면 누르세요.',
  '충전에서 팩을 만들고 A 전원에 연결하세요.',
  '일반 상자를 A 포장대에 놓고 제품 도착 후 포장하세요.',
]
const upgrades = [
  '',
  '운반 레일 · 속도 4 → 4.6',
  '정밀 센서 · 양끝 +0.2초',
  '단열 코팅 · 발열 −6',
  '고속 벨트 · 2 → 1.2초',
  '포장 지그 · 출고 1.2 → 0.8초',
  '공용 수리함 · 복구 −0.6초',
]
function toast(s) {
  let el = modal.open ? modal.querySelector('.error') : $('toast')
  if (!el) return
  el.hidden = false
  el.textContent = s
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.hidden = true), 3000)
}
modal.addEventListener('close', () => {
  if (!modal.open && !state) ws?.cancelPending?.()
  if (!modal.open && state?.teacher && seatFrom && $('seatRoster')) {
    seatFrom = null
    render()
  }
})
window.addEventListener('pageshow', (event) => {
  if (event.persisted && ws?.readyState === 3) location.reload()
})
function connectionMessage(message, failed = false) {
  if (!modal.open) {
    toast(message)
    if (!failed && state && !state.teacher) {
      clearTimeout(toastTimer)
      $('toast').dataset.reconnect = '1'
    }
    return
  }
  const el = modal.querySelector('.error')
  if (!el) return
  $('retrySeat')?.remove()
  clearTimeout(toastTimer)
  el.hidden = false
  el.classList.toggle('connecting', !failed)
  el.textContent = message
  el.scrollIntoView({ block: 'nearest' })
}
function show(title, html) {
  release()
  modal.innerHTML =
    btn('×', 'modal.close()', 'x') +
    '<h2>' +
    title +
    '</h2>' +
    html +
    '<div class="error bad" role="alert" hidden></div>'
  if (!modal.open) modal.showModal()
}
function beep(n = 660, delay = 0) {
  if (!vol || !audio) return
  const a = audio.createOscillator(),
    v = audio.createGain(),
    t = audio.currentTime + delay
  a.frequency.value = n
  a.connect(v)
  v.connect(audio.destination)
  v.gain.setValueAtTime(0, t)
  v.gain.linearRampToValueAtTime(vol * 0.12, t + 0.008)
  v.gain.exponentialRampToValueAtTime(0.001, t + 0.22)
  a.start(t)
  a.stop(t + 0.23)
}
function chime(...tones) {
  tones.forEach((n, i) => beep(n, i * 0.09))
}
function feedback(before, s) {
  const g = s.g
  if (!vol || g.t <= before.t || s.paused || s.resume) return
  if (g.level > before.level) return chime(523, 659, 784, 1047, 1319)
  if (g.pairs > before.pairs) return chime(784, 1047, 1319, 1568)
  if (g.ships > before.ships)
    return chime(523, 659, 784, g.streak > 1 ? 1319 : 1047)
  if (g.lost > before.lost) return chime(330, 220)
  if (Object.keys(g.events).some((k) => !before.events[k]))
    return chime(196, 247)
  if (g.hits > before.hits) return chime(784, 1175)
  if (g.tries > before.tries) return chime(440, 330)
  const p = g.ps[s.b]
  if (
    p &&
    g.pings.some(
      (q) =>
        q.by !== p.role &&
        !before.pings.some((b) => b.end === q.end && b.by === q.by),
    )
  )
    return chime(587, 880)
  if (
    g.lines.some(
      (l, i) =>
        l.stage &&
        l.end &&
        l.end - g.t <= 200 &&
        l.end - before.t > 200 &&
        l.uid === before.lines[i].uid,
    )
  )
    return chime(392, 392)
  if (
    !g.lesson &&
    s.phase === 'work' &&
    sec(s.left) <= 3 &&
    sec(s.left) < sec(state.left)
  )
    return beep(493)
  if (!p) return
  if (g.lesson && g.lesson.role !== before.lesson.role) return chime(659, 880)
  const prior = before.ps[s.b]
  if (p.h.length > prior.h.length) return beep(880)
  if (p.h.length < prior.h.length) return beep(587)
}
function sound() {
  audio ??= new AudioContext()
  audio.resume()
  vol = vol ? 0 : 0.6
  document.querySelectorAll('.sound').forEach((x) => {
    const name = vol ? '음향 끄기' : '음향 켜기'
    const icon = x.querySelector('use')
    if (icon) {
      icon.setAttribute('href', vol ? '#volume' : '#muted')
      x.setAttribute('aria-label', name)
      x.title = name
    } else x.textContent = name
  })
  beep()
}
// One duck, four jobs. The simulation reports the next task only after the
// previous one has actually finished, including all walking and machine time.
const handoff = [0, 2, 1, 3]
const training = [
  ['판재 줍기', '왼쪽 위 판재 옆으로 직접 이동하세요.'],
  ['기어 줍기', '운반 담당은 재료 두 개를 한 번에 들어요. 기어도 챙기세요.'],
  ['A 투입구에 넣기', '초록색 A 투입구에 판재와 기어를 함께 넣으세요.'],
  ['충전팩 만들기', '이제 정비 토끼 차례예요. 중앙 충전기에서 팩을 만드세요.'],
  ['A 전원 연결하기', '충전팩을 A 프레스 오른쪽 전원에 꽂으세요.'],
  ['A 프레스 가동하기', '가공 담당으로 바뀌었어요. 오리는 금형 1번이에요.'],
  [
    '정밀 누르기',
    '아래 바늘이 초록색에 오면 바를 눌러요. 실전에서는 보너스 15점!',
  ],
  [
    '일반 상자 가져오기',
    '정밀 성공! 출고 강아지로 오른쪽 일반 상자를 가져오세요.',
  ],
  ['A 포장대에 놓기', '제품이 오기 전에 상자를 미리 올려도 돼요.'],
  ['오리 포장하기', '상자와 오리가 모두 준비됐어요. A 포장대를 다시 누르세요.'],
  ['트럭에 싣기', '완제품을 오른쪽 트럭에 실어야 점수를 받아요.'],
  ['출고 완료!', '네 작업자가 힘을 모아 첫 장난감을 보냈어요.'],
]
// Keep an invited student's draft in memory while the lesson is running.
let afterLesson = null,
  joinDraft = null
function startLesson() {
  if (state) return
  ws?.cancelPending?.()
  if (modal.open && $('code') && $('nick')) {
    joinDraft = { code: $('code').value, nick: $('nick').value }
  } else if (!joinDraft && /^#join=\d{4}(?:\d{2})?$/.test(location.hash)) {
    joinDraft = { code: location.hash.slice(6), nick: '' }
  }
  hoverId = ''
  send('practice', { role: 0, lesson: true })
}
function exitLesson(next = null) {
  afterLesson = next
  send('leave')
}
function lessonMenu() {
  show(
    '튜토리얼',
    '<p>시간 제한 없이 네 역할을 바꿔 맡으며 오리 한 개를 완성하세요. 조이스틱이나 방향키로 노란 설비 옆까지 이동하고, 멈춘 뒤 사용 버튼이나 Space를 누르세요.</p>' +
      btn('계속하기', 'modal.close()', 'gold wide') +
      btn('처음부터 다시', "modal.close();send('restartLesson')", 'wide') +
      btn('메인으로', 'exitLesson()', 'wide'),
  )
}
function lessonInvite() {
  if (state) return ''
  return btn(
    '<img alt="" src="assets/duck.svg">처음이라면? 튜토리얼로 오리 한 개 만들기',
    'startLesson()',
    'try-lesson',
  )
}
function lessonTask(g, p) {
  const { step, id } = g.lesson
  const label = training[step][0]
  let help = training[step][1]
  let wait = ''
  if (step === 0)
    help = touchMode()
      ? '왼쪽 조이스틱으로 판재 옆까지 이동한 뒤 오른쪽 사용을 눌러요.'
      : '방향키로 왼쪽 위 판재 옆까지 걸어간 뒤 Space를 눌러요.'
  if (p.job) wait = id === 'GEN' ? '충전 중' : '포장 중'
  else if (step === 6 && g.lines[0].progress < 28) wait = '초록 구간을 기다려요'
  else if (step === 9 && g.lines[0].stage < 4) {
    wait = '오리가 오는 중'
    help = '오리가 벨트를 타고 도착하면 포장할 수 있어요.'
  }
  if (!wait && id && p.target !== id) wait = '설비 옆으로 이동'
  return { id, step, label, help, wait }
}
function doLesson(id) {
  if (!active() || !state.g?.lesson) return
  const g = state.g,
    p = g.ps[state.b],
    goal = lessonTask(g, p)
  if (!goal.id) return
  if (goal.wait) {
    if (!p.job && p.target !== goal.id)
      toast('노란 설비 옆까지 직접 이동하세요')
    else if (goal.step === 6)
      toast('조금만 더! 바늘이 초록 구간에 오면 눌러요.')
    return
  }
  if (id && id !== goal.id) {
    toast('노란 표시를 찾아보세요 · ' + goal.label)
    return
  }
  $('toast').hidden = true
  command('use', goal.id)
}
function lessonPlay(s) {
  const g = s.g,
    p = g.ps[s.b],
    goal = lessonTask(g, p),
    step = goal.step
  const current = handoff.indexOf(s.b)
  const progress = Math.min(step + 1, 11)
  patch(
    'bar',
    '<b class="mode">첫 출고 튜토리얼</b><span class="pill">' +
      progress +
      ' / 11</span><span class="sp"></span>' +
      btn('다시 시작', "send('restartLesson')", 'restart') +
      btn('나가기', 'exitLesson()'),
  )
  patch(
    'orders',
    handoff
      .map((r, i) => {
        const done = i < current || step === 11
        return (
          '<div class="station ' +
          (done ? 'done' : i === current ? 'current' : '') +
          '">' +
          portrait(r) +
          '<span>' +
          (done ? '✓ ' : i + 1 + ' ') +
          roles[r] +
          '</span></div>'
        )
      })
      .join(''),
  )
  $('overlay').hidden = true
  const starts = [0, 3, 5, 7, 11]
  const items = training
    .slice(starts[current], starts[current + 1])
    .map(([title], i) => {
      const n = starts[current] + i
      return (
        '<li class="' +
        (n === step ? 'now' : n < step ? 'done' : '') +
        '">' +
        (n < step ? '✓ ' : n === step ? '▶ ' : '○ ') +
        title +
        '</li>'
      )
    })
  patch(
    'side',
    '<div class="coach">' +
      portrait(s.b) +
      '<b>' +
      roles[s.b] +
      ' 담당</b></div><ul>' +
      items.join('') +
      '</ul>',
  )
  patch(
    'watch',
    '<canvas id="detail" width="320" height="236"></canvas><div class="divider"></div><b>이번 주문</b><div class="target-toy"><img src="assets/duck.svg" alt="">A1 · 오리</div><p>판재 + 기어<br>금형 1번 · 일반 상자</p>',
  )
  const pct = p.job ? Math.round(100 * (1 - p.job.left / p.job.total)) : 0
  patch(
    'bottom',
    '<div class="lesson-card">' +
      portrait(s.b) +
      '<div class="instruction" aria-live="polite"><b>' +
      goal.label +
      '</b><span>' +
      goal.help +
      '</span></div>' +
      (step === 6
        ? precisionMeter(g.lines[0], p)
        : '<button type="button" class="lesson-action gold" onclick="doLesson()" ' +
          (goal.wait || !goal.id ? 'disabled' : '') +
          '>' +
          (goal.wait || (goal.id ? '▶ ' : '') + goal.label) +
          (p.job ? ' ' + pct + '%' : '') +
          '</button>') +
      '</div>' +
      '<div class="lesson-hint">노란 설비 옆으로 이동 → 멈춰서 사용 <span>방향키로 이동하고 Space로 작업하세요.</span></div>',
  )
}
function lessonResult(s) {
  return (
    '<section class="graduation"><div class="prize"><img src="assets/duck.svg" alt="오리"></div>' +
    finishBanner('첫 출고 성공!') +
    '<p>운반, 정비, 가공, 출고를 모두 해냈어요.<br>실전에서는 친구와 역할을 나눠 주문 시간 안에 출고하세요.</p>' +
    '<div class="reward">오리 ' +
    s.history[0].ships +
    '개 출고　★ 정밀 성공 ' +
    s.history[0].hits +
    '회</div>' +
    '<div class="row">' +
    btn('개인 연습', 'exitLesson(practice)', 'mint') +
    btn('수업 방 입장', 'exitLesson(join)', 'gold') +
    '</div>' +
    btn('한 번 더', "send('restartLesson')") +
    ' ' +
    btn('메인으로', 'exitLesson()') +
    '</section>'
  )
}
function precisionWidth(p) {
  return (p.role === 1 ? 15 : 10) + (state.up.includes(2) ? 5 : 0)
}
// Keep the needle out of the world layer. The whole instrument is a button.
// Snapshot rendering creates it only when the operator or order changes.
function precisionMeter(l, p) {
  const width = precisionWidth(p)
  return (
    '<button type="button" id="pressControl" class="' +
    (state.lesson ? 'lesson-action' : 'tip') +
    '" data-line="' +
    l.id +
    '" onclick="' +
    (state.lesson ? 'doLesson()' : 'action()') +
    '"><span>' +
    l.id +
    ' 정밀</span>' +
    '<span class="meter" aria-hidden="true"><i style="margin-left:' +
    (50 - width) +
    '%;width:' +
    width * 2 +
    '%"></i><u></u></span><strong aria-live="polite">초록에 맞춰요</strong></button>'
  )
}

// Follow the simulation clock between snapshots. Ease small delivery jitter
// away, never run the needle backwards or extrapolate through a lost link.
let clockAt = 0,
  clockTick = 0,
  clockRate = 1
function displayTick(g, now) {
  if (
    state.paused ||
    state.resume ||
    state.phase !== 'work' ||
    (g.race && g.ships === 19)
  )
    return g.t
  return Math.min(
    g.t + 6,
    clockTick + (Math.max(0, now - clockAt) * clockRate) / 50,
  )
}
function syncClock(m, continuous, now) {
  const g = m.g
  if (!g) return
  const shown = continuous ? displayTick(state.g, now) : g.t
  const error = g.t - shown
  clockTick =
    !continuous || Math.abs(error) > 6 ? g.t : Math.max(shown, g.t - 2)
  clockAt = now
  // Spread a correction over the next few frames, even on a 5 Hz relay.
  clockRate = 1 + Math.max(-0.18, Math.min(0.18, (g.t - clockTick) * 0.09))
}
function lineProgress(g, l, tick) {
  if (g.events.power || l.part || (l.stage === 3 && g.events['jam' + l.id]))
    return l.progress
  const limit =
    l.stage === 3
      ? l.travel || (state.up.includes(4) ? 24 : 40)
      : g.lesson && l.hit === null
        ? 40
        : 80
  return Math.min(limit, Math.max(0, l.progress + tick - g.t))
}
function paintPrecision(g, tick) {
  const control = $('pressControl')
  if (!control) return
  const l = g.lines[Number(control.dataset.line === 'B')]
  const track = control.children[1]
  const waiting = state.lesson && l.progress < 28
  const frozen = state.paused || state.resume || state.phase !== 'work'
  const pos = lineProgress(g, l, tick) * 1.25
  const hot =
    !waiting && !frozen && Math.abs(pos - 50) <= precisionWidth(g.ps[state.b])
  track.lastElementChild.style.transform = 'translateX(' + pos + '%)'
  const label = frozen
    ? '일시정지'
    : hot
      ? '지금 눌러요!'
      : pos > 50
        ? '구간 지남'
        : '초록에 맞춰요'
  if (control.lastElementChild.textContent !== label)
    control.lastElementChild.textContent = label
  track.classList.toggle('sweet', hot)
  control.classList.toggle('ready', hot)
  if (control.disabled !== !!(waiting || frozen))
    control.disabled = !!(waiting || frozen)
}

// Reuse the same illustrated toys on the route card and the order board.
const badges = new Set()
function badge(id) {
  if (!badges.has(id)) {
    const icon = document.createElement('canvas'),
      old = c
    icon.width = icon.height = 96
    c = icon.getContext('2d')
    if (id.startsWith('mod')) moduleIcon(id[3], 48, 48, 2.2)
    else toy(id, 47, 50, 1.93)
    c = old
    document.documentElement.style.setProperty(
      '--badge-' + id,
      'url("' + icon.toDataURL() + '")',
    )
    badges.add(id)
  }
  return (
    '<span aria-hidden="true" class="toy-badge" style="background-image:var(--badge-' +
    id +
    ')"></span>'
  )
}
// The engine, standings and CSV all use the same integer tick times.
function raceTime(ticks) {
  if (ticks == null) return '—'
  return (
    Math.floor(ticks / 1200) +
    ':' +
    ((ticks % 1200) / 20).toFixed(2).padStart(5, '0')
  )
}
function missionTitle(stage) {
  return [stage.A, stage.B]
    .filter(Boolean)
    .map((t) => toys[t] + ' ' + stage.count + '개')
    .join(' · ')
}
function raceRules() {
  return '<div class="race-intro"><b>타임어택 대항전 · 제한 10분</b>총 19개를 출고하세요. 목표를 채우면 바로 다음 단계로 넘어갑니다. 주문이 만료되면 같은 주문이 다시 들어오고 기록에 5초가 더해져요. 네 단계 합계가 짧은 팀이 이깁니다. 경기 중 상단 순위를 누르면 전체 기록을 볼 수 있어요.</div>'
}
function changeMode() {
  const race = $('mode').value === 'race'
  $('rotate').parentElement.hidden = $('mode').selectedIndex !== 0
  $('raceInfo').innerHTML = race ? raceRules() + routeCard('race') : ''
}
const crown =
  '<svg class="race-crown" role="img" aria-label="최단 기록" viewBox="0 0 32 26"><path d="M3 6l7 6 6-9 6 9 7-6-3 15H6Z" fill="#ffcb42" stroke="#fc9537" stroke-width="2"/><path d="M6 23h20" stroke="#fff495" stroke-width="3"/><g fill="#ffec9c"><circle cx="3" cy="6" r="2.4"/><circle cx="16" cy="3" r="2.4"/><circle cx="29" cy="6" r="2.4"/></g></svg>'
function raceRows(s) {
  if (s.phase === 'result')
    return s.list.filter((v) => v.active).sort((a, b) => a.rank - b.rank)
  const tied = s.race[1]?.[1] === 1
  return s.race.map(([i, rank, ships, lost, score, gap, laps]) => ({
    i,
    rank,
    ships,
    lost,
    score,
    gap,
    laps,
    finished: laps.length === 4,
    tied,
  }))
}
function leadGap(v, lead) {
  if (v.rank === 1) return lead.tied ? '공동 선두' : '선두'
  if (v.ships < lead.ships) return '선두 +' + Math.floor(v.gap / 20) + '초 이상'
  return '선두 +' + (v.gap / 20).toFixed(2) + '초'
}
function raceLane(v) {
  return (
    '<div class="race-road" style="--progress:' +
    ((100 * v.ships) / 19).toFixed(2) +
    '%"><u></u><i></i><i></i><i></i>' +
    badge('V') +
    '</div>'
  )
}
function raceMonitor(s, rows, mini = false) {
  return (
    '<div class="race-lanes' +
    (mini ? ' compact' : '') +
    '">' +
    rows
      .map((v) => {
        const lv = Math.min(4, v.laps.length + 1)
        const status = v.finished ? '완주' : lv + '단계'
        const html =
          '<div class="race-label"><b>' +
          v.rank +
          '위</b><strong>' +
          (v.i + 1) +
          '모둠</strong><span>' +
          status +
          '</span><em>' +
          (v.finished ? raceTime(v.score) : v.ships + '/19') +
          '</em></div>' +
          raceLane(v) +
          (mini
            ? ''
            : '<div class="race-delta">' +
              leadGap(v, rows[0]) +
              ' · 벌칙 +' +
              v.lost * rules.race.penaltySeconds +
              '초</div>')
        const css = 'lane lv' + lv + (v.i === s.a ? ' watching' : '')
        return s.teacher
          ? btn(html, 'watchRacer(' + v.i + ')', css)
          : '<div class="' + css + '">' + html + '</div>'
      })
      .join('') +
    '</div>'
  )
}
function watchRacer(i) {
  if (modal.open) modal.close()
  view(i)
}
function liveStandings() {
  if (!state?.race) return
  show('타임어택 · 실시간 순위', '<div id="raceBoard"></div>')
  renderStandings(state, raceRows(state))
}
function renderStandings(s, rows) {
  if (!modal.open || !$('raceBoard')) return
  patch(
    'raceBoard',
    '<div class="race-head"><span>남은 시간 <b>' +
      clock(s.phase === 'count' ? rules.race.seconds * 20 : s.left) +
      '</b></span><span>' +
      rows.filter((v) => v.finished).length +
      ' / ' +
      rows.length +
      '모둠 완주</span></div>' +
      raceMonitor(s, rows) +
      '<p class="race-note">' +
      (s.teacher ? '모둠을 누르면 공장으로 이동합니다. ' : '') +
      '출고 수가 다르면 선두가 다음 출고를 마친 뒤 지난 시간을 표시합니다. 출고 수가 같으면 벌칙을 포함한 기록을 비교합니다.</p>' +
      raceSplits(s, rows),
  )
}
function raceSplits(s, rows) {
  const records = rules.race.stages.map((_, n) =>
    Math.min(...rows.map((v) => v.laps[n] ?? Infinity)),
  )
  const winners = records.map((t, n) => rows.filter((v) => v.laps[n] === t))
  return (
    '<h3 class="race-caption">' +
    crown +
    ' 단계별 최단 기록</h3><div class="race-records">' +
    rules.race.stages
      .map(
        (stage, n) =>
          '<div class="lv' +
          (n + 1) +
          '">' +
          badge(stage.A) +
          '<div><small>' +
          (n + 1) +
          '단계</small><b>' +
          (winners[n].length
            ? winners[n].length === rows.length && rows.length > 1
              ? '전 모둠 공동'
              : winners[n]
                  .map((v) => v.i + 1)
                  .sort()
                  .join('·') + '모둠'
            : '기록 대기') +
          '</b><span>' +
          raceTime(winners[n][0]?.laps[n]) +
          '</span></div></div>',
      )
      .join('') +
    '</div>' +
    '<div class="race-table"><table><thead><tr><th>순위</th><th>모둠</th><th>1단계</th><th>2단계</th><th>3단계</th><th>4단계</th><th>출고</th><th>벌칙</th><th>합계</th></tr></thead><tbody>' +
    rows
      .map(
        (v) =>
          '<tr class="' +
          (!s.teacher && s.a === v.i ? 'mine' : '') +
          '"><td>' +
          v.rank +
          '위</td><td>' +
          (v.i + 1) +
          '모둠</td>' +
          records
            .map(
              (t, n) =>
                '<td>' +
                (v.laps[n] === t ? crown : '') +
                raceTime(v.laps[n]) +
                '</td>',
            )
            .join('') +
          '<td>' +
          v.ships +
          '/19</td><td>+' +
          v.lost * rules.race.penaltySeconds +
          '초</td><td>' +
          (v.finished
            ? raceTime(v.score)
            : s.phase === 'result'
              ? '미완주'
              : '진행 중') +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table></div>' +
    '<p class="race-note">단계 기록과 합계에 벌칙 시간이 이미 포함됩니다. 미완주 팀은 완료한 단계 수, 출고 수, 벌칙을 더한 마지막 출고 기록 순으로 순위를 정합니다. 같은 기록은 공동 순위입니다.</p>'
  )
}
function raceResult(s) {
  const rows = raceRows(s)
  const podium = [2, 1, 3]
    .map((rank) => {
      const teams = rows.filter((v) => v.rank === rank)
      if (!teams.length) return ''
      const v = teams[0]
      return (
        '<div class="place-' +
        rank +
        '">' +
        (rank === 1 ? crown : '') +
        portrait([0, 1, 2][rank - 1]) +
        '<strong>' +
        (teams.length === rows.length && rows.length > 1
          ? '전 모둠'
          : teams.map((x) => x.i + 1).join('·') + '모둠') +
        '</strong><span>' +
        (v.finished ? raceTime(v.score) : v.ships + '/19 출고 · 미완주') +
        '</span><b>' +
        (teams.length > 1 ? '공동 ' : '') +
        rank +
        '위</b></div>'
      )
    })
    .join('')
  return (
    '<section class="race-awards"><div class="finish-line"></div><h2>타임어택 시상식</h2><p>' +
    rows.filter((v) => v.finished).length +
    ' / ' +
    rows.length +
    '모둠 완주' +
    (s.teacher ? '' : '　·　우리 모둠 ' + s.list[s.a].rank + '위') +
    '</p><div class="podium">' +
    podium +
    '</div></section>' +
    (s.synced
      ? '<div class="route-info"><i></i>서울 서버와 모둠별 기록 일치</div>'
      : '') +
    (s.teacher
      ? '<div class="row race-actions">' +
        qualityButton(s) +
        btn('대항전 기록 CSV', 'csv(false)', 'mint') +
        btn('좌석 CSV', 'csv(true)') +
        btn('같은 자리로 재경기', "send('again')", 'gold') +
        '</div>'
      : '') +
    raceSplits(s, rows)
  )
}
function raceCsv() {
  return [
    '경기,순위,모둠,상태,출고,주문 만료,벌칙 초,1단계 초,2단계 초,3단계 초,4단계 초,합계 초,1단계 만료,2단계 만료,3단계 만료,4단계 만료',
    ...raceRows(state).map((v) =>
      [
        state.round,
        v.rank,
        v.i + 1,
        v.finished ? '완주' : '미완주',
        v.ships,
        v.lost,
        v.lost * rules.race.penaltySeconds,
        ...rules.race.stages.map((_, i) =>
          v.laps[i] != null ? (v.laps[i] / 20).toFixed(2) : '',
        ),
        v.finished ? (v.score / 20).toFixed(2) : '',
        ...rules.race.stages.map((_, i) => v.faults[i] ?? ''),
      ].join(','),
    ),
  ]
}

function routeCard(mode, level = 0) {
  if (mode === 'race')
    return (
      '<div class="level-route race-goals">' +
      rules.race.stages
        .map(
          (stage, i) =>
            '<div class="lv' +
            (i + 1) +
            (i + 1 === level ? ' current' : '') +
            '">' +
            badge(stage.A) +
            '<div><small>' +
            (i + 1) +
            '단계</small><b>' +
            missionTitle(stage) +
            '</b></div></div>',
        )
        .join('') +
      '</div>'
    )
  const times =
    mode === 'full'
      ? ['첫 근무', '35초 후', '2근무', '3근무']
      : rules.progression[mode].map(([s]) => clock(s * 20))
  return (
    '<div class="level-route">' +
    rules.progression.levels
      .map(
        (v, i) =>
          '<div class="lv' +
          (i + 1) +
          (i + 1 === level ? ' current' : '') +
          '">' +
          badge(v.toy) +
          '<div><small>' +
          (i + 1) +
          '단계 · ' +
          times[i] +
          '</small><b>' +
          v.title +
          '</b></div></div>',
      )
      .join('') +
    '</div>'
  )
}
function levelBadge(g) {
  if (!g?.level) return ''
  const level = rules.progression.levels[g.level - 1]
  return (
    '<b class="level-badge lv' +
    g.level +
    '">' +
    g.level +
    '단계<span> · ' +
    level.title +
    '</span></b>'
  )
}
function guide() {
  show(
    '야간조 작업 수첩',
    lessonInvite() +
      '<p>각자 맡은 일을 하되 동료의 설비도 쓸 수 있어요. 출고한 제품만 점수를 받습니다.</p>' +
      roles
        .map(
          (r, i) =>
            '<p class="help-role">' +
            portrait(i) +
            '<b>' +
            r +
            '</b> ' +
            help[i] +
            '</p>',
        )
        .join('') +
      routeCard(state?.mode || 'full', state?.g?.level) +
      (state?.mode === 'race'
        ? raceRules()
        : '<p>① A에서 오리를 만드세요. ② 로봇은 회로, 비행기는 날개를 조립하세요. ③ 자동차와 기관차는 부품 두 개를 순서대로 조립하세요. 금형 3·4번은 포장 후 검수가 필요해요. ④ 로켓은 충전팩 두 개가 필요해요. A와 B에서 하나씩 12초 안에 연달아 출고하면 묶음 보너스 60점!</p>') +
      '<div class="divider"></div><p>조이스틱이나 방향키로 설비 옆까지 이동하세요. 흰 테두리가 생기면 멈춘 뒤 사용 버튼이나 Space를 누르세요. 가까운 설비를 직접 눌러도 됩니다. 노란 표시는 다음 작업 힌트예요. 주문표를 누르면 해당 작업에 도움을 요청해요. 남은 시간이 15초 이하면 주황색, 8초 이하면 빨간색으로 바뀌어요. 휴대폰에서는 가로 모드가 편합니다. 반납은 버튼을 0.7초 누르세요. 정밀 입력은 가동한 사람이 프레스 앞에서 직접 누르세요.</p><p>WASD / 방향키 이동 · Space 작업 / 취소<br>1~4 금형 선택 · Shift 돌진 · R 0.7초 반납<br>Q 도움 · Tab 제조법 · Esc 설정</p>' +
      recipes(),
  )
}
function recipes() {
  return (
    '<p>가공 후 레일이 멈추면 빛나는 조립대 옆으로 가서 사용하세요. 빈손인 동료도 도와줄 수 있어요.</p><table class="recipe-book"><tr><th>금형</th><th>완구</th><th>원료 · 조립 순서</th><th>상자</th></tr>' +
    rules.recipes
      .map(
        (r) =>
          '<tr><td>' +
          r.mold +
          '</td><td>' +
          badge(r.id) +
          r.label +
          '</td><td>판재 ' +
          (r.G ? '기어×' + r.G : '') +
          (r.C ? ' 전지' + (r.C > 1 ? '×' + r.C : '') : '') +
          (r.fit ? '<br>' + assemblyStrip(r, 0, null) : '') +
          '</td><td>' +
          goods[r.box] +
          '</td></tr>',
      )
      .join('') +
    '</table>'
  )
}
function practice() {
  show(
    '개인 연습',
    lessonInvite() +
      '<p>120초 동안 도우미 세 명과 네 단계를 연습해 보세요. 주문은 만료되지 않아요.</p>' +
      routeCard('practice') +
      '<div class="roles">' +
      roles
        .map((v, i) =>
          btn(
            portrait(i) +
              '<span><b>' +
              v +
              '</b><small>' +
              help[i] +
              '</small></span>',
            "send('practice',{role:" + i + '})',
            'wide role' + i,
          ),
        )
        .join('') +
      '</div>',
  )
}
function createRoom() {
  show(
    '수업 방 만들기',
    '<label>모둠 수<select id="num">' +
      Array.from(
        { length: 8 },
        (_, i) =>
          '<option ' +
          (i === 3 ? 'selected' : '') +
          ' value="' +
          (i + 1) +
          '">' +
          (i + 1) +
          '모둠 · 최대 ' +
          (i + 1) * 4 +
          '명</option>',
      ).join('') +
      '</select></label><label>경기 방식<select id="mode" onchange="changeMode()"><option>정규전 · 3근무 / 9분 59초</option><option>단판 · 4단계 / 3분 03초</option><option value="race">타임어택 대항전 · 4단계 / 10분</option></select></label><div id="raceInfo"></div><label><input type="checkbox" id="rotate" checked> 근무마다 역할 순환</label><p>이 탭이 공장을 운영합니다. 수업 중 닫지 마세요. 새로고침하면 같은 탭에서 자동 복구를 시도합니다.</p>' +
      btn('방 열기', 'make()', 'gold wide'),
  )
}
function make() {
  send('create', {
    n: +$('num').value,
    quick: $('mode').selectedIndex === 1,
    race: $('mode').value === 'race',
    rotate: $('mode').selectedIndex === 0 && $('rotate').checked,
  })
}
function join() {
  show(
    '출근하기',
    '<form onsubmit="event.preventDefault();enter()"><label>방 번호<input id="code" maxlength="6" inputmode="numeric" placeholder="여섯 자리 코드" required></label><label>별명 <small>실명 대신 별명을 사용하세요</small><input id="nick" maxlength="8" placeholder="한글·영문·숫자 2~8자" required></label><button class="gold wide">빈자리 찾기 →</button></form>' +
      btn('직접 자리 고르기', 'lookup()', 'wide') +
      '<div id="pick"></div>' +
      lessonInvite(),
  )
  if (joinDraft) {
    $('code').value = joinDraft.code
    $('nick').value = joinDraft.nick
  }
  if ([4, 6].includes($('code').value.length)) $('nick').focus()
  else $('code').focus()
}
function lookup() {
  send('lookup', { code: $('code').value })
}
function enter(a, b) {
  const code = $('code').value
  // A random pass for this room only, independent of the student's name.
  // Older or storage-restricted clients can still join by nickname.
  let pass
  try {
    const recent = JSON.parse(
      localStorage.getItem('ns-room-pass') || '[]',
    ).filter((v) => Date.now() - v.at < 86400000)
    pass = recent.find((v) => v.code === code)?.pass || crypto.randomUUID()
    const otherRooms = recent.filter((v) => v.code !== code).slice(-15)
    localStorage.setItem(
      'ns-room-pass',
      JSON.stringify([...otherRooms, { code, pass, at: Date.now() }]),
    )
  } catch {}
  send('join', { a, b, code, name: $('nick').value, pass })
}
function restore() {
  let saved = sessionStorage.shift || localStorage.getItem("ns-student")
  if (saved) send('restore', JSON.parse(saved))
  else toast('이 기기에 저장된 자리가 없습니다')
}
function clearRoom(keep = false) {
  if (!keep) { if(localStorage.getItem("ns-student")===sessionStorage.shift)localStorage.removeItem("ns-student");
    if (localStorage.lastShift === sessionStorage.shift)
      localStorage.removeItem('lastShift')
    sessionStorage.removeItem('shift')
  }
  state = null
  resetInput()
  hoverId = ''
  $('toast').hidden = true
  previous = null
  auto = false
  oldPhase = ''
  lastUI = ''
  seatFrom = null
  modal.close()
  $('home').hidden = false
  $('room').hidden = $('play').hidden = true
}
function connectionInfo(){
 show('수업 연결 안내','<p>개인 연습은 이 기기에서 실행됩니다. 수업 방을 만든 탭이 경기 진행을 담당합니다. 교사는 컴퓨터에서 게임 화면을 열어 두고 절전 모드를 해제하세요.</p><p>학생은 별명과 방 번호로 참여합니다. 서로 다른 와이파이와 5G에서도 연결을 시도할 수 있습니다. 직접 연결과 암호화된 중계 경로를 확인하고 교사가 응답한 경로로 입장합니다. 교사가 방 전용 QR을 띄우면 방 번호를 입력할 필요가 없습니다.</p><p>서울 Supabase에서 방과 모둠별 인원·점수를 동기화합니다. 이동은 WebRTC 직접 연결을 우선합니다. 직접 연결이 어려우면 서울 중계 또는 EMQX·HiveMQ 보조 중계를 사용합니다. 중계로 입장한 뒤에도 직접 연결을 다시 시도합니다. 실명은 사용하지 마세요. 접속 상대에게 네트워크 주소가 보일 수 있으니 초대 링크는 반 안에서만 공유하세요.</p>')
}
function connect() {
  ws = new FactoryLink()
  ws.onopen = () => {
    $('net').textContent = '● 플레이 준비 완료'
    const inviteCode = location.hash.match(/^#join=(\d{4}(?:\d{2})?)$/)?.[1]
    if (sessionStorage.shift && (!inviteCode || JSON.parse(sessionStorage.shift).code===inviteCode)) restore()
    else if (inviteCode) {
      join()
      $('code').value = inviteCode
      $('nick').focus()
    } else if (location.hash === '#tutorial') {
      history.replaceState(null, '', location.pathname + location.search)
      startLesson()
    }
  }
  ws.onclose = () => {
    $('net').textContent = '교사와 다시 연결 중'
    if (state) {
      $('overlay').hidden = false
      $('overlay').textContent = '교사와 다시 연결 중'
      toast('교사와 다시 연결 중')
    }
    if (retry) setTimeout(connect, 1500)
  }
  ws.onmessage = (e) => {
    let m = JSON.parse(e.data)
    if (m.connectionTimeout && ws.recoverable) {
      if (m.resume) {
        clearRoom(true)
        show(
          '자리 복귀',
          '<p>같은 브라우저에서 원래 모둠으로 돌아갈 수 있어요. 교사 화면에서 방이 열려 있는지 확인하세요.</p>',
        )
      } else if (!modal.open) join()
      connectionMessage(
        '연결 시간이 초과됐어요. 네트워크가 돌아오면 자동으로 다시 연결합니다.',
        true,
      )
      const retry = document.createElement('button')
      retry.id = 'retrySeat'
      retry.className = 'gold wide'
      retry.textContent = m.resume ? '내 자리로 다시 연결' : '다시 입장하기'
      retry.onclick = () => ws.retryStudent()
      modal.append(retry)
      retry.scrollIntoView({ block: 'nearest' })
      return
    }
    if (m.notice) return connectionMessage(m.notice)
    if (
      (m.auth || m.choices || m.phase) &&
      !modal.open &&
      $('toast').dataset.reconnect
    ) {
      $('toast').hidden = true
      delete $('toast').dataset.reconnect
    }
    if (m.choices && modal.open) modal.querySelector('.error').hidden = true
    if (m.error) {
      if (/복귀 권한/.test(m.error) && sessionStorage.shift) clearRoom()
      if (modal.open) return connectionMessage(m.error, true)
      if (sessionStorage.shift && /복귀 권한|방 번호/.test(m.error)) clearRoom()
      return toast(m.error)
    }
    if (m.choices) {
      if ($('pick'))
        $('pick').innerHTML = m.choices
          .map(
            (v, a) =>
              '<div class="row">' +
              (a + 1) +
              '팀 ' +
              v
                .map((open, b) =>
                  btn(roles[b], 'enter(' + a + ',' + b + ')', '', !open),
                )
                .join('') +
              '</div>',
          )
          .join('')
      return
    }
    if (m.closed || m.replaced) {
      const lesson = state?.lesson
      clearRoom(!!m.replaced)
      if (m.kicked) {
        if (location.hash.startsWith('#join='))
          history.replaceState(null, '', location.pathname + location.search)
        return show(
          '교사가 방에서 내보냈어요',
          '<p>다시 참여하려면 교사에게 재입장 허용을 요청하세요.</p>' +
            btn('확인', 'modal.close()', 'wide'),
        )
      }
      if (lesson) {
        const next = afterLesson
        afterLesson = null
        next?.()
        return
      }
      return toast(
        m.replaced ? '다른 창에서 이어 하는 중' : '방에서 나왔습니다',
      )
    }
    if (m.auth) { if(m.student)localStorage.setItem('ns-student',JSON.stringify({key:m.auth,code:m.code}))
      if (location.hash.startsWith('#join='))
        history.replaceState(null, '', location.pathname)
      sessionStorage.shift = JSON.stringify({owner:m.owner,
        key: m.auth,
        code: m.code,
      })
      modal.close()
      return
    }
    if (m.phase) {
      if (m.mode !== 'practice') joinDraft = null
      if (m.lesson && state?.b !== m.b) resetInput()
      const moved =
        state &&
        !m.teacher &&
        m.mode !== 'practice' &&
        state.code === m.code &&
        (state.a !== m.a || state.b !== m.b)
      if (moved) {
        resetInput()
        hoverId = ''
        modal.close()
      }
      previous =
        !moved && state?.a === m.a && state?.phase === m.phase ? state.g : null
      if (previous && m.g) feedback(previous, m)
      const continuous =
        previous &&
        m.g &&
        !m.resume &&
        !m.paused &&
        !state.paused &&
        !state.resume &&
        (!m.g.race || previous.level === m.g.level) &&
        m.g.t >= previous.t &&
        m.g.t - previous.t < 14
      blendFrom = continuous ? lastPaint : []
      lastPaint = []
      if (!continuous) previous = null
      blendMs = m.viaRelay ? 205 : m.mode === 'practice' && ws?.host ? 50 : 100
      since = performance.now()
      syncClock(m, continuous, since)
      state = m
      render()
      if (moved)
        toast(
          m.a +
            1 +
            '모둠 · ' +
            roles[seatRole(m, m.b)] +
            ' 자리로 옮겼어요' +
            (m.phase === 'lobby' ? ' · 다시 준비해 주세요' : ''),
        )
    }
  }
}
function leave() {
  if (
    confirm(
      state.teacher
        ? '모두의 연결이 종료되고 저장하지 않은 결과가 사라집니다. 닫을까요?'
        : '지금 나가면 자리를 포기합니다. 나갈까요?',
    )
  )
    send('leave')
}
function settings() {
  if (state?.lesson) return lessonMenu()
  show(
    '작업 설정',
    '<p>개인 메뉴를 열어도 경기 시간은 흐릅니다.</p>' +
      btn(vol ? '음향 끄기' : '음향 켜기', 'sound()', 'sound') +
      ' <label><input type="checkbox" ' +
      (low ? 'checked' : '') +
      ' onchange="low=this.checked"> 저사양 표시</label><input aria-label="음량" type="range" min="0" max="1" step=".05" value="' +
      vol +
      '" oninput="audio??=new AudioContext();vol=+this.value;beep()">' +
      btn('조작과 제조법', 'guide()', 'wide') +
      (state.teacher
        ? btn('연결 안내', 'connectionInfo()', 'wide') +
          btn('좌석 관리', 'manage()', 'wide')
        : '') +
      btn(state.teacher ? '수업 방 닫기' : '나가기', 'leave()', 'wide bad'),
  )
}
function manage() {
  if (!state?.teacher) return
  seatFrom = null
  show('좌석 관리', '<div id="seatRoster"></div>')
  modal.scrollTop = 0
  paintRoster()
}
function seatRole(s, b) {
  return (b + (s.phase !== 'lobby' && s.rotate ? s.shift - 1 : 0)) % 4
}
function movable(s, a) {
  return s.phase === 'lobby' || (s.phase !== 'result' && s.list[a].active)
}
function seatBar(s, roster) {
  if (!seatFrom) {
    const lobby = s.phase === 'lobby'
    return (
      '<div class="seatTools"><div><b>학생을 선택하세요</b><small>' +
      (lobby
        ? '빈자리로 이동 · 다른 학생과 교환 · 추방'
        : s.phase === 'result'
          ? '재경기 대기실에서 자리를 바꿀 수 있어요.'
          : '참가 모둠끼리 자리를 바꿀 수 있어요. 도우미를 누르면 새 입장을 허용해요.') +
      '</small></div>' +
      (lobby
        ? btn(
            s.lockSeats ? '자리 잠금 해제' : '학생 자리 잠금',
            "send('lockSeats',{lock:" + !s.lockSeats + '})',
            s.lockSeats ? 'mint' : '',
          )
        : '') +
      (!roster && s.blocked?.length
        ? btn('추방 목록 ' + s.blocked.length, 'manage()')
        : '') +
      '</div>'
    )
  }
  const { from, index, name, confirmKick } = seatFrom
  const role = seatRole(s, index)
  const canMove = movable(s, from)
  const on = s.seats[from][index][1]
  return (
    '<div class="seatTools picking' +
    (confirmKick ? ' warning' : '') +
    '" role="status">' +
    portrait(role) +
    '<div><b>' +
    (from + 1) +
    '모둠 · ' +
    roles[role] +
    '　' +
    name +
    '</b><small>' +
    (confirmKick
      ? '이 방에서 추방할까요? 해당 별명과 브라우저의 재입장을 차단해요.'
      : canMove
        ? '빈자리를 누르면 이동하고, 다른 학생을 누르면 자리를 바꿔요.'
        : '이 자리는 지금 옮길 수 없어요.') +
    '</small></div>' +
    (!on && !confirmKick
      ? btn('자리 해제', 'freeSeat(' + from + ',' + index + ')')
      : '') +
    btn(confirmKick ? '돌아가기' : '선택 취소', 'cancelSeat()') +
    btn(confirmKick ? '추방 확정' : '추방', 'kickSeat()', 'expel') +
    '</div>'
  )
}
function seatButton(s, a, b, roster) {
  const [name, on, ready, open, off] = s.seats[a][b]
  const role = seatRole(s, b)
  const lobby = s.phase === 'lobby'
  const selected = s.teacher
    ? seatFrom?.from === a && seatFrom.index === b
    : a === s.a && b === s.b
  const allowNew = roster && !seatFrom && !name && !lobby && movable(s, a)
  const target =
    seatFrom && !selected && movable(s, seatFrom.from) && movable(s, a)
  const disabled = s.teacher
    ? seatFrom
      ? seatFrom.confirmKick || (!selected && !target)
      : !name && !allowNew
    : !!name || s.lockSeats
  const occupant = name || (!lobby && s.list[a].active ? '도우미' : '빈자리')
  let tag = '＋',
    tone = 'green'
  if (target) {
    tag = name ? '교환' : '이동'
    if (name) tone = 'exchange'
  } else if (allowNew) tag = open ? '개방 취소' : '입장 허용'
  else if (name && !on) {
    tag = (roster && off ? off + '초 ' : '') + '끊김'
    tone = 'offline'
  } else if (name) tag = lobby ? (ready ? '✓ 준비' : '대기') : '접속'
  return btn(
    portrait(role) +
      '<b style="color:' +
      colors[role] +
      '">' +
      roles[role] +
      '</b><strong>' +
      occupant +
      '</strong><span class="' +
      tone +
      '">' +
      tag +
      '</span>',
    (allowNew ? 'freeSeat(' : 'seat(') + a + ',' + b + ')',
    'seat' + (selected ? ' selected' : '') + (target ? ' target' : ''),
    disabled,
  )
}
function seatCards(s, roster = false) {
  return (
    '<div class="grid seatGrid">' +
    s.seats
      .map((team, a) => {
        const count = team.filter((t) => t[1]).length
        const status =
          s.phase !== 'lobby' && !s.list[a].active
            ? '미참가'
            : '접속 ' + count + ' / 4'
        return (
          '<div class="card team"><h3>' +
          (a + 1) +
          '모둠' +
          (s.teacher ? '<small>' + status + '</small>' : '') +
          '</h3>' +
          team.map((_, b) => seatButton(s, a, b, roster)).join('') +
          '</div>'
        )
      })
      .join('') +
    '</div>'
  )
}
function paintRoster() {
  if (!modal.open || !$('seatRoster') || !state?.teacher) return
  const blocked = state.blocked || []
  patch(
    'seatRoster',
    seatBar(state, true) +
      (blocked.length
        ? '<div class="blockedSeats"><b>추방 목록</b>' +
          blocked
            .map((name, i) =>
              btn(
                name + ' · 재입장 허용',
                'allowSeat(' + i + ')',
                '',
                !!seatFrom,
              ),
            )
            .join('') +
          '</div>'
        : '') +
      seatCards(state, true),
  )
}
function redrawSeats() {
  if (modal.open && $('seatRoster')) paintRoster()
  else render()
}
function cancelSeat() {
  if (seatFrom?.confirmKick) seatFrom.confirmKick = false
  else seatFrom = null
  redrawSeats()
}
function kickSeat() {
  if (!state.teacher || !seatFrom) return
  if (!seatFrom.confirmKick) {
    seatFrom.confirmKick = true
    return redrawSeats()
  }
  const { from: a, index: b, name, number } = seatFrom
  seatFrom = null
  send('kick', { a, b, name, number })
  redrawSeats()
}
function allowSeat(i) {
  const name = state.blocked?.[i]
  if (name && !seatFrom) send('unblock', { name })
}
function freeSeat(a, b) {
  const [name, on, , open, , number] = state.seats[a][b]
  if (
    !on &&
    (!name || confirm(a + 1 + '모둠 ' + name + '의 복귀 권한을 취소할까요?'))
  ) {
    seatFrom = null
    send('release', { a, b, name, number, open: !name && !open })
    redrawSeats()
  }
}
function seat(a, b) {
  if (!state.teacher) return send('seat', { a, b })
  const [name, , , , , number] = state.seats[a][b]
  if (seatFrom?.confirmKick) return
  if (!seatFrom) {
    if (name) seatFrom = { from: a, index: b, name, number }
  } else {
    const src = seatFrom
    seatFrom = null
    if (src.from !== a || src.index !== b)
      send('seat', { a, b, ...src, toName: name, toNumber: number })
  }
  redrawSeats()
}
function view(a) {
  auto = false
  send('view', { a })
}
function cycle() {
  auto = !auto
  lastView = Date.now()
  lastUI = ''
}
function controls() {
  let s = state
  return (
    btn(auto ? '순회 중' : '자동 순회', 'cycle()') +
    btn(
      s.paused ? '재개' : '일시정지',
      s.paused ? "send('resume')" : "send('pause')",
      'gold',
    ) +
    btn('지금 정산', 'endNow()') +
    btn('좌석 관리', 'manage()')
  )
}
function endNow() {
  if (
    confirm(
      '남은 시간 ' +
        clock(state.left) +
        ' · 미완료 주문은 점수에서 제외됩니다. 지금 정산할까요?',
    )
  )
    send('end')
}
function begin() {
  let n = state.seats.flat().filter((s) => s[1] && !s[2]).length
  if (!n || confirm(n + '명이 준비 전입니다. 시작할까요?')) send('start')
}
function classLink() {
  const url = new URL(location.pathname, location.origin)
  const script = document.querySelector('script[src*="link.js"]')
  if (script)
    url.searchParams.set(
      'class',
      new URL(script.src).searchParams.get('v') || 'latest',
    )
  url.hash = 'join=' + state.code
  return url.href
}
function roomQR() {
  if (!state?.teacher || typeof qrcode !== 'function') return
  const qr = qrcode(0, 'M')
  qr.addData(classLink())
  qr.make()
  show(
    '학생 입장 QR',
    '<div class="class-qr"><img alt="이 수업 방 입장 QR" src="' +
      qr.createDataURL(8, 32) +
      '"><strong>' +
      state.code +
      '</strong><span>카메라로 스캔하고 별명을 입력하세요.</span></div>' +
      btn('초대 링크 복사', 'invite()', 'mint wide'),
  )
}
function qualityButton(s) {
  return s.network && ws.quality ? btn('연결 점검', 'checkQuality()') : ''
}
function checkQuality() {
  if (!state?.teacher || !ws.quality) return
  show(
    '학생 연결 점검',
    '<div class="route-info" id="qualityCount"></div>' +
      '<p>경기 중 최근 화면 속도와 게임 상태가 도착한 가장 긴 간격을 표시합니다. 30 FPS 미만이면 저사양 표시를 켜 보세요. 수신 간격이 길면 네트워크와 교사 화면을 확인하세요.</p>' +
      '<div class="quality-scroll"><table id="quality"><thead><tr><th>모둠</th><th>별명</th><th>경로</th><th>FPS</th><th>최대 간격</th><th>재연결</th></tr></thead><tbody></tbody></table></div>' +
      '<p>교사 탭을 새로고침하면 기록이 초기화됩니다. 재연결 중에는 마지막 측정값을 표시합니다.</p>',
  )
  const panel = $('quality')
  function refresh() {
    if (!modal.open || !panel.isConnected || !state?.teacher) return
    const rows = ws.quality()
    $('qualityCount').textContent =
      '접속 ' +
      state.network.online +
      '명 · 측정 ' +
      rows.filter((r) => r.fps != null).length +
      '명 · 재연결 ' +
      rows.reduce((t, r) => t + r.returns, 0) +
      '회'
    const body = panel.tBodies[0]
    body.replaceChildren()
    for (const r of rows) {
      const tr = body.insertRow()
      for (const value of [
        r.team,
        r.name,
        r.route,
        r.fps ?? '–',
        r.gap == null ? '–' : r.gap + ' ms',
        r.returns,
      ])
        tr.insertCell().textContent = value
      if (['끊김', '응답 대기'].includes(r.route)) tr.cells[2].className = 'bad'
      if (r.fps < 30) tr.cells[3].className = 'bad'
      if (r.gap > 600) tr.cells[4].className = 'bad'
    }
    setTimeout(refresh, 1500)
  }
  refresh()
}
function routeInfo(s) {
  if (!s.teacher) {
    if (s.viaRelay === undefined) return ''
    return (
      '<span class="route-info">' +
      (s.seoulRelay
        ? '서울 중계 연결됨'
        : s.viaRelay
          ? '보조 중계 연결됨'
          : '직접 연결됨') +
      '</span>'
    )
  }
  const n = s.network
  if (!n) return ''
  const info = n.synced
    ? n.seoulReady
      ? '서울 서버 연결됨'
      : '서울 점수 동기화 중'
    : n.relays
      ? '중계 ' + n.relays + '곳 연결됨'
      : n.direct
        ? '직접 연결만 가능 · 중계 확인 중'
        : '연결 복구 중'
  return (
    '<div class="route-info' +
    (!n.relays ? ' waiting' : '') +
    '"><i></i>' +
    info +
    '<span>직접 ' +
    (n.online - n.viaRelay) +
    '명 · 서울 중계 ' +
    (n.seoul || 0) +
    '명 · 보조 중계 ' +
    (n.viaRelay - (n.seoul || 0)) +
    '명</span></div>'
  )
}
async function invite() {
  const url = classLink()
  try {
    await navigator.clipboard.writeText(url)
    toast('초대 링크를 복사했어요')
  } catch {
    show('학생 초대 링크', '<input readonly id="invitation">')
    $('invitation').value = url
    $('invitation').select()
  }
}
function lobby(s) {
  let n = s.list.reduce((a, b) => a + b.num, 0)
  return (
    '<div class="row"><h2>출근 대기실</h2><span class="sp"></span>방 번호 <b class="number">' +
    s.code +
    '</b></div><p>' +
    (s.mode === 'race'
      ? '타임어택 대항전 · 10분'
      : s.mode === 'quick'
        ? '단판 · 183초'
        : '정규전 · 599초') +
    '　역할 순환 ' +
    (s.rotate ? '켜짐' : '꺼짐') +
    '　접속 ' +
    n +
    '명</p>' +
    (s.mode === 'race' ? raceRules() : '') +
    routeCard(s.mode) +
    routeInfo(s) +
    (s.teacher
      ? '<div class="row">' +
        (typeof qrcode === 'function'
          ? btn('학생 입장 QR', 'roomQR()', 'gold show-qr')
          : '') +
        btn('초대 링크 복사', 'invite()', 'mint') +
        qualityButton(s) +
        btn('− 모둠', "send('resize')") +
        btn('+ 모둠', "send('resize',{add:true})") +
        btn('좌석 관리', 'manage()') +
        btn('연결 안내', 'connectionInfo()') +
        '<span class="sp"></span>' +
        btn('근무 시작', 'begin()', 'gold', !n) +
        '</div>' +
        seatBar(s, false)
      : '<div class="card ready">' +
        portrait(s.b) +
        '<b>' +
        (s.a + 1) +
        '모둠 · ' +
        roles[s.b] +
        '</b>　' +
        help[s.b] +
        '<p>' +
        (touchMode()
          ? '왼쪽 조이스틱으로 설비 옆까지 이동하고, 손을 뗀 뒤 오른쪽 사용을 누르세요.'
          : '방향키나 WASD로 설비 옆까지 이동하고, 멈춘 뒤 Space를 누르세요.') +
        '</p>' +
        btn(
          s.seats[s.a][s.b][2] ? '준비 취소' : '준비 완료',
          "send('ready')",
          'gold wide',
        ) +
        '</div>') +
    (!s.teacher && s.lockSeats
      ? '<small>교사가 자리를 고정했어요. 이동이 필요하면 교사에게 알려 주세요.</small>'
      : '') +
    seatCards(s)
  )
}
function summary(h) {
  return h
    ? '<div class="card"><h3>' +
        h.shift +
        '근무　<b>' +
        h.points +
        '점</b></h3>출고 ' +
        h.ships +
        ' · 만료 ' +
        h.lost +
        ' · 정밀 ' +
        (h.tries ? h.hits + '/' + h.tries : '시도 없음') +
        ' · 최장 연속 ' +
        h.best +
        (h.pairs
          ? ' · 묶음 ' +
            h.pairs +
            '회 (+' +
            h.pairs * rules.score.pairBonus +
            '점)'
          : '') +
        '<p>가장 긴 대기　<b>' +
        h.cause +
        ' ' +
        h.delay.toFixed(1) +
        '선·초</b><br>과열 ' +
        h.hot.toFixed(1) +
        '초 · 도우미 ' +
        (h.ratio === null ? '기록 없음' : h.ratio + '%') +
        '</p>' +
        '<details><summary>대기 원인별 시간</summary>' +
        h.wait
          .map(
            (ticks, i) =>
              '<div>' +
              [
                '사고',
                '과열',
                '원료 부족',
                '팩 부족',
                '금형 불일치',
                '가동 대기',
                '상자 부족',
                '포장 대기',
                '트럭 인계',
              ][i] +
              '　' +
              (ticks / 20).toFixed(1) +
              '선·초</div><progress value="' +
              ticks +
              '" max="' +
              Math.max(1, ...h.wait) +
              '"></progress>',
          )
          .join('') +
        '</details>' +
        h.up.map((n) => '<small>' + upgrades[n] + '</small><br>').join('') +
        '</div>'
    : ''
}
function switches(s) {
  return (
    '<div class="row">' +
    s.list
      .filter((v) => v.active)
      .map((v) =>
        btn(v.i + 1 + '모둠', 'view(' + v.i + ')', v.i === s.a ? 'mint' : ''),
      )
      .join('') +
    '</div>'
  )
}
function meeting(s) {
  return (
    '<h2>개선 회의　<b>' +
    clock(s.left) +
    '</b> ' +
    (s.paused ? '정지' : s.resume ? '재개 ' + sec(s.resume) : '') +
    '</h2>' +
    (s.teacher
      ? controls() + switches(s)
      : '<p>다음 역할은 ' +
        roles[(s.b + (s.rotate ? s.shift : 0)) % 4] +
        '입니다. 마감 전까지 바꿀 수 있어요.</p>') +
    '<div class="preview-level lv' +
    (s.shift + 2) +
    '">' +
    badge(rules.progression.levels[s.shift + 1].toy) +
    '<div><b>다음 근무 · ' +
    (s.shift + 2) +
    '단계 ' +
    rules.progression.levels[s.shift + 1].title +
    '</b><br>' +
    rules.progression.levels[s.shift + 1].detail +
    (s.shift === 2 ? ' · 두 라인을 12초 안에 연달아 출고하면 +60점' : '') +
    '</div></div>' +
    summary(s.history.at(-1)) +
    '<div class="grid">' +
    upgrades
      .slice(1)
      .map((text, i) =>
        btn(
          'U' +
            (i + 1) +
            '　' +
            text +
            '<br>' +
            (s.up.includes(i + 1) ? '적용 중' : s.votes[i] + '표'),
          "send('vote',{n:" + (i + 1) + '})',
          s.mine === i + 1 ? 'mint' : '',
          s.teacher || s.paused || !!s.resume || s.up.includes(i + 1),
        ),
      )
      .join('') +
    '</div><p>동률 또는 무투표 시 U3 → U1 → U5 → U4 → U6 → U2 순으로 결정합니다.</p>'
  )
}
function finishBanner(title) {
  return (
    '<div class="finish"><h2>' +
    title +
    '</h2><div class="parade">' +
    roles.map((_, i) => portrait(i)).join('') +
    '</div></div>'
  )
}
function result(s) {
  if (s.mode === 'race') return raceResult(s)
  if (s.mode === 'practice')
    return (
      finishBanner('연습 종료') +
      '<div class="card record">출고 <b>' +
      s.history[0].ships +
      '개</b> · 정밀 성공 ' +
      s.history[0].hits +
      '회 · 묶음 배송 ' +
      (s.history[0]?.pairs || 0) +
      '회</div>' +
      '<p>다음 근무에서는 ' +
      (s.history[0]?.cause || '작업 순서') +
      ' 항목을 먼저 확인해 보세요.</p>' +
      btn('처음으로', "send('leave')", 'gold')
    )
  return (
    finishBanner('야간조 결산') +
    (s.synced === true
      ? '<div class="route-info"><i></i>서울 서버와 모둠별 점수 일치</div>'
      : '') +
    (s.teacher
      ? '<div class="row">' +
        qualityButton(s) +
        btn('모둠 CSV', 'csv(false)') +
        btn('좌석 CSV', 'csv(true)') +
        btn('같은 자리로 재경기', "send('again')", 'gold') +
        '</div>'
      : '') +
    '<table><tr><th>순위</th><th>모둠</th><th>총점</th><th>출고</th><th>만료</th><th>정밀</th><th>직전 정규전</th></tr>' +
    s.list
      .filter((v) => v.active)
      .sort((a, b) => a.rank - b.rank)
      .map(
        (v) =>
          '<tr class="place' +
          v.rank +
          '"><td><span>' +
          v.rank +
          '</span></td><td>' +
          (v.i + 1) +
          '</td><td><b>' +
          v.score +
          '</b></td><td>' +
          v.ships +
          '</td><td>' +
          v.lost +
          '</td><td>' +
          v.hits +
          '</td><td>' +
          (v.prev ?? '—') +
          '</td></tr>',
      )
      .join('') +
    '</table>' +
    (s.teacher ? switches(s) : '') +
    '<h3>' +
    (s.a + 1) +
    '모둠 작업 기록</h3><div class="grid">' +
    s.history.map(summary).join('') +
    '</div>'
  )
}
function csv(detail) {
  let rows = [
    detail
      ? '경기,근무,모둠,좌석,역할,제어 초,원료,가동,정밀 성공,팩,냉각,수리,포장,출고,정밀 시도'
      : '경기,모드,근무,모둠,점수,출고,만료,정밀 성공,정밀 시도,최장 연속,묶음 배송,병목,선초,과열 초,도우미 %,개선 설비',
  ]
  if (!detail && state.mode === 'race') rows = raceCsv()
  else
    state.all.forEach((team, i) =>
      team.forEach((h) => {
        if (detail) {
          h.stats.forEach(([role, time, ...rest], n) =>
            rows.push(
              [
                h.round,
                h.shift,
                i + 1,
                n + 1,
                roles[role],
                (time / 20).toFixed(1),
                ...rest,
              ].join(','),
            ),
          )
          let [time, ...rest] = h.ai[0].map((_, j) =>
            h.ai.reduce((a, v) => a + v[j], 0),
          )
          rows.push(
            [
              h.round,
              h.shift,
              i + 1,
              '합계',
              '도우미',
              (time / 20).toFixed(1),
              ...rest,
            ].join(','),
          )
        } else
          rows.push(
            [
              h.round,
              state.mode === 'full' ? '정규전' : '단판',
              h.shift,
              i + 1,
              h.points,
              h.ships,
              h.lost,
              h.hits,
              h.tries,
              h.best,
              h.pairs || 0,
              h.cause,
              h.delay.toFixed(1),
              h.hot.toFixed(1),
              h.ratio ?? '기록 없음',
              h.up.map((n) => 'U' + n).join(' '),
            ].join(','),
          )
      }),
    )
  let link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob(['\uFEFF' + rows.join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  link.download = (detail ? '좌석' : '모둠') + '_' + state.round + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
function warnings(g) {
  if (g.lesson) return {}
  const start = g.race ? g.levelAt : 0
  let events = g.race
    ? rules.race.stages[g.level - 1].events
    : g.practice
      ? [{ event: 'jamA', atSecond: 60 }]
      : g.quick
        ? rules.progression.quickEvents
        : rules.shifts[g.shift - 1].events
  return Object.fromEntries(
    events
      .filter(
        (e) =>
          start + e.atSecond * 20 > g.t && start + e.atSecond * 20 <= g.t + 100,
      )
      .map((e) => [e.event, start + e.atSecond * 20]),
  )
}
function askHelp(n) {
  if (!active() || state.lesson) return
  const g = state.g,
    p = g.ps[state.b]
  if (p.ping)
    return toast('다시 요청하려면 ' + sec(p.ping) + '초만 기다려 주세요')
  if (n === undefined && !p.target) n = g.lines.findIndex((l) => l.stage)
  if (!p.target && !g.lines[n]?.stage)
    return toast('주문이 들어오면 도움을 요청할 수 있어요')
  send('ping', { n })
}
function requestName(q) {
  const line = q.id.match(/_([AB])$/)?.[1]
  return (
    (roles[q.by] || '동료') +
    ' 요청 · ' +
    (line ? line + ' ' : '') +
    machineNames[q.id]
  )
}
function powerLabel(l) {
  if (l.toy === 'K') return '팩 ' + (l.power ? 2 : l.secondPack ? 0 : 1) + '/2'
  return l.power ? '팩 ✓' : '팩 필요'
}
function assemblyStrip(recipe, done, part) {
  return (
    '<span class="assembly-strip">' +
    [...recipe.fit]
      .map(
        (id, n) =>
          '<span class="' +
          (n < done ? 'fitted' : n === done && part ? 'fit-next' : '') +
          '">' +
          (n < done ? '✓' : badge('mod' + id)) +
          rules.assembly.parts[id] +
          '</span>',
      )
      .join('›') +
    '</span>'
  )
}
function order(g, l, i) {
  const mission = g.race && rules.race.stages[g.level - 1]
  if (mission && !l.stage) {
    if (!mission[l.id])
      return btn(
        badge('R') + '<b>B라인 잠금</b><br>오리 3개 출고 시 개방',
        '',
        'locked-line',
        true,
      )
    return btn(
      badge(mission[l.id]) +
        '<b>' +
        l.id +
        ' · ' +
        toys[mission[l.id]] +
        ' ' +
        g.race[i] +
        '/' +
        mission.count +
        '</b><br>' +
        (l.next == null
          ? '✓ 목표 달성'
          : '다음 주문 ' + sec(l.next - g.t) + '초'),
      '',
      'locked-line',
      true,
    )
  }
  if (i === 1 && g.level === 1 && !l.stage)
    return btn(
      badge('R') +
        '<b>B라인 준비 중</b>　' +
        sec(l.next - g.t) +
        '초 후 개방<br>로봇 · 판재 + 전지 · 완충 상자',
      '',
      'locked-line',
      true,
    )
  if (!l.stage)
    return btn(
      l.id +
        '　' +
        (l.next > g.t ? '다음 주문 ' + sec(l.next - g.t) + '초' : '주문 마감') +
        '<br>생산선 대기',
      '',
      '',
      true,
    )
  let r = rules.recipes.find((v) => v.id === l.toy)
  let status = [
    '',
    [
      l.need.map((k) => goods[k]).join(' ') || '원료 ✓',
      powerLabel(l),
      '금형 ' + r.mold + (l.m === r.mold ? ' ✓' : ' 필요'),
    ].join(' · '),
    '가공 ' +
      (l.progress / 20).toFixed(1) +
      '초 ' +
      (l.hit === true ? '★' : ''),
    g.events['jam' + l.id] ? '벨트 막힘' : '이송 중',
    l.box ? '포장하세요' : '제품 도착',
    '완제품 수령',
    l.scan
      ? g.ps.some((v) => v.job?.id === 'SCAN' && v.h[0] === l.id)
        ? '검수 중'
        : '검수대 → 트럭'
      : '트럭에 싣기',
  ][l.stage]
  if (l.stage === 3 && r.fit && !g.events['jam' + l.id])
    status = (l.part ? '조립 ' : '이송 ') + assemblyStrip(r, l.fitted, l.part)
  if (g.events.power && l.stage <= 3) status = '정전 · 차단기 복구 필요'
  else if (g.lock && l.stage === 1) status = '과열 · 냉각 필요'
  else if (l.stage === 1 && l.feed && !l.need.length)
    status = g.events['jam' + l.id]
      ? '원료 레일 막힘'
      : '원료 이송 중 · ' + powerLabel(l)
  else if (l.stage === 1 && !l.need.length && l.power && l.m === r.mold)
    status = '▶ 프레스 가동 가능'
  else if (l.stage === 4 && !l.box) status = goods[r.box] + ' 상자를 놓으세요'
  else if (l.stage === 4 && g.ps.some((p) => p.job?.id === 'PACK_' + l.id))
    status = '포장 중'
  const remaining = l.end ? sec(l.end - g.t) : null
  const urgency =
    remaining === null
      ? ''
      : remaining <= 8
        ? 'urgent'
        : remaining <= 15
          ? 'soon'
          : ''
  const deadline = l.end
    ? '<span class="deadline" aria-hidden="true"><i style="width:' +
      Math.max(0, Math.ceil((100 * (l.end - g.t)) / l.limit)) +
      '%"></i></span>'
    : ''
  const request = g.pings.find((q) => q.id.endsWith('_' + l.id))
  return btn(
    '<canvas class="order-icon" id="icon' +
      i +
      '" width="96" height="96" aria-hidden="true"></canvas><b>' +
      (mission ? l.id + ' ' + g.race[i] + '/' + mission.count : l.uid) +
      '　' +
      r.label +
      '</b>　' +
      (l.end
        ? '<span class="clock">' +
          (urgency === 'urgent' ? '! ' : '') +
          remaining +
          '초</span>'
        : '연습') +
      '　' +
      goods[r.box] +
      ' 상자 ' +
      (l.box ? '✓' : '') +
      (g.duo && g.duo.id !== l.id
        ? '<span class="pair-timer"> 묶음 ' + sec(g.duo.end - g.t) + '초</span>'
        : '<small class="optional">　' +
          (l.scan
            ? '검수 필수'
            : mission
              ? '출고 목표 ' + mission.count + '개'
              : '다음 ' + toys[l.nextToy]) +
          '</small>') +
      '<br>' +
      (request
        ? '<span class="request">' +
          (roles[request.by] || '동료') +
          ' 요청</span>'
        : state.teacher
          ? ''
          : '<span class="ask">도움 요청</span>') +
      status +
      deadline,
    state.teacher ? '' : 'askHelp(' + i + ')',
    urgency + (l.part ? ' awaiting-fit' : ''),
    state.teacher,
  )
}
// Compute a concrete next action from the live order, hand and incident state.
function task(g, p) {
  if (g.lesson) return lessonTask(g, p)
  const h = p.h[0],
    lines = g.lines.filter((l) => l.stage).sort((a, b) => a.end - b.end)
  const open = lines.filter((l) => l.stage === 1)
  const needsBox = (l) => rules.recipes.find((v) => v.id === l.toy).box
  const tip = (id, msg) => ({ id, msg })
  if (p.job)
    return tip(
      p.job.id,
      machineNames[p.job.id] +
        ' 작업 중 · ' +
        Math.ceil(100 * (1 - p.job.left / p.job.total)) +
        '%',
    )
  if ((h === 'A' || h === 'B') && lines.find((l) => l.id === h)?.scan)
    return tip('SCAN', '오른쪽 아래 검수대를 먼저 거치세요')
  if (h === 'A' || h === 'B')
    return tip(
      'TRUCK',
      p.recall <= 60
        ? '회수까지 ' + sec(p.recall) + '초 · 트럭으로 이동하세요'
        : '오른쪽 트럭에 ' + h + ' 제품을 실으세요',
    )
  if (h === 'PACK') {
    let l = open.find((l) => !l.power)
    return l
      ? tip(
          'POWER_' + l.id,
          l.id +
            ' 전원에 충전팩 연결' +
            (l.toy === 'K' ? ' · ' + (l.secondPack ? '1/2' : '2/2') : '하세요'),
        )
      : tip(null, '새 주문을 기다리거나 R로 반납하세요')
  }
  if (h === 'H' || h === 'S') {
    let l = lines.find((l) => !l.box && needsBox(l) === h)
    return l
      ? tip('PACK_' + l.id, l.id + ' 포장대에 ' + goods[h] + ' 상자를 놓으세요')
      : tip(null, '맞는 주문이 없어요 · R로 반납')
  }
  if (h || p.role === 0) {
    const l = open.find((l) =>
      h ? p.h.some((k) => l.need.includes(k)) : l.need.length,
    )
    if (l) {
      let need = l.need.slice()
      for (const k of p.h) if (need.includes(k)) need.splice(need.indexOf(k), 1)
      if (need.length && p.h.length < (p.role === 0 ? 2 : 1))
        return tip(
          need[0],
          l.id + ' 주문 · ' + goods[need[0]] + ' 창고에서 가져오세요',
        )
      return tip('IN_' + l.id, l.id + ' 투입구에 원료를 넣으세요')
    }
    if (h) return tip(null, '필요 없는 짐은 R을 길게 눌러 반납')
  }
  const press = lines.find(
    (l) => l.stage === 2 && l.op === state.b && l.hit === null,
  )
  if (press && !g.events.power)
    return tip(
      'PRESS_' + press.id,
      Math.abs(press.progress * 1.25 - 50) <= precisionWidth(p)
        ? '지금! 정밀 버튼 또는 Space'
        : '초록 구간에서 정밀 버튼 또는 Space',
    )
  if (
    g.events.power &&
    (p.role === 2 || p.role === 1 || g.practice) &&
    !g.ps.some((v) => v.job?.id === 'FUSE' || v.auto === 'FUSE')
  )
    return tip('FUSE', '위쪽 차단기를 복구하세요')
  if (
    !g.events.power &&
    g.heat &&
    !g.cool &&
    !g.ps.some((v) => v.job?.id === 'COOL' || v.auto === 'COOL') &&
    (g.lock || (g.heat >= 70 && (p.role === 2 || g.practice)))
  )
    return tip('COOL', '냉각기에서 열을 40 낮추세요')
  if (p.role === 2 || g.practice) {
    for (let l of g.lines)
      if (
        g.events['jam' + l.id] &&
        !g.ps.some(
          (v) => v.job?.id === 'FIX_' + l.id || v.auto === 'FIX_' + l.id,
        )
      )
        return tip('FIX_' + l.id, l.id + ' 벨트의 빨간 표시 옆에서 수리하세요')
    for (let k of ['oilW', 'oilE'])
      if (g.events[k] && !g.ps.some((v) => v.job?.id === k || v.auto === k))
        return tip(k, '기름을 청소하세요')
  }
  const fitting = lines.find(
    (l) => l.part && !g.events.power && !g.events['jam' + l.id],
  )
  const assemble = (l) =>
    tip(
      'FIT' + l.part + '_' + l.id,
      l.id +
        ' ' +
        toys[l.toy] +
        ' · ' +
        rules.assembly.parts[l.part] +
        ' 장착 ' +
        (l.fitted + 1) +
        '/' +
        rules.recipes.find((r) => r.id === l.toy).fit.length,
    )
  if (fitting && p.role === 1) return assemble(fitting)
  const moldFor = (l) => rules.recipes.find((r) => r.id === l.toy).mold
  const changeMold = (l) =>
    tip(
      'PRESS_' + l.id,
      l.id + ' 프레스 옆에서 금형 ' + moldFor(l) + '번을 누르세요',
    )
  if (p.role === 1) {
    const ready = open.find(
      (l) => !l.feed && !l.need.length && l.power && l.m === moldFor(l),
    )
    if (ready && !g.lock && !g.events.power)
      return tip('PRESS_' + ready.id, ready.id + ' 프레스 옆에서 가동하세요')
    const change = open.find((l) => l.m !== moldFor(l))
    if (change) return changeMold(change)
  }
  if (p.role === 2 && !g.events.power && open.some((l) => !l.power)) {
    const l = open.find((v) => !v.power)
    return tip(
      'GEN',
      l.toy === 'K' && !l.secondPack
        ? '로켓용 충전팩 한 개 더 만들기'
        : '충전기에서 팩을 만드세요',
    )
  }
  if (p.role === 3) {
    let l = lines.find((l) => l.stage === 5 || (l.stage === 4 && l.box))
    if (l)
      return tip(
        'PACK_' + l.id,
        l.id + ' 포장대에서 ' + (l.stage === 5 ? '제품 수령' : '포장 시작'),
      )
    l = lines.find((l) => !l.box)
    if (l)
      return tip(
        'BOX_' + needsBox(l),
        l.id + ' 주문 · ' + goods[needsBox(l)] + ' 상자를 가져오세요',
      )
  }
  if (
    fitting &&
    !g.ps.some((q) => q.auto === 'FIT' + fitting.part + '_' + fitting.id)
  )
    return assemble(fitting)
  // Resolve a teammate's request to a task this empty-handed worker can do.
  for (const q of g.pings) {
    if (q.by === p.role || g.ps.some((v) => v.job?.id === q.id)) continue
    const l = lines.find((l) => q.id.endsWith('_' + l.id))
    let id = q.id
    if (id.startsWith('FIT') && (!l?.part || id[3] !== l.part)) continue
    if (id.startsWith('IN_')) id = l?.stage === 1 && l.need[0]
    else if (id.startsWith('POWER_'))
      id = l?.stage === 1 && !l.power && !g.events.power && 'GEN'
    else if (id.startsWith('PACK_')) {
      if (!l || l.stage === 6) continue
      id = !l.box ? 'BOX_' + needsBox(l) : l.stage >= 4 && id
    } else if (id.startsWith('PRESS_')) {
      if (l?.stage !== 1 || g.lock || g.events.power) continue
      if (l.m !== moldFor(l)) return changeMold(l)
      if (l.need.length || !l.power) continue
    } else if (
      id === 'TRUCK' ||
      id === 'SCAN' ||
      (id === 'FUSE' && !g.events.power) ||
      (id === 'COOL' && (g.cool || g.events.power || !g.heat)) ||
      (id.startsWith('FIX') && !g.events['jam' + id.at(-1)])
    )
      continue
    if (id) return tip(id, roles[q.by] + ' 요청 · ' + machineNames[id])
  }
  if (g.events.power)
    return tip(null, '차단기를 복구하는 동안 다음 주문을 준비하세요')
  if (p.role === 1 && open.length) {
    const l = open[0]
    return tip(
      null,
      g.lock
        ? '과열 해제 대기 중'
        : l.id +
            ' · ' +
            (l.need.length ? '원료 투입' : l.feed ? '원료 도착' : '전원 연결') +
            ' 후 가동하세요',
    )
  }
  return tip(
    null,
    p.target
      ? 'Space · ' + machineNames[p.target]
      : '다음 주문을 확인하고 동료를 도와주세요',
  )
}
function advice(g, p) {
  const next = task(g, p)
  if (next.id?.startsWith('FIT')) return badge('mod' + next.id[3]) + next.msg
  return (p.job || p.recall <= 60 ? null : p.msg) || next.msg
}
function patch(id, html) {
  let root = $(id)
  if (root.dataset.render === html) return
  root.dataset.render = html
  let temp = document.createElement('template')
  temp.innerHTML = html
  function sync(a, b) {
    for (let i = 0; i < b.childNodes.length; i++) {
      let x = a.childNodes[i],
        y = b.childNodes[i]
      if (!x) {
        a.append(y.cloneNode(true))
        continue
      }
      if (x.nodeName !== y.nodeName) {
        x.replaceWith(y.cloneNode(true))
        continue
      }
      if (x.nodeType === 3) {
        if (x.data !== y.data) x.data = y.data
        continue
      }
      if (x.isEqualNode(y)) continue
      for (let attr of [...x.attributes])
        if (!y.hasAttribute(attr.name)) x.removeAttribute(attr.name)
      for (let attr of y.attributes)
        if (x.getAttribute(attr.name) !== attr.value)
          x.setAttribute(attr.name, attr.value)
      sync(x, y)
    }
    while (a.childNodes.length > b.childNodes.length) a.lastChild.remove()
  }
  sync(root, temp.content)
}
function play(s) {
  $('play').classList.toggle('racing', s.mode === 'race')
  $('play').classList.toggle('training', !!s.lesson)
  if (s.lesson) return lessonPlay(s)
  $('play').classList.toggle('observing', s.teacher)

  let g = s.g,
    p = g?.ps[s.b],
    list = s.list
  const rows = s.race ? raceRows(s) : null
  const racer = rows?.find((v) => v.i === s.a)
  if (rows) renderStandings(s, rows)
  let heat = g?.heat || 0,
    forecast =
      heat +
      (g?.lines || []).reduce(
        (a, l) =>
          a +
          (l.stage === 2 ||
          (l.stage === 1 && 'PRESS_' + l.id === (hoverId || p?.target))
            ? rules.recipes.find((v) => v.id === l.toy).heat -
              (s.up.includes(3) ? 6 : 0)
            : 0),
        0,
      )
  patch(
    'bar',
    '<b class="mode">' +
      (s.mode === 'practice'
        ? '개인 연습'
        : s.a +
          1 +
          '모둠 · ' +
          (racer ? '대항전' : s.mode === 'quick' ? '단판' : s.shift + '근무')) +
      '</b>' +
      levelBadge(g) +
      '<span class="big">' +
      clock(
        s.phase === 'count' ? (racer ? rules.race.seconds * 20 : 3600) : s.left,
      ) +
      '</span>' +
      (racer
        ? btn(
            '<b>' +
              racer.rank +
              '위</b> ' +
              leadGap(racer, rows[0]) +
              (racer.lost
                ? ' · 벌칙 +' + racer.lost * rules.race.penaltySeconds + '초'
                : '') +
              ' ▸',
            'liveStandings()',
            'race-rank',
          )
        : '<span class="pill">' +
          (s.mode === 'practice'
            ? g.ships + '개 출고'
            : (s.teacher ? list[s.a].score : s.total) + '점') +
          '</span>') +
      '<span class="temperature ' +
      (heat >= 70 ? 'bad' : 'green') +
      '">열 ' +
      heat +
      (forecast !== heat ? ' → ' + forecast : '') +
      (g?.lock ? ' 잠금' : '') +
      '</span><span class="therm optional"><i style="width:' +
      heat +
      '%"></i></span><span class="sp"></span>' +
      (s.teacher ? controls() : btn('제조법 Tab', 'guide()')) +
      btn('설정 Esc', 'settings()'),
  )
  if (s.teacher || !p)
    patch(
      'watch',
      s.teacher
        ? '<b>교사 관전 · ' +
            s.code +
            '</b>' +
            (s.network
              ? '<small class="live-count">접속 ' +
                s.network.online +
                '명 · 중계 ' +
                s.network.viaRelay +
                '명</small>' +
                qualityButton(s)
              : '') +
            (rows
              ? raceMonitor(s, rows, true)
              : list
                  .filter((v) => v.active)
                  .map((v) =>
                    btn(
                      v.i +
                        1 +
                        '팀　' +
                        v.score +
                        '점<br>' +
                        v.num +
                        '명 · 봇 ' +
                        (4 - v.num) +
                        ' · 열 ' +
                        v.heat +
                        (v.events?.length ? ' ⚠' : ''),
                      'view(' + v.i + ')',
                      'wide ' + (s.a === v.i ? 'selected' : ''),
                    ),
                  )
                  .join(''))
        : '',
    )
  $('overlay').hidden = !s.paused && !s.resume && s.phase !== 'count' && !!g
  if (!$('overlay').hidden)
    $('overlay').innerHTML =
      '<strong>' +
      (s.paused
        ? s.network?.autoPaused
          ? '연결 대기'
          : '일시정지'
        : s.resume
          ? '재개 ' + sec(s.resume)
          : !g
            ? '모둠 선택'
            : sec(s.left)) +
      '</strong>' +
      (g?.level && !s.paused && !s.resume
        ? '<div class="count-level lv' +
          g.level +
          '">' +
          badge(rules.progression.levels[g.level - 1].toy) +
          '<b>' +
          g.level +
          '단계 · ' +
          rules.progression.levels[g.level - 1].title +
          '</b></div>' +
          (racer
            ? missionTitle(rules.race.stages[g.level - 1]) + ' 출고'
            : rules.progression.levels[g.level - 1].detail) +
          '<br>'
        : '') +
      (s.network?.autoPaused
        ? '학생 연결이 끊겨 멈췄어요. 복귀 인원을 확인하고 재개하세요.'
        : s.recovered
          ? '서버 복구 · 최대 5초 되돌림'
          : p
            ? roles[p.role] +
              ' · ' +
              (g.level >= 3
                ? [
                    '원료 세 개는 두 번에 나눠 운반하세요',
                    '가공 후 표시된 조립대를 순서대로 찾아가세요',
                    g.level === 4
                      ? '로켓은 팩 두 개! 과열도 확인하세요'
                      : '충전팩을 나르고 열을 식히세요',
                    '금형 3·4번은 포장 후 검수하세요',
                  ][p.role]
                : help[p.role])
            : '교사 관전') +
      '<br>' +
      s.up.map((n) => upgrades[n]).join(' / ')
  if (!g) {
    for (let id of ['orders', 'bottom', 'side']) patch(id, '')
    $('factory').getContext('2d').clearRect(0, 0, 1152, 672)
    return
  }
  if (racer?.finished && !s.paused && !s.resume) {
    $('overlay').hidden = false
    $('overlay').innerHTML =
      '<strong>🏁 ' +
      (s.a + 1) +
      '모둠 완주</strong>' +
      raceTime(racer.score) +
      ' · 현재 ' +
      racer.rank +
      '위<br>다른 모둠이 완주할 때까지 순위를 확인하세요.'
  }
  patch('orders', g.lines.map((l, i) => order(g, l, i)).join(''))
  for (const [i, l] of g.lines.entries()) {
    const icon = $('icon' + i)
    if (!icon || icon.paintedToy === l.toy) continue
    icon.paintedToy = l.toy
    c = icon.getContext('2d')
    c.clearRect(0, 0, 96, 96)
    toy(l.toy, 47, 49, 1.88)
  }
  const roster = g.ps
    .map((v, i) => {
      const work = workLabel(v)
      const held = v.h.map((k) => goods[k]).join(' ')
      return (
        '<div class="member' +
        (i === s.b ? ' me' : '') +
        '">' +
        portrait(v.role) +
        '<div><b style="color:' +
        colors[v.role] +
        '">' +
        roles[v.role] +
        '</b> ' +
        (v.bot ? '<small>봇</small>' : i === s.b ? '<small>나</small>' : '') +
        '<span>' +
        ([held, work].filter(Boolean).join(' · ') || '빈손') +
        '</span></div></div>'
      )
    })
    .join('')
  patch(
    'side',
    '<b>작업자 현황</b>' +
      roster +
      '<div class="totals">연속 <b>' +
      g.streak +
      '</b> · 출고 <b>' +
      g.ships +
      '</b><br>정밀 ' +
      g.hits +
      ' / ' +
      g.tries +
      (racer
        ? '<br>벌칙 +' + g.lost * rules.race.penaltySeconds + '초'
        : g.level === 4
          ? '<br>묶음 배송 ' + g.pairs + '회'
          : '') +
      '</div>',
  )
  if (p) {
    patch(
      'watch',
      '<canvas id="detail" width="320" height="236"></canvas><div class="divider"></div><b>작업 기록</b><p>' +
        g.pings
          .map((q) => '<span class="request">' + requestName(q) + '</span><br>')
          .join('') +
        (g.log.length
          ? g.log
              .slice(0, 2)
              .map(([t, v]) => '<small>' + clock(t) + '</small> ' + v)
              .join('<br>')
          : '첫 출고를 기다리는 중') +
        '</p><div class="divider"></div><b>조작 안내</b><p>방향키 / WASD　이동<br>Space　옆 설비 사용<br>Shift　돌진 ' +
        (p.cd ? sec(p.cd) + '초' : '') +
        '<br>R 유지　반납<br>Q　도움 요청</p>' +
        s.up.map((n) => '<small>' + upgrades[n] + '</small>').join('<br>'),
    )
    if (racer?.finished) {
      patch('bottom', btn('전체 순위 보기', 'liveStandings()', 'gold'))
      return
    }
    const l =
      !g.events.power &&
      !p.job &&
      g.lines.find(
        (l) =>
          l.stage === 2 &&
          l.op === s.b &&
          l.hit === null &&
          p.target === 'PRESS_' + l.id,
      )
    const near = g.lines.find(
      (v) => v.stage === 1 && 'PRESS_' + v.id === p.target,
    )
    const mold = near && rules.recipes.find((r) => r.id === near.toy).mold
    patch(
      'bottom',
      portrait(p.role) +
        '<b style="color:' +
        colors[p.role] +
        '">' +
        roles[p.role] +
        '</b><span class="pill">' +
        (p.h.map((k) => goods[k]).join(' ') || '빈손') +
        '</span>' +
        (l
          ? precisionMeter(l, p)
          : '<span class="tip hintText' +
            (p.recall <= 60 ? ' recall' : '') +
            '">' +
            advice(g, p) +
            '</span>') +
        '<span class="sp"></span><span class="mold-title">금형</span>' +
        [1, 2, 3, 4]
          .map((n) =>
            btn(
              n,
              'action(' + n + ')',
              n === mold && near.m !== mold ? 'needed' : '',
              n > g.level,
            ),
          )
          .join('') +
        btn(
          p.job ? '취소' : l ? '정밀' : '사용',
          'action()',
          'gold useKey',
          !p.target && !p.job,
        ) +
        '<button class="return" onpointerdown="returnStart(event)" onlostpointercapture="returnStop()">반납</button>',
    )
  } else
    patch(
      'bottom',
      '교사 관전　' +
        g.ps
          .map(
            (v) =>
              roles[v.role] +
              ' · ' +
              (v.h.map((k) => goods[k]).join(' ') || '빈손'),
          )
          .join('　|　'),
    )
}
function render() {
  let s = state
  if (oldPhase !== s.phase) {
    oldPhase = s.phase
    seatFrom = null
    modal.close()
    resetInput()
    lastUI = ''
    beep(510)
  }
  if (s.teacher) {
    if (seatFrom) {
      const current = s.seats[seatFrom.from]?.[seatFrom.index]
      if (current?.[0] !== seatFrom.name || current?.[5] !== seatFrom.number)
        seatFrom = null
    }
    paintRoster()
  }
  if (
    s.paused ||
    s.resume ||
    (s.lesson && (s.g?.ps[s.b]?.job || s.g?.lesson?.step === 6))
  )
    resetInput()
  if (
    s.teacher &&
    auto &&
    s.phase !== 'lobby' &&
    Date.now() - lastView >= 8000
  ) {
    let v = s.list.filter((v) => v.active)
    if (v.length)
      send('view', { a: v[(v.findIndex((v) => v.i === s.a) + 1) % v.length].i })
    lastView = Date.now()
  }
  $('home').hidden = true
  let playing = ['count', 'work'].includes(s.phase)
  $('play').hidden = !playing
  $('room').hidden = playing
  if (playing) {
    play(s)
    paintControls(s)
    if (s.g && !s.teacher)
      paintPrecision(s.g, displayTick(s.g, performance.now()))
    return
  }
  if (s.lesson) {
    if (lastUI !== 'lesson-result') {
      lastUI = 'lesson-result'
      $('room').innerHTML = lessonResult(s)
      $('room').querySelector('.gold').focus()
    }
    return
  }
  let ui =
    '<header><span class="brand"><img src="assets/duck.svg" alt="">별빛 완구 공장</span> ' +
    (s.teacher ? '교사' : s.a + 1 + '모둠') +
    '<span class="sp"></span>' +
    btn('설정', 'settings()') +
    btn(s.teacher ? '방 닫기' : '나가기', 'leave()') +
    '</header><br>' +
    (s.warn ? '<b>수업이 끝나면 방을 닫아 주세요</b>' : '') +
    (s.phase === 'lobby'
      ? lobby(s)
      : s.phase === 'vote'
        ? meeting(s)
        : result(s))
  if (lastUI !== ui) {
    let focus = document.activeElement?.getAttribute('onclick')
    $('room').innerHTML = ui
    lastUI = ui
    if (focus)
      [...$('room').querySelectorAll('button')]
        .find((el) => el.getAttribute('onclick') === focus)
        ?.focus({ preventScroll: true })
  }
}
const active = () =>
  state?.phase === 'work' &&
  !ws?.busy &&
  !state.teacher &&
  !(state.g?.race && state.g.ships === 19) &&
  !state.paused &&
  !state.resume &&
  !modal.open
function command(op, id, mold) {
  let l = state.g.lines.find((l) => id.endsWith('_' + l.id))
  send(op, { id, mold, uid: l?.uid, seq: ++seq, step: state.g.lesson?.step })
}
function action(mold) {
  if (!active()) return
  let p = state.g.ps[state.b],
    id = p.job?.id || p.target
  if (mold > state.g.level)
    return toast(mold + '단계부터 쓸 수 있는 금형이에요')
  if (mold)
    id = Object.keys(spots).find(
      (k) =>
        k.startsWith('PRESS') &&
        Math.hypot(spots[k][0] / 48 - p.x, spots[k][1] / 48 - p.y) <= 1.55,
    )
  if (!id)
    return toast(
      mold ? '프레스 옆에서 금형을 고르세요' : '설비 옆으로 이동하세요',
    )
  command('use', id, mold)
}
$('factory').onmousemove = (e) => {
  if (state?.g && !matchMedia('(pointer:coarse)').matches)
    hoverId = hitMachine(e)
}
$('factory').onmouseleave = () => (hoverId = '')
$('factory').onclick = (e) => {
  if (!active()) return
  let id = hitMachine(e)
  if (!id) return
  if (state.lesson) return doLesson(id)
  const p = state.g.ps[state.b]
  if (p.job) return toast('작업을 멈추려면 취소를 누르세요')
  if (
    p.target !== id &&
    Math.hypot(spots[id][0] / 48 - p.x, spots[id][1] / 48 - p.y) > 1.55
  )
    return toast('설비 옆까지 직접 이동하세요')
  command('use', id)
}
const dirs = [
  'KeyA',
  'KeyD',
  'KeyW',
  'KeyS',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]
function returnStart(e) {
  if (!active()) return
  e.preventDefault()
  e.currentTarget.setPointerCapture(e.pointerId)
  send('return', { down: true })
}
function returnStop() {
  if (active()) send('return', { down: false })
}
// The pad stays mounted across snapshots so pointer capture survives HUD updates.
const stick = $('stick'),
  knob = stick.querySelector('span'),
  operateButton = $('operate')
const touchDevice = matchMedia(
  '(any-pointer: coarse), (max-width: 990px), (max-height: 550px)',
)
const touchMode = () => navigator.maxTouchPoints > 0 || touchDevice.matches
const axis = { pointer: null, x: 0, y: 0 }
function paintControls(s) {
  const touch = !s.teacher && touchMode()
  $('play').classList.toggle('manual', touch)
  if (!touch) return
  const p = s.g?.ps[s.b]
  const precision = !!$('pressControl')
  const busy = s.lesson && !!lessonTask(s.g, p).wait
  const locked =
    s.phase !== 'work' ||
    s.paused ||
    s.resume ||
    (s.g?.ships === 19 && !!s.g.race)
  const id = p?.job?.id || p?.target
  const title = precision
    ? '정밀'
    : p?.job
      ? s.lesson
        ? '작업 중'
        : '취소'
      : '사용'
  const label = precision ? '초록 구간' : id ? machineNames[id] : '설비 옆'
  if (operateButton.firstChild.textContent !== title)
    operateButton.firstChild.textContent = title
  if (operateButton.lastChild.textContent !== label)
    operateButton.lastChild.textContent = label
  operateButton.disabled = !!(locked || busy || !id)
  stick.classList.toggle(
    'locked',
    !!(locked || (s.lesson && (p.job || precision))),
  )
}
function operate() {
  if (state?.lesson) doLesson()
  else action()
}
function centerStick() {
  const id = axis.pointer
  if (id === null) return
  axis.pointer = null
  axis.x = axis.y = 0
  knob.style.transform = ''
  stick.classList.remove('held')
  if (stick.hasPointerCapture(id)) stick.releasePointerCapture(id)
}
function resetInput() {
  keys = {}
  centerStick()
}
function steer(e) {
  if (e.pointerId !== axis.pointer) return
  const r = stick.getBoundingClientRect(),
    radius = r.width / 2
  const x = (e.clientX - r.left) / radius - 1,
    y = (e.clientY - r.top) / radius - 1
  const length = Math.hypot(x, y)
  const travel = (radius * 0.53) / Math.max(1, length)
  knob.style.transform = 'translate(' + x * travel + 'px,' + y * travel + 'px)'
  const limit = length * Math.sin(Math.PI / 8)
  const dx = length > 0.16 && Math.abs(x) >= limit ? Math.sign(x) : 0
  const dy = length > 0.16 && Math.abs(y) >= limit ? Math.sign(y) : 0
  if (dx === axis.x && dy === axis.y) return
  axis.x = dx
  axis.y = dy
  if (active()) move()
}
stick.onpointerdown = (e) => {
  if (
    !active() ||
    stick.classList.contains('locked') ||
    axis.pointer !== null ||
    e.button !== 0
  )
    return
  e.preventDefault()
  axis.pointer = e.pointerId
  stick.setPointerCapture(e.pointerId)
  stick.classList.add('held')
  steer(e)
}
stick.onpointermove = steer
stick.onpointerup =
  stick.onpointercancel =
  stick.onlostpointercapture =
    (e) => {
      if (e.pointerId !== axis.pointer) return
      centerStick()
      if (active()) move()
    }
stick.oncontextmenu = (e) => e.preventDefault()
window.addEventListener('orientationchange', () => release())
function move(blur = false) {
  const x =
    axis.x ||
    +!!(keys.KeyD || keys.ArrowRight) - +!!(keys.KeyA || keys.ArrowLeft)
  const y =
    axis.y || +!!(keys.KeyS || keys.ArrowDown) - +!!(keys.KeyW || keys.ArrowUp)
  send('move', { x, y, blur })
}
function release() {
  resetInput()
  if (active()) {
    move(true)
    if (!state.lesson) send('return', { down: false })
  }
}
window.onblur = release
document.onvisibilitychange = () => {
  if (document.hidden) {
    if (ws?.sample) ws.sample = null
    release()
  }
}
let tabGuide = false
window.onkeydown = (e) => {
  if (!state || modal.open) return
  if (e.code === 'Escape') return settings()
  if (!active()) return
  let k = e.code
  if (state.lesson && !dirs.includes(k) && k !== 'Space') return
  e.preventDefault()
  if (e.repeat) return
  keys[k] = 1
  if (dirs.includes(k)) move()
  if (k === 'Space') operate()
  if (k === 'KeyQ') askHelp()
  if (k === 'KeyR') send('return', { down: true })
  if (k.startsWith('Shift')) send('dash')
  if (/^Digit[1-4]$/.test(k)) action(+k.at(-1))
  if (k === 'Tab') {
    tabGuide = true
    guide()
  }
}
window.onkeyup = (e) => {
  if (e.code === 'Tab' && tabGuide) {
    modal.close()
    tabGuide = false
  }
  delete keys[e.code]
  if (active() && dirs.includes(e.code)) move()
  if (active() && e.code === 'KeyR') send('return', { down: false })
}
setInterval(() => {
  if (active() && (axis.x || axis.y || dirs.some((k) => keys[k]))) move()
}, 100)
let lastFrame = 0,
  lastInspect = 0
function frame(t) {
  if (state?.teacher || state?.mode === 'practice') ws?.pulse?.()
  // Carry fractional time across refreshes (90/120/144 Hz panels). Reduced
  // effects should not reduce the cadence of inputs, actors or the needle.
  const interval =
    1000 / (state?.teacher && state.network?.online >= 12 ? 30 : 60)
  if (
    !document.hidden &&
    state?.g &&
    !$('play').hidden &&
    t - lastFrame >= interval - 1
  ) {
    const now = performance.now(),
      tick = displayTick(state.g, now)
    if (!state.teacher) paintPrecision(state.g, tick)
    draw(state.g, state.b, Math.min(1, (now - since) / blendMs), tick)
    if (ws.sample) ws.sample.frames++
    if (!state.teacher && t - lastInspect >= 65) {
      inspect(state.g, state.g.ps[state.b])
      lastInspect = t
    }
    lastFrame = t - lastFrame >= interval * 2 - 1 ? t : lastFrame + interval
  }
  requestAnimationFrame(frame)
}
const locationVersion =
  (document.currentScript?.src && new URL(document.currentScript.src).search) ||
  '?v=1.1'
Promise.all(
  ['map.json', 'rules.json'].map((k) =>
    fetch(k + locationVersion).then((r) => r.json()),
  ),
).then(([m, r]) => {
  map = m
  rules = r
  prepare()
  // Text painted into the cached floor must also pick up the web font.
  document.fonts
    ?.load('20px Jua', '완구')
    .then(prepare)
    .catch(() => {})
  connect()
  requestAnimationFrame(frame)
})

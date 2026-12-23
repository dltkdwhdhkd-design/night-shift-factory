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
  if (ws?.readyState === 1) ws.send(JSON.stringify({ op, ...fields }))
  else toast('연결을 기다려 주세요')
}
const sec = (n) => Math.ceil(n / 20),
  clock = (n) =>
    Math.floor(sec(n) / 60) + ':' + String(sec(n) % 60).padStart(2, '0')
function portrait(i) {
  return '<i class="avatar role' + i + '" aria-hidden="true"></i>'
}
const help = [
  '왼쪽 판재와 기어를 차례로 집고 A 투입구를 누르세요.',
  'A 원료와 팩이 준비되면 형 1에서 가동하고 2초 후 다시 누르세요.',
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
function beep(n = 660) {
  if (!vol || !audio) return
  let a = audio.createOscillator(),
    v = audio.createGain()
  a.frequency.value = n
  a.connect(v)
  v.connect(audio.destination)
  v.gain.value = vol * 0.12
  v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22)
  a.start()
  a.stop(audio.currentTime + 0.23)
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
function guide() {
  show(
    '야간조 작업 수첩',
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
      '<div class="divider"></div><p>설비 또는 하단의 추천 작업을 누르면 이동과 사용이 가능합니다. 휴대폰에서는 가로 모드가 편합니다. 반납은 버튼을 0.7초 누르세요. 정밀 입력은 가동한 사람이 프레스 앞에서 직접 누르세요.</p><p>WASD / 방향키 이동 · Space 작업 / 취소<br>1~4 금형 선택 · Shift 돌진 · R 0.7초 반납<br>Q 도움 · Tab 제조법 · Esc 설정</p>' +
      recipes(),
  )
}
function recipes() {
  return (
    '<table><tr><th>금형</th><th>완구</th><th>원료</th><th>상자</th></tr>' +
    rules.recipes
      .map(
        (r) =>
          '<tr><td>' +
          r.mold +
          '</td><td>' +
          r.label +
          '</td><td>판재 ' +
          (r.G ? '기어×' + r.G : '') +
          (r.C ? ' 전지' : '') +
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
    '<p>120초 동안 세 도우미와 함께할 역할을 고르세요.</p><div class="roles">' +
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
      '</select></label><label>경기 방식<select id="mode"><option>정규전 · 3근무 / 9분 59초</option><option>단판 · 2근무 / 3분 03초</option></select></label><label><input type="checkbox" id="rotate" checked> 근무마다 역할 순환</label><details><summary>서버에 교사 암호가 설정된 경우</summary><input type="password" id="pin" placeholder="교사 개설 암호"></details>' +
      btn('방 열기', 'make()', 'gold wide'),
  )
}
function make() {
  send('create', {
    pin: $('pin').value,
    n: +$('num').value,
    quick: $('mode').selectedIndex === 1,
    rotate: $('rotate').checked,
  })
}
function join() {
  show(
    '출근하기',
    '<form onsubmit="event.preventDefault();enter()"><label>방 번호<input id="code" maxlength="4" inputmode="numeric" placeholder="네 자리 코드" required></label><label>별명 <small>실명 대신 별명을 사용하세요</small><input id="nick" maxlength="8" placeholder="한글·영문·숫자 2~8자" required></label><button class="gold wide">빈자리 찾기 →</button></form>' +
      btn('직접 자리 고르기', 'lookup()', 'wide') +
      '<div id="pick"></div>',
  )
  $('code').focus()
}
function lookup() {
  send('lookup', { code: $('code').value })
}
function enter(a, b) {
  send('join', { a, b, code: $('code').value, name: $('nick').value })
}
function recover() {
  show(
    '교사 권한 복구',
    '<input id="rc" placeholder="방 번호"><input type="password" id="rk" placeholder="저장한 교사 복구 키">' +
      btn('복구하기', 'restoreKey()', 'gold'),
  )
}
function restoreKey() {
  send('restore', { code: $('rc').value, key: $('rk').value })
}
function restore() {
  let saved = sessionStorage.shift || localStorage.lastShift
  if (saved) send('restore', JSON.parse(saved))
  else toast('이 기기에 저장된 자리가 없습니다')
}
function clearRoom(keep = false) {
  if (!keep) {
    if (localStorage.lastShift === sessionStorage.shift)
      localStorage.removeItem('lastShift')
    sessionStorage.removeItem('shift')
  }
  state = null
  previous = null
  auto = false
  oldPhase = ''
  lastUI = ''
  seatFrom = null
  modal.close()
  $('home').hidden = false
  $('room').hidden = $('play').hidden = true
}
function connect() {
  ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/play')
  ws.onopen = () => {
    $('net').textContent = '● 서버 연결됨'
    const inviteCode = location.hash.match(/^#join=(\d{4})$/)?.[1]
    if (sessionStorage.shift) restore()
    else if (inviteCode) {
      join()
      $('code').value = inviteCode
      $('nick').focus()
    }
  }
  ws.onclose = () => {
    $('net').textContent = '서버 재연결 중'
    if (state) {
      $('overlay').hidden = false
      $('overlay').textContent = '서버 재연결 중'
      toast('서버 재연결 중')
    }
    if (retry) setTimeout(connect, 1500)
  }
  ws.onmessage = (e) => {
    let m = JSON.parse(e.data)
    if (m.error) {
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
      clearRoom(!!m.replaced)
      return toast(
        m.replaced ? '다른 창에서 이어 하는 중' : '방에서 나왔습니다',
      )
    }
    if (m.auth) {
      if (location.hash.startsWith('#join='))
        history.replaceState(null, '', location.pathname)
      sessionStorage.shift = localStorage.lastShift = JSON.stringify({
        key: m.auth,
        code: m.code,
      })
      modal.close()
      return
    }
    if (m.phase) {
      previous = state?.a === m.a && state?.phase === m.phase ? state.g : null
      if (previous && m.g) {
        if (m.g.ships !== previous.ships) beep(935)
        else if (
          Object.keys(m.g.events).length > Object.keys(previous.events).length
        )
          beep(196)
        else if (m.g.hits > previous.hits) beep(780)
      }
      state = m
      since = performance.now()
      render()
    }
  }
}
function leave() {
  if (
    confirm(
      state.teacher
        ? '방을 닫으면 저장하지 않은 결과가 사라집니다. 닫을까요?'
        : '지금 나가면 자리를 포기합니다. 나갈까요?',
    )
  )
    send('leave')
}
function settings() {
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
        ? btn('교사 복구 키 확인', 'keyInfo()', 'wide') +
          btn('좌석 관리', 'manage()', 'wide')
        : '') +
      btn(state.teacher ? '수업 방 닫기' : '나가기', 'leave()', 'wide bad'),
  )
}
function keyInfo() {
  show(
    '교사 복구 키',
    '<p>프로젝터 공유를 멈춘 뒤 확인하세요. 이 키와 방 번호로 다른 기기에서 복구할 수 있습니다.</p><input type="password" readonly id="secret">' +
      btn('키 표시', 'reveal()'),
  )
  $('secret').value = JSON.parse(sessionStorage.shift).key
}
function reveal() {
  $('secret').type = 'text'
  $('secret').select()
}
function manage() {
  show(
    '좌석 관리',
    state.seats
      .map(
        (t, a) =>
          '<h3>' +
          (a + 1) +
          '모둠</h3>' +
          t
            .map(
              ([name, on, ready, open, off], b) =>
                '<div class="row">' +
                (b + 1) +
                '　' +
                (name || '도우미') +
                ' ' +
                (on
                  ? '접속'
                  : (off ? off + '초 끊김 ' : '') +
                    btn(
                      open ? '개방 취소' : name ? '자리 해제' : '새 입장 허용',
                      'freeSeat(' + a + ',' + b + ')',
                    )) +
                '</div>',
            )
            .join(''),
      )
      .join(''),
  )
}
function freeSeat(a, b) {
  let [name, on, , open] = state.seats[a][b]
  if (
    !on &&
    (!name || confirm(a + 1 + '모둠 ' + name + '의 복귀 권한을 취소할까요?'))
  ) {
    send('release', { a, b, name, open: !name && !open })
    modal.close()
  }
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
function seat(a, b) {
  if (!state.teacher) return send('seat', { a, b })
  if (state.seats[a][b][0]) seatFrom = { from: a, index: b }
  else if (seatFrom) {
    send('seat', { a, b, ...seatFrom })
    seatFrom = null
  }
  lastUI = ''
  render()
}
async function invite() {
  const url = location.origin + location.pathname + '#join=' + state.code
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
    (s.mode === 'quick' ? '단판 · 183초' : '정규전 · 599초') +
    '　역할 순환 ' +
    (s.rotate ? '켜짐' : '꺼짐') +
    '　접속 ' +
    n +
    '명</p>' +
    (s.teacher
      ? '<div class="row">' +
        btn('초대 링크 복사', 'invite()', 'mint') +
        btn('− 모둠', "send('resize')") +
        btn('+ 모둠', "send('resize',{add:true})") +
        btn('좌석 관리', 'manage()') +
        btn('복구 키', 'keyInfo()') +
        '<span class="sp"></span>' +
        btn('근무 시작', 'begin()', 'gold', !n) +
        '</div><small>학생을 선택한 뒤 빈자리를 눌러 옮길 수 있어요. 빈자리는 도우미가 맡습니다.</small>'
      : '<div class="card ready">' +
        portrait(s.b) +
        '<b>' +
        roles[s.b] +
        '</b>　' +
        help[s.b] +
        btn(
          s.seats[s.a][s.b][2] ? '준비 취소' : '준비 완료',
          "send('ready')",
          'gold wide',
        ) +
        '</div>') +
    '<div class="grid">' +
    s.seats
      .map(
        (team, a) =>
          '<div class="card team"><h3>' +
          (a + 1) +
          '모둠</h3>' +
          team
            .map(([name, on, ready], b) =>
              btn(
                portrait(b) +
                  '<b style="color:' +
                  colors[b] +
                  '">' +
                  roles[b] +
                  '</b> ' +
                  (name || '빈자리') +
                  '<span class="green">' +
                  (ready ? '✓ 준비' : name ? (on ? '대기' : '끊김') : '＋') +
                  '</span>',
                'seat(' + a + ',' + b + ')',
                'seat ' +
                  ((a === s.a && b === s.b) ||
                  (seatFrom?.from === a && seatFrom.index === b)
                    ? 'selected'
                    : ''),
                !s.teacher && !!name,
              ),
            )
            .join('') +
          '</div>',
      )
      .join('') +
    '</div>'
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
  if (s.mode === 'practice')
    return (
      finishBanner('연습 종료') +
      '<div class="card record">출고 <b>' +
      s.history[0].ships +
      '개</b> · 정밀 성공 ' +
      s.history[0].hits +
      '회</div>' +
      '<p>다음 근무에서는 ' +
      (s.history[0]?.cause || '작업 순서') +
      ' 항목을 먼저 확인해 보세요.</p>' +
      btn('처음으로', "send('leave')", 'gold')
    )
  return (
    finishBanner('야간조 결산') +
    (s.teacher
      ? '<div class="row">' +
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
      : '경기,모드,근무,모둠,점수,출고,만료,정밀 성공,정밀 시도,최장 연속,병목,선초,과열 초,도우미 %,개선 설비',
  ]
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
  let events = g.practice
    ? [{ event: 'jamA', atSecond: 60 }]
    : rules.shifts[g.shift - 1].events
  return Object.fromEntries(
    events
      .filter((e) => e.atSecond * 20 > g.t && e.atSecond * 20 <= g.t + 100)
      .map((e) => [e.event, e.atSecond * 20]),
  )
}
function order(g, l, i) {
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
      l.power ? '팩 ✓' : '팩 필요',
      '금형 ' + r.mold + (l.m === r.mold ? ' ✓' : ' 필요'),
    ].join(' · '),
    '가공 ' +
      (l.progress / 20).toFixed(1) +
      '초 ' +
      (l.hit === true ? '★' : ''),
    g.events['jam' + l.id] ? '벨트 막힘' : '이송 중',
    l.box ? '포장하세요' : '제품 도착',
    '완제품 수령',
    '트럭에 싣기',
  ][l.stage]
  return btn(
    '<canvas class="order-icon" id="icon' +
      i +
      '" width="96" height="96" aria-hidden="true"></canvas><b>' +
      l.uid +
      '　' +
      r.label +
      '</b>　' +
      (l.end ? sec(l.end - g.t) + '초' : '연습') +
      '　' +
      goods[r.box] +
      ' 상자 ' +
      (l.box ? '✓' : '') +
      '<small class="optional">　다음 ' +
      toys[l.nextToy] +
      '</small><br>' +
      status,
    "send('ping',{n:" + i + '})',
  )
}
// Compute a concrete next action from the live order, hand and incident state.
function task(g, p) {
  const h = p.h[0],
    lines = g.lines.filter((l) => l.stage).sort((a, b) => a.end - b.end)
  const open = lines.filter((l) => l.stage === 1)
  const needsBox = (l) => rules.recipes.find((v) => v.id === l.toy).box
  const tip = (id, msg) => ({ id, msg })
  if (p.job) return tip(p.job.id, machineNames[p.job.id] + ' 중 · Space 취소')
  if (p.auto) return tip(p.auto, machineNames[p.auto] + ' 이동 중')
  if (h === 'A' || h === 'B')
    return tip('TRUCK', '오른쪽 트럭에 ' + h + ' 제품을 실으세요')
  if (h === 'PACK') {
    let l = open.find((l) => !l.power)
    return l
      ? tip('POWER_' + l.id, l.id + ' 전원에 충전팩을 연결하세요')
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
          l.id + ' 주문 · ' + goods[need[0]] + ' 창고를 클릭하세요',
        )
      return tip('IN_' + l.id, l.id + ' 투입구에 원료를 넣으세요')
    }
    if (h) return tip(null, '필요 없는 짐은 R을 길게 눌러 반납')
  }
  const press = lines.find(
    (l) => l.stage === 2 && l.op === state.b && l.hit === null,
  )
  if (press && !g.events.power)
    return tip('PRESS_' + press.id, '초록 구간에서 정밀 버튼 또는 Space')
  if (g.events.power && (p.role === 2 || g.practice))
    return tip('FUSE', '위쪽 차단기를 복구하세요')
  if (
    !g.events.power &&
    g.heat &&
    !g.cool &&
    (g.lock || (g.heat >= 70 && (p.role === 2 || g.practice)))
  )
    return tip('COOL', '냉각 팬을 눌러 열을 40 낮추세요')
  if (p.role === 2 || g.practice) {
    for (let l of g.lines)
      if (g.events['jam' + l.id])
        return tip('FIX_' + l.id, l.id + ' 벨트의 빨간 표시를 클릭하세요')
    for (let k of ['oilW', 'oilE'])
      if (g.events[k]) return tip(k, '기름을 청소하세요')
  }
  if (p.role === 1) {
    let l = open.find(
      (l) => l.m !== rules.recipes.find((r) => r.id === l.toy).mold,
    )
    if (l) {
      let n = rules.recipes.find((r) => r.id === l.toy).mold
      return tip(
        'PRESS_' + l.id,
        l.id + ' 프레스 옆에서 숫자 ' + n + '번을 누르세요',
      )
    }
    l = open.find((l) => !l.need.length && l.power)
    if (l) return tip('PRESS_' + l.id, l.id + ' 프레스 준비 완료 · 눌러서 가동')
    if (open[0])
      return tip(
        'PRESS_' + open[0].id,
        '원료와 팩이 준비되면 프레스를 누르세요',
      )
  }
  if (p.role === 2 && open.some((l) => !l.power))
    return tip('GEN', '충전기에서 팩을 만드세요')
  if (p.role === 3) {
    let l = lines.find((l) => l.stage === 5 || (l.stage === 4 && l.box))
    if (l)
      return tip(
        'PACK_' + l.id,
        l.id + ' 포장대를 눌러 ' + (l.stage === 5 ? '제품 수령' : '포장 시작'),
      )
    l = lines.find((l) => !l.box)
    if (l)
      return tip(
        'BOX_' + needsBox(l),
        l.id + ' 주문 · ' + goods[needsBox(l)] + ' 상자를 가져오세요',
      )
  }
  if (g.pings[0])
    return tip(g.pings[0].id, '도움 요청 · ' + machineNames[g.pings[0].id])
  return tip(
    null,
    p.target
      ? 'Space · ' + machineNames[p.target]
      : '다음 주문을 확인하고 동료를 도와주세요',
  )
}
function advice(g, p) {
  return p.msg || task(g, p).msg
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
function quickUse() {
  if (!active()) return
  const g = state.g,
    p = g.ps[state.b],
    dest = task(g, p).id
  if (!dest || p.job || p.auto) return
  const l = g.lines.find((l) => 'PRESS_' + l.id === dest)
  if (l?.stage === 2) return action()
  if (l && p.target === dest) {
    const mold = rules.recipes.find((r) => r.id === l.toy).mold
    if (mold !== l.m) return action(mold)
  }
  command('go', dest)
}
function play(s) {
  $('play').classList.toggle('observing', s.teacher)

  let g = s.g,
    p = g?.ps[s.b],
    list = s.list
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
          (s.mode === 'quick' ? '단판' : s.shift + '근무')) +
      '</b><span class="big">' +
      clock(s.phase === 'count' ? 3600 : s.left) +
      '</span><span class="pill">' +
      (s.mode === 'practice'
        ? g.ships + '개 출고'
        : (s.teacher ? list[s.a].score : s.total) + '점') +
      '</span><span class="temperature ' +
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
            list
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
              .join('')
        : '',
    )
  $('overlay').hidden = !s.paused && !s.resume && s.phase !== 'count' && !!g
  $('overlay').innerHTML =
    '<strong>' +
    (s.paused
      ? '일시정지'
      : s.resume
        ? '재개 ' + sec(s.resume)
        : !g
          ? '모둠 선택'
          : sec(s.left)) +
    '</strong>' +
    (s.recovered
      ? '서버 복구 · 최대 5초 되돌림'
      : p
        ? roles[p.role] + ' · ' + help[p.role]
        : '교사 관전') +
    '<br>' +
    s.up.map((n) => upgrades[n]).join(' / ')
  if (!g) {
    for (let id of ['orders', 'bottom', 'side']) patch(id, '')
    $('factory').getContext('2d').clearRect(0, 0, 1152, 672)
    return
  }
  patch('orders', g.lines.map((l, i) => order(g, l, i)).join(''))
  for (const [i, l] of g.lines.entries()) {
    const icon = $('icon' + i)
    if (!icon) continue
    c = icon.getContext('2d')
    c.clearRect(0, 0, 96, 96)
    toy(l.toy, 47, 49, 1.88)
  }
  const roster = g.ps
    .map(
      (v, i) =>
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
        (v.h.map((k) => goods[k]).join(' ') || '빈손') +
        (v.job ? ' · ' + machineNames[v.job.id] : '') +
        '</span></div></div>',
    )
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
      '</div>',
  )
  if (p) {
    patch(
      'watch',
      '<canvas id="detail" width="320" height="236"></canvas><div class="divider"></div><b>작업 기록</b><p>' +
        (g.log.length
          ? g.log
              .slice(0, 2)
              .map(([t, v]) => '<small>' + clock(t) + '</small> ' + v)
              .join('<br>')
          : '첫 출고를 기다리는 중') +
        '</p><div class="divider"></div><b>조작 안내</b><p>클릭　이동과 작업<br>WASD　이동<br>Space　사용<br>Shift　돌진 ' +
        (p.cd ? sec(p.cd) + '초' : '') +
        '<br>R 유지　반납<br>Q　도움 요청</p>' +
        s.up.map((n) => '<small>' + upgrades[n] + '</small>').join('<br>'),
    )
    let l = g.lines.find((l) => l.stage === 2 && l.op === s.b && l.hit === null)
    let w = (p.role === 1 ? 15 : 10) + (s.up.includes(2) ? 5 : 0)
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
          ? '<div style="width:200px" class="meter"><i style="margin-left:' +
            (50 - w) +
            '%;width:' +
            w * 2 +
            '%"></i><u style="left:' +
            l.progress * 1.25 +
            '%"></u></div>'
          : '') +
        '<button class="tip" onclick="quickUse()">' +
        advice(g, p) +
        '</button><span class="sp"></span><span class="mold-title">금형</span>' +
        [1, 2, 3, 4].map((n) => btn(n, 'action(' + n + ')')).join('') +
        btn(p.job ? '취소' : l ? '정밀' : '사용', 'action()', 'gold') +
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
    modal.close()
    keys = {}
    lastUI = ''
    beep(510)
  }
  if (s.paused || s.resume) keys = {}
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
  if (playing) return play(s)
  let ui =
    '<header><span class="brand"><img src="assets/duck.svg" alt="">별빛 완구 공장</span> ' +
    (s.teacher ? '교사' : s.a + 1 + '모둠') +
    '<span class="sp"></span>' +
    btn('설정', 'settings()') +
    btn(s.teacher ? '방 닫기' : '나가기', 'leave()') +
    '</header><br>' +
    (s.warn ? '<b>방 자동 종료까지 5분 이내</b>' : '') +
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
  !state.teacher &&
  !state.paused &&
  !state.resume &&
  !modal.open
function command(op, id, mold) {
  let l = state.g.lines.find((l) => id.endsWith('_' + l.id))
  send(op, { id, mold, uid: l?.uid, seq: ++seq })
}
function action(mold) {
  if (!active()) return
  let p = state.g.ps[state.b],
    id = p.job?.id || p.target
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
  let l = state.g.lines.find((l) => id === 'PRESS_' + l.id)
  if (l?.stage === 2) return command('use', id)
  command('go', id)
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
function move(blur = false) {
  let x = +!!(keys.KeyD || keys.ArrowRight) - +!!(keys.KeyA || keys.ArrowLeft),
    y = +!!(keys.KeyS || keys.ArrowDown) - +!!(keys.KeyW || keys.ArrowUp)
  send('move', { x, y, blur })
}
function release() {
  keys = {}
  if (active()) {
    move(true)
    send('return', { down: false })
  }
}
window.onblur = release
document.onvisibilitychange = () => {
  if (document.hidden) release()
}
let tabGuide = false
window.onkeydown = (e) => {
  if (!state || modal.open) return
  if (e.code === 'Escape') return settings()
  if (!active()) return
  let k = e.code
  e.preventDefault()
  if (e.repeat) return
  keys[k] = 1
  if (dirs.includes(k)) move()
  if (k === 'Space') action()
  if (k === 'KeyQ') send('ping')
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
  if (active() && dirs.some((k) => keys[k])) move()
}, 100)
let lastFrame = 0
function frame(t) {
  if (
    !document.hidden &&
    state?.g &&
    !$('play').hidden &&
    t - lastFrame >= (low ? 48 : 15)
  ) {
    draw(state.g, state.b, Math.min(1, (performance.now() - since) / 100))
    if (!state.teacher) inspect(state.g, state.g.ps[state.b])
    lastFrame = t
  }
  requestAnimationFrame(frame)
}
Promise.all(
  ['map.json', 'rules.json'].map((k) => fetch(k).then((r) => r.json())),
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

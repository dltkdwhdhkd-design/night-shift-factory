const ink = '#122337',
  gold = '#ffca42',
  mint = '#47dbb4',
  blue = '#83aaff',
  red = '#ff8265',
  colors = [gold, mint, '#b898ff', red],
  roles = ['운반', '가공', '정비', '출고'],
  icons = ['↔', '⚙', 'ϟ', '▣'],
  goods = {
    P: '판재',
    G: '기어',
    C: '전지',
    S: '일반',
    H: '완충',
    PACK: '충전팩',
    A: 'A 제품',
    B: 'B 제품',
  },
  toys = { D: '오리', R: '로봇', K: '로켓', V: '자동차' }
let c
function box(x, y, w, h, r, color, stroke = 0, edge = ink) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = color
  c.fill()
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = edge
    c.stroke()
  }
}
function dot(x, y, r, col, s = 0) {
  box(x - r, y - r, 2 * r, 2 * r, r, col, s)
}
function label(str, x, y, size, col = ink, weight = 900) {
  c.font = weight + ' ' + size + 'px "Noto Sans CJK KR",sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = col
  c.fillText(str, x, y)
}
function local(x, y, k, f, angle = 0) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  c.rotate(angle)
  f()
  c.restore()
}
function worker(x, y, i, k = 1, step = 0, task = false) {
  local(x, y, k, () => {
    let col = colors[i]
    box(-19, 13, 38, 9, 6, '#0d1a3740')
    for (let j of [-1, 1])
      box(j * 9 - 6, 9 + j * step, 12, 10, 4, '#384d69', 2.5)
    box(-15, -6, 30, 19, 7, col, 3)
    box(-11, 1, 22, 12, 3, '#243a58')
    label(icons[i], 0, 6, 12, 'white')
    for (let j of [-1, 1])
      dot(j * 16, 6 - (task ? 8 : 0) - j * step, 5.5, '#fff6d9', 2.4)
    box(-17, -23, 34, 25, 10, '#ffdaa4', 3)
    for (let j of [-1, 1]) {
      box(j * 7 - 2, -13, 4, 7, 2, ink)
      dot(j * 11, -6, 2, '#ee9979')
    }
    box(-19, -32, 38, 18, [14, 14, 2, 2], col, 3)
    box(-5, -34, 10, 16, 3, col, 2)
    box(-22, -19, 44, 6, 3, col, 2.5)
    box(-13, -28, 5, 4, 2, '#ffffff99')
  })
}
function toy(id, x, y, k = 1) {
  local(x, y, k, () => {
    if (id === 'D') {
      box(-17, -3, 33, 18, [3, 6, 10, 12], gold, 2)
      dot(5, -8, 11, gold, 2)
      box(10, -7, 12, 6, 3, '#ff8534', 2)
      dot(6, -11, 2, ink)
      box(-11, 1, 14, 8, 5, '#efa52b')
    } else if (id === 'R') {
      box(-11, -2, 22, 17, 3, blue, 2)
      box(-2, -20, 4, 7, 2, ink)
      dot(0, -20, 3, red)
      box(-17, -15, 34, 19, 5, '#ddecfa', 2)
      box(-12, -11, 24, 11, 3, ink)
      for (let j of [-1, 1]) dot(j * 6, -6, 2.5, mint)
      dot(0, 9, 3, gold)
    } else if (id === 'V') {
      box(-11, -12, 22, 16, 6, '#d3eefa', 3)
      box(-19, -4, 38, 14, 5, red, 2)
      for (let j of [-1, 1]) {
        dot(j * 11, 10, 6, ink)
        dot(j * 11, 10, 2, 'white')
      }
    } else {
      box(-14, 2, 28, 13, 5, red, 2)
      box(-7, 6, 14, 15, 7, gold)
      box(-10, -20, 20, 33, [12, 12, 4, 4], 'white', 2)
      dot(0, -5, 6, blue, 2)
    }
  })
}
function poster() {
  c = document.getElementById('poster').getContext('2d')
  c.save()
  c.scale(2, 2)
  for (let [x, y] of [
    [71, 125],
    [148, 60],
    [355, 29],
    [538, 160],
    [501, 346],
    [36, 265],
    [218, 390],
  ])
    label('✦', x, y, 22, gold)
  dot(315, 209, 183, '#25445f')
  for (let x of [113, 420]) {
    box(x, 79, 45, 140, 5, '#415f78', 5)
    for (let y of [90, 117, 144]) box(x - 4, y, 53, 11, 3, '#7f9aab', 4)
  }
  box(85, 162, 410, 133, 12, '#7995aa', 6)
  for (let x of [109, 201, 293, 385]) {
    box(x, 182, 76, 72, 6, ink)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        box(
          x + 6 + i * 23,
          188 + j * 21,
          17,
          15,
          2,
          (i + j) % 3 ? '#36708a' : '#f8bc51',
        )
  }
  local(
    290,
    110,
    1,
    () => {
      box(-109, -54, 218, 108, 15, gold, 6)
      box(-98, -43, 196, 86, 10, '#203650', 4)
      toy('D', -54, 2, 2)
      toy('R', 46, 2, 1.7)
    },
    -0.06,
  )
  local(
    302,
    300,
    1,
    () => {
      box(-261, -28, 522, 104, 34, '#44627e', 7)
      box(-261, -33, 522, 81, 29, '#b6cdda', 6)
      box(-247, -21, 494, 58, 21, '#2a4057', 4)
      for (let a = -216; a <= 216; a += 36) {
        box(a - 12, -17, 24, 49, 8, '#6a879f', 3)
        dot(a, 61, 5, ink)
      }
      for (let i = 0; i < 4; i++)
        worker(-172 + i * 115, -28, i, 2.55, i % 2 ? 1 : -1)
      box(-242, -45, 58, 52, 4, '#ce8142', 4)
      box(-222, -45, 17, 52, 0, '#ffe193')
      toy('V', -214, -56, 1.4)
      toy('K', 201, -67, 1.75)
    },
    -0.075,
  )
  c.restore()
}
poster()
const incidentNames = {
  jamA: 'A 벨트 막힘',
  jamB: 'B 벨트 막힘',
  oilW: '서쪽 기름',
  oilE: '동쪽 기름',
  power: '정전',
}
const machineNames = {
  GEN: '충전',
  COOL: '냉각',
  FUSE: '차단기',
  BOX_S: '일반',
  BOX_H: '완충',
  TRUCK: '트럭',
  oilW: '청소',
  oilE: '청소',
}
let spots = {},
  background
function prepare() {
  background = document.createElement('canvas')
  background.width = 1152
  background.height = 672
  c = background.getContext('2d')
  for (let y = 0; y < 14; y++)
    for (let x = 0; x < 24; x++) {
      let edge = x * y === 0 || x === 23 || y === 13
      box(x * 48, y * 48, 48, 48, 0, edge ? '#344961' : '#b3c7ce')
      box(
        x * 48 + 1,
        y * 48 + 1,
        46,
        46,
        edge ? 5 : 2,
        edge ? '#506983' : (x + y) % 2 ? '#d2e0e1' : '#d7e4e4',
      )
      if (edge) box(x * 48 + 15, y * 48 + 18, 18, 8, 3, '#314967')
    }
  for (let y of [24, 648]) {
    pipe(32, y - 7, 1088, 14, '#253c50')
    for (let x = 62; x < 1110; x += 96) box(x, y - 11, 10, 22, 2, '#7d98a8', 2)
  }
  for (let y of [216, 456]) {
    for (let x = 300; x <= 750; x += 104) {
      stripes(x, y + 24, 80)
      stripes(x, y - 31, 80)
    }
  }
  for (let x of [14, 1138])
    for (let y = 72; y < 620; y += 56) {
      box(x - 8, y, 16, 36, 4, ink)
      for (let i = 0; i < 4; i++) box(x - 6, y + 4 + i * 8, 12, 4, 1, '#687f93')
    }
  for (let x of [2, 7, 16, 21])
    for (let y of [0, 13])
      box(48 * x - 18, 48 * y + 17, 84, 12, 5, '#fff4c1', 3)
  for (let [y, n, col] of [
    [4, 'A', mint],
    [9, 'B', blue],
  ]) {
    box(231, y * 48 - 9, 594, 66, 10, col, 3)
    box(173, y * 48, 47, 48, 10, ink)
    label(n, 196, y * 48 + 25, 32, col)
    for (let x = 6; x <= 15; x++) {
      box(x * 48 + 1, y * 48 + 1, 46, 46, 5, '#3e556b')
      for (let j = 0; j < 3; j++)
        box(x * 48 + 3 + j * 15, y * 48 + 4, 12, 40, 4, '#718b9e')
    }
  }
  for (let [x, y, s] of [
    [144, 88, '원료 창고'],
    [416, 88, '프레스'],
    [754, 88, '이송  →  포장'],
    [985, 88, '상자 창고'],
    [1040, 552, '출고 구역'],
  ])
    label(s, x, y, 19, '#618092')
  for (let d of map.devices)
    if (d.label) {
      spots[d.id] = [d.x * 48 + 24, d.y * 48 + 24]
      machineNames[d.id] = machineNames[d.id] || d.label
    }
  for (let k of ['oilW', 'oilE'])
    spots[k] = [(map[k][0] + map[k][2] + 1) * 24, 336]
}
function tag(s, x, y, color = 'white', size = 16) {
  let w = Math.max(
    30,
    [...s].reduce((a, b) => a + (b.charCodeAt(0) > 255 ? 1 : 0.64) * size, 12),
  )
  x = Math.max(w / 2, Math.min(1152 - w / 2, x))
  box(x - w / 2, y - 12, w, 24, 6, ink)
  label(s, x, y, size, color)
}
function pipe(x, y, w, h, color = '#94a9b4') {
  box(x, y, w, h, Math.min(w, h) / 2, color, 2.4)
  if (w > h) box(x + 3, y + 2, w - 6, 2, 1, '#fff8')
  else box(x + 2, y + 3, 2, h - 6, 1, '#fff8')
}
function stripes(x, y, w) {
  box(x, y, w, 7, 1, ink)
  for (let a = x + 6; a < x + w - 3; a += 12)
    local(a, y + 3.5, 1, () => box(-3, -4, 6, 8, 0, gold), 0.43)
}
function gear(x, y, r, angle = 0) {
  local(
    x,
    y,
    r / 16,
    () => {
      for (let i = 0; i < 8; i++)
        local(
          0,
          0,
          1,
          () => box(-4, -17, 8, 10, 1, '#cce2e7', 2),
          (i * Math.PI) / 4,
        )
      dot(0, 0, 12, '#b1cad5', 2)
      dot(0, 0, 6, ink)
      dot(-3, -7, 2, 'white')
    },
    angle,
  )
}
function battery(x, y, k, level = 3) {
  local(x, y, k, () => {
    box(-5, -17, 10, 6, 2, '#eef6fb', 2)
    box(-10, -13, 20, 29, 4, '#27405a', 2.5)
    for (let j = 0; j < 3; j++)
      box(-6, 7 - j * 8, 12, 6, 1, j < level ? mint : '#58728b')
  })
}
function crate(x, y, k, padded = false) {
  local(x, y, k, () => {
    box(-17, -11, 34, 27, 3, padded ? '#d8a5ed' : '#dc904a', 2.5)
    box(-18, -16, 36, 9, 2, padded ? '#efcaff' : '#ffcb81', 2)
    box(-4, -16, 8, 18, 0, '#fff3ca')
    if (padded) {
      for (let j of [-11, 11]) box(j - 2, -4, 4, 16, 1, '#995db6')
    } else box(5, 6, 8, 5, 1, '#fff0bd')
  })
}
function part(id, x, y, k = 1) {
  local(x, y, k, () => {
    if (id === 'P')
      for (let j = 0; j < 3; j++) {
        box(-16 + j * 2, 4 - j * 8, 29, 10, 2, '#d7894b', 2)
        box(-13 + j * 2, 6 - j * 8, 22, 3, 1, '#ffc684')
      }
    else if (id === 'G') gear(0, 0, 15)
    else if (id === 'C' || id === 'PACK') {
      battery(0, 0, 1)
      if (id === 'PACK') label('ϟ', 0, 0, 25, gold)
    } else crate(0, 0, 1, id === 'H')
  })
}
function fan(x, y, k, angle) {
  local(x, y, k, () => {
    dot(0, 0, 21, '#d3f5ff', 3)
    dot(0, 0, 17, '#163a56', 1.5)
    for (let i = 0; i < 6; i++)
      local(
        0,
        0,
        1,
        () => box(-3, -15, 7, 14, [5, 2, 5, 1], '#51e6ff', 1),
        angle + (i * Math.PI) / 3,
      )
    dot(0, 0, 5, '#ebfbff', 2)
  })
}
function machine(id, x, y, g, active) {
  let l = g.lines[Number(id.endsWith('_B'))],
    col = id.endsWith('_A') ? mint : blue,
    t =
      (g.t +
        (state.paused || low
          ? 0
          : Math.min(2, (performance.now() - since) / 50))) /
      20
  let work = g.ps.find((p) => p.job?.id === id),
    ratio = work ? 1 - work.job.left / work.job.total : 0
  local(x, y, 1, () => {
    box(-22, -12, 48, 39, 8, '#182d4560')
    if (id === 'COOL') {
      box(-25, -24, 50, 46, 7, '#367c9f', 3)
      for (let q of [-1, 1]) {
        pipe(q * 23 - 4, -21, 8, 39, '#73d8ec')
        for (let j of [-14, 8]) box(q * 23 - 5, j, 10, 6, 1, '#346084', 1.5)
      }
      box(-19, -29, 38, 12, 4, '#8fdef3', 2.5)
      for (let j = 0; j < 4; j++)
        box(-15 + j * 8, -25, 6, 4, 1, work ? 'white' : '#24709e')
      fan(0, -1, 0.91, g.events.power ? 0 : t * (work ? 14 : 2))
      box(-19, 15, 38, 8, 2, ink)
      box(
        -16,
        17,
        g.cool ? 32 * (1 - g.cool / 120) : 32,
        4,
        1,
        g.cool ? gold : '#68f2ff',
      )
      if (work && !low)
        for (let i = 0; i < 5; i++)
          dot(-14 + i * 7, -23 - ((t * 38 + 7 * i) % 24), 3, '#efffffcc')
    } else if (id === 'GEN') {
      box(-21, -24, 42, 45, 6, '#cd8c31', 3)
      box(-19, -28, 38, 11, 4, gold, 2)
      for (let j = 0; j < 3; j++) box(-14 + j * 10, -25, 7, 5, 1, ink)
      box(-15, -17, 30, 34, 4, '#536783', 2)
      battery(0, -1, 0.9, work ? Math.ceil(ratio * 3) : 3)
      label('ϟ', 13, -3, 25, gold)
      for (let i = 0; i < 3; i++)
        dot(-11 + i * 11, 19, 3, ratio > i / 3 ? mint : ink)
    } else if (id === 'FUSE') {
      box(-22, -24, 44, 46, 5, '#586f85', 3)
      box(-19, -22, 38, 39, 4, '#b4c7cc', 2)
      box(-12, -17, 24, 26, 3, ink)
      box(-6, -13, 12, 19, 2, '#607991')
      box(-15, active ? 1 : -15, 30, 10, 3, active ? red : mint, 2)
      stripes(-18, 13, 36)
    } else if (id === 'TRUCK') {
      for (let j = 0; j < 4; j++) box(-20, 26 + j * 5, 40, 2, 1, '#7a9099')
      box(-31, -21, 37, 38, 4, '#f2f7f6', 3)
      box(-28, -17, 31, 7, 1, gold)
      box(5, -12, 23, 29, 4, '#ed744c', 3)
      box(9, -9, 15, 12, 2, '#a1eaff', 2)
      box(-32, 10, 63, 8, 3, '#526579', 2)
      for (let j of [-18, 17]) {
        dot(j, 17, 8, ink)
        dot(j, 17, 4, '#bccad0')
      }
      label('★', -13, 1, 18, '#e18825')
    } else if (['P', 'G', 'C', 'BOX_S', 'BOX_H'].includes(id)) {
      box(-21, -22, 42, 44, 4, '#5a7187', 3)
      box(-17, -19, 34, 34, 3, '#283f52')
      part(id.at(-1), 0, -3, 0.93)
      box(-22, 11, 44, 10, 2, '#de943b', 2)
      box(-19, 12, 38, 3, 1, gold)
      for (let i of [-16, 16]) dot(i, 17, 1.7, ink)
    } else if (id.startsWith('PRESS')) {
      let z =
        l.stage === 2 ? Math.sin((l.progress * Math.PI) / 20) ** 2 * 16 : 0
      box(-22, -20, 91, 44, 5, '#334c62', 3)
      for (let a of [-17, 54]) {
        pipe(a, -27, 12, 45)
        box(a - 2, 8, 16, 12, 2, col, 2)
      }
      box(-7, 8, 61, 12, 2, '#9aabb7', 2)
      stripes(-5, 11, 57)
      box(11, -24, 25, z + 15, 3, '#97b3c1', 2)
      box(0, -15 + z, 46, 10, 2, col, 2.5)
      box(-22, -33, 91, 18, 4, col, 3)
      stripes(8, -28, 38)
      box(-18, -31, 21, 15, 3, ink)
      label(String(l.m), -8, -23, 14, 'white')
      dot(
        59,
        -24,
        5,
        l.stage === 2
          ? gold
          : l.stage === 1 && !l.need.length && l.power
            ? mint
            : '#516982',
        2,
      )
      if (l.stage === 2) toy(l.toy, 23, 3, 0.55)
    } else if (id.startsWith('POWER')) {
      box(-21, -22, 42, 43, 6, '#4a667e', 3)
      box(-17, -18, 34, 30, 6, l.stage === 1 && l.power ? mint : '#243a50', 2)
      for (let a of [-6, 6]) box(a - 2, -15, 4, 9, 2, 'white')
      box(-11, -8, 22, 13, 4, gold, 2)
      pipe(-3, 3, 7, 15, gold)
      dot(13, 15, 4, l.stage === 1 && l.power ? mint : red, 1.5)
    } else if (id.startsWith('IN')) {
      box(-18, -7, 36, 28, 4, col, 3)
      box(-12, 0, 24, 16, 3, ink)
      box(-23, -21, 46, 21, [3, 3, 12, 12], col, 3)
      box(-18, -17, 36, 10, 4, '#263d50')
      label('▼', 0, 7, 14, gold)
    } else if (id.startsWith('PACK')) {
      box(-22, -20, 45, 42, 4, '#5f7684', 3)
      box(-22, 7, 45, 13, 2, col, 2)
      if (l.stage && l.box) crate(0, -3, 0.91, l.toy === 'K' || l.toy === 'R')
      else {
        box(-15, -14, 30, 20, 3, '#cb9250', 2)
        box(-20, -14, 16, 8, 2, '#ffcc8a', 2)
        box(4, -14, 16, 8, 2, '#ffcc8a', 2)
      }
      if (work) box(-17, 10, 34 * ratio, 6, 2, gold)
    } else if (active) {
      dot(0, 0, 20, red, 3)
      label('!', 0, 0, 27)
    }
  })
}

function draw(g, me, frac) {
  c = document.getElementById('factory').getContext('2d')
  c.drawImage(background, 0, 0)
  let mine = g.ps[me],
    keys = {
      jamA: 'FIX_A',
      jamB: 'FIX_B',
      power: 'FUSE',
      oilW: 'oilW',
      oilE: 'oilE',
    }
  for (let k of ['oilW', 'oilE'])
    if (g.events[k]) {
      let [x, y] = spots[k]
      box(
        map[k][0] * 48,
        240,
        (map[k][2] - map[k][0] + 1) * 48,
        192,
        18,
        '#52467ec9',
      )
      label('기름', x, y + 60, 19, 'white')
    }
  for (let [i, l] of g.lines.entries()) {
    let y = i ? 456 : 216
    for (let j = 0; j < 16; j++) {
      let x =
        554 +
        j * 14 +
        (!g.events.power && !g.events['jam' + l.id] && l.stage === 3
          ? g.t % 14
          : 0)
      if (x < 764) box(x, y - 15, 4, 30, 2, '#c3d7de88')
    }
  }
  for (let [id, [x, y]] of Object.entries(spots)) {
    if (id.startsWith('oil')) continue
    let l = g.lines[Number(id.endsWith('_B'))],
      col = id.endsWith('_A') ? mint : id.endsWith('_B') ? blue : gold
    let active = Object.keys(g.events).some((k) => keys[k] === id)
    if (id.startsWith('FIX') && !active) continue
    machine(id, x, y, g, active)
    if (id.startsWith('PRESS')) {
      tag('금형 ' + l.m, x + 23, y + 40, col, 15)
    } else if (
      id.startsWith('POWER') ||
      id.startsWith('IN') ||
      id.startsWith('PACK')
    )
      tag(machineNames[id], x, y + 40, col, 15)
    else if (id.startsWith('BOX')) tag(machineNames[id], x + 50, y, gold, 15)
    else if (id.startsWith('FIX')) tag('수리', x, y + 40, red)
    else if (id === 'COOL')
      tag(
        g.cool ? '냉각 ' + Math.ceil(g.cool / 20) + '초' : '냉각',
        x,
        y + 41,
        '#84ebff',
      )
    else if (id === 'GEN' || id === 'TRUCK')
      tag(machineNames[id], x, y - 44, gold)
    else if (id === 'FUSE') tag('차단기', x + 58, y)
    else tag(machineNames[id], x, y - 40, gold)
  }
  for (let [i, l] of g.lines.entries())
    if (l.stage) {
      let y = i ? 456 : 216
      if (l.stage === 3)
        toy(
          l.toy,
          504 + (283 * l.progress) / (state.up.includes(4) ? 24 : 40),
          y,
        )
      if (l.stage === 4 || l.stage === 5) toy(l.toy, 792, y - 39)
      if (l.stage === 2) {
        box(370, y - 55, 117, 13, 5, ink)
        box(373, y - 52, (111 * l.progress) / 80, 7, 3, gold)
      }
      if (l.stage === 1) {
        tag(
          l.need.map((k) => goods[k]).join(' ') || '투입 완료',
          264,
          y - 40,
          l.need.length ? 'white' : mint,
        )
        tag(
          l.power ? '연결 완료' : '팩 필요',
          504,
          y - 40,
          l.power ? mint : gold,
        )
      }
      if (l.stage < 4)
        tag(
          (['D', 'V'].includes(l.toy) ? '일반' : '완충') +
            (l.box ? ' ✓' : ' 필요'),
          792,
          y - 40,
          l.box ? mint : gold,
        )
    }
  let selected = hoverId || mine?.auto || mine?.target
  if (selected) {
    let [x, y] = spots[selected]
    box(x - 27, y - 27, 54, 54, 9, 'transparent', 5, '#fff')
    box(x - 30, y - 30, 60, 60, 10, 'transparent', 2, ink)
  }
  const dest = mine && task(g, mine).id
  if (dest && spots[dest] && !mine.job) {
    const [x, y] = spots[dest],
      z = low ? 0 : Math.sin(g.t * 0.23) * 3
    for (let j = 0; j < 4; j++)
      local(
        x,
        y,
        1,
        () => {
          box(-33 - z, -33 - z, 17, 6, 3, gold, 1.5)
          box(-33 - z, -33 - z, 6, 17, 3, gold, 1.5)
        },
        (j * Math.PI) / 2,
      )
  }
  for (let [i, p] of g.ps.entries()) {
    let before = previous?.ps[i],
      x = p.x,
      y = p.y,
      moving = false
    if (before && Math.hypot(x - before.x, y - before.y) < 1.5) {
      moving = x !== before.x || y !== before.y
      x = before.x + (x - before.x) * frac
      y = before.y + (y - before.y) * frac
    }
    x *= 48
    y *= 48
    if (i === me) {
      dot(x, y + 2, 25, '#fff8', 4)
      dot(x, y + 2, 21, 'transparent', 4, '#fff')
    }
    worker(
      x,
      y,
      p.role,
      1,
      moving ? Math.sin(performance.now() / 75) * 3 : 0,
      !!p.job,
    )
    if (p.h.length)
      for (let [j, h] of p.h.entries()) part(h, x + 20 + j * 11, y - 10, 0.55)
    tag(
      (me === i ? '나 · ' : p.bot ? '봇 ' : '') +
        roles[p.role] +
        (p.h.length ? ' ' + p.h.map((k) => goods[k]).join('·') : ''),
      x,
      (p.y > 4.9 && p.y < 6.9) || (p.y > 9.9 && p.y < 11.9) ? y + 36 : y - 48,
      colors[p.role],
      15,
    )
    if (p.job || p.ret) {
      box(x - 26, y + 23, 52, 9, 3, ink)
      box(
        x - 24,
        y + 25,
        48 * (p.job ? 1 - p.job.left / p.job.total : p.ret / 14),
        5,
        2,
        gold,
      )
    }
  }
  const recent = g.log[0]
  if (recent && recent[1].includes('출고') && g.t - recent[0] < 38) {
    let rise = low ? 0 : (g.t - recent[0]) * 0.95
    tag('★ ' + recent[1], 1015, 205 - rise, mint, 19)
    if (!low)
      for (let i = 0; i < 10; i++)
        dot(980 + i * 14, 224 + (i % 3) * 9 - rise, 3, colors[i % 4])
  }
  for (let q of g.pings) {
    let [x, y] = spots[q.id]
    tag('도움!', x, y + 38, gold, 18)
  }
  for (let [k, end] of Object.entries({ ...warnings(g), ...g.events })) {
    let [x, y] = spots[keys[k]]
    tag(
      (g.events[k] ? '⚠ ' : '예고 ') +
        incidentNames[k] +
        ' ' +
        Math.ceil((end - g.t) / 20) +
        '초',
      x,
      y - 68,
      red,
      17,
    )
  }
}
let hoverId = ''
function hitMachine(e) {
  const r = e.target.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 1152) / r.width,
    y = ((e.clientY - r.top) * 672) / r.height
  let id = Object.keys(spots).find(
    (k) =>
      !k.startsWith('oil') &&
      x >= spots[k][0] - 24 &&
      x < spots[k][0] + (k.startsWith('PRESS') ? 70 : 24) &&
      Math.abs(y - spots[k][1]) <= 24,
  )
  if (id?.startsWith('FIX') && !state.g.events['jam' + id.at(-1)]) id = ''
  return (
    id ||
    ['oilW', 'oilE'].find(
      (k) =>
        state.g.events[k] &&
        x >= map[k][0] * 48 &&
        x < (map[k][2] + 1) * 48 &&
        y >= 240 &&
        y < 432,
    ) ||
    ''
  )
}
const descriptions = {
  COOL: '열 −40 · 재사용 6초',
  GEN: '설비용 팩 충전',
  FUSE: '정전 때 전력 복구',
  IN: '필요한 원료 투입',
  POWER: '충전팩 한 개 연결',
  PRESS: '1~4 금형 · Space 가동',
  PACK: '상자 배치 · 제품 포장',
  TRUCK: '완제품을 들고 출고',
  FIX: '막힌 벨트 복구',
  BOX: '빈 상자 가져가기',
  P: '모든 완구에 사용',
  G: '오리 · 자동차 · 로켓',
  C: '로봇 · 로켓',
}
function inspect(g, p) {
  let panel = document.getElementById('detail')
  if (!panel) return
  let id = hoverId || task(g, p).id || p?.target || 'COOL'
  if (id.startsWith('oil')) id = 'COOL'
  c = panel.getContext('2d')
  c.clearRect(0, 0, 320, 236)
  box(0, 0, 320, 236, 18, '#102034')
  for (let i = 0; i < 320; i += 20)
    for (let j = 0; j < 150; j += 20) dot(i, j, 1.5, '#2d485f')
  local(id.startsWith('PRESS') ? 108 : 160, 79, 2.35, () =>
    machine(id, 0, 0, g, id === 'FUSE' ? g.events.power : true),
  )
  label(
    machineNames[id] + (id === 'COOL' ? ' 장치' : id === 'GEN' ? '기' : ''),
    160,
    172,
    31,
    '#ffce50',
  )
  label(
    descriptions[id] || descriptions[id.split('_')[0]] || '',
    160,
    211,
    24,
    '#e2eef9',
    600,
  )
}

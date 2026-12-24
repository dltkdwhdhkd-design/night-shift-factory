const ink = '#181d41',
  gold = '#ffcd36',
  mint = '#37e7b1',
  blue = '#87baff',
  red = '#ff7256',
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
  toys = {
    D: '오리',
    R: '로봇',
    K: '로켓',
    V: '자동차',
    F: '비행기',
    T: '기관차',
    S: '우주선',
  }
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
  c.font = weight + ' ' + size + 'px Jua, "Noto Sans CJK KR",sans-serif'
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
// Shared character drawing for the floor, role selection, seats and team HUD.
// Paths are fixed drawing commands, reused across frames.
const paths = new Map()
function shape(path, fill, stroke = 0, edge = ink) {
  let p = paths.get(path)
  if (!p) {
    p = new Path2D(path)
    paths.set(path, p)
  }
  c.lineJoin = 'round'
  c.lineCap = 'round'
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = edge
    c.stroke(p)
  }
}
function oval(x, y, w, h, col, stroke = 0, edge = ink) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fillStyle = col
  c.fill()
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = edge
    c.stroke()
  }
}
function star(x, y, k, col = gold, edge = 0) {
  local(x, y, k, () =>
    shape('M0 -10L3 -3L10 -3L5 2L6 9L0 5L-6 9L-5 2L-10 -3L-3 -3Z', col, edge),
  )
}
function sparkle(x, y, k, col = '#fff7a6') {
  local(x, y, k, () =>
    shape('M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10', col),
  )
}
function grad(y, h, ...stops) {
  const f = c.createLinearGradient(0, y, 0, y + h)
  stops.forEach((s, i) => f.addColorStop(i / (stops.length - 1), s))
  return f
}
const hardhatShade = ['#ed831c', '#0997a6', '#794ad6', '#ce3447']
const hardhatLight = ['#ffed7e', '#b9ffde', '#ead3ff', '#ffbd8b']
function worker(x, y, i, k = 1, step = 0, task = false, t = 0, face = 1, pose) {
  local(x, y, k, () => {
    const col = colors[i],
      shade = hardhatShade[i],
      light = hardhatLight[i],
      dark = i === 1
    const fur = ['#fff7e2', '#30304b', '#ffedff', '#ffbc6c'][i]
    const blink = pose?.blink ?? (t > 0 && (t + i * 0.67) % 3.5 < 0.115)
    const bounce = t
      ? Math.sin(t * 3.6 + i * 2) * 0.85 - Math.abs(step) * 0.7
      : -Math.abs(step) * 0.7
    oval(0, 19, 23, 6, '#17214942')
    c.scale(face, 1)
    if (i !== 2) {
      const tail = 'M-12 10 Q-25 12 -23 1'
      shape(tail, null, 11)
      shape(tail, null, 6, fur)
    }
    for (let j of [-1, 1]) {
      box(j * 8 - 6.5, 10 + j * step, 13, 10, 4, '#503956', 2.6)
      box(j * 8 - 5, 16 + j * step, 10, 2, 1, shade)
    }
    c.translate(0, bounce)
    box(-15, -7, 30, 22, 8, col, 2.7)
    box(-11, -6, 22, 21, 4, '#3166b5', 2)
    box(-9, 6, 18, 7, 2, '#498be0')
    for (let j of [-1, 1]) {
      dot(j * 7, 7, 1.55, '#ffde65')
      const paw = task
        ? -2 + (pose?.paw ?? Math.sin(t * 19) * 2) * j
        : 7 - j * step
      dot(j * 15, paw, 6, fur, 2.3)
      dot(j * 15 - 1, paw - 2, 2, '#fff9')
    }
    // The entire helmet and head move together. Paws animate separately.
    c.rotate(step * 0.022)
    box(-20, -26, 40, 31, 14, fur, 2.8)
    if (i === 3 || dark) {
      shape(
        'M-15 -3Q-13 -7 -8 -6Q-2 -6 0 -15Q3 -7 8 -6Q16 -6 15 -2Q14 4 0 4Q-15 4 -15 -3',
        '#fff4df',
      )
    }
    for (let j of [-1, 1]) {
      c.save()
      c.scale(j, 1)
      if (i === 2) {
        local(
          10,
          -35,
          1,
          () => {
            oval(0, 0, 5.8, 14, '#fff2fb', 2.6)
            oval(0, -1, 2.9, 9, '#ff94b1')
          },
          0.23,
        )
      } else if (i === 3) {
        local(
          20,
          -10,
          1,
          () => {
            oval(0, 0, 6.3, 12, '#93442b', 2.4)
            oval(-2, -3, 1.65, 5, '#d7763b')
          },
          -0.22,
        )
      } else {
        shape('M9 -29 L19 -39 Q22 -43 22 -20Z', fur, 2.5)
        shape('M14 -28 L19 -35 L20 -23Z', '#ff9c9a')
        shape('M17 -6l6 -1 M17 -3l5 1', null, 1.5, dark ? '#858099' : ink)
      }
      oval(12.6, -3.5, 3.5, 1.85, '#fd8087')
      let eye = dark ? '#ffeb9d' : ink
      if (blink) box(5, -8, 6, 2, 1, eye)
      else {
        oval(8, -8, 2.8, 4, eye)
        dot(8 - j * 0.75, -9.4, 1.15, 'white')
      }
      c.restore()
    }
    if (i === 3) oval(0, -4, 3.1, 2.25, ink)
    if (i === 0 || task) {
      shape('M-4 -4 Q0 -2 4 -4 Q4 2 0 2Q-4 2 -4 -4', ink, 1.6)
      oval(0, 0, 2.3, 1.25, '#ff7375')
    } else shape('M-4 -2Q-2 1 0 -2Q2 1 4 -2', null, 1.6)
    box(-20, -35, 40, 20, [16, 16, 2, 2], grad(-35, 20, light, col, shade), 2.8)
    box(-5, -37, 10, 16, 4, col, 1.9)
    box(-14, -29, 6, 3, 1.5, '#fff9')
    box(-23, -21, 46, 7, 3.5, shade, 2.4)
    box(-21, -20, 42, 3, 1.5, col)
    dot(0, -24, 7.8, light, 1.7)
    star(0, -24, 0.63, ink)
  })
}
function portraits() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 168
  const old = c
  c = canvas.getContext('2d')
  for (let i = 0; i < 4; i++) {
    c.clearRect(0, 0, 168, 168)
    worker(84, 121, i, i === 2 ? 2.39 : 2.65, 0, true)
    document.documentElement.style.setProperty(
      '--crew' + i,
      'url(' + canvas.toDataURL() + ')',
    )
  }
  c = old
}
portraits()
function toy(id, x, y, k = 1) {
  local(x, y, k, () => {
    if (id === 'D') {
      shape(
        'M-3 -4Q-10 1 -18 -5Q-22 13 -6 15L6 15Q16 14 16 5Q17 2 11 -3',
        grad(-4, 19, '#fff68c', '#ffcf25', '#f29520'),
        2.4,
      )
      dot(5, -8, 11, '#ffda2b', 2.3)
      oval(4, -2, 9, 6, '#ffda2b')
      box(11, -7, 11, 6, 3, '#ff8626', 1.9)
      dot(7, -10, 2.4, ink)
      dot(6.5, -10.8, 0.8, '#fff')
      oval(2, -6, 2.7, 1.45, '#ff9583')
      oval(1, -14, 3.2, 1.6, '#fff9af')
      shape('M-12 2Q-5 4 -3 1Q4 2 1 8Q-8 14 -12 2', '#ffed61', 1.5, '#d98b1c')
    } else if (id === 'R') {
      for (let j of [-1, 1]) {
        box(j * 6 - 4, 9, 8, 9, 3, '#678be6', 2.3)
        box(j * 14 - 4, 2, 8, 12, 3, red, 2.1)
        box(j * 17 - 3, -11, 6, 11, 3, gold, 2.2)
      }
      box(-11, -2, 22, 16, 4, blue, 2.5)
      box(-1.5, -19, 3, 7, 1, ink)
      dot(0, -20, 3.1, red, 1.7)
      box(-16, -15, 32, 19, 6, '#f9fafc', 2.3)
      box(-12, -11, 24, 11, 4, ink)
      for (let j of [-1, 1]) box(j * 6 - 2, -9, 4, 7, 2, '#68ffef')
      star(0, 9, 0.5, gold, 2)
    } else if (id === 'V') {
      box(-12, -13, 24, 18, 8, '#86edff', 2.7)
      box(-2, -13, 3, 12, 1, ink)
      box(-20, -4, 40, 15, 6, '#ff614f', 2.6)
      box(-17, -3, 33, 3, 1, '#ffb268')
      box(14, 1, 5, 4, 2, '#fff29f')
      for (let j of [-1, 1]) {
        dot(j * 11, 10, 6.5, ink)
        dot(j * 11, 10, 3, '#d7f2ff')
      }
      star(0, 4, 0.43)
    } else if (id === 'F') {
      // Biplane, paired wings, tail and striped propeller.
      local(
        0,
        0,
        1,
        () => {
          shape('M-14 0L-20 -10H-13L-6 -2L-5 3H-17Z', '#fa5e60', 2)
          shape('M-6 2L-11 -16Q-5 -20 1 -16L10 1Z', '#f6a738', 2.3)
          box(-15, -5, 32, 12, 6, grad(-5, 12, '#fff788', '#ff972e'), 2.4)
          shape('M-5 -4Q-5 -14 4 -11L9 -4Z', '#aaf7ff', 2)
          shape('M-5 2H9L-2 17Q-6 20 -12 15Z', '#fff28a', 2.3)
          shape('M-9 11L0 14L-3 17L-11 15Z', red)
          oval(17, 0, 2.6, 12, '#e2ecff', 1.8)
          dot(17, 0, 3.8, red, 1.8)
          star(-9, 0, 0.36, red)
        },
        -0.24,
      )
    } else if (id === 'T') {
      box(-20, 4, 40, 9, 3, '#fb6551', 2.1)
      box(-17, -14, 16, 21, 3, '#5ed8c3', 2.2)
      box(-20, -17, 22, 6, 2, '#ffb749', 2.2)
      box(-13, -10, 8, 9, 2, '#244269', 1.8)
      box(7, -15, 8, 12, 2, ink)
      box(4, -16, 14, 5, 2, '#fe725b', 2)
      box(-2, -6, 20, 13, 5, '#1dbbad', 2.4)
      box(12, -6, 5, 13, 2, gold, 1.6)
      dot(18, 0, 3.5, '#fff9b0', 1.7)
      for (const j of [-12, 1, 13]) {
        dot(j, 11, 6, ink)
        dot(j, 11, 3.3, gold)
      }
      shape('M-12 11L2 11', null, 2, '#fff2ce')
    } else if (id === 'S') {
      for (const x of [-9, 9])
        shape('M' + (x - 4) + ' 7l4 12l4 -12Z', '#66f6ff', 1.6)
      oval(0, 6, 16, 8, '#8f64e7', 2)
      dot(0, -4, 13, '#63eff5', 2.4)
      oval(-4, -10, 5, 2.5, '#e2ffff')
      oval(0, -2, 8, 6, '#53d284', 1.8)
      for (const x of [-3, 3]) dot(x, -3, 1.6, ink)
      oval(0, 4, 21, 6.6, grad(-3, 13, '#fcb5ff', '#9560ff'), 2.5)
      for (const x of [-14, -5, 5, 14]) dot(x, 4, 2.5, gold, 1)
    } else {
      local(
        0,
        0,
        1,
        () => {
          box(-14, 1, 28, 13, [9, 9, 1, 1], red, 2.4)
          shape('M-6 10 L0 23 L6 10', '#ffac20', 2)
          shape('M-8 12Q-14 -7 0 -22Q14 -7 8 12Z', '#fafdff', 2.3)
          shape('M-7 -11Q-5 -17 0 -22Q5 -17 7 -11Z', red, 1.9)
          dot(0, -2, 5.7, '#4ccae8', 2)
          dot(-1, -4, 1.5, 'white')
          box(-8, 8, 16, 4, 1, red, 1.6)
        },
        0.45,
      )
    }
  })
}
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
// Paint the hall once. The moving parts and players are separate from this layer.
function prepare() {
  factoryKey = null
  background = document.createElement('canvas')
  background.width = 1152
  background.height = 672
  c = background.getContext('2d')
  box(0, 0, 1152, 672, 22, ink)
  box(5, 5, 1142, 662, 17, grad(0, 672, '#405da2', '#203862', '#36477e'), 3)
  box(39, 34, 1074, 604, 10, '#387099', 5)
  for (let y = 1; y < 13; y++)
    for (let x = 1; x < 23; x++) {
      let a = x * 48,
        b = y * 48
      const store = x < 3,
        dock = x >= 19
      const tone = store
        ? ['#f1bd78', '#ffce85']
        : dock
          ? ['#8bc5d9', '#a6d7e6']
          : ['#8cbfdd', '#9bcfea']
      box(a, b, 48, 48, 0, store ? '#bf955f' : '#659ebf')
      box(a + 1, b + 1, 46, 46, 2, tone[(x + y) % 2], 0)
      box(a + 3, b + 1, 42, 2, 1, '#edfbff5e')
      if ((x + 3 * y) % 4 === 0) {
        for (let j of [6, 42])
          for (let m of [6, 42]) dot(a + j, b + m, 1.45, '#31508244')
      }
      if ((x + 3 * y) % 7 === 0) {
        local(
          a + 27,
          b + 26,
          1,
          () => {
            for (let j = 0; j < 3; j++)
              box(-13, 4 * j, 22 - j * 6, 1.8, 1, '#35538a24')
          },
          -0.47,
        )
      }
    }
  box(
    48,
    48,
    1056,
    576,
    0,
    grad(
      48,
      576,
      '#20387280',
      '#4670ac15',
      '#d2fbff15',
      '#77d9ef20',
      '#27417255',
    ),
  )
  box(48, 48, 1056, 22, 0, grad(48, 22, '#101e494a', '#23438600'))
  // Pickup aisles, loading bay and painted walking lanes.
  for (let x of [144, 909]) {
    box(x - 3, 52, 7, 568, 2, '#e9fcff88')
    for (let j = 0; j < 15; j++) box(x - 2, 56 + j * 38, 5, 21, 2, '#407bacce')
  }
  for (let y of [165, 406]) {
    for (let x = 310; x < 738; x += 36) box(x, y + 109, 22, 4, 2, '#eefcff93')
  }
  for (let y of [194, 448]) {
    box(940, y, 143, 46, 8, '#27558b2b')
    for (let j = 0; j < 3; j++)
      local(969 + 39 * j, y + 23, 1, () => {
        shape('M-10 -14 L2 -14 L13 0 L2 14 H-10 L1 0Z', '#edfaffaa')
      })
  }
  box(1020, 261, 84, 131, 5, '#344d7e8a')
  for (let j = 0; j < 11; j++) box(1020, 264 + j * 12, 84, 6, 0, '#5989a8')
  for (let y of [252, 390]) stripes(1018, y, 86)
  for (let x of [170, 860]) {
    for (let y of [105, 554]) {
      box(x, y, 75, 19, 6, '#426e984d')
      for (let i = 0; i < 9; i++)
        box(x + 5 + i * 8, y + 4, 4, 11, 2, '#44668f66')
    }
  }
  // Overhead skylights, steam pipes, steel framing and corner bolts.
  for (let x = 52; x < 1100; x += 96) {
    box(x, 5, 88, 39, 6, '#4f73b0', 2)
    box(x + 4, 8, 80, 34, 4, '#223c6b', 2)
    for (let j = 0; j < 4; j++)
      box(
        x + 8 + j * 19,
        10,
        15,
        29,
        2,
        grad(10, 29, '#ffe487', '#ff923c', '#ea6353'),
      )
    box(x + 5, 23, 78, 3, 0, '#714359')
    pipe(x - 8, 7, 9, 36, '#6d8bba')
  }
  for (let x of [95, 384, 765, 1056]) {
    local(x, 42, 1, () => {
      shape('M-26 2H26L69 98H-69Z', grad(2, 96, '#fff7aa59', '#ffffcb00'))
      box(-35, -13, 70, 19, 6, '#2b447f', 3)
      box(-30, -9, 60, 11, 4, '#ffcf3d', 2)
      box(-26, -8, 52, 7, 3, '#fffbc0')
    })
  }
  for (let x of [23, 1129]) {
    pipe(x - 12, 34, 23, 606, '#5f8dc2')
    pipe(x - 4, 34, 11, 606, '#5675aa')
    for (let y of [62, 201, 327, 465, 602]) {
      box(x - 17, y - 9, 34, 18, 4, '#769cce', 3)
      box(x - 14, y - 6, 28, 5, 2, '#abd7f8')
      for (let j of [-9, 9]) dot(x + j, y + 1, 2.6, ink)
    }
    for (let y of [112, 247, 390, 518]) {
      box(x - 14, y, 28, 48, 6, '#263964', 2.5)
      for (let j = 0; j < 5; j++)
        box(x - 10, y + 6 + j * 8, 20, 5, 2, '#122344')
      for (let j = 0; j < 5; j++)
        box(x - 10, y + 5 + j * 8, 20, 2, 1, '#5678a9')
    }
  }
  for (let x of [23, 1129])
    for (let y of [24, 648]) {
      box(x - 18, y - 18, 36, 36, 7, '#4f6798', 3)
      dot(x, y, 9, '#99c1ef', 2)
      box(x - 5, y - 2, 10, 4, 1, ink)
    }
  for (let y of [625, 647]) {
    pipe(43, y, 1067, 15, y === 625 ? '#e9813f' : '#5972ab')
    for (let x = 60; x < 1110; x += 96) box(x, y - 3, 11, 22, 3, '#accbf0', 2)
  }
  for (let x of [92, 286, 862, 1053]) {
    box(x - 29, 627, 58, 35, 6, '#243c70', 3)
    for (let j = 0; j < 4; j++)
      box(x - 22 + j * 12, 633, 8, 22, 3, j === 3 ? '#557197' : '#52f7df', 1.5)
  }
  for (let [y, n, col, shade] of [
    [216, 'A', mint, '#078583'],
    [456, 'B', blue, '#3956c2'],
  ]) {
    // Base, rounded roller housing, side rails and metal drive wheels.
    box(227, y - 23, 604, 72, 15, '#1f427581')
    box(229, y - 31, 598, 74, 13, shade, 4)
    box(229, y - 34, 598, 65, 13, col, 4)
    box(240, y - 32, 572, 5, 2, '#ffffffad')
    box(241, y - 23, 568, 45, 8, '#162544', 2)
    for (let x = 285; x < 772; x += 16) {
      box(
        x,
        y - 20,
        14,
        40,
        4,
        grad(y - 20, 40, '#476998', '#9ab8d5', '#6182ae', '#3b507c'),
        1.5,
      )
      box(x + 2, y - 14, 2, 26, 1, '#c8eeff87')
    }
    for (let x of [301, 370, 555, 752]) {
      dot(x, y + 35, 5, '#b0c4ed', 2)
      dot(x, y + 35, 2, ink)
    }
    stripes(577, y - 32, 155)
    stripes(577, y + 24, 155)
    box(167, y - 23, 51, 56, 12, shade, 3.5)
    box(167, y - 29, 51, 53, 12, col, 3.5)
    box(171, y - 26, 43, 7, 4, '#fff8')
    label(n, 192, y, 40)
  }
  for (let [x, y, s] of [
    [98, 86, '원료 창고'],
    [412, 99, '프레스'],
    [782, 99, '포장 구역'],
    [1002, 99, '상자 창고'],
    [1010, 551, '출고 구역'],
  ]) {
    label(s, x, y + 1, 20, '#ffffff8c')
    label(s, x, y, 20, '#31598a')
  }
  // Safety pictograms are painted flat on the floor, behind the players.
  for (let [x, y, i] of [
    [342, 585, 'D'],
    [410, 585, 'R'],
    [742, 585, 'V'],
    [810, 585, 'K'],
  ]) {
    c.save()
    c.globalAlpha = 0.38
    toy(i, x, y, 1)
    c.restore()
  }
  box(464, 562, 224, 43, 11, '#4676a3aa')
  label('★  별빛 완구 공장  ★', 576, 585, 24, '#d1f5ff')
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
  box(x - w / 2, y - 10, w, 24, 7, '#18245152')
  box(x - w / 2, y - 12, w, 24, 7, '#14244a', 1.2, '#385587')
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
      if (id === 'PACK') bolt(0, 0, 0.8)
    } else crate(0, 0, 1, id === 'H')
  })
}
function bolt(x, y, k) {
  local(x, y, k, () => shape('M-1 -16H10L3 -4H11L-7 17L-3 3H-11Z', gold, 2.2))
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
        () => shape('M-2 0Q-10 -14 0 -16Q8 -15 2 -9L2 0Z', '#59e5ff', 1),
        angle + (i * Math.PI) / 3,
      )
    dot(0, 0, 5, '#ebfbff', 2)
  })
}
// The production tracks are above the painted floor. Workers can pass
// underneath. Stops and elapsed travel both use this same distance map.
const moduleColors = { C: '#45f6c2', W: '#ffd555', M: '#ff8561', F: '#9bceff' }
function moduleIcon(id, x, y, scale = 1) {
  local(x, y, scale, () => {
    if (id === 'W') {
      dot(0, 0, 16, '#334067', 2.5)
      dot(0, 0, 11, '#a9bada', 2)
      for (let i = 0; i < 6; i++)
        local(0, 0, 1, () => box(-1.7, -10, 3.4, 9, 1, ink), (i * Math.PI) / 3)
      dot(0, 0, 5, gold, 2)
    } else if (id === 'C') {
      for (let i = 0; i < 4; i++)
        local(
          0,
          0,
          1,
          () => {
            for (let j = -8; j <= 8; j += 8)
              box(j - 2, -17, 4, 8, 1, '#fff386', 1.7)
          },
          (i * Math.PI) / 2,
        )
      box(-12, -12, 24, 24, 4, '#22b88d', 2.3)
      box(-7, -7, 14, 14, 3, ink)
      bolt(0, 0, 0.54)
    } else if (id === 'M') {
      box(-18, -4, 35, 8, 1, '#dce4fa', 2.3)
      box(-11, -12, 23, 24, 5, '#ff7356', 2.3)
      box(-9, -10, 6, 20, 2, '#ffca51', 1.5)
      for (const j of [-5, 0, 5]) box(1, j - 1, 8, 2.4, 1, ink)
    } else {
      shape('M-17 -12L-1 -4L17 -12L11 3L0 9L-12 3Z', '#68ccff', 2.4)
      shape('M-13 -6L-5 -2L-3 3L-11 0ZM13 -6L5 -2L3 3L11 0Z', '#f8fbff')
      box(-4, -9, 8, 23, 4, '#ed5264', 2)
    }
  })
}
const tracks = new Map()
function rail(l, g, feed = false) {
  const b = l.id === 'B',
    lv = (l.stage && l.rail) || g.level,
    key = l.id + lv + (feed ? 'in' : 'out')
  if (tracks.has(key)) return tracks.get(key)
  const y = b ? 456 : 216,
    sign = b ? 1 : -1,
    out = y + sign * 57,
    inside = y - sign * 58
  const bends =
    lv === 1
      ? []
      : lv === 2
        ? [
            [548, out],
            [736, out],
          ]
        : lv === 3
          ? [
              [535, out],
              [648, out],
              [648, inside],
              [744, inside],
            ]
          : b
            ? [
                [540, 513],
                [651, 513],
                [651, 274],
                [776, 274],
                [820, 316],
                [820, 394],
              ]
            : [
                [537, 159],
                [646, 159],
                [646, 221],
                [601, 295],
                [601, 401],
                [745, 401],
                [745, 300],
              ]
  const intake =
    lv === 3
      ? [
          [295, out],
          [365, out],
        ]
      : [
          [218, out],
          [218, y + sign * 87],
          [330, y + sign * 87],
          [330, y - sign * 77],
          [408, y - sign * 77],
        ]
  const nodes = feed
    ? [[264, y], ...intake, [408, y]]
    : [[504, y], ...bends, [792, y]]
  const points = [],
    path = new Path2D()
  let length = 0
  const add = ([x, y]) => {
    const p = points.at(-1)
    if (p) {
      length += Math.hypot(x - p.x, y - p.y)
      path.lineTo(x, y)
    } else path.moveTo(x, y)
    points.push({ x, y, length })
  }
  const inset = (a, b) => {
    const k = Math.min(0.43, 24 / Math.hypot(b[0] - a[0], b[1] - a[1]))
    return a.map((v, i) => v + (b[i] - v) * k)
  }
  add(nodes[0])
  for (let j = 1; j < nodes.length - 1; j++) {
    const n = nodes[j],
      a = inset(n, nodes[j - 1]),
      b = inset(n, nodes[j + 1])
    add(a)
    for (let i = 1; i <= 8; i++) {
      const t = i / 8,
        u = 1 - t
      add(n.map((v, k) => a[k] * u * u + 2 * u * t * v + b[k] * t * t))
    }
  }
  add(nodes.at(-1))
  const at = (d) => {
    let hi = points.length - 1,
      lo = 0
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (points[mid].length < d) lo = mid
      else hi = mid
    }
    const a = points[lo],
      z = points[hi],
      k = (d - a.length) / (z.length - a.length)
    return [
      a.x + (z.x - a.x) * k,
      a.y + (z.y - a.y) * k,
      Math.atan2(z.y - a.y, z.x - a.x),
    ]
  }
  const data = {
    path,
    length,
    at,
    lv,
    tint: feed ? '#ffdc68' : b ? '#cfbaff' : '#55ffda',
    rim: feed ? '#d96b26' : b ? '#7642ed' : '#0a9586',
  }
  tracks.set(key, data)
  return data
}
function mountRail(l, g, feed = false) {
  const { path, length, at, lv, tint, rim } = rail(l, g, feed)
  if (!feed && lv >= 3) mountRail(l, g, true)
  if (lv === 1) return
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const stroke = (width, color) => {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke(path)
  }
  c.translate(0, 6)
  stroke(39, '#0a204568')
  c.translate(0, -6)
  stroke(40, ink)
  stroke(35, rim)
  stroke(30, tint)
  stroke(25, '#172343')
  c.lineCap = 'butt'
  c.setLineDash([8, 5])
  stroke(21, '#4a6896')
  c.setLineDash([])
  c.restore()
  for (let n = 34; n < length - 22; n += 60) {
    const [x, y, angle] = at(n)
    local(
      x,
      y,
      1,
      () => {
        for (const side of [-16, 16]) dot(0, side, 2.7, '#fff6a6', 1.4)
      },
      angle,
    )
  }
}
function railLights(l, g, time, running, tick, feed = false) {
  const r = rail(l, g, feed)
  if (!feed && r.lv >= 3) railLights(l, g, time, running, tick, true)
  const moving = feed ? l.feed : l.stage === 3 && !l.part
  // One stroke per track. Cache the 46 possible arrow phases.
  const phase = running ? Math.floor((time * (moving ? 73 : 21)) % 46) : 0
  r.arrows ??= []
  let arrows = r.arrows[phase]
  if (!arrows) {
    arrows = r.arrows[phase] = new Path2D()
    for (let n = phase; n < r.length - 20; n += 46) {
      if (n < 23) continue
      const [x, y, a] = r.at(n)
      const dx = Math.cos(a),
        dy = Math.sin(a)
      arrows.moveTo(x - 4 * dx + 6 * dy, y - 4 * dy - 6 * dx)
      arrows.lineTo(x + 3 * dx, y + 3 * dy)
      arrows.lineTo(x - 4 * dx - 6 * dy, y - 4 * dy + 6 * dx)
    }
  }
  c.strokeStyle = running ? r.tint : red
  c.lineWidth = 4
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.stroke(arrows)
  if (feed && l.feed) {
    const ticks = rules.assembly.feedTicks[l.rail - 1]
    const d =
      r.length *
      Math.min(
        1,
        Math.max(0, 1 - (l.feed - (running ? tick - g.t : 0)) / ticks),
      )
    for (let j = l.cargo.length - 1; j >= 0; j--) {
      const [x, y] = r.at(Math.max(0, d - 28 * j))
      dot(x, y, 16, ink, 1.8)
      part(l.cargo[j], x, y, 0.6)
    }
  }
}
function cart(g, l, tick, time) {
  const r = rail(l, g)
  const duration = l.travel || (state.up.includes(4) ? 24 : 40)
  let pct = lineProgress(g, l, tick) / duration
  const recipe = rules.recipes.find((v) => v.id === l.toy)
  if (recipe.fit?.length > l.fitted)
    pct = Math.min(
      pct,
      Math.ceil((duration * (l.fitted + 1)) / (recipe.fit.length + 1)) /
        duration,
    )
  const [x, y] = r.at(pct * r.length)
  if (r.lv > 1) {
    const color = l.part ? gold : r.tint
    oval(x, y + 14, 25, 9, '#09163566')
    box(x - 23, y - 18, 46, 38, 11, ink, 3, color)
    box(x - 20, y - 16, 40, 32, 9, '#314574', 1)
    if (l.part) {
      const [sx, sy] = spots['FIT' + l.part + '_' + l.id]
      const z = low ? 0 : 2 * Math.sin(time * 7)
      box(
        sx - 23 - z,
        sy - 23 - z,
        46 + 2 * z,
        46 + 2 * z,
        10,
        'transparent',
        4,
        gold,
      )
      sparkle(sx + 16, sy - 17, 0.95)
    }
    for (let k = 0; k < recipe.fit.length; k++)
      dot(
        x + (k - (recipe.fit.length - 1) / 2) * 11,
        y + 19,
        4,
        k < l.fitted ? mint : '#68779e',
        1.5,
      )
  }
  toy(l.toy, x, y, r.lv === 1 ? 1 : 0.89)
}
function machine(
  id,
  x,
  y,
  g,
  active,
  tick = displayTick(g, performance.now()),
) {
  let l = g.lines[Number(id.endsWith('_B'))],
    col = id.endsWith('_A') ? mint : blue,
    t = low ? 0 : tick / 20
  let work = g.ps.find((p) => p.job?.id === id),
    ratio = work ? 1 - work.job.left / work.job.total : 0
  local(x, y, 1, () => {
    box(-22, -12, 51, 42, 9, '#13245852')
    if (id.startsWith('FIT')) {
      const part = id[3],
        color = moduleColors[part]
      box(-21, -22, 42, 46, 7, '#283862', 2.5)
      box(-20, -23, 40, 40, 7, grad(-23, 40, '#5676a1', '#1e2c54'), 2.4)
      box(-16, -20, 32, 4, 2, color)
      moduleIcon(part, 0, 0, 0.86)
      box(-12, 17, 24, 4, 2, l.part === part ? gold : color)
    } else if (id === 'COOL') {
      box(-27, -24, 54, 50, 9, '#175485', 3)
      box(-26, -27, 52, 49, 8, grad(-27, 49, '#affbff', '#198bd1'), 2.7)
      for (let q of [-1, 1]) {
        pipe(q * 23 - 4, -21, 8, 39, '#73d8ec')
        for (let j of [-14, 8]) box(q * 23 - 5, j, 10, 6, 1, '#346084', 1.5)
      }
      box(-19, -29, 38, 12, 4, '#8fdef3', 2.5)
      for (let j = 0; j < 4; j++)
        box(-15 + j * 8, -25, 6, 4, 1, work ? 'white' : '#24709e')
      fan(0, -1, 1, g.events.power ? 0 : t * (work ? 14 : 2))
      if (!low && !g.events.power && (g.cool > 88 || work)) {
        for (let j = 0; j < 7; j++) {
          const phase = (t * 1.35 + j / 7) % 1
          sparkle(
            (j % 2 ? 1 : -1) * (22 + 13 * phase),
            20 - 58 * phase,
            0.6 * Math.sin(phase * Math.PI),
            '#eefeff',
          )
        }
      }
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
      box(-24, -21, 48, 47, 7, '#b45622', 3)
      box(-23, -24, 46, 45, 6, grad(-24, 45, '#ffee55', '#f7961a'), 3)
      for (let side of [-1, 1]) pipe(23 * side - 3, -17, 6, 28, '#b0dbff')
      box(-19, -28, 38, 11, 4, gold, 2)
      for (let j = 0; j < 3; j++) box(-14 + j * 10, -25, 7, 5, 1, ink)
      box(-15, -17, 30, 34, 4, '#536783', 2)
      battery(0, -1, 0.9, work ? Math.ceil(ratio * 3) : 3)
      bolt(11, -3, 0.87)
      if (work && !low) {
        sparkle(-22, -16 + Math.sin(t * 8) * 5, 0.74)
        sparkle(21, -29 + Math.cos(t * 8) * 8, 0.92)
      }
      for (let i = 0; i < 3; i++)
        dot(-11 + i * 11, 19, 3, ratio > i / 3 ? mint : ink)
    } else if (id === 'FUSE') {
      box(-22, -24, 44, 46, 5, '#586f85', 3)
      box(-19, -22, 38, 39, 4, '#b4c7cc', 2)
      box(-12, -17, 24, 26, 3, ink)
      box(-6, -13, 12, 19, 2, '#607991')
      box(-15, active ? 1 : -15, 30, 10, 3, active ? red : mint, 2)
      stripes(-18, 13, 36)
    } else if (id === 'SCAN') {
      // Twin posts, rubber rollers and the illuminated scanning gate.
      box(-29, 9, 58, 20, 5, '#4d5680', 3)
      box(-26, 5, 52, 16, 4, '#899fc2', 2)
      for (let j = -20; j <= 20; j += 8) box(j - 2, 7, 5, 11, 2, '#273766', 1.5)
      for (const x of [-24, 24]) {
        box(x - 5, -24, 10, 41, 3, '#ff9443', 2.5)
        box(x - 3, -21, 3, 30, 1, '#ffdf86')
        dot(x, 12, 2, ink)
      }
      box(-31, -29, 62, 15, 4, grad(-29, 15, '#fff2a0', '#fe8846'), 3)
      box(-17, -25, 34, 8, 3, ink)
      for (let i = 0; i < 4; i++)
        box(
          -14 + i * 8,
          -23,
          5,
          4,
          1,
          !work || ratio > i / 4 ? mint : '#405481',
        )
      if (work) crate(0, 0, 0.68, true)
      else shape('M-9 -1L-3 5L10 -7', null, 4, '#1d605f')
      const beam = work ? -12 + 26 * Math.sin(ratio * Math.PI) : -11
      box(-18, -13, 36, beam + 15, 1, '#5bfff659')
      box(-18, beam, 36, 3, 1, '#acfff5', 1, '#1a9dba')
    } else if (id === 'TRUCK') {
      c.translate(-4, 0)
      oval(0, 23, 39, 7, '#12154360')
      c.scale(1.14, 1.14)
      if (
        !low &&
        g.ships &&
        g.log[0]?.[1].includes('출고') &&
        g.t - g.log[0][0] < 24
      ) {
        let delta = Math.min(1, (tick - g.log[0][0]) / 24)
        c.translate(Math.sin(delta * Math.PI) * 11, 0)
      }
      box(-31, -21, 37, 38, 4, '#f2f7f6', 3)
      box(-28, -18, 29, 6, 1, gold)
      box(-30, 5, 34, 5, 0, '#a6bade')
      box(5, -12, 23, 29, 4, '#ed744c', 3)
      box(9, -9, 15, 12, 2, '#a1eaff', 2)
      box(-32, 10, 63, 8, 3, '#526579', 2)
      for (let j of [-18, 17]) {
        dot(j, 17, 8, ink)
        dot(j, 17, 4, '#bccad0')
      }
      star(-13, -2, 0.89, gold, 1.5)
      box(23, 5, 6, 4, 1, '#fff2ad', 1.1)
      box(11, -7, 8, 2, 1, 'white')
      if (work && !low) sparkle(32, 5, 0.94, '#fff4af')
    } else if (['P', 'G', 'C', 'BOX_S', 'BOX_H'].includes(id)) {
      const bin = id === 'BOX_H' ? '#c3a1ff' : id === 'C' ? mint : gold
      const scale = id.startsWith('BOX') ? 1 : 1.14
      c.scale(scale, scale)
      box(-23, -22, 46, 45, 5, '#304b80', 3)
      box(-20, -20, 40, 36, 4, '#132948', 1.8)
      for (let j of [-21, 17]) box(j, -18, 4, 31, 1, '#8cb1ea')
      part(id.at(-1), 0, -5, 1.01)
      box(-24, 11, 48, 10, 2, bin, 2.5)
      box(-21, 12, 42, 3, 1, '#fffb')
      for (let j of [-18, 18]) dot(j, 17, 1.7, ink)
      box(-9, 15, 18, 3, 1, ink)
    } else if (id.startsWith('PRESS')) {
      const progress = l.stage === 2 ? lineProgress(g, l, tick) : 0
      const z = Math.sin((progress * Math.PI) / 20) ** 2 * 16
      box(-22, -20, 91, 44, 5, '#263657', 3)
      if (l.stage === 2) {
        box(-5, -15, 58, 24, 4, grad(-15, 24, '#7a384d', '#ff8045', '#fff235'))
      }
      for (let a of [-17, 54]) {
        pipe(a, -27, 12, 45)
        box(a - 2, 8, 16, 12, 2, col, 2)
      }
      box(-7, 8, 61, 12, 2, '#9aabb7', 2)
      stripes(-5, 11, 57)
      box(11, -24, 25, z + 15, 3, '#97b3c1', 2)
      box(0, -15 + z, 46, 10, 2, col, 2.5)
      box(-22, -33, 91, 18, 4, col, 3)
      box(-18, -31, 82, 4, 2, '#ffffff8c')
      stripes(8, -28, 38)
      box(-18, -31, 21, 15, 3, ink)
      label(String(l.m), -8, -23, 14, 'white')
      dot(
        59,
        -24,
        5,
        l.stage === 2
          ? gold
          : l.stage === 1 && !l.feed && !l.need.length && l.power
            ? mint
            : '#516982',
        2,
      )
      if (l.stage === 2) {
        toy(l.toy, 23, 3, 0.56)
        if (!low && z > 7 && !g.events.power)
          for (let j = 0; j < 8; j++) {
            const phase = (progress / 10 + j * 0.34) % 1
            const dir = j % 2 ? 1 : -1
            local(
              23 + dir * (15 + phase * 44),
              7 - (35 + j * 2) * phase + 32 * phase * phase,
              1,
              () => {
                box(
                  -2,
                  -5,
                  4,
                  11,
                  2,
                  j % 3 ? '#ffef59' : '#fffbed',
                  1.2,
                  '#dc681a',
                )
              },
              dir * phase * 2,
            )
          }
      }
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
      box(-18, -17, 36, 10, 4, '#1b2946')
      box(-18, -20, 36, 3, 1, '#f9fffcaa')
      if (l.stage === 1 && l.need.length) {
        const move = low ? 0 : Math.sin(t * 5) * 2
        local(0, move, 1, () => shape('M-8 4 H8L0 12Z', gold, 1.5))
      } else if (l.stage === 1) shape('M-6 7L-2 10L6 3', null, 3.5, mint)
      else shape('M-7 4H7L0 11Z', gold)
    } else if (id.startsWith('PACK')) {
      box(-22, -20, 45, 42, 4, '#5f7684', 3)
      box(-22, 7, 45, 13, 2, col, 2)
      if (l.stage && l.box) crate(0, -3, 0.91, l.toy === 'K' || l.toy === 'R')
      else {
        box(-15, -14, 30, 20, 3, '#cf8446', 2)
        box(-13, -15, 26, 8, 1, '#814838', 1.8)
        shape('M-16 -15H16V-6H-16Z', '#955637', 1.5)
        shape('M-16 -7H16L21 -1H-21Z', '#ffce79', 1.9)
        shape(
          'M-16 -7L-21 -13V-18L-16 -15Z M16 -7L21 -13V-18L16 -15Z',
          '#ffd191',
          1.9,
        )
      }
      if (work) box(-17, 10, 34 * ratio, 6, 2, gold)
    } else if (active) {
      dot(0, 0, 20, red, 3)
      label('!', 0, 0, 27)
    }
  })
}

// A soft spotlight keeps both the machine and the current worker visible.
function lessonSpotlight(g, mine, time) {
  const { id, step } = g.lesson
  if (!id) return
  const [x, y] = spots[id],
    wide = id.startsWith('PRESS')
  const cx = x + (wide ? 22 : 0),
    mx = mine.x * 48,
    my = mine.y * 48
  const bob = low ? 0 : 4 * Math.sin(time * 5)
  c.save()
  const vignette = c.createRadialGradient(cx, y, 56, cx, y, 310)
  vignette.addColorStop(0, '#10193700')
  vignette.addColorStop(1, '#06133166')
  c.beginPath()
  c.rect(0, 0, 1152, 672)
  c.arc(mx, my, 61, 0, Math.PI * 2, true)
  c.fillStyle = vignette
  c.fill('evenodd')
  c.restore()
  const width = wide ? 120 : 79
  box(cx - width / 2, y - 39, width, 78, 13, 'transparent', 6, ink)
  box(cx - width / 2, y - 39, width, 78, 13, 'transparent', 4, '#ffe735')
  if (!mine.auto && !mine.job && step !== 6) {
    local(cx, y - 74 + bob, 1, () => {
      shape('M-9 -13H9V0H21L0 20L-21 0H-9Z', gold, 3)
      box(-6, -10, 12, 4, 2, '#fffacd')
    })
  }
}

// The floor and inactive equipment rarely change. Rebuild a single layer
// when their visual state changes. Keep the fan, belts and actors live.
let factoryKey, factoryLayer
const stageColors = [gold, mint, '#ffad72', '#f5a5ff']
function progressPanel(g) {
  if (g.lesson || !g.level) return
  const color = stageColors[g.level - 1],
    lv = rules.progression.levels[g.level - 1]
  // Mount the four delivery badges on the existing service panel.
  box(273, 554, 606, 62, 13, '#273663', 3)
  box(277, 551, 598, 58, 11, grad(551, 58, '#31568c', '#18294f'), 2)
  for (let x of [289, 862]) for (let y of [563, 598]) dot(x, y, 3, '#9ec5e7', 1)
  pipe(312, 576, 167, 8)
  for (let j = 0; j < 4; j++) {
    const x = 318 + j * 55,
      open = j < g.level
    dot(x, 580, 23, open ? stageColors[j] : '#637699', 2.5)
    dot(x, 580, 18, open ? '#263d71' : '#223456', 1.5)
    c.save()
    if (!open) c.globalAlpha = 0.36
    toy(rules.progression.levels[j].toy, x, 581, 0.74)
    c.restore()
    if (j + 1 === g.level) star(x + 17, 563, 0.75, gold, 1.7)
  }
  box(516, 559, 331, 42, 8, ink, 1.5, '#56729c')
  const next = g.race
    ? g.ships + ' / 19 출고'
    : g.nextLevel
      ? sec(g.nextLevel - g.t) + '초 후 ' + (g.level + 1) + '단계'
      : g.level === 4
        ? g.practice
          ? '묶음 ' + g.pairs + '회'
          : '묶음 +' + rules.score.pairBonus + '점'
        : '다음 근무 ' + (g.level + 1) + '단계'
  label(g.level + '단계  ' + lv.title, 596, 580, 20, color)
  box(675, 565, 2, 30, 1, '#3c5174')
  label(next, 760, 580, 18, '#f6f8ff')
}
function gateB(g) {
  box(225, 419, 608, 78, 13, '#25355a', 4)
  for (let j = 0; j < 5; j++) {
    const y = 424 + j * 13
    box(230, y, 598, 13, 3, grad(y, 13, '#829bb8', '#4c638c'), 1.5)
    for (const x of [242, 816]) dot(x, y + 6, 2, ink)
  }
  stripes(251, 430, 98)
  stripes(707, 430, 98)
  stripes(251, 474, 98)
  stripes(707, 474, 98)
  box(370, 426, 318, 59, 10, '#283659', 3)
  box(375, 431, 308, 49, 7, '#142242', 1, '#789bd6')
  toy('R', 411, 457, 0.95)
  label(
    g.race
      ? '오리 3개 출고 시 개방'
      : 'B라인 개방까지 ' + sec(g.nextLevel - g.t) + '초',
    555,
    457,
    23,
    gold,
  )
}
function levelNotice(g) {
  if (g.lesson || !g.level) return
  const sinceLevel = g.t - g.levelAt
  const intro = sinceLevel < 100,
    pairing = g.duo && g.duo.end > g.t
  if (!intro && !pairing) return
  const lv = rules.progression.levels[g.level - 1],
    color = stageColors[g.level - 1]
  const slide = low
    ? 1
    : intro
      ? Math.min(1, sinceLevel / 7, (100 - sinceLevel) / 8)
      : 1
  local(576, 32 - (low ? 0 : (1 - slide) * 63), 1, () => {
    box(-290, -28, 580, 56, 14, '#102046', 3, color)
    box(-284, -22, 158, 44, 9, color)
    toy(lv.toy, -255, 2, 0.89)
    label(intro ? g.level + '단계' : '묶음 배송', -182, 1, 23)
    const text = intro
      ? g.race
        ? missionTitle(rules.race.stages[g.level - 1]) + ' 출고'
        : lv.detail
      : (g.duo.id === 'A' ? 'B' : 'A') +
        '라인 ' +
        sec(g.duo.end - g.t) +
        '초 안에 출고' +
        (g.practice ? '' : '  +' + rules.score.pairBonus + '점')
    label(text, 76, 1, 21, 'white')
    if (!intro)
      box(
        -111,
        19,
        (380 * (g.duo.end - g.t)) / (rules.score.pairWindow * 20),
        4,
        2,
        color,
      )
  })
}
function factoryFloor(g, keys, tick) {
  // A moving piston, scanner or packing bar should never invalidate the
  // whole floor. Only redraw its footprint while the machine is in use.
  const live = new Set()
  for (const l of g.lines) if (l.stage === 2) live.add('PRESS_' + l.id)
  for (const p of g.ps)
    if (p.job && /^(GEN|SCAN|PACK_[AB])$/.test(p.job.id)) live.add(p.job.id)
  if (
    !low &&
    g.ships &&
    g.log[0]?.[1].includes('출고') &&
    g.t - g.log[0][0] < 24
  )
    live.add('TRUCK')
  const key = [
    low,
    g.level,
    g.lesson ? 1 : 0,
    g.pairs,
    g.race ? g.ships : 0,
    g.nextLevel ? sec(g.nextLevel - g.t) : 0,
    Object.keys(g.events).join(','),
    ...g.lines.map((l) =>
      [
        l.stage,
        l.rail,
        l.part,
        l.m,
        l.need?.length,
        l.power,
        l.box,
        l.toy,
      ].join('/'),
    ),
    ...live,
  ].join('|')
  if (key !== factoryKey) {
    if (!factoryLayer || factoryLayer.width !== c.canvas.width) {
      factoryLayer = document.createElement('canvas')
      factoryLayer.width = c.canvas.width
      factoryLayer.height = c.canvas.height
    }
    const screen = c
    c = factoryLayer.getContext('2d')
    c.setTransform(
      factoryLayer.width / 1152,
      0,
      0,
      factoryLayer.width / 1152,
      0,
      0,
    )
    c.clearRect(0, 0, 1152, 672)
    c.drawImage(background, 0, 0)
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
    if (g.level > 1) for (const l of g.lines) mountRail(l, g)
    for (let [id, [x, y]] of Object.entries(spots)) {
      if (
        id.startsWith('FIT') &&
        (g.level < 2 || (g.level === 2 && 'WM'.includes(id[3])))
      )
        continue
      if (id.startsWith('oil') || id === 'COOL') continue
      if (g.level === 1 && id.endsWith('_B')) continue
      if (id === 'SCAN' && g.level < 3) {
        box(x - 28, y - 24, 56, 50, 7, '#354c70', 3)
        for (let j = -18; j <= 14; j += 8)
          box(x - 24, y + j, 48, 6, 2, '#768cad', 1)
        stripes(x - 25, y + 13, 49)
        tag('3단계 검수', x, y - 4, '#dddfee', 14)
        continue
      }
      let l = g.lines[Number(id.endsWith('_B'))],
        col = id.endsWith('_A') ? mint : id.endsWith('_B') ? blue : gold
      let active = Object.keys(g.events).some((k) => keys[k] === id)
      if (id.startsWith('FIX') && !active) continue
      if (!g.lesson && g.level === 1 && (id === 'BOX_H' || id === 'C')) {
        c.save()
        c.globalAlpha = 0.5
        machine(id, x, y, g, active)
        c.restore()
        local(x, y + 1, 1, () => {
          box(-7, -14, 14, 16, 6, ink, 3, '#f4f6fe')
          box(-12, -4, 24, 18, 4, gold, 2)
          dot(0, 4, 3, ink)
          box(-1.5, 5, 3, 5, 0, ink)
        })
        tag(
          '2단계',
          x + (id === 'C' ? 0 : 50),
          y - (id === 'C' ? 40 : 0),
          gold,
          15,
        )
        continue
      }
      if (!live.has(id)) machine(id, x, y, g, active, tick)
      if (id.startsWith('FIT')) {
        const lit = l.part === id[3]
        tag(machineNames[id], x, y + 40, lit ? gold : moduleColors[id[3]], 14)
      } else if (id.startsWith('PRESS')) {
        tag('금형 ' + l.m, x + 23, y + 40, col, 15)
      } else if (
        id.startsWith('POWER') ||
        id.startsWith('IN') ||
        id.startsWith('PACK')
      )
        tag(machineNames[id], x, y + 40, col, 15)
      else if (id.startsWith('BOX')) tag(machineNames[id], x + 50, y, gold, 15)
      else if (id.startsWith('FIX')) tag('수리', x, y + 40, red)
      else if (id === 'GEN' || id === 'TRUCK')
        tag(machineNames[id], x, y - 44, gold)
      else if (id === 'SCAN') tag('검수', x, y + 43, '#ffc674', 17)
      else if (id === 'FUSE') tag('차단기', x + 58, y)
      else tag(machineNames[id], x, y - 40, gold)
    }

    if (g.level === 1 && !g.lesson) gateB(g)
    progressPanel(g)
    c = screen
    factoryKey = key
  }
  c.drawImage(factoryLayer, 0, 0, 1152, 672)
  for (const id of live) {
    const [x, y] = spots[id]
    machine(id, x, y, g, true, tick)
  }
}

// Only floor actors use this small set of poses. Menus still use vector art.
const poses = new Map()
function floorWorker(x, y, role, moving, working, time, face) {
  const step = moving && !low ? Math.round(Math.sin(time * 14) * 3) : 0
  const paw = working && !low ? Math.round(Math.sin(time * 19) * 2) : 0
  const blink = time > 0 && (time + role * 0.67) % 3.5 < 0.115
  const pose = [role, working, step, paw, blink].join('/')
  let sprite = poses.get(pose)
  if (!sprite) {
    sprite = document.createElement('canvas')
    sprite.width = 80
    sprite.height = 96
    const screen = c
    c = sprite.getContext('2d')
    worker(40, 64, role, 1.06, step, working, 0, 1, { blink, paw })
    c = screen
    poses.set(pose, sprite)
  }
  c.save()
  c.translate(x, y + (time ? Math.sin(time * 3.6 + role * 2) * 0.85 : 0))
  c.scale(face, 1)
  c.drawImage(sprite, -40, -64)
  c.restore()
}
function workLabel(p) {
  const id = p.job?.id || p.auto
  if (!id) return ''
  const name = id.startsWith('oil') ? '청소' : machineNames[id]
  const line = /_([AB])$/.exec(id)?.[1]
  return (
    (p.job ? '' : '→ ') + (line ? line + ' ' : '') + name + (p.job ? ' 중' : '')
  )
}
let motionTime = 0,
  lastSceneTime = 0
let backingWidth = 1152
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width)
      backingWidth =
        24 *
        Math.max(
          16,
          Math.min(
            48,
            Math.ceil((entry.contentRect.width * devicePixelRatio) / 24),
          ),
        )
  }).observe(document.getElementById('factory'))
}
function draw(g, me, frac, tick = displayTick(g, performance.now())) {
  const screen = document.getElementById('factory')
  c = screen.getContext('2d')
  const width = low ? Math.min(backingWidth, 768) : backingWidth
  if (screen.width !== width) {
    screen.width = width
    screen.height = (width * 14) / 24
    c.setTransform(width / 1152, 0, 0, width / 1152, 0, 0)
    factoryKey = null
  }
  const now = performance.now()
  if (!state.paused && !state.resume)
    motionTime += Math.min(100, now - lastSceneTime) / 1000
  lastSceneTime = now
  const time = low ? 0 : motionTime
  let mine = g.ps[me],
    keys = {
      jamA: 'FIX_A',
      jamB: 'FIX_B',
      power: 'FUSE',
      oilW: 'oilW',
      oilE: 'oilE',
    }
  factoryFloor(g, keys, tick)
  for (let x of [217, 935]) {
    local(x, 645, 1, () => {
      gear(0, 0, 21, g.events.power ? 0 : time)
      dot(0, 0, 5, gold, 2)
    })
  }
  for (let x of [74, 1078]) {
    local(x, 642, 1, () => {
      dot(0, 0, 9, g.events.power ? '#8c475c' : red, 2.5)
      if (!low && !g.events.power && Math.cos(time * 3) > 0.25) {
        dot(0, 0, 15, '#ff553c32')
        dot(-1, -2, 5, '#fff4a0')
      }
    })
  }
  for (let [i, l] of g.lines.entries()) {
    if (i && g.level === 1 && !g.lesson) continue
    let y = i ? 456 : 216
    const running = !g.events.power && !g.events['jam' + l.id]
    const raised = rail(l, g).lv > 1
    if (raised) railLights(l, g, time, running, tick)
    for (let start of rail(l, g).lv >= 3 ? [] : raised ? [292] : [292, 548]) {
      const end = start === 292 ? 381 : 764
      c.save()
      c.beginPath()
      c.rect(start, y - 20, end - start, 40)
      c.clip()
      for (let n = -1; n < 6; n++) {
        let x =
          start +
          14 +
          n * 42 +
          (running ? (time * (l.stage === 3 ? 96 : 21)) % 42 : 0)
        local(x, y, 1, () =>
          shape(
            'M-7 -11 L4 0 L-7 11',
            null,
            5,
            running ? (i ? '#d3eeffb3' : '#acfff2ba') : '#f98263',
          ),
        )
      }
      c.restore()
    }
  }
  const [cx, cy] = spots.COOL
  machine('COOL', cx, cy, g, false, tick)
  tag(
    g.cool ? '냉각 ' + Math.ceil(g.cool / 20) + '초' : '냉각',
    cx,
    cy + 41,
    '#84ebff',
  )
  for (let [i, l] of g.lines.entries())
    if (l.stage) {
      let y = i ? 456 : 216
      if (l.stage === 3) cart(g, l, tick, time)
      if (l.stage === 4 || l.stage === 5) {
        toy(l.toy, 792, y - 46 + Math.sin(time * 6) * 3, 1.13)
        sparkle(820, y - 45, 0.7 + Math.cos(time * 5) * 0.17)
      }
      if (l.stage === 2) {
        if (l.hit && l.progress < 72) {
          const z = low ? 0 : Math.sin(time * 9) * 2
          tag('★ 정밀 성공', 428, y - 78 - z, '#ffea66', 19)
          sparkle(368, y - 80 - z, 0.84)
          sparkle(490, y - 72 + z, 0.73)
        }
        // A small status light in the machine base is for observers.
        // The operator's interactive gauge lives below the canvas.
        if (l.op !== me || l.hit !== null) {
          box(389, y + 17, 84, 8, 3, ink)
          box(391, y + 19, lineProgress(g, l, tick), 4, 2, l.hit ? mint : gold)
        }
      }
      if (l.stage === 1) {
        tag(
          l.need.map((k) => goods[k]).join(' ') ||
            (l.feed ? '이송 중' : '투입 완료'),
          264,
          y - 40,
          l.need.length ? 'white' : mint,
        )
        tag(
          l.toy === 'K' ? powerLabel(l) : l.power ? '연결 완료' : '팩 필요',
          504,
          y - 40,
          l.power ? mint : gold,
        )
      }
      if (l.stage < 4)
        tag(
          (rules.recipes.find((v) => v.id === l.toy).box === 'S'
            ? '일반'
            : '완충') + (l.box ? ' ✓' : ' 필요'),
          792,
          y - 40,
          l.box ? mint : gold,
        )
    }
  const localMotion = !g.lesson && mine && ws?.motion?.sample(now)
  let selected =
    !g.lesson && (localMotion?.pending || hoverId || mine?.auto || mine?.target)
  if (selected) {
    let [x, y] = spots[selected]
    const width = selected.startsWith('PRESS') ? 99 : 54
    box(x - 27, y - 27, width, 54, 9, 'transparent', 5, '#fff')
    box(x - 30, y - 30, width + 6, 60, 10, 'transparent', 2, ink)
  }
  const dest = mine && task(g, mine).id
  if (!g.lesson && dest && spots[dest] && !mine.job) {
    const [x, y] = spots[dest],
      z = low ? 0 : Math.sin(tick * 0.23) * 3
    if (!low) {
      sparkle(x + 32 + z, y - 31 - z, 1.12, '#fffcd6')
      sparkle(x - 32 - z, y + 24 + z, 0.82)
    }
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
    let before = blendFrom[i] || previous?.ps[i],
      x = p.x,
      y = p.y,
      moving = false
    const motion = i === me ? localMotion : ws?.teamMotion?.sample(i, now)
    if (motion) {
      x = motion.x
      y = motion.y
      moving = motion.moving
      before = { x: p.x - motion.dx, y: p.y - motion.dy }
    } else if (before && Math.hypot(x - before.x, y - before.y) < 3) {
      moving = Math.hypot(x - before.x, y - before.y) > 0.01 && frac < 1
      x = before.x + (x - before.x) * frac
      y = before.y + (y - before.y) * frac
    }
    lastPaint[i] = { x, y }
    x *= 48
    y *= 48
    if (i === me) {
      oval(x, y + 15, 32, 14, '#ffffac91', 3, ink)
      oval(x, y + 15, 29, 12, '#fff06680', 4, gold)
      oval(x, y + 14, 27, 10, '#fff06a87', 2, 'white')
    }
    if (i !== me && moving && motion && !low) {
      const angle = Math.atan2(motion.dy, motion.dx)
      local(
        x,
        y + 5,
        1,
        () => {
          shape('M30 -6 L39 0 L30 6', null, 7, ink)
          shape('M30 -6 L39 0 L30 6', null, 3.5, colors[p.role])
        },
        angle,
      )
    }
    if (moving && !low) {
      for (let n = 0; n < 3; n++) {
        const age = (time * 2.2 + n / 3) % 1
        oval(
          x + (before.x - p.x) * 75 * age + Math.sin(15 * age) * 3,
          y + 15 + (before.y - p.y) * 75 * age,
          6 * age,
          4 * age,
          '#fffde480',
        )
      }
    }
    floorWorker(
      x,
      y,
      p.role,
      moving,
      !!p.job,
      time,
      moving && before.x > p.x ? -1 : 1,
    )
    if (p.h.length)
      for (let [j, h] of p.h.entries()) {
        const dx = x + (j ? -21 : 21)
        if (h === 'A' || h === 'B') {
          const scan = g.lines.find((l) => l.id === h)?.scan
          crate(dx, y - 5, 0.74, scan)
          if (scan) label('!', dx, y - 4, 18, ink)
          else star(dx, y - 3, 0.56, gold, 2)
        } else part(h, dx, y - 6, 0.61)
      }
    const below =
      (p.y > 4.9 && p.y < 6.9) || (p.y > 9.9 && p.y < 11.9) || p.y < 2
    const nameY = y + (below ? 39 : p.role === 2 ? -66 : -56)
    const held = p.h.map((k) => goods[k]).join('·')
    const title = (me === i ? '나 · ' : p.bot ? '봇 ' : '') + roles[p.role]
    if (i === me) {
      const w = 90
      box(x - w / 2, nameY - 12, w, 25, 8, gold, 2.2)
      label(title, x, nameY + 1, 17)
    } else {
      const activity = g.lesson ? '' : workLabel(p)
      tag(
        title + (activity ? ' ' + activity : ''),
        x,
        nameY,
        colors[p.role],
        16,
      )
    }
    if (held && (me === i || state.teacher)) {
      const warning = p.recall <= 60
      tag(
        warning ? '회수까지 ' + sec(p.recall) + '초' : held,
        x,
        Math.max(17, nameY + (below ? 25 : -25)),
        warning ? '#ff9573' : 'white',
        warning ? 18 : 14,
      )
    }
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
  if (g.level >= 3 && g.lines.some((l) => l.stage === 6 && l.scan)) {
    const [x, y] = spots.SCAN
    tag('검수 필요', x, y - 48, gold)
  }
  levelNotice(g)
  if (g.lesson) lessonSpotlight(g, mine, time)
  const recent = g.log[0]
  if (recent && recent[1].includes('출고') && g.t - recent[0] < 38) {
    let age = Math.min(1, (tick - recent[0]) / 38)
    if (!low) {
      for (let i = 0; i < 32; i++) {
        const a = i * 2.4,
          travel = 32 + age * (61 + ((i * 41) % 96))
        const x = 990 + Math.cos(a) * travel
        const y = 193 + Math.sin(a) * travel - age * 130 + age * age * 228
        if (i % 5 === 0) star(x, y, 0.85, gold, 1.6)
        else
          local(
            x,
            y,
            1,
            () => box(-3, -6, 6, 12, 1, colors[i % 4], 1.2),
            a + age * 11,
          )
      }
    }
    const pop = low ? 1 : 1 + 0.13 * Math.sin(Math.min(1, age * 4) * Math.PI)
    local(
      967,
      190 - (low ? 0 : age * 45),
      pop,
      () => {
        box(-126, -18, 252, 43, 13, '#e06825', 3)
        box(-126, -23, 252, 40, 13, grad(-23, 40, '#fff397', '#ffbd24'), 3.5)
        star(-105, -3, 1.1, '#ff8046', 1.8)
        star(105, -3, 1.1, '#ff8046', 1.8)
        label(recent[1], 0, -1, 22)
        if (g.streak >= 2) {
          box(-71, 20, 142, 30, 10, ink, 2, gold)
          label('★ ' + g.streak + '연속 출고', 0, 36, 19, mint)
        }
      },
      -0.055,
    )
  }
  for (let q of g.pings) {
    let [x, y] = spots[q.id]
    const wide = q.id.startsWith('PRESS')
    const r = 34 + (low ? 0 : Math.sin(time * 8) * 3)
    box(x - r, y - r, 2 * r + (wide ? 46 : 0), 2 * r, 15, '#ffe3361f', 5, ink)
    box(
      x - r,
      y - r,
      2 * r + (wide ? 46 : 0),
      2 * r,
      15,
      'transparent',
      3,
      gold,
    )
    const yy =
      q.id === 'FUSE' || q.id.startsWith('FIX') || q.id.startsWith('oil')
        ? y + 68
        : y - 80
    tag(
      (roles[q.by] || '동료') + '의 도움 요청',
      x + (wide ? 23 : 0),
      yy,
      gold,
      17,
    )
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
  // Keep direct hits exact, then use the nearest edge on small touch screens.
  const extra =
    e.pointerType === 'touch' || matchMedia('(pointer:coarse)').matches
      ? Math.max(0, Math.min(33, (19 * 1152) / r.width - 24))
      : 0
  let id = '',
    closest = Infinity
  for (const [k, [sx, sy]] of Object.entries(spots)) {
    if (
      k.startsWith('oil') ||
      (k.startsWith('FIT') &&
        (state.g.level < 2 || (state.g.level === 2 && 'WM'.includes(k[3])))) ||
      (k === 'SCAN' && state.g.level < 3) ||
      (k.endsWith('_B') && state.g.level === 1) ||
      (k.startsWith('FIX') && !state.g.events['jam' + k.at(-1)])
    )
      continue
    const dx = Math.max(
      0,
      sx - 24 - x,
      x - sx - (k.startsWith('PRESS') ? 70 : 24),
    )
    const dy = Math.max(0, Math.abs(y - sy) - 24)
    const d = Math.hypot(dx, dy)
    if (d === 0) return k
    if (d <= extra && d < closest) {
      id = k
      closest = d
    }
  }
  return (
    ['oilW', 'oilE'].find(
      (k) =>
        state.g.events[k] &&
        x >= map[k][0] * 48 &&
        x < (map[k][2] + 1) * 48 &&
        y >= 240 &&
        y < 432,
    ) || id
  )
}
const descriptions = {
  FITC: '회로를 기판에 연결',
  FITW: '바퀴를 축에 장착',
  FITM: '구동 모터 조립',
  FITF: '좌우 날개 장착',
  COOL: '열 −40 · 재사용 6초',
  GEN: '설비용 팩 충전',
  FUSE: '정전 때 전력 복구',
  IN: '필요한 원료 투입',
  POWER: '충전팩 연결 · 로켓은 2개',
  PRESS: '1~4 금형 · Space 가동',
  PACK: '상자 배치 · 제품 포장',
  SCAN: '금형 3·4번은 출고 전 검수',
  TRUCK: '완제품을 들고 출고',
  FIX: '막힌 벨트 복구',
  BOX: '빈 상자 가져가기',
  P: '모든 완구에 사용',
  G: '오리 · 비행기 · 자동차 등',
  C: '로봇 · 기관차 · 로켓 · 우주선',
}
function inspect(g, p) {
  let panel = document.getElementById('detail')
  if (!panel || !panel.offsetWidth) return
  let id = g.lesson?.id || hoverId || task(g, p).id || p?.target || 'COOL'
  if (id.startsWith('oil')) id = 'COOL'
  c = panel.getContext('2d')
  c.clearRect(0, 0, 320, 236)
  box(0, 0, 320, 236, 18, grad(0, 236, '#183b72', '#0b1b43'))
  for (let i = 0; i < 320; i += 20)
    for (let j = 0; j < 150; j += 20) dot(i, j, 1.5, '#2d485f')
  local(id.startsWith('PRESS') ? 110 : 160, 79, 2.17, () =>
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

window.FactoryLink=(()=>{
const E=(()=>{const map = {
  "width": 24,
  "height": 14,
  "origin": "왼쪽 위 (0,0), 오른쪽과 아래가 양수, 칸 중심은 두 축에 0.5씩 더한다.",
  "tilePx": 48,
  "solid": "공장격자.csv에서 마침표 이외의 모든 값. 기름과 캐릭터는 고정물이 아니다.",
  "devices": [
    {
      "x": 1,
      "y": 3,
      "id": "P",
      "label": "판재"
    },
    {
      "x": 1,
      "y": 6,
      "id": "G",
      "label": "기어"
    },
    {
      "x": 1,
      "y": 10,
      "id": "C",
      "label": "전지"
    },
    {
      "x": 11,
      "y": 6,
      "id": "GEN",
      "label": "충전"
    },
    {
      "x": 14,
      "y": 7,
      "id": "COOL",
      "label": "냉각"
    },
    {
      "x": 12,
      "y": 2,
      "id": "FUSE",
      "label": "차단"
    },
    {
      "x": 19,
      "y": 6,
      "id": "BOX_S",
      "label": "일반"
    },
    {
      "x": 19,
      "y": 7,
      "id": "BOX_H",
      "label": "완충"
    },
    {
      "x": 22,
      "y": 6,
      "id": "TRUCK",
      "label": "출고"
    },
    {
      "x": 5,
      "y": 4,
      "id": "IN_A",
      "label": "투입"
    },
    {
      "x": 6,
      "y": 4,
      "id": "FEED_A",
      "label": ""
    },
    {
      "x": 7,
      "y": 4,
      "id": "FEED_A",
      "label": ""
    },
    {
      "x": 8,
      "y": 4,
      "id": "PRESS_A",
      "label": "금형"
    },
    {
      "x": 9,
      "y": 4,
      "id": "BODY_A",
      "label": ""
    },
    {
      "x": 10,
      "y": 4,
      "id": "POWER_A",
      "label": "전원"
    },
    {
      "x": 11,
      "y": 4,
      "id": "FITC_A",
      "label": "회로"
    },
    {
      "x": 12,
      "y": 4,
      "id": "FITW_A",
      "label": "바퀴"
    },
    {
      "x": 13,
      "y": 4,
      "id": "FIX_A",
      "label": "수리"
    },
    {
      "x": 14,
      "y": 4,
      "id": "FITM_A",
      "label": "모터"
    },
    {
      "x": 15,
      "y": 4,
      "id": "FITF_A",
      "label": "날개"
    },
    {
      "x": 16,
      "y": 4,
      "id": "PACK_A",
      "label": "포장"
    },
    {
      "x": 5,
      "y": 9,
      "id": "IN_B",
      "label": "투입"
    },
    {
      "x": 6,
      "y": 9,
      "id": "FEED_B",
      "label": ""
    },
    {
      "x": 7,
      "y": 9,
      "id": "FEED_B",
      "label": ""
    },
    {
      "x": 8,
      "y": 9,
      "id": "PRESS_B",
      "label": "금형"
    },
    {
      "x": 9,
      "y": 9,
      "id": "BODY_B",
      "label": ""
    },
    {
      "x": 10,
      "y": 9,
      "id": "POWER_B",
      "label": "전원"
    },
    {
      "x": 11,
      "y": 9,
      "id": "FITC_B",
      "label": "회로"
    },
    {
      "x": 12,
      "y": 9,
      "id": "FITW_B",
      "label": "바퀴"
    },
    {
      "x": 13,
      "y": 9,
      "id": "FIX_B",
      "label": "수리"
    },
    {
      "x": 14,
      "y": 9,
      "id": "FITM_B",
      "label": "모터"
    },
    {
      "x": 15,
      "y": 9,
      "id": "FITF_B",
      "label": "날개"
    },
    {
      "x": 16,
      "y": 9,
      "id": "PACK_B",
      "label": "포장"
    },
    {
      "x": 20,
      "y": 9,
      "id": "SCAN",
      "label": "검수"
    }
  ],
  "legend": {
    "label": "빈 문자열은 조작 불가",
    "FIX": "벨트 중 사고 때만 수리 가능한 칸",
    "좌표 범위": "x1,y1,x2,y2 양끝 포함"
  },
  "spawn": [
    {
      "role": "운반",
      "x": 3,
      "y": 6
    },
    {
      "role": "가공",
      "x": 8,
      "y": 6
    },
    {
      "role": "정비",
      "x": 12,
      "y": 7
    },
    {
      "role": "출고",
      "x": 18,
      "y": 6
    }
  ],
  "oilW": [
    2,
    5,
    4,
    8
  ],
  "oilE": [
    17,
    5,
    18,
    8
  ]
}
,
  R = {
  "version": "1.1",
  "units": "시간은 초, 좌표는 칸, 속도는 칸/초, ms는 밀리초, 틱은 0.05초. 닫힌 구간은 양끝을 포함한다.",
  "room": {
    "teacher": 1,
    "maxTeams": 8,
    "seatsPerTeam": 4,
    "defaultTeams": 4,
    "codeDigits": 4,
    "nicknameLength": [
      2,
      8
    ],
    "roleOrder": [
      "운반",
      "가공",
      "정비",
      "출고"
    ],
    "defaultRotation": true,
    "watchInterval": 8
  },
  "clock": {
    "ticksPerSecond": 20,
    "countdown": 3,
    "full": {
      "shifts": [
        1,
        2,
        3
      ],
      "work": 180,
      "vote": 25,
      "total": 599
    },
    "quick": {
      "shifts": [
        1
      ],
      "work": 180,
      "vote": 0,
      "total": 183
    },
    "practice": {
      "work": 120,
      "countdown": 0,
      "deadline": false,
      "firstJamA": 60,
      "botRepairWait": 8,
      "raiseHeatAt": 75,
      "heatMin": 85,
      "hintAfter": 8
    },
    "firstA": 0,
    "change": 2,
    "minNewOrderTime": 12,
    "resume": 3
  },
  "movement": {
    "speed": 4,
    "bodyRadius": 0.3,
    "reach": 1.55,
    "dashDistance": 1.6,
    "dashDuration": 0.2,
    "dashCooldown": 4,
    "oilMultiplier": 0.55,
    "returnHold": 0.7,
    "idleProductRecall": 8,
    "pingLifetime": 3,
    "pingCooldown": 2
  },
  "materials": {
    "P": "판재",
    "G": "기어",
    "C": "전지",
    "PACK": "설비용 충전팩",
    "S": "일반 상자",
    "H": "완충 상자"
  },
  "recipes": [
    {
      "id": "D",
      "label": "오리",
      "mold": 1,
      "P": 1,
      "G": 1,
      "C": 0,
      "box": "S",
      "weight": "light",
      "heat": 24,
      "basePoints": 100,
      "fit": ""
    },
    {
      "id": "R",
      "label": "로봇",
      "mold": 2,
      "P": 1,
      "G": 0,
      "C": 1,
      "box": "H",
      "weight": "light",
      "heat": 24,
      "basePoints": 100,
      "fit": "C"
    },
    {
      "id": "V",
      "label": "자동차",
      "mold": 3,
      "P": 1,
      "G": 2,
      "C": 0,
      "box": "S",
      "weight": "heavy",
      "heat": 34,
      "basePoints": 135,
      "fit": "WM"
    },
    {
      "id": "K",
      "label": "로켓",
      "mold": 4,
      "P": 1,
      "G": 1,
      "C": 1,
      "box": "H",
      "weight": "heavy",
      "heat": 34,
      "basePoints": 135,
      "fit": "CFM"
    },
    {
      "id": "F",
      "label": "비행기",
      "mold": 2,
      "P": 1,
      "G": 1,
      "C": 0,
      "box": "S",
      "weight": "light",
      "heat": 24,
      "basePoints": 105,
      "fit": "F"
    },
    {
      "id": "T",
      "label": "기관차",
      "mold": 3,
      "P": 1,
      "G": 1,
      "C": 1,
      "box": "H",
      "weight": "heavy",
      "heat": 32,
      "basePoints": 145,
      "fit": "MW"
    },
    {
      "id": "S",
      "label": "우주선",
      "mold": 4,
      "P": 1,
      "G": 0,
      "C": 2,
      "box": "H",
      "weight": "heavy",
      "heat": 34,
      "basePoints": 165,
      "fit": "MFC"
    }
  ],
  "shifts": [
    {
      "shift": 1,
      "A": "FDRFRD",
      "B": "RFDRFR",
      "lightSeconds": 50,
      "heavySeconds": 56,
      "events": [
        {
          "event": "jamA",
          "atSecond": 60
        },
        {
          "event": "oilW",
          "atSecond": 108
        },
        {
          "event": "jamB",
          "atSecond": 148
        }
      ]
    },
    {
      "shift": 2,
      "A": "VTRDFV",
      "B": "TFVRDV",
      "lightSeconds": 45,
      "heavySeconds": 51,
      "events": [
        {
          "atSecond": 30,
          "event": "oilE"
        },
        {
          "atSecond": 65,
          "event": "jamB"
        },
        {
          "atSecond": 100,
          "event": "power"
        },
        {
          "atSecond": 138,
          "event": "jamA"
        }
      ]
    },
    {
      "shift": 3,
      "A": "KSTVFRK",
      "B": "SVKRTFK",
      "lightSeconds": 40,
      "heavySeconds": 46,
      "events": [
        {
          "atSecond": 24,
          "event": "jamA"
        },
        {
          "atSecond": 55,
          "event": "oilW"
        },
        {
          "atSecond": 63,
          "event": "power"
        },
        {
          "atSecond": 96,
          "event": "jamB"
        },
        {
          "atSecond": 125,
          "event": "oilE"
        },
        {
          "atSecond": 133,
          "event": "jamA"
        },
        {
          "atSecond": 158,
          "event": "power"
        }
      ]
    }
  ],
  "production": {
    "rawSlots": [
      2,
      1,
      1,
      1
    ],
    "packsPerOrder": 1,
    "defaultMold": 1,
    "press": 4,
    "precisionEarliest": 0.5,
    "operatorWindow": [
      1.4,
      2.6
    ],
    "defaultWindow": [
      1.6,
      2.4
    ],
    "belt": 2,
    "charge": {
      "정비": 1.5,
      "기타": 2.4
    },
    "cool": {
      "정비": 1.6,
      "기타": 2.6
    },
    "wrap": {
      "출고": 1.2,
      "기타": 2
    },
    "rocketPacks": 2,
    "scanSeconds": 1.2
  },
  "heat": {
    "initial": 0,
    "cap": 100,
    "warning": 70,
    "urgent": 90,
    "lockAt": 100,
    "unlockAtOrBelow": 60,
    "coolDown": 40,
    "coolReuse": 6,
    "passivePerSecond": 1
  },
  "incidents": {
    "warnBefore": 5,
    "jam": {
      "정비": 1.8,
      "기타": 3,
      "auto": 22
    },
    "power": {
      "정비": 2.5,
      "기타": 4,
      "auto": 18
    },
    "oil": {
      "정비": 1.5,
      "기타": 2.5,
      "auto": 20
    }
  },
  "score": {
    "timeFactor": 20,
    "roundTimeBonus": "floor",
    "precision": 15,
    "streakStep": 5,
    "streakCapCount": 5,
    "lost": 20,
    "shiftFloor": 0,
    "tieBreak": [
      "점수 내림",
      "출고 내림",
      "만료 오름",
      "정밀 성공 내림",
      "공동 순위"
    ],
    "pairWindow": 12,
    "pairBonus": 60
  },
  "upgrades": {
    "choose": 1,
    "stack": false,
    "priority": [
      "U3",
      "U1",
      "U5",
      "U4",
      "U6",
      "U2"
    ],
    "U1": {
      "학생 속도": 4.6,
      "도우미 속도": 3.91
    },
    "U2": {
      "구간 양끝 확장": 0.2
    },
    "U3": {
      "발열 감소": 6
    },
    "U4": {
      "이송": 1.2
    },
    "U5": {
      "출고": 0.8,
      "기타": 1.4
    },
    "U6": {
      "복구 시간 감소": 0.6
    }
  },
  "assistant": {
    "think": 0.3,
    "speed": 3.4,
    "helpAfter": 3,
    "reserve": 2,
    "precision": false,
    "vote": false,
    "dash": false
  },
  "network": {
    "snapshotHz": 10,
    "summaryHz": 1,
    "moveKeepaliveHz": 10,
    "interpolationMs": 100,
    "smallErrorLimit": 0.5,
    "blendMs": 100,
    "maxRewindTicks": 3,
    "heartbeat": 2,
    "stopMoving": 0.35,
    "disconnect": 6,
    "seatReserve": 120,
    "teacherTimeout": 600,
    "roomIdle": 3600,
    "closeWarning": 300,
    "checkpoint": 5
  },
  "progression": {
    "levels": [
      {
        "title": "첫 출고",
        "toy": "D",
        "detail": "A라인에서 오리 만들기",
        "deck": 1
      },
      {
        "title": "부품 조립",
        "toy": "R",
        "detail": "로봇·비행기 · 빛나는 부품 1개 조립",
        "deck": 1
      },
      {
        "title": "굴곡 레일",
        "toy": "V",
        "detail": "자동차·기관차 · 순서대로 2개 조립 후 검수",
        "bDelay": 6,
        "deck": 2
      },
      {
        "title": "교차 특급",
        "toy": "K",
        "detail": "로켓·우주선 · 3개 조립과 묶음 배송",
        "bDelay": 3,
        "deck": 3
      }
    ],
    "full": [
      [
        [
          0,
          1
        ],
        [
          35,
          2
        ]
      ],
      [
        [
          0,
          3
        ]
      ],
      [
        [
          0,
          4
        ]
      ]
    ],
    "quick": [
      [
        0,
        1
      ],
      [
        25,
        2
      ],
      [
        65,
        3
      ],
      [
        115,
        4
      ]
    ],
    "practice": [
      [
        0,
        1
      ],
      [
        30,
        2
      ],
      [
        50,
        3
      ],
      [
        75,
        4
      ]
    ],
    "quickEvents": [
      {
        "event": "jamA",
        "atSecond": 46
      },
      {
        "event": "oilW",
        "atSecond": 82
      },
      {
        "event": "power",
        "atSecond": 106
      },
      {
        "event": "jamB",
        "atSecond": 136
      },
      {
        "event": "oilE",
        "atSecond": 158
      }
    ]
  },
  "assembly": {
    "parts": {
      "C": "회로",
      "W": "바퀴",
      "M": "모터",
      "F": "날개"
    },
    "ticks": [
      40,
      52,
      66,
      84
    ],
    "feedTicks": [
      0,
      0,
      22,
      35
    ]
  },
  "race": {
    "seconds": 600,
    "penaltySeconds": 5,
    "stages": [
      {
        "A": "D",
        "B": "",
        "count": 3,
        "events": []
      },
      {
        "A": "R",
        "B": "F",
        "count": 2,
        "events": [
          {
            "atSecond": 25,
            "event": "jamA"
          }
        ]
      },
      {
        "A": "V",
        "B": "T",
        "count": 3,
        "events": [
          {
            "atSecond": 18,
            "event": "oilW"
          },
          {
            "atSecond": 38,
            "event": "jamB"
          },
          {
            "atSecond": 65,
            "event": "power"
          }
        ]
      },
      {
        "A": "K",
        "B": "S",
        "count": 3,
        "events": [
          {
            "atSecond": 15,
            "event": "jamA"
          },
          {
            "atSecond": 32,
            "event": "oilE"
          },
          {
            "atSecond": 50,
            "event": "power"
          },
          {
            "atSecond": 68,
            "event": "jamB"
          },
          {
            "atSecond": 91,
            "event": "oilW"
          }
        ]
      }
    ]
  }
}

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
return  {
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
})()
function simulation(data, pin, instant) {
const clients=new Map(),rooms=new Map(), now=()=>instant
const token=()=>globalThis.crypto.randomUUID()
const randomCode=()=>globalThis.crypto.getRandomValues(new Uint32Array(1))[0]%1000000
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
      pin &&
      m.pin !== pin
    )
      return err(ws, '교사 개설 암호를 확인하세요')
    if (rooms.size >= 200) return err(ws, '방이 가득 찼어요')
    let practice = m.op === 'practice',
      code
    do {
      code = String(randomCode()).padStart(6, '0')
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
        m.nav = [ws.trace || 0, p.dx, p.dy]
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

}
// Estimate when this simulation tick normally arrives. A packet that is
// 90 ms late represents 90 ms older positions. Advance along the confirmed
// route by that amount instead of slowing down, then racing to catch up.
class MotionClock {
  drift(tick, now) {
    const phase = now - tick * 50
    if (this.phase == null || Math.abs(phase - this.phase) > 450)
      this.phase = phase
    else {
      const drift = phase - this.phase
      this.phase += Math.max(-10, Math.min(6, drift * 0.08))
    }
    return Math.max(-120, Math.min(180, phase - this.phase))
  }
}

class MotionPath {
  copy(x, y) {
    return { x, y, dx: 0, dy: 0, h: [], queue: [], idle: 0 }
  }
  plan(p, now, lead, from, limit = 18) {
    const { g, up } = this.state
    const view = { ...g, up, t: 0 } // Do not run bot decision logic in a preview.
    const samples = [[p.x, p.y]]
    // At most 0.9 seconds without a new snapshot, even if the network stalls.
    for (let i = 0; i < limit && (p.auto || p.dx || p.dy || p.dash); i++) {
      E.move(view, p)
      samples.push([p.x, p.y])
    }
    this.samples = samples
    this.at = now
    this.lead = lead
    this.offsetX = this.offsetY = 0
    this.blend = 110
    if (from) {
      const to = this.sample(now)
      if (Math.hypot(from.x - to.x, from.y - to.y) < 2.5) {
        this.offsetX = from.x - to.x
        this.offsetY = from.y - to.y
        if (this.remote) {
          // Bleed off error over several frames, without stopping a walker
          // just because one position update arrived later than expected.
          const distance = Math.hypot(this.offsetX, this.offsetY)
          this.blend = to.moving
            ? Math.min(290, Math.max(105, distance * 400))
            : 90
        }
      }
    }
  }
  sample(now) {
    if (!this.samples) return
    const t = Math.max(0, now - this.at)
    const tick = Math.min((t + this.lead) / 50, this.samples.length - 1)
    const i = Math.floor(tick)
    const [x, y] = this.samples[i],
      [nx, ny] = this.samples[i + 1] || this.samples[i]
    const dx = nx - x,
      dy = ny - y
    const ease = Math.max(0, 1 - t / this.blend)
    return {
      x: x + dx * (tick - i) + this.offsetX * ease,
      y: y + dy * (tick - i) + this.offsetY * ease,
      moving: !!(dx || dy),
      dx,
      dy,
    }
  }
}

// Predict the local sprite only. Jobs, inventory, clock, and points always
// come from the teacher. The private player copy never runs a queued action.
class LocalMotion extends MotionPath {
  constructor() {
    super()
    this.serial = 0
    this.rtt = 80
    this.clock = new MotionClock()
  }
  input(m) {
    if (!this.state || !['use', 'move', 'dash'].includes(m.op)) return
    const { g, b } = this.state
    const point = this.sample(performance.now()) || g.ps[b]
    const axis = m.op === 'move' ? [m.x, m.y, !!m.blur].join('/') : null
    if (axis && this.axis === axis) return
    this.axis = axis
    const at = performance.now()
    m.trace = ++this.serial
    this.waiting = { at, trace: m.trace }
    const p = this.copy(point.x, point.y)
    if (m.op === 'move') {
      p.dx = m.x
      p.dy = m.y
    }
    if (m.op === 'dash' || m.op === 'use') {
      this.samples = null
      return
    }
    this.plan(p, at, 0)
  }
  update(s) {
    const now = performance.now()
    if (!s.g || s.phase !== 'work' || s.paused || s.resume || !s.nav) {
      this.state = this.waiting = this.samples = this.axis = null
      this.clock.phase = null
      return
    }
    if (s.g.race && this.state?.g.level !== s.g.level) {
      this.waiting = this.samples = this.axis = null
    }
    this.state = s
    const [trace, dx, dy] = s.nav
    const drift = this.clock.drift(s.g.t, now)
    const p = s.g.ps[s.b]
    if (this.waiting) {
      const age = now - this.waiting.at
      if (trace !== this.waiting.trace && age < 900) return
      if (trace === this.waiting.trace) {
        const estimate = Math.min(450, Math.max(0, age - 25))
        this.rtt = this.measured ? this.rtt * 0.75 + estimate * 0.25 : estimate
        this.measured = true
      }
      this.waiting = null
    }
    if (p.dash) {
      this.samples = null
      return
    }
    const current = this.sample(now)
    const player = this.copy(p.x, p.y)
    player.dx = dx
    player.dy = dy
    this.plan(player, now, Math.max(0, this.rtt + drift), current)
  }
}

// Every observed player has an independent path. Advance along confirmed
// waypoints, short-lived keyboard directions or dashes, never through walls.
class TeamMotion {
  constructor() {
    this.paths = []
  }
  update(s) {
    const now = performance.now()
    if (
      !s.g ||
      !Array.isArray(s.tracks) ||
      s.phase !== 'work' ||
      s.paused ||
      s.resume
    ) {
      this.paths = []
      this.clock = null
      return
    }
    if (
      this.team !== s.a ||
      this.code !== s.code ||
      this.shift !== s.shift ||
      (s.g.race && this.level !== s.g.level) ||
      s.g.t < this.tick
    ) {
      this.paths = []
      this.clock = null
    }
    this.clock ??= new MotionClock()
    const base = s.teacher ? 0 : s.viaRelay ? 45 : 20
    const lead = Math.max(0, base + this.clock.drift(s.g.t, now))
    this.team = s.a
    this.code = s.code
    this.shift = s.shift
    this.level = s.g.level
    this.tick = s.g.t
    for (const [i, p] of s.g.ps.entries()) {
      const track = s.tracks[i]
      if (i === s.b || !Array.isArray(track)) {
        this.paths[i] = null
        continue
      }
      const path = (this.paths[i] ??= new MotionPath())
      const current = path.sample(now)
      path.state = s
      path.remote = true
      const actor = path.copy(p.x, p.y)
      actor.bot = p.bot
      if (p.dash && track.length === 2) {
        actor.dash = p.dash
        ;[actor.dashX, actor.dashY] = track
      } else if (p.auto && Object.hasOwn(E.devices, p.auto)) {
        const route = track
          .slice(0, 6)
          .filter((k) => Number.isInteger(k) && k >= 0 && k < 336)
          .map((k) => [(k % 24) + 0.5, Math.floor(k / 24) + 0.5])
        actor.auto = { id: p.auto, uid: E.line(s.g, p.auto)?.uid, route }
      } else if (
        track.length === 2 &&
        track.every((v) => v === 0 || v === 1 || v === -1)
      ) {
        ;[actor.dx, actor.dy] = track
      }
      // Shorter cap for manual input, so a disconnected player stops.
      path.plan(actor, now, lead, current, actor.auto ? 18 : 8)
    }
  }
  sample(i, now) {
    return this.paths[i]?.sample(now)
  }
}

// A browser-to-browser fallback for networks where ICE cannot find a route.
// Only ephemeral public keys and random connection IDs are sent in clear.
// One MQTT connection on the teacher device serves the entire classroom.
const gateways = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
]
const utf8 = new TextEncoder(),
  decode = new TextDecoder()
const curve = { name: 'ECDH', namedCurve: 'P-256' }
async function exchange() {
  const keys = await crypto.subtle.generateKey(curve, false, ['deriveKey'])
  const pub = await crypto.subtle.exportKey('jwk', keys.publicKey)
  return {
    pub,
    async derive(other) {
      const key = await crypto.subtle.importKey('jwk', other, curve, false, [])
      return crypto.subtle.deriveKey(
        { name: 'ECDH', public: key },
        keys.privateKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
      )
    },
  }
}
// Each update is a complete, independently decodable state. Field order is
// fixed for this protocol version. The mask distinguishes null from absent.
const schemas = [
  'phase left shift mode lesson round paused resume rotate teacher a b code recovered warn up total nav tracks race',
  'shift practice up t heat lock cool events points streak best ships lost hits tries wait hot pings log bots lesson level levelAt nextLevel quick pairs duo race',
  'id n stage m next uid toy nextToy limit end need power box hit op progress owner ship scan secondPack deckAt rail travel fitted part feed cargo',
  'x y role h bot job dash auto target cd ret ping recall msg',
].map((keys) => keys.split(' '))
function packRow(obj, index) {
  const keys = schemas[index]
  const row = [0]
  for (let i = 0; i < keys.length; i++) {
    const v = obj[keys[i]]
    if (v === undefined) continue
    row[0] |= 1 << i
    row.push(v)
  }
  return row
}
function unpackRow(row, index) {
  if (!Array.isArray(row) || !Number.isSafeInteger(row[0]))
    throw Error('invalid state')
  const keys = schemas[index],
    obj = {}
  let j = 1
  for (let i = 0; i < keys.length; i++)
    if (row[0] & (1 << i)) obj[keys[i]] = row[j++]
  if (j !== row.length) throw Error('invalid state length')
  return obj
}
function compact(m) {
  if (m.phase !== 'work' || m.paused || m.resume || !m.g) return m
  return {
    state2: [
      packRow(m, 0),
      packRow(m.g, 1),
      ...m.g.lines.map((l) => packRow(l, 2)),
      ...m.g.ps.map((p) => packRow(p, 3)),
    ],
  }
}
function expand(packet) {
  if (!packet?.state2) return packet
  if (!Array.isArray(packet.state2) || packet.state2.length !== 8) return
  const [room, game, a, b, ...ps] = packet.state2
  return {
    ...unpackRow(room, 0),
    g: {
      ...unpackRow(game, 1),
      lines: [unpackRow(a, 2), unpackRow(b, 2)],
      ps: ps.map((p) => unpackRow(p, 3)),
    },
  }
}

class RelayChannel {
  constructor(bus, id, key) {
    this.bus = bus
    this.id = id
    this.address = utf8.encode(id)
    this.key = key
    this.open = true
    this.relay = true
    this.events = {}
    this.sent = 0
    this.received = 0
    this.out = this.input = Promise.resolve()
    this.up = bus.root + '/up/' + id
    this.down = bus.root + '/down/' + id
    bus.channels.set(id, this)
  }
  on(name, cb) {
    this.events[name] = cb
  }
  close() {
    if (!this.open) return
    this.open = false
    clearTimeout(this.iceLimit)
    this.pc?.close()
    if (this.bus.channels.get(this.id) === this)
      this.bus.channels.delete(this.id)
    this.events.close?.()
  }
  // If the public PeerJS directory is unreachable, use the encrypted seat
  // for a second WebRTC negotiation. The original seat keeps playing during
  // ICE gathering. Only switch once both ends have a working DataChannel.
  async negotiate(sdp) {
    if (
      !this.open ||
      !this.relay ||
      !this.seated ||
      typeof RTCPeerConnection === 'undefined'
    )
      return
    const teacher = this.bus.teacher
    if (sdp !== undefined) {
      if (
        typeof sdp !== 'string' ||
        sdp.length > 2200 ||
        !/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel\r?$/m.test(
          sdp,
        ) ||
        sdp.match(/^m=/gm)?.length !== 1
      )
        return
      if (!teacher) {
        if (this.pc?.signalingState === 'have-local-offer')
          await this.pc.setRemoteDescription({ type: 'answer', sdp })
        return
      }
    }
    if (this.pc || (teacher && !sdp)) return
    const pc = (this.pc = new RTCPeerConnection(rtcOptions.config))
    this.iceLimit = setTimeout(() => {
      if (this.relay) pc.close()
    }, 11000)
    const bind = (dc) => {
      if (this.candidate || !this.open || dc.label !== 'ns3') return dc.close()
      this.candidate = dc
      dc.binaryType = 'arraybuffer'
      dc.onopen = () => dc.send(new Uint8Array([1]))
      dc.onmessage = ({ data }) => {
        if (
          !this.open ||
          !(data instanceof ArrayBuffer) ||
          data.byteLength > (teacher ? 2800 : 65536)
        )
          return
        const bytes = new Uint8Array(data)
        if (bytes.length === 1 && bytes[0] === 1 && this.relay) {
          clearTimeout(this.iceLimit)
          this.dataChannel = dc
          this.relay = false
          this.bus.frames.delete(this.id)
          this.bus.channels.delete(this.id)
          if (!teacher) this.bus.stop()
        } else this.read(teacher ? this.up : this.down, bytes)
      }
      dc.onclose = () => {
        if (!this.relay) this.close()
      }
      if (dc.readyState === 'open') dc.onopen()
    }
    if (teacher) {
      pc.ondatachannel = (e) => bind(e.channel)
      await pc.setRemoteDescription({ type: 'offer', sdp })
    } else bind(pc.createDataChannel('ns3'))
    await pc.setLocalDescription(
      teacher ? await pc.createAnswer() : await pc.createOffer(),
    )
    if (pc.iceGatheringState !== 'complete')
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 1450)
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') {
            clearTimeout(timer)
            resolve()
          }
        }
      })
    const local = pc.localDescription?.sdp
    if (
      this.open &&
      this.relay &&
      local?.includes('a=candidate:') &&
      local.length <= 2200
    )
      this.send({ rtc: local }, true)
  }
  send(msg, urgent = false) {
    if (!this.open) return
    const topic = this.bus.teacher ? this.down : this.up
    const final = !!(msg.closed || msg.replaced)
    const reliable =
      urgent ||
      final ||
      !!(msg.auth || msg.error || msg.choices) ||
      [
        'seated',
        'join',
        'lookup',
        'restore',
        'ready',
        'use',
        'vote',
        'leave',
      ].includes(msg.op)
    const kind = msg.phase ? 'state' : msg.op
    const n = ++this.sent
    // Opt in on the seat request, so old and new Pages builds interoperate.
    if (!this.bus.teacher && (msg.op === 'join' || msg.op === 'restore'))
      msg = { ...msg, compact: 2, batch: 1, confirmSeat: 1 }
    if (this.bus.teacher && this.compact) msg = compact(msg)
    const grouped =
      this.bus.teacher &&
      this.batch &&
      !msg.paused &&
      !!(msg.state2 || msg.phase === 'count' || msg.phase === 'vote')
    const data = utf8.encode(JSON.stringify([n, msg]))
    this.out = this.out
      .then(async () => {
        if (!this.open) return
        const iv = crypto.getRandomValues(new Uint8Array(12))
        const cipher = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv, additionalData: utf8.encode(topic) },
          this.key,
          data,
        )
        const bytes = new Uint8Array(12 + cipher.byteLength)
        bytes.set(iv)
        bytes.set(new Uint8Array(cipher), 12)
        if (!this.relay) return this.dataChannel.send(bytes)
        if (grouped) return this.bus.enqueue(this, bytes, reliable, n)
        if (this.bus.teacher) this.bus.frames.delete(this.id)
        this.bus.publish(topic, bytes, reliable, kind)
        // Repeat the exact final packet while the host drains its socket.
        // The receiver deduplicates by sequence and stops on the first copy.
        if (final)
          for (const ms of [400, 1100])
            setTimeout(() => this.bus.publish(topic, bytes, true), ms)
      })
      .catch(() => this.close())
  }
  read(topic, bytes) {
    if (topic !== (this.bus.teacher ? this.up : this.down) || bytes.length < 29)
      return
    this.input = this.input
      .then(async () => {
        const data = await crypto.subtle.decrypt(
          {
            name: 'AES-GCM',
            iv: bytes.subarray(0, 12),
            additionalData: utf8.encode(topic),
          },
          this.key,
          bytes.subarray(12),
        )
        const [n, msg] = JSON.parse(decode.decode(data))
        if (!this.open || !Number.isSafeInteger(n) || n <= this.received) return
        this.received = n
        if (this.bus.teacher && (msg?.op === 'join' || msg?.op === 'restore')) {
          this.compact = msg.compact === 2
          this.batch = !this.bus.realtime && this.compact && msg.batch === 1
        }
        if (msg?.rtc && this.seated && this.relay) {
          this.negotiate(msg.rtc).catch(() => {})
          return
        }
        const decoded = this.bus.teacher ? msg : expand(msg)
        if (decoded) this.events.data?.(decoded)
      })
      .catch(() => {}) // Ignore forged or malformed public broker traffic.
  }
}
class EncryptedBus {
  async handshake(bytes) {
    if (bytes.length > 512) return
    const { id, pub } = JSON.parse(decode.decode(bytes))
    if (
      typeof id !== 'string' ||
      !/^[-a-f0-9]{36}$/.test(id) ||
      this.pending.has(id)
    )
      return
    if (!this.teacher && (this.id !== id || !this.pair || this.channels.size))
      return
    const old = this.channels.get(id)
    const reconnect =
      old && this.realtime && this.teacher && pub?.x && old.peerX !== pub.x
    if (old && !reconnect) {
      if (this.teacher && old.reply)
        this.publish(this.root + '/reply/' + id, old.reply)
      return
    }
    if (this.pending.size + this.channels.size >= 128) return
    this.pending.add(id)
    try {
      const pair = this.teacher ? await exchange() : this.pair
      const key = await pair.derive(pub)
      if (this.stopped || !this.ready) return
      if (!this.teacher) clearInterval(this.repeat)
      // A restored lease uses a fresh key. Keep the old channel until
      // the new key has been validated.
      if (reconnect) old.close()
      const ch = new RelayChannel(this, id, key)
      ch.peerX = pub.x
      this.accept(ch)
      if (this.teacher && ch.open) {
        ch.reply = JSON.stringify({ id, pub: pair.pub })
        this.publish(this.root + '/reply/' + id, ch.reply)
      }
    } finally {
      this.pending.delete(id)
    }
  }
}
class RelayBus extends EncryptedBus {
  constructor(url, code, teacher, accept, onReady) {
    super()
    this.root = 'nsfactory/v2/' + code
    this.teacher = teacher
    this.channels = new Map()
    this.pending = new Set()
    this.accept = accept
    this.id = ID()
    this.frameTopic = this.root + '/frames'
    this.lastFrameAt = 0
    this.frames = new Map()
    this.hello = this.root + '/hello'
    this.answer = this.root + '/reply/' + this.id
    const check = this.root + '/check/' + this.id
    // A broker is usable only after an authenticated TLS subscription can
    // both send and receive. The check contains no room or player data.
    const probe = () => {
      if (this.stopped || !this.client.connected) return
      if (this.probe) this.ready = false
      this.probe = ID()
      this.publish(check, this.probe)
    }
    this.client = mqtt.connect(url, {
      clientId: 'ns' + this.id.slice(0, 20),
      clean: true,
      connectTimeout: 6000,
      keepalive: 20,
      reconnectPeriod: teacher ? 2500 : 1800,
      resubscribe: false,
      queueQoSZero: false,
    })
    const client = this.client
    client.on('error', () => {})
    client.on('close', () => {
      clearTimeout(this.timer)
      this.timer = null
      this.frames.clear()
      this.ready = false
      clearInterval(this.repeat)
      for (const ch of this.channels.values()) ch.close()
    })
    client.on('connect', () => {
      const topics = teacher
        ? [this.hello, this.root + '/up/+', check]
        : [this.answer, this.root + '/down/' + this.id, this.frameTopic]
      client.subscribe(topics, { qos: 1 }, async (error, granted) => {
        if (error || this.stopped || granted?.some((v) => v.qos === 128)) return
        if (teacher) {
          clearInterval(this.repeat)
          this.repeat = setInterval(probe, 2000)
          probe()
        } else {
          const pair = await exchange()
          if (this.stopped || !client.connected) return
          this.pair = pair
          this.ready = true
          const greet = () =>
            this.publish(
              this.hello,
              JSON.stringify({ id: this.id, pub: this.pair.pub }),
            )
          clearInterval(this.repeat)
          this.repeat = setInterval(greet, 1400)
          greet()
        }
      })
    })
    client.on('message', (topic, bytes, packet) => {
      if (
        this.stopped ||
        packet.retain ||
        bytes.length > (teacher ? 2800 : 65536)
      )
        return
      if (!teacher && topic === this.frameTopic) return this.receiveFrame(bytes)
      if (teacher && topic === check && decode.decode(bytes) === this.probe) {
        clearInterval(this.repeat)
        this.probe = null
        this.ready = true
        this.repeat = setInterval(probe, 15000)
        onReady?.()
        return
      }
      if (topic === this.hello || topic === this.answer) {
        this.handshake(bytes).catch(() => {})
      } else this.channels.get(topic.split('/').at(-1))?.read(topic, bytes)
    })
  }
  // The relay sees one publication per classroom update, not a burst of
  // separate publishes. Each entry is still sealed for its original channel.
  // Queue at most one independently decodable state per seat.
  enqueue(channel, bytes, urgent, n) {
    this.frames.set(channel.id, { channel, bytes, urgent, n })
    if (this.timer) return
    const delay = Math.max(8, 110 - (Date.now() - this.lastFrameAt))
    this.timer = setTimeout(() => this.drain(), delay)
  }
  drain() {
    this.timer = null
    this.lastFrameAt = Date.now()
    let size = 0,
      batch = [],
      urgent = false
    const flush = () => {
      if (!size) return
      const bytes = new Uint8Array(size)
      let i = 0
      for (const item of batch) {
        bytes.set(item.channel.address, i)
        bytes[i + 36] = item.bytes.length >> 8
        bytes[i + 37] = item.bytes.length & 255
        bytes.set(item.bytes, i + 38)
        i += 38 + item.bytes.length
      }
      this.publish(this.frameTopic, bytes, urgent)
      size = 0
      batch = []
      urgent = false
    }
    for (const item of this.frames.values()) {
      if (!item.channel.open) continue
      const length = 38 + item.bytes.length
      if (size + length > 60000) flush()
      if (length > 60000) {
        this.publish(item.channel.down, item.bytes, item.urgent)
        continue
      }
      batch.push(item)
      size += length
      urgent ||= item.urgent
    }
    flush()
    this.frames.clear()
  }
  receiveFrame(bytes) {
    const channel = this.channels.get(this.id)
    if (!channel) return
    let i = 0
    while (i + 38 <= bytes.length) {
      const end = i + 38 + bytes[i + 36] * 256 + bytes[i + 37]
      if (end > bytes.length) return
      if (decode.decode(bytes.subarray(i, i + 36)) === this.id) {
        channel.read(channel.down, bytes.subarray(i + 38, end))
        return
      }
      i = end
    }
  }
  publish(topic, bytes, reliable = false) {
    if (!this.stopped && this.client.connected)
      this.client.publish(topic, bytes, { qos: reliable ? 1 : 0 })
  }
  stop() {
    if (this.stopped) return
    this.stopped = true
    clearTimeout(this.timer)
    this.frames.clear()
    clearInterval(this.repeat)
    for (const ch of this.channels.values()) ch.close()
    this.client.end(true)
  }
}

// Supabase publishes these two values for use in untrusted web clients.
// Privileges are enforced by the two RPCs in supabase/migrations.
const seoulURL = 'https://shhmyedidbcjhbacghqw.supabase.co'
const publishableKey = 'sb_publishable_jUihrd1aNGv_zPDRcb5Kig_0lq-T7wG'
const useSeoul =
  typeof location !== 'undefined' &&
  (location.hostname === 'dltkdwhdhkd-design.github.io' ||
    (['127.0.0.1', 'localhost'].includes(location.hostname) &&
      new URLSearchParams(location.search).get('seoul') === '1'))

async function classroomRPC(action, params, timeout = 3500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const r = await fetch(seoulURL + '/rest/v1/rpc/factory_' + action, {
      method: 'POST',
      signal: controller.signal,
      headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
      credentials: 'omit',
      cache: 'no-store',
      keepalive: !!params.p_close,
      body: JSON.stringify(params),
    })
    if (!r.ok) throw Error('Classroom service ' + r.status)
    return await r.json()
  } finally {
    clearTimeout(timer)
  }
}
const findClass = (code, client = null) =>
  classroomRPC('join', { p_code: code, p_client: client })
function reportFor(m) {
  return {
    phase: m.phase,
    round: m.round,
    teams: m.list.map((v) => [
      v.num,
      v.score,
      v.ships,
      v.lost,
      v.hits,
      Number(!!v.active),
    ]),
  }
}
function resultMatches(m, report) {
  return (
    m.phase === 'result' &&
    report?.phase === 'result' &&
    m.round === report.round &&
    m.list.length === report.teams?.length &&
    reportFor(m).teams.every((team, i) =>
      team.slice(1).every((v, j) => v === report.teams[i]?.[j + 1]),
    )
  )
}

// Serialize writes. Coalesce scores while a request is in flight and never
// wait for the database in the simulation, animation frame or movement path.
class ClassRecord {
  constructor(room, onReady) {
    this.code = room.code
    this.onReady = onReady
    this.key = crypto.subtle
      .digest('SHA-256', utf8.encode('factory:record:' + room.host))
      .then((buf) =>
        Array.from(new Uint8Array(buf), (b) =>
          b.toString(16).padStart(2, '0'),
        ).join(''),
      )
    this.last = 0
    this.next = 0
  }
  async sync(m, live = [], close = false) {
    if (this.stopped || this.busy) return
    const now = Date.now()
    if (
      !close &&
      (now < this.next ||
        (now - this.last < 8000 && this.saved === JSON.stringify(reportFor(m))))
    )
      return
    this.busy = true
    const report = close ? null : reportFor(m)
    try {
      const r = await classroomRPC('host', {
        p_code: this.code,
        p_key: await this.key,
        p_report: report,
        p_live: live,
        p_close: close,
      })
      if (this.stopped || close) return
      if (r?.busy) {
        this.stopped = true
        return 'conflict'
      }
      if (!r?.id || r.paths?.length !== 4) throw Error('Missing room')
      this.saved = JSON.stringify(report)
      this.last = Date.now()
      this.next = this.last + 650
      if (this.id !== r.id) {
        this.id = r.id
        this.onReady(r.paths)
      }
    } catch {
      this.next = Date.now() + 3000
    } finally {
      this.busy = false
      if (this.closing && !close) this.sync(null, [], true)
    }
  }
  close() {
    if (this.closing) return
    this.closing = true
    if (!this.busy) this.sync(null, [], true)
  }
}

// Supabase Realtime protocol v1. Use one socket on the host, one opaque
// broadcast topic per leased student. The same encrypted seat protocol runs
// over either relay. No roster or seat key is present in a Broadcast envelope.
class SeoulBus extends EncryptedBus {
  constructor(paths, teacher, accept, onReady, id = ID()) {
    super()
    this.paths = paths.map((p) => 'realtime:ns3:' + p)
    this.teacher = teacher
    this.id = id
    this.accept = accept
    this.onReady = onReady
    this.root = 'ns3'
    this.hello = this.root + '/hello'
    this.realtime = true
    this.channels = new Map()
    this.pending = new Set()
    this.frames = new Map()
    this.routes = new Map()
    this.lanes = new Map()
    this.connect()
  }
  connect() {
    if (this.stopped) return
    const socket = (this.socket = new WebSocket(
      seoulURL.replace('https:', 'wss:') +
        '/realtime/v1/websocket?apikey=' +
        publishableKey +
        '&vsn=1.0.0',
    ))
    this.ref = 0
    this.joined = new Set()
    this.deadline = setTimeout(() => socket.close(), 6500)
    socket.onopen = () => {
      for (const topic of this.paths)
        this.write(topic, 'phx_join', {
          config: {
            broadcast: { self: false, ack: false },
            presence: { enabled: false },
            postgres_changes: [],
            private: false,
          },
        })
      this.heartbeat = setInterval(() => {
        if (this.ping) return socket.close()
        this.ping = this.write('phoenix', 'heartbeat', {})
      }, 20000)
    }
    socket.onmessage = (e) => {
      if (this.stopped || typeof e.data !== 'string' || e.data.length > 95000)
        return
      try {
        this.receive(JSON.parse(e.data))
      } catch {}
    }
    socket.onerror = () => socket.close()
    socket.onclose = () => {
      this.cleanup()
      if (this.teacher && !this.stopped)
        this.retry = setTimeout(() => this.connect(), 3500)
    }
  }
  write(topic, event, payload) {
    if (this.socket.readyState !== 1) return
    const ref = String(++this.ref)
    const join_ref =
      topic === 'phoenix' ? undefined : String(this.paths.indexOf(topic) + 1)
    this.socket.send(JSON.stringify({ topic, event, payload, ref, join_ref }))
    return ref
  }
  receive({ event, topic, payload, ref }) {
    if (topic === 'phoenix' && event === 'phx_reply' && ref === this.ping) {
      this.ping = null
      return
    }
    if (!this.paths.includes(topic)) return
    if (
      event === 'phx_error' ||
      event === 'phx_close' ||
      payload?.status === 'error'
    )
      return this.socket.close()
    if (event === 'phx_reply' && payload.status === 'ok') {
      this.joined.add(topic)
      if (this.ready || this.joined.size !== this.paths.length) return
      clearTimeout(this.deadline)
      this.ready = true
      if (this.teacher) this.onReady()
      else this.greet().catch(() => this.socket.close())
      return
    }
    if (!this.ready || event !== 'broadcast') return
    const { event: kind, payload: body } = payload
    if (typeof body !== 'string' || body.length > (this.teacher ? 4000 : 90000))
      return
    if (kind === (this.teacher ? 'hello' : 'reply')) {
      if (body.length > 512) return
      const { id } = JSON.parse(body)
      if (!/^[-a-f0-9]{36}$/.test(id)) return
      if (this.teacher) {
        for (const [other, path] of this.routes)
          if (
            other !== id &&
            path === topic &&
            (this.channels.has(other) || this.pending.has(other))
          )
            return
        if (this.routes.has(id) && this.routes.get(id) !== topic) return
        this.routes.set(id, topic)
      }
      this.handshake(utf8.encode(body))
        .catch(() => {})
        .finally(() => {
          if (!this.channels.has(id)) this.routes.delete(id)
        })
      return
    }
    if (kind !== 'data') return
    const ch = this.teacher
      ? [...this.channels.values()].find((c) => this.routes.get(c.id) === topic)
      : this.channels.get(this.id)
    if (!ch) return
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
    ch.read(this.teacher ? ch.up : ch.down, bytes)
  }
  async greet() {
    this.pair = await exchange()
    if (!this.ready || this.stopped) return
    const greet = () =>
      this.publish(
        this.hello,
        JSON.stringify({ id: this.id, pub: this.pair.pub }),
      )
    this.repeat = setInterval(greet, 1400)
    greet()
  }
  publish(destination, bytes, reliable, kind) {
    if (!this.ready || this.stopped) return
    const topic = this.teacher
      ? this.routes.get(destination.split('/').pop())
      : this.paths[0]
    if (!topic) return
    let event = 'data',
      body = bytes
    if (typeof bytes === 'string') event = this.teacher ? 'reply' : 'hello'
    else {
      let binary = ''
      for (let i = 0; i < bytes.length; i += 8192)
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
      body = btoa(binary)
    }
    let lane = this.lanes.get(topic)
    if (!lane) this.lanes.set(topic, (lane = { times: [], queue: [] }))
    if (
      kind === 'alive' &&
      (lane.queue.length || Date.now() - lane.times.at(-1) < 800)
    )
      return
    if (kind === 'state' || kind === 'move')
      lane.queue = lane.queue.filter((e) => e.kind !== kind)
    if (lane.queue.length >= 30) return this.socket.close()
    lane.queue.push({ kind, event, body })
    this.drain(topic, lane)
  }
  // One publish and one delivery per packet. Across four leases, max
  // 4 * (6 downstream + 5 upstream) * 2 = 88 broadcast events per second.
  drain(topic, lane) {
    if (lane.timer || !this.ready) return
    const t = Date.now()
    lane.times = lane.times.filter((sent) => t - sent < 1010)
    while (lane.queue.length && lane.times.length < (this.teacher ? 6 : 5)) {
      const { event, body } = lane.queue.shift()
      this.write(topic, 'broadcast', {
        type: 'broadcast',
        event,
        payload: body,
      })
      lane.times.push(t)
    }
    if (lane.queue.length)
      lane.timer = setTimeout(
        () => {
          lane.timer = null
          this.drain(topic, lane)
        },
        Math.max(1, 1010 + lane.times[0] - t),
      )
  }
  cleanup() {
    this.ready = false
    clearTimeout(this.deadline)
    clearTimeout(this.retry)
    clearInterval(this.repeat)
    clearInterval(this.heartbeat)
    this.ping = null
    for (const lane of this.lanes.values()) clearTimeout(lane.timer)
    this.lanes.clear()
    this.routes.clear()
    for (const c of this.channels.values()) c.close()
  }
  stop() {
    if (this.stopped) return
    this.stopped = true
    this.cleanup()
    this.socket.close()
  }
}

// Only the teacher owns an instance of the shared simulation in a class.
// A student's DataChannel is bound to one server-side seat, never to the host.
const prefix = 'nsfactory-27820-v1-'
const rtcOptions = {
  config: {
    iceServers: [
      {
        urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'],
      },
    ],
  },
}
const savedRoom = 'ns-classroom-v1'
const pendingSeat = 'ns-pending-seat'
const ID = () => crypto.randomUUID()
const time = () => Date.now()
// No HTML or quoted attributes belong to the game protocol. Treat remote hosts
// as untrusted even when a student received a plausible-looking room number.
function validMessage(msg, code) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return false
  const wire = JSON.stringify(msg)
  if (wire.length > 64000 || /[<>&'\x60]|\\["]/.test(wire)) return false
  if (msg.auth && (typeof msg.auth !== 'string' || msg.code !== code))
    return false
  if (
    msg.phase &&
    (!['lobby', 'work', 'count', 'vote', 'result'].includes(msg.phase) ||
      msg.teacher ||
      msg.code !== code ||
      !Number.isInteger(msg.a) ||
      !Number.isInteger(msg.b))
  )
    return false
  return true
}

return class FactoryLink {
  constructor() {
    this.readyState = 1
    this.links = new Map()
    this.samples = new WeakMap()
    this.nextTick = 0
    this.loop = setInterval(() => this.pulse(), 50)
    this.count = 0
    this.serial = 0
    this.epoch = 0
    this.online = () => {
      if (this.recoverable) this.retryStudent()
      else if (!this.teacher && this.joined && time() - this.lastRx > 1500)
        this.lost?.()
      else if (this.resumePending) this.resumePending()
    }
    window.addEventListener('online', this.online)
    this.pageExit = () => {
      this.backup()
      this.stop()
    }
    window.addEventListener('pagehide', this.pageExit, { once: true })
    queueMicrotask(() => this.onopen?.())
  }
  message(m) {
    if (m.phase && typeof document !== 'undefined') {
      this.teamMotion ??= new TeamMotion()
      this.teamMotion.update(m)
    }
    this.onmessage?.({ data: JSON.stringify(m) })
  }
  notify(notice) {
    this.message({ notice })
  }
  teardown() {
    this.epoch++
    clearTimeout(this.deadline)
    clearTimeout(this.retry)
    clearTimeout(this.fallback)
    clearTimeout(this.cloudDelay)
    clearTimeout(this.leaseRetry)
    this.recoverable = this.resumePending = null
    this.confirmed = false
    this.sample = null
    clearTimeout(this.fetchResult)
    clearInterval(this.readyRetry)
    this.place = this.readyValue = this.desiredReady = undefined
    if (this.record && !this.record.closing) this.record.stopped = true
    this.record =
      this.cloud =
      this.roomID =
      this.verified =
      this.checkRound =
        null
    clearInterval(this.resend)
    this.hadStudents = false
    this.autoPaused = false
    for (const bus of this.buses || []) bus.stop()
    this.buses = null
    this.peer?.destroy()
    this.peer = null
    for (const conn of this.links.keys())
      if (conn.pc && !conn.relay) conn.close()
    if (this.channel?.pc && !this.channel.relay) this.channel.close()
    this.links.clear()
    this.lastMove = null
    this.motion = this.teamMotion = null
    this.channel = null
    this.host = null
    this.game = null
    this.busy = false
    this.joined = false
    this.studentKey = undefined
    this.teacher = false
    this.pending = null
  }
  cancelPending() {
    if (!this.host && !this.joined) this.teardown()
  }
  stop() {
    this.readyState = 3
    clearInterval(this.loop)
    window.removeEventListener('online', this.online)
    window.removeEventListener('pagehide', this.pageExit)
    this.teardown()
  }
  fail(text, restore = false) {
    this.teardown()
    if (restore) this.message({ replaced: true })
    this.message({ error: text })
  }
  backup() {
    if (!this.teacher || !this.host?.r) return
    const data = this.game.exportState()
    if (!data) return
    try {
      sessionStorage.setItem(savedRoom, JSON.stringify(data))
    } catch {
      if (!this.warned)
        this.notify('이 브라우저에서는 새로고침 복구를 지원하지 않습니다.')
      this.warned = true
    }
  }
  send(raw) {
    const m = JSON.parse(raw)
    if (this.host?.r) {
      this.game.until(time())
      this.game.run(this.host, { serial: ++this.serial, ops: [m] })
      if (['resume', 'start', 'again', 'end'].includes(m.op))
        this.autoPaused = false
      this.flush()
      if (['seat', 'kick', 'release', 'lockSeats', 'unblock'].includes(m.op))
        this.backup()
      return
    }
    if (this.channel?.open && this.joined) {
      // Direction changes go straight out. A held key only needs enough
      // repeats to maintain the simulation's 350 ms input lease.
      if (this.channel.relay && m.op === 'move' && !m.blur && (m.x || m.y)) {
        const t = time()
        if (
          this.lastMove?.x === m.x &&
          this.lastMove.y === m.y &&
          t - this.lastMove.at < 170
        )
          return
        this.lastMove = { x: m.x, y: m.y, at: t }
      } else this.lastMove = null
      // Only teachers advertising explicit state support can safely
      // receive retries. Older builds toggle instead of setting a value.
      if (m.op === 'ready' && this.readyValue !== undefined) {
        m.value = this.desiredReady = !this.readyValue
        clearInterval(this.readyRetry)
        let left = 5
        this.readyRetry = setInterval(() => {
          if (!left-- || !this.channel?.open)
            return clearInterval(this.readyRetry)
          this.channel.send(m)
        }, 850)
      }
      this.motion?.input(m)
      this.channel.send(m)
      return
    }
    if (this.busy) return
    if (m.op === 'practice') {
      this.teardown()
      this.game = simulation(null, null, time())
      this.host = this.game.connect(m)
      this.game.exportState()
      this.host.messages = [{ auth: 'practice', code: 'local' }]
      this.flush()
    } else if (m.op === 'create') {
      this.teardown()
      this.startHost(m)
    } else if (m.op === 'restore' && m.code === 'local')
      this.message({ closed: true })
    else if (['join', 'lookup', 'restore'].includes(m.op)) {
      if (!/^\d{4}(?:\d{2})?$/.test(m.code))
        return this.message({
          error: '방 번호를 확인하세요. 새 방은 여섯 자리입니다.',
        })
      if (m.op === 'join') {
        // Keep the request identity until the grant arrives. Even a second
        // form submission or reload after a lost grant must reuse one seat.
        m.ticket = ID()
        try {
          const old = JSON.parse(sessionStorage.getItem(pendingSeat) || 'null')
          if (
            old?.code === m.code &&
            old.name === m.name &&
            time() - old.at < 120000
          )
            m.ticket = old.ticket
          sessionStorage.setItem(
            pendingSeat,
            JSON.stringify({
              code: m.code,
              name: m.name,
              ticket: m.ticket,
              at: time(),
            }),
          )
        } catch {}
      }
      if (this.channel?.open && this.code === m.code && m.op !== 'restore') {
        return this.requestSeat(m)
      }
      if (m.op === 'restore') {
        let saved
        try {
          saved = JSON.parse(sessionStorage.getItem(savedRoom))
        } catch {}
        if (saved?.room.host === m.key && saved.room.code === m.code) {
          this.teardown()
          return this.startHost(m, saved)
        }
        if (m.owner)
          return this.fail('교사 탭의 저장 기록을 찾지 못했습니다.', true)
      }
      this.teardown()
      this.connectStudent(m)
    }
  }
  async startHost(m, saved, attempt = 0) {
    const t = time()
    if (saved) {
      saved.room.time = t
      saved.room.paused = ['work', 'vote', 'count'].includes(saved.room.phase)
      saved.room.resume = 0
    }
    const game = simulation(saved, null, t)
    if (saved) for (const seat of [...game.clients.values()]) game.detach(seat)
    const host = game.connect(m)
    if (!host.r) return this.fail('방 복구에 실패했습니다.', true)
    const epoch = ++this.epoch
    const current = () => epoch === this.epoch
    this.busy = true
    this.buses = []
    this.notify(
      saved
        ? '같은 방과 자리를 복구하고 있어요…'
        : '수업 방을 열고 연결 상태를 확인하고 있어요…',
    )
    // A verified broker is enough to open a room even if the PeerJS
    // directory is unreachable. Never allocate seats on a half-open route.
    const activate = () => {
      if (!current() || this.host) return
      clearTimeout(this.deadline)
      this.busy = false
      this.teacher = true
      this.game = game
      this.host = host
      host.r.time = time()
      this.flush()
      this.backup()
    }
    const accept = (conn) => {
      if (!current() || !host.r || this.links.size >= 144) return conn.close()
      activate()
      this.accept(conn)
    }
    this.deadline = setTimeout(() => {
      if (current() && !this.host)
        this.fail(
          '수업 방을 열 수 없어요. 네트워크를 확인하고 다시 시도하세요.',
          !!saved,
        )
    }, 14000)
    if (useSeoul && host.r.code.length === 6) {
      const record = (this.record = new ClassRecord(host.r, (paths) => {
        if (!current() || record.closing) return
        this.cloud?.stop()
        this.buses = this.buses.filter((b) => !b.realtime)
        this.cloud = new SeoulBus(paths, true, accept, activate)
        this.buses.push(this.cloud)
      }))
      const initial = {
        phase: host.r.phase,
        round: host.r.round,
        list: game.standings(),
      }
      const status = await record.sync(initial)
      if (!current()) return
      if (status === 'conflict') {
        if (saved || attempt >= 4)
          return this.fail(
            '이미 사용 중인 방 번호입니다. 새 수업 방을 열어 주세요.',
            !!saved,
          )
        this.teardown()
        return this.startHost(m, null, attempt + 1)
      }
    }
    if (typeof mqtt !== 'undefined') {
      for (const url of gateways) {
        try {
          this.buses.push(
            new RelayBus(url, host.r.code, true, accept, activate),
          )
        } catch {}
      }
    }
    if (typeof Peer === 'undefined') return
    const directory = () => {
      if (!current()) return
      let peer
      try {
        peer = this.peer = new Peer(prefix + host.r.code, rtcOptions)
      } catch {
        return
      }
      const active = () => current() && peer === this.peer
      peer.on('open', () => {
        if (active()) activate()
      })
      peer.on('connection', (conn) => (active() ? accept(conn) : conn.close()))
      peer.on('error', (err) => {
        if (!active()) return
        if (
          err.type === 'unavailable-id' &&
          !saved &&
          !this.host &&
          attempt < 4
        ) {
          this.teardown()
          this.startHost(m, null, attempt + 1)
          return
        }
        if (peer.destroyed || peer.disconnected) retry()
      })
      function retry() {
        if (!active()) return
        clearTimeout(link.retry)
        link.retry = setTimeout(() => {
          if (!active()) return
          if (peer.destroyed) return directory()
          if (peer.disconnected) {
            try {
              peer.reconnect()
            } catch {
              retry()
            }
          }
        }, 2500)
      }
      peer.on('disconnected', retry)
    }
    const link = this
    directory()
  }
  // Report only from visible gameplay. Pauses, lobbies and hidden tabs
  // must not count towards a phone's frame rate or its update gaps.
  heartbeat(t) {
    const msg = { op: 'alive' }
    const s = this.sample
    if (s && t - s.start >= 800 && !document.hidden) {
      msg.fps = Math.round((1000 * s.frames) / (t - s.start))
      msg.gap = Math.max(s.gap, t - s.last)
      s.start = t
      s.frames = s.gap = 0
    }
    this.channel.send(msg)
  }
  // Keep these observations on the teacher tab, outside saved game state.
  quality() {
    const live = new Map()
    for (const [conn, client] of this.links) {
      if (client.ws?.r && !client.waitSeat)
        live.set(client.ws.key, [conn, client])
    }
    const rows = []
    this.host?.r?.teams.forEach((team, i) =>
      team.seats.forEach((seat, j) => {
        if (!seat.name) return
        const [conn, client] = live.get(seat.key) || []
        const sample = this.samples.get(seat)
        rows.push({
          team: i + 1,
          seat: j + 1,
          name: seat.name,
          route: !conn
            ? '끊김'
            : time() - client.last > 4500
              ? '응답 대기'
              : !conn.relay
                ? '직접'
                : conn.bus?.realtime
                  ? '서울'
                  : '보조',
          fps: sample?.fps,
          gap: sample?.gap,
          returns: sample?.returns || 0,
        })
      }),
    )
    return rows
  }
  accept(conn) {
    const client = { last: time(), rate: 0, window: time(), serial: 0 }
    this.links.set(conn, client)
    const drop = () => {
      if (!this.links.delete(conn)) return
      if (client.ws) this.game?.detach(client.ws)
      conn.close()
    }
    conn.on('close', drop)
    conn.on('error', drop)
    conn.on('data', (m) => {
      if (!this.links.has(conn) || !this.host?.r) return
      if (!m || typeof m.op !== 'string' || JSON.stringify(m).length > 2048)
        return drop()
      if (m.op === 'join' && typeof m.name !== 'string') return drop()
      if (m.op === 'ping' && m.n !== undefined && m.n !== 0 && m.n !== 1) return
      const t = time()
      if (t - client.window >= 1000) {
        client.rate = 0
        client.window = t
      }
      if (++client.rate > 60) return drop()
      client.last = t
      if (m.op === 'alive') {
        if (
          client.ws?.r &&
          client.sample &&
          Number.isInteger(m.fps) &&
          m.fps >= 0 &&
          m.fps <= 240 &&
          Number.isInteger(m.gap) &&
          m.gap >= 0 &&
          m.gap <= 60000
        ) {
          client.sample.fps = m.fps
          client.sample.gap = Math.max(client.sample.gap || 0, m.gap)
        }
        return
      }
      if (!client.ws) {
        if (
          !['lookup', 'join', 'restore'].includes(m.op) ||
          m.code !== this.host.r.code ||
          (m.roomID && this.record?.id && m.roomID !== this.record.id) ||
          m.key === this.host.key
        )
          return drop()
        const seat = this.game.connect(m)
        if (seat.r) {
          client.ws = seat
          const slot = seat.r.teams[seat.view].seats.find(
            (s) => s.key === seat.key,
          )
          if (slot) {
            const stats = this.samples.get(slot)
            client.sample = stats || { returns: 0 }
            if (stats) stats.returns++
            this.samples.set(slot, client.sample)
          }
          client.ticket = m.ticket
          // Avoid sending a newer position before the student receives
          // their reliable seat grant. Different MQTT QoS levels can race.
          client.waitSeat = conn.relay && m.confirmSeat === 1
          this.hadStudents = true
          this.backup()
        } else client.lookup = true
        for (const msg of seat.messages.splice(0)) conn.send(msg)
        if (seat.r && !client.waitSeat)
          conn.send(this.game.output(seat).messages.at(-1))
      } else if (client.ws.r) {
        // A lost acknowledgement is retried on the same channel. Never
        // execute an input twice or create another seat for a retry.
        if (m.op === 'join' || m.op === 'restore') {
          if (
            (m.op === 'restore' && m.key === client.ws.key) ||
            (m.op === 'join' && client.ticket && m.ticket === client.ticket)
          ) {
            conn.send({ auth: client.ws.key, code: client.ws.r.code })
            if (!client.waitSeat)
              conn.send(this.game.output(client.ws).messages.at(-1))
          }
          return
        }
        if (m.op === 'seated') {
          if (client.waitSeat) {
            conn.seated = true
            client.waitSeat = false
            conn.send(this.game.output(client.ws).messages.at(-1))
          }
          return
        }
        this.game.until(t)
        this.game.run(client.ws, { serial: ++client.serial, ops: [m] })
        if (Number.isSafeInteger(m.trace)) client.ws.trace = m.trace
        if (this.host.r?.phase === 'work') {
          if (m.op === 'move') {
            const axis = [m.x, m.y, !!m.blur].join('/')
            if (axis !== client.axis) client.fast = true
            client.axis = axis
          } else if (['use', 'dash', 'return', 'ping'].includes(m.op)) {
            client.fast = true
            client.axis = null
          }
        }
        if (!client.ws.r) {
          for (const msg of client.ws.messages.splice(0)) conn.send(msg)
          setTimeout(drop, conn.relay ? 2200 : 200)
        }
      }
    })
  }
  // Reuse the original join ticket if the first seat confirmation was lost.
  requestSeat(m) {
    this.busy = true
    this.pending = m
    if (this.roomID) m.roomID = this.roomID
    else delete m.roomID
    this.notify(
      m.op === 'restore'
        ? '기존 자리를 확인하고 있어요…'
        : '교사에게 입장을 요청했어요…',
    )
    clearTimeout(this.deadline)
    this.deadline = setTimeout(this.lost, 6500)
    clearInterval(this.resend)
    this.resend = setInterval(() => {
      if (this.busy && this.channel?.open) this.channel.send(m)
    }, 1600)
    this.channel.send(m)
  }
  retryStudent() {
    const request = this.recoverable
    if (!request || this.joined || this.host) return
    this.teardown()
    this.connectStudent(request)
  }
  connectStudent(m, attempt = 0) {
    const epoch = ++this.epoch
    const current = () => epoch === this.epoch
    this.busy = true
    this.code = m.code
    this.pending = m
    this.buses = []
    if (!attempt)
      this.notify(
        m.op === 'restore'
          ? '자리에 다시 연결하고 있어요…'
          : '교사와 연결할 수 있는 경로를 찾고 있어요…',
      )
    const lost = () => {
      if (!current()) return
      const joined = this.joined,
        key = this.studentKey
      const request = joined
        ? { op: 'restore', key, code: m.code }
        : this.pending
      const resume = request.op === 'restore'
      const next = this.confirmed ? 0 : attempt + 1
      const tries = resume ? 4 : 3
      this.teardown()
      if (next < tries) {
        this.busy = true
        this.notify(
          (resume ? '기존 자리로 복귀 중' : '다른 경로로 다시 연결 중') +
            ' · ' +
            (next + 1) +
            '/' +
            tries,
        )
        // Spread classroom retries out when the access point comes back.
        this.resumePending = () => {
          clearTimeout(this.retry)
          this.resumePending = null
          this.connectStudent(request, next)
        }
        this.retry = setTimeout(
          this.resumePending,
          250 + next * 270 + Math.random() * 500,
        )
      } else {
        this.recoverable = request
        this.message({ connectionTimeout: true, resume })
      }
    }
    const seoul = useSeoul && m.code.length === 6
    if (seoul && typeof Peer !== 'undefined')
      findClass(m.code)
        .then((r) => {
          if (current() && r?.id) this.roomID = r.id
        })
        .catch(() => {})
    this.lost = lost
    this.deadline = setTimeout(lost, attempt ? 12000 : 9500)
    // Probe with a read-only lookup first. A WebSocket open or public-key
    // response alone does not mean commands can reach the teacher.
    const probe = (conn) => {
      if (!current() || this.channel) return conn.close()
      const dropped = () => {
        if (this.channel === conn) lost()
      }
      conn.on('close', dropped)
      conn.on('error', dropped)
      conn.on('data', (msg) => {
        if (!current() || !msg || (this.channel && this.channel !== conn))
          return
        if (!validMessage(msg, this.code)) {
          if (this.channel === conn)
            this.fail('수업 방의 응답이 올바르지 않습니다.', true)
          else conn.close()
          return
        }
        if (!this.channel) {
          if (!Array.isArray(msg.choices)) return
          this.channel = conn
          clearTimeout(this.cloudDelay)
          clearTimeout(this.leaseRetry)
          clearTimeout(this.fallback)
          for (const bus of this.buses) if (bus !== conn.bus) bus.stop()
          if (conn.relay) this.peer?.destroy()
          this.lastRx = time()
          if (m.op !== 'lookup') return this.requestSeat(m)
        }
        this.lastRx = time()
        if (msg.phase && !this.joined) return
        if (
          msg.phase ||
          msg.error ||
          (msg.choices && this.pending.op === 'lookup')
        ) {
          clearTimeout(this.deadline)
          clearInterval(this.resend)
          this.busy = false
        }
        if (msg.closed || msg.replaced) {
          if (msg.kicked) {
            try {
              sessionStorage.removeItem(pendingSeat)
            } catch {}
          }
          this.teardown()
          this.message(msg)
          return
        }
        if (msg.auth) {
          if (conn.relay) conn.send({ op: 'seated' })
          if (this.joined) return
          if (conn.bus?.realtime) {
            try {
              sessionStorage.setItem('ns-seoul', JSON.stringify(this.lease))
            } catch {}
          }
          try {
            sessionStorage.removeItem(pendingSeat)
          } catch {}
          this.studentKey = msg.auth
          this.joined = true
          if (conn.relay && seoul) {
            conn.seated = true
            conn.negotiate().catch(() => {})
          }
          msg.student = true
        }
        if (msg.choices && this.pending.op !== 'lookup') return
        if (msg.phase) {
          const place = msg.a * 4 + msg.b
          if (this.place !== undefined && this.place !== place) {
            clearInterval(this.readyRetry)
            this.desiredReady = undefined
            this.lastMove = this.motion = this.teamMotion = null
          }
          this.place = place
          this.confirmed = true
          if (
            typeof document !== 'undefined' &&
            !document.hidden &&
            msg.phase === 'work' &&
            !msg.paused &&
            !msg.resume
          ) {
            const t = time()
            const s = (this.sample ??= { start: t, last: t, frames: 0, gap: 0 })
            s.gap = Math.max(s.gap, t - s.last)
            s.last = t
          } else this.sample = null
          this.readyValue =
            msg.phase === 'lobby' && msg.readySet
              ? msg.seats?.[msg.a]?.[msg.b]?.[2]
              : undefined
          if (
            this.readyValue === undefined ||
            this.readyValue === this.desiredReady
          ) {
            clearInterval(this.readyRetry)
            this.desiredReady = undefined
          }
          msg.viaRelay = !!conn.relay
          msg.seoulRelay = !!(conn.relay && conn.bus?.realtime)
          if (seoul && msg.phase === 'result') {
            this.checkResult(msg, current)
            msg.synced = this.verified === msg.round
          } else if (msg.phase !== 'result') {
            this.verified = null
            this.checkRound = null
            clearTimeout(this.fetchResult)
          }
          if (typeof document !== 'undefined') {
            this.motion ??= new LocalMotion()
            this.motion.update(msg)
          }
        }
        this.message(msg)
      })
      const lookup = () => {
        if (!current() || this.channel || !conn.open) return
        conn.send({ op: 'lookup', code: m.code, roomID: this.roomID })
        setTimeout(lookup, 1600)
      }
      lookup()
    }
    const backup = () => {
      if (
        !current() ||
        this.channel ||
        this.buses.some((b) => !b.realtime) ||
        typeof mqtt === 'undefined'
      )
        return
      this.notify('다른 중계 경로로 교사 응답을 확인하고 있어요…')
      for (const url of gateways) {
        try {
          this.buses.push(new RelayBus(url, m.code, false, probe))
        } catch {}
      }
    }
    let requested = false
    const relay = () => {
      if (!current() || this.channel || requested) return
      requested = true
      if (!seoul) return backup()
      // A new admission after removal can reuse this tab's relay lane,
      // even after reload. The lane grants no seat or restore permissions.
      let previous = this.lease
      if (previous?.code !== m.code)
        try {
          previous = JSON.parse(sessionStorage.getItem('ns-seoul'))
        } catch {}
      const id = previous?.code === m.code && previous.id ? previous.id : ID()
      this.lease = { id, code: m.code }
      this.notify('서울 중계 서버로 교사에게 연결하고 있어요…')
      this.cloudDelay = setTimeout(backup, attempt ? 100 : 850)
      // A previous classroom or tab can briefly hold all four leases.
      // Recheck while MQTT and WebRTC are being probed, without requiring
      // a new room, socket identity or a full timeout first.
      const reserve = async (count) => {
        if (!current() || this.channel) return
        let r
        try {
          r = await findClass(m.code, id)
        } catch {}
        if (!current() || this.channel) return
        if (r?.id) this.roomID = r.id
        if (r?.path) {
          try {
            this.buses.push(new SeoulBus([r.path], false, probe, null, id))
            return
          } catch {}
        }
        backup()
        if (count < 3)
          this.leaseRetry = setTimeout(
            () => reserve(count + 1),
            850 * 2 ** count + Math.random() * 380,
          )
      }
      reserve(0)
    }
    this.fallback = setTimeout(relay, attempt ? 0 : seoul ? 300 : 420)
    if (typeof Peer === 'undefined') return relay()
    try {
      const peer = (this.peer = new Peer('nsplayer-' + ID(), rtcOptions))
      peer.on('error', relay)
      peer.on('open', () => {
        if (!current() || this.channel) return
        const conn = peer.connect(prefix + m.code, {
          serialization: 'json',
          reliable: true,
        })
        if (!conn) return relay()
        conn.on('open', () => probe(conn))
        conn.on('error', relay)
        conn.on('close', relay)
      })
    } catch {
      relay()
    }
  }
  checkResult(m, current) {
    if (this.checkRound === m.round) return
    this.checkRound = m.round
    const check = async () => {
      let room
      try {
        room = await findClass(m.code)
      } catch {}
      if (!current() || this.checkRound !== m.round) return
      if (
        room &&
        (!this.roomID || room.id === this.roomID) &&
        resultMatches(m, room.report)
      ) {
        this.verified = m.round
        this.message({ ...m, synced: true })
        return
      }
      if (tries < 7)
        this.fetchResult = setTimeout(
          check,
          Math.min(15000, 1000 * 2 ** tries++),
        )
    }
    let tries = 0
    this.fetchResult = setTimeout(check, 650 + Math.random() * 900)
  }
  flush(partial = false) {
    if (!this.host) return
    const t = time()
    let standings
    const idle =
      this.host.r &&
      (this.host.r.paused || ['lobby', 'result'].includes(this.host.r.phase))
    // Forward turns, starts, arrivals, inventory changes and job starts to
    // the whole affected team. Normal position refreshes stay rate limited.
    const actions =
      !idle && this.host.r?.phase === 'work'
        ? this.host.r.teams.map((team) =>
            team.g?.ps
              .map((p) =>
                [
                  p.dx,
                  p.dy,
                  p.auto?.id,
                  p.job?.id,
                  p.h.join(''),
                  !!p.dash,
                ].join('/'),
              )
              .join('|'),
          )
        : null
    for (const [conn, client] of this.links) {
      const seat = client.ws
      if (!seat || !conn.open || (client.waitSeat && seat.r)) continue
      const action = actions?.[seat.view]
      const changed = action && action !== client.action
      const fast =
        (client.fast && t - client.sentAt >= 45) ||
        (changed && t - client.sentAt >= 85)
      if (partial && !fast && (!conn.relay || idle || t - client.sentAt < 185))
        continue
      if (
        conn.relay &&
        !idle &&
        seat.r &&
        !fast &&
        t - client.sentAt < 185 &&
        client.lastPhase === seat.r.phase
      )
        continue
      if (conn.dataChannel?.bufferedAmount > 32000 && seat.r) continue
      client.action = action
      client.fast = false
      client.lastPhase = seat.r?.phase
      if (!idle) client.sentAt = t
      if (seat.r) standings ??= this.game.standings()
      for (const m of this.game.output(seat, standings).messages) {
        // Send changes immediately. When idle, refresh unchanged snapshots
        // once every two seconds to keep both ends aware of the connection.
        if (m.phase && idle) {
          const snapshot = JSON.stringify(m)
          if (snapshot === client.lastSnapshot && t - client.sentAt < 2000)
            continue
          client.lastSnapshot = snapshot
          client.sentAt = t
        } else client.lastSnapshot = null
        if (conn.relay) conn.send(m, !!changed && m.phase === 'work')
        else conn.send(m)
        if (m.kicked)
          setTimeout(
            () => {
              if (this.links.delete(conn)) conn.close()
            },
            conn.relay ? 2200 : 200,
          )
      }
    }
    if (partial) return
    for (const m of this.game.output(this.host, standings).messages) {
      if (m.phase && this.teacher) {
        const seats = [...this.links.entries()].filter(([_, v]) => v.ws?.r)
        const seoul = seats.filter(([c]) => c.relay && c.bus?.realtime)
        if (this.record) {
          this.record.sync(m, this.cloud ? [...this.cloud.channels.keys()] : [])
          m.synced =
            this.record.saved === JSON.stringify(reportFor(m)) &&
            t - this.record.last < 20000
        }
        m.network = {
          seoul: seoul.length,
          synced: !!this.record?.last && t - this.record.last < 20000,
          seoulReady: !!this.cloud?.ready,
          direct: !!this.peer?.open,
          relays: this.buses.filter((bus) => bus.ready).length,
          viaRelay: seats.filter(([c]) => c.relay).length,
          online: seats.length,
          autoPaused: this.autoPaused,
        }
      }
      if (m.auth && this.teacher) m.owner = true
      this.message(m)
    }
    if (!this.host.r) {
      this.record?.close()
      sessionStorage.removeItem(savedRoom)
      setTimeout(
        () => {
          if (this.host && !this.host.r) this.teardown()
        },
        this.teacher ? 2400 : 180,
      )
    }
  }
  // Timers may be delayed for seconds under browser scheduling pressure.
  // Let animation frames share the same deadline. No catch-up broadcasts.
  pulse() {
    const t = time()
    if (t < this.nextTick && this.nextTick - t < 1000) return
    this.nextTick = Math.max(t + 10, Math.min(t + 50, this.nextTick + 50))
    this.tick()
  }
  tick() {
    const t = time()
    this.count++
    if (this.host?.r) {
      const room = this.host.r
      if (
        this.teacher &&
        this.hadStudents &&
        !room.paused &&
        ['work', 'vote', 'count'].includes(room.phase) &&
        ![...this.links.values()].some((c) => c.ws?.r && t - c.last < 8000)
      ) {
        this.autoPaused = true
        this.game.run(this.host, {
          serial: ++this.serial,
          ops: [{ op: 'pause' }],
        })
        this.backup()
      }
      this.game.until(t)
      this.flush(this.teacher && this.count % 2 === 1)
      if (this.count % 20 === 0) {
        this.backup()
        for (const [conn, client] of this.links)
          if (
            t - client.last >
            (client.ws ? 12000 : client.lookup ? 45000 : 12000)
          ) {
            if (client.ws) this.game.detach(client.ws)
            this.links.delete(conn)
            conn.close()
          }
      }
    } else if (!this.joined && this.channel?.open && !this.busy) {
      if (this.count % 40 === 0) this.channel.send({ op: 'alive' })
    } else if (this.joined && this.channel?.open) {
      if (t - this.lastRx > 6200) this.lost()
      else if (this.count % 30 === 0) this.heartbeat(t)
    }
  }
}

})()

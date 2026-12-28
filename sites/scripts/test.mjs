import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
import vm from 'node:vm'
let db = new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_rooms.sql', 'utf8'))
let env = {
  TEACHER_PIN: 'TEST',
  DB: {
    prepare(sql) {
      return {
        bind(...args) {
          let s = db.prepare(sql)
          return {
            first: async () => s.get(...args),
            all: async () => ({ results: s.all(...args) }),
            run: async () => ({ meta: s.run(...args) }),
          }
        },
      }
    },
  },
}
let fake = Date.now()
Date.now = () => fake
let url = 'https://localhost/'
for (let f of ['art.js', 'app.js'])
  new vm.Script(await (await worker.fetch(new Request(url + f), env)).text())
let n = 0
async function packet(session, ...ops) {
  const r = await worker.fetch(
    new Request(url + 'api/play', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        session,
        ops,
        coordinator: true,
        serial: ++n,
        code,
      }),
    }),
    env,
  )
  const m = await r.json()
  return [m.session, m.messages.at(-1)]
}
let code
assert.ok((await packet(null, { op: 'create' }))[1].error)
let [teacher, s] = await packet(null, {
  op: 'create',
  pin: 'TEST',
  n: 8,
  rotate: true,
})
code = s.code
assert.ok(s.teacher)
let students = []
for (let i = 0; i < 32; i++)
  students.push(
    (
      await packet(null, {
        op: 'join',
        code,
        name: '학생' + i,
        a: i >> 2,
        b: i % 4,
      })
    )[0],
  )
assert.equal(new Set(students).size, 32)
await packet(teacher, { op: 'start' })
fake += 3000
let [, a] = await packet(teacher)
assert.equal(a.phase, 'work')
async function takePlate(input) {
  for (const [x, y, duration] of [
    [-1, 0, 250],
    [0, -1, 300],
    [0, -1, 300],
    [0, -1, 150],
    [0, 0, 50],
  ]) {
    await input({ op: 'move', x, y })
    fake += duration
  }
  await input({ op: 'use', id: 'P', seq: 1 })
}
await takePlate((m) => packet(students[0], m))
for (let j = 0; j < 12; j++) {
  fake += 100
  await packet(teacher)
}
assert.deepEqual((await packet(students[0]))[1].g.ps[0].h, ['P'])
await packet(teacher, { op: 'pause' })
assert.equal((await packet(students[31]))[1].paused, true)
assert.equal((await packet(teacher, { op: 'end' }))[1].all.length, 8)
await packet(teacher, { op: 'close' })
assert.equal(db.prepare('SELECT count(*) n FROM rooms').get().n, 0)
console.log('Worker SQLite classroom test passed')
// Exercise the actual client polling adapter with the same Worker and an isolated DB.
const clientSource = await (
  await worker.fetch(new Request(url + 'app.js'), env)
).text()
const SandboxLink = vm.runInNewContext(
  clientSource.slice(0, clientSource.indexOf('const $ =')) + '\nGameLink',
  {
    crypto: globalThis.crypto,
    queueMicrotask,
    Date,
    AbortSignal,
    setTimeout: () => 0,
    clearTimeout: () => {},
    fetch: (path, options) =>
      worker.fetch(new Request(new URL(path, url), options), env),
  },
)
async function channel() {
  const link = new SandboxLink()
  link.onopen = () => {}
  link.onclose = () => {
    throw Error('closed unexpectedly')
  }
  link.onmessage = (e) => {
    let msg = JSON.parse(e.data)
    if (msg.phase) link.state = msg
  }
  await Promise.resolve()
  return link
}
async function sendTo(link, m) {
  if (m) link.send(JSON.stringify(m))
  else await link.poll()
  while (link.busy) await new Promise((resolve) => setTimeout(resolve, 0))
  return link.state
}
let coach = await channel(),
  student = await channel(),
  solo = await channel()
assert.equal((await sendTo(solo, { op: 'practice', role: 0 })).mode, 'practice')
await takePlate((m) => sendTo(solo, m))
fake += 1500
assert.deepEqual((await sendTo(solo)).g.ps[0].h, ['P'])
await sendTo(coach, { op: 'create', pin: 'TEST', n: 2 })
await sendTo(student, { op: 'join', code: coach.code, name: '작업자' })
await sendTo(coach, { op: 'start' })
fake += 3500
await sendTo(coach)
await takePlate((m) => sendTo(student, m))
fake += 1400
await sendTo(coach)
assert.deepEqual((await sendTo(student)).g.ps[0].h, ['P'])
await sendTo(coach, { op: 'close' })
console.log('HTTP adapter and browser practice passed')

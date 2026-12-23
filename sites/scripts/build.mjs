import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync as mkdir,
  cpSync,
} from 'node:fs'
const src = (f) =>
  read(
    (['bridge.js', 'transport.js', 'worker.js'].includes(f)
      ? 'source/'
      : '../') + f,
    'utf8',
  )
const section = (s, x, y) => s.slice(s.indexOf(x), s.indexOf(y))
const engine = src('engine.js')
  .replace("require('./map.json')", src('map.json'))
  .replace("require('./rules.json')", src('rules.json'))
  .replace('module.exports =', 'return ')
const server = src('server.js')
const core = `const E=(()=>{${engine}})()
function simulation(data, pin, instant) {
const clients=new Map(),rooms=new Map(), now=()=>instant
const token=()=>globalThis.crypto.randomUUID()
const randomCode=()=>globalThis.crypto.getRandomValues(new Uint16Array(1))[0]%10000
${section(server, 'const send =', 'function save()')}
${section(server, 'function stop(r)', 'if (fs.existsSync')}
${section(server, 'function closeRoom', 'function serve()').replaceAll('process.env.TEACHER_PIN', 'pin').replace('crypto.randomInt(10000)', 'randomCode()')}
${src('bridge.js')}
}`
let ui = src('app.js')
  .replace(
    '<details><summary>서버에 교사 암호가 설정된 경우</summary>',
    '<label>교사 개설 암호',
  )
  .replace(
    'placeholder="교사 개설 암호"></details>',
    'placeholder="교사 개설 암호"></label>',
  )
  .replace('● 서버 연결됨', '● 플레이 준비 완료')
  .replace(
    "new WebSocket(location.origin.replace(/^http/, 'ws') + '/play')",
    'new GameLink()',
  )
const assets = {
  '/': src('index.html'),
  '/art.js': src('art.js'),
  '/style.css': src('style.css'),
  '/app.js': `const GameLink=(()=>{${core}\n${src('transport.js')}})()\n${ui}`,
  '/map.json': src('map.json'),
  '/rules.json': src('rules.json'),
}
mkdir('dist/server', { recursive: true })

cpSync('drizzle', 'dist/drizzle', { recursive: true })
write(
  'dist/server/index.js',
  core + '\nconst assets=' + JSON.stringify(assets) + '\n' + src('worker.js'),
)

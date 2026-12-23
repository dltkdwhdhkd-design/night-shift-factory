// Assemble a static browser host from the same engine and the same server rules.
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  cpSync,
  copyFileSync,
} from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const read = (f) => readFileSync(f, 'utf8')
mkdirSync('docs', { recursive: true })
const write = (file, src) => writeFileSync('docs/' + file, src)
cpSync('assets', 'docs/assets', { recursive: true })
for (const f of ['art.js', 'map.json', 'rules.json', 'style.css'])
  copyFileSync(f, 'docs/' + f)
for (const f of [
  'peerjs.min.js',
  'PEERJS-LICENSE.txt',
  'mqtt.min.js',
  'MQTT-LICENSE.txt',
])
  copyFileSync('pages/' + f, 'docs/' + f)
write('.nojekyll', '')
const section = (s, a, b) => {
  const i = s.indexOf(a),
    j = s.indexOf(b, i)
  if (i < 0 || j < 0) throw Error('Server source changed: ' + a)
  return s.slice(i, j)
}
const server = read('server.js')
const engine = read('engine.js')
  .replace("require('./map.json')", read('map.json'))
  .replace("require('./rules.json')", read('rules.json'))
  .replace('module.exports =', 'return ')
const core = `const E=(()=>{${engine}})()
function simulation(data, pin, instant) {
const clients=new Map(),rooms=new Map(), now=()=>instant
const token=()=>globalThis.crypto.randomUUID()
const randomCode=()=>globalThis.crypto.getRandomValues(new Uint16Array(1))[0]%10000
${section(server, 'const send =', 'function save()')}
${section(server, 'function stop(r)', 'if (fs.existsSync')}
${section(server, 'function closeRoom', 'function serve()').replaceAll('process.env.TEACHER_PIN', 'pin').replace('crypto.randomInt(10000)', 'randomCode()')}
${read('sites/source/bridge.js')}
}`
write(
  'link.js',
  `window.FactoryLink=(()=>{\n${core}\n${read('pages/relay.js')}\n${read('pages/link-source.js')}\n})()\n`,
)
const html = read('index.html')
  .replace(
    '<script src="app.js">',
    '<script src="peerjs.min.js"></script><script src="mqtt.min.js"></script><script src="link.js"></script><script src="app.js">',
  )
  .replace(
    '<button onclick="recover()">교사 키로 복구</button>',
    '<button onclick="connectionInfo()"><svg class="icon"><use href="#signal"/></svg>연결 안내</button>',
  )

const ui = read('app.js')
  .replace(
    "new WebSocket(location.origin.replace(/^http/, 'ws') + '/play')",
    'new FactoryLink()',
  )
  .replace(
    /<details><summary>서버에 교사 암호가 설정된 경우.*?<\/details>/,
    '<p>이 탭이 공장을 운영합니다. 수업 중 닫지 마세요. 새로고침하면 같은 탭에서 자동 복구를 시도합니다.</p>',
  )
  .replace("    pin: $('pin').value,\n", '')
  .replace(
    "btn('복구 키', 'keyInfo()')",
    "btn('연결 안내', 'connectionInfo()')",
  )
  .replace(
    "btn('교사 복구 키 확인', 'keyInfo()', 'wide')",
    "btn('연결 안내', 'connectionInfo()', 'wide')",
  )
  .replace(
    section(read('app.js'), 'function recover()', 'function restore()'),
    '',
  )
  .replace(
    section(read('app.js'), 'function keyInfo()', 'function manage()'),
    '',
  )
  .replace('단판 · 2근무 / 3분 03초', '단판 · 2번째 근무만 / 3분 03초')
  .replace('방 자동 종료까지 5분 이내', '수업이 끝나면 방을 닫아 주세요')
  .replace('● 서버 연결됨', '● 플레이 준비 완료')
  .replaceAll('서버 재연결 중', '교사와 다시 연결 중')
  .replace(
    'if (m.error) {',
    `if (m.notice) {
      toast(m.notice)
      if(modal.open){clearTimeout(toastTimer);modal.querySelector('.error').style.color='#ffdc74'}
      return
    }
    if (m.choices && modal.open)modal.querySelector('.error').hidden=true
    if(m.error && modal.open){
      const el=modal.querySelector('.error')
      if(el)el.style.color=''
      clearTimeout(toastTimer)
      toast(m.error)
      clearTimeout(toastTimer)
      return
    }
    if (m.error) {`,
  )
  .replace(
    'sessionStorage.shift = localStorage.lastShift = JSON.stringify({',
    'sessionStorage.shift = JSON.stringify({',
  )
  .replace(
    'let saved = sessionStorage.shift || localStorage.lastShift',
    'let saved = sessionStorage.shift || localStorage.getItem("ns-student")',
  )
  .replace(
    'if (!keep) {',
    'if (!keep) { if(localStorage.getItem("ns-student")===sessionStorage.shift)localStorage.removeItem("ns-student");',
  )
  .replace(
    'if (sessionStorage.shift) restore()',
    'if (sessionStorage.shift && (!inviteCode || JSON.parse(sessionStorage.shift).code===inviteCode)) restore()',
  )
  .replace(
    'if (m.auth) {',
    "if (m.auth) { if(m.student)localStorage.setItem('ns-student',JSON.stringify({key:m.auth,code:m.code}))",
  )
  .replace(
    '방을 닫으면 저장하지 않은 결과가 사라집니다.',
    '모두의 연결이 종료되고 저장하지 않은 결과가 사라집니다.',
  )
  .replace(
    'function connect() {',
    `function connectionInfo(){
 show('수업 연결 안내','<p>개인 연습은 이 기기에서 실행됩니다. 수업 방을 만든 탭이 경기 진행을 담당합니다. 교사는 컴퓨터에서 게임 화면을 열어 두고 절전 모드를 해제하세요.</p><p>학생은 별명과 방 번호로 참여합니다. 서로 다른 와이파이와 5G에서도 연결을 시도할 수 있습니다. 직접 연결이 지연되면 자동으로 암호화된 중계 연결을 시도합니다.</p><p>연결을 시작할 때 PeerJS를 사용합니다. 중계에는 EMQX와 HiveMQ의 공개 MQTT 서비스를 사용합니다. 실명은 사용하지 마세요. 접속 상대에게 네트워크 주소가 보일 수 있으니 초대 링크는 반 안에서만 공유하세요.</p>')
}
function connect() {`,
  )
write('app.js', ui)

// A title-screen update must not load the previous poster script from a browser cache.
for (const marker of [
  'new FactoryLink()',
  'function connectionInfo()',
  'ns-student',
]) {
  if (!ui.includes(marker))
    throw Error('Missing Pages UI adaptation: ' + marker)
}
if (
  ui.includes('new WebSocket(') ||
  ui.includes("$('pin')") ||
  !html.includes('src="link.js"') ||
  !html.includes('onclick="connectionInfo()"')
)
  throw Error('Check Pages-specific UI and scripts')
const versioned = html.replace(
  /(src|href)="(app.js|style.css|art.js|link.js)"/g,
  (_, attr, file) => {
    const v = createHash('sha256')
      .update(read('docs/' + file))
      .digest('hex')
      .slice(0, 10)
    return attr + '="' + file + '?v=' + v + '"'
  },
)
write('index.html', versioned)

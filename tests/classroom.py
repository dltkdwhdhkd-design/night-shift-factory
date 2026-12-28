from playwright.sync_api import sync_playwright
import os
from manual_input import approach
url=os.getenv('URL','http://localhost:3000')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 errors=[]
 def page(width=1366,height=768):
  p=b.new_page(viewport={'width':width,'height':height})
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('dialog',lambda d:d.accept())
  p.set_default_timeout(8000);p.goto(url);p.wait_for_function('ws?.readyState===1')
  return p
 h=page()
 h.click('text=수업 방 만들기');h.select_option('#num','2');h.click('text=방 열기')
 h.wait_for_function('state?.teacher')
 code=h.evaluate('state.code')
 ps=[]
 for i in range(5):
  p=page(1024,600);ps.append(p);p.click('text=출근하기')
  p.fill('#code',code);p.fill('#nick','학생'+str(i));p.click('text=직접 자리 고르기')
  p.locator('#pick button').nth(i).click();p.wait_for_function('state?.phase==="lobby"')
  p.click('text=준비 완료')
 h.wait_for_function('state.seats.flat().filter(v=>v[2]).length===5')
 h.click('text=근무 시작');h.wait_for_function('state.phase==="work"')
 def command(i,k):
  approach(ps[i],k)
  ps[i].evaluate('id=>{const el=document.getElementById("factory"),r=el.getBoundingClientRect(),[x,y]=spots[id]; el.dispatchEvent(new MouseEvent("click",{clientX:r.left+x*r.width/1152,clientY:r.top+y*r.height/672}))}',k)
 def wait(i,expr):
  ps[i].wait_for_function('state.g.'+expr)
 command(0,'P');command(2,'GEN');command(3,'BOX_S')
 wait(0,'ps[0].h.length===1');command(0,'G')
 wait(3,'ps[3].h.length===1');command(3,'PACK_A')
 wait(2,'ps[2].h.length===1');command(2,'POWER_A')
 wait(0,'ps[0].h.length===2');command(0,'IN_A')
 wait(1,'lines[0].need.length===0&&state.g.lines[0].power')
 command(1,'PRESS_A')
 wait(1,'lines[0].progress>=32');ps[1].keyboard.press('Space')
 wait(1,'lines[0].hit===true')
 assert ps[1].evaluate('document.documentElement.scrollWidth<=1024 && document.documentElement.scrollHeight<=600')
 wait(3,'lines[0].stage===4');command(3,'PACK_A');wait(3,'ps[3].h[0]==="A"');command(3,'TRUCK')
 wait(0,'ships===1');h.wait_for_function('state.g.ships===1')
 print('score',h.evaluate('state.g.points'),[p.evaluate('state.g.points') for p in ps])
 h.click('text=일시정지');h.wait_for_function('state.paused')
 h.wait_for_timeout(400)
 print('pause', [p.evaluate('state.left') for p in [h]+ps])
 ps[0].reload();ps[0].wait_for_function('state?.b===0&&state.paused')
 h.evaluate('view(1)');h.wait_for_function('state.a===1')
 h.reload();h.wait_for_function('state?.teacher&&state.paused')
 h.click('text=재개');h.wait_for_function('!state.paused&&!state.resume')
 h.click('text=지금 정산');h.wait_for_function('state.phase==="result"')
 print(h.evaluate('state.list'))
 with h.expect_download() as down:h.click('text=모둠 CSV')
 assert '학생' not in open(down.value.path(),encoding='utf-8-sig').read()
 with h.expect_download() as seats:h.click('text=좌석 CSV')
 assert '학생' not in open(seats.value.path(),encoding='utf-8-sig').read()
 h.click('text=같은 자리로 재경기');h.wait_for_function('state.phase==="lobby"')
 h.click('text=방 닫기');ps[1].wait_for_function('!state')
 print('errors',errors[:5]);assert not errors
 b.close()

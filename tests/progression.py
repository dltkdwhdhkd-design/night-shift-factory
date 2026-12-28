"""Local Pages build. Run each practice role by issuing movement and use inputs."""

import os
from manual_input import driver

from playwright.sync_api import sync_playwright

url = os.environ.get("URL", "http://127.0.0.1:3172/")
assert url.startswith(("http://127.0.0.1:", "http://localhost:"))
with sync_playwright() as w:
    browser = w.chromium.launch(executable_path="/usr/bin/chromium")
    errors = []
    for role in range(4):
        p = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True)
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(url)
        p.wait_for_function("ws?.readyState===1")
        p.get_by_text("개인 연습", exact=True).tap()
        p.locator(".roles button").nth(role).tap()
        p.wait_for_function("state?.phase==='work'")
        p.evaluate(driver)
        result = p.evaluate("""()=>{
            clearInterval(ws.loop)
            const wallTime=Date.now
            Date.now=()=>ws.host.r.time
            const levels=new Set(), actions={}, seen=new Set(), shipped=new Set(), presses=new Set()
            for(let step=0;step<2450 && state.phase==='work';step++){
              const g=state.g, worker=g.ps[state.b]
              levels.add(g.level)
              const cmd=testInput(step*50,true)
              if(cmd){
                actions[cmd.id]=(actions[cmd.id]||0)+1
                if(cmd.press)presses.add(cmd.id.at(-1))
              }
              for(const line of g.lines){
                if(line.stage)seen.add(line.toy)
                if(line.stage===6)shipped.add(line.toy)
              }
              ws.game.until(ws.host.r.time+50)
              ws.flush()
            }
            Date.now=wallTime
            const h=state.history[0]
            return {presses:[...presses],hits:h.hits,levels:[...levels],seen:[...seen],shipped:[...shipped],actions,ships:h.ships,pairs:h.pairs}
        }""")
        print("role", role, result, flush=True)
        assert result["levels"] == [1, 2, 3, 4] and result["ships"] >= 4
        assert set(result["seen"]) == set("DRFVTKS")
        assert set("DRFVTK") <= set(result["shipped"])
        if role == 1:
            assert all(
                any(key.startswith("FIT" + part) for key in result["actions"])
                for part in "CWMF"
            )
            assert set(result["presses"]) == {"A", "B"} and result["hits"] >= 2
        if role == 3:
            assert result["actions"].get("SCAN", 0) > 0
        p.close()
    assert not errors, errors
    browser.close()

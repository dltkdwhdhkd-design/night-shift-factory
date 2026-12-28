"""Live four-player shipment test on the Seoul relay. Do not run during class."""

import os, time
from manual_input import approach
from playwright.sync_api import sync_playwright

url = os.environ["URL"]
assert url.startswith(
    (
        "https://dltkdwhdhkd-design.github.io/night-shift-factory/",
        "http://127.0.0.1:3172/?seoul=1",
    )
)
race = os.getenv("RACE") == "1"
start = time.time()


def log(*args):
    print(round(time.time() - start, 1), *args, flush=True)


with sync_playwright() as w:
    b = w.chromium.launch(executable_path="/usr/bin/chromium")
    errors = []

    def open_game(link, teacher=False):
        p = b.new_page(
            viewport=(
                dict(width=1366, height=768) if teacher else dict(width=390, height=844)
            ),
            has_touch=not teacher,
            is_mobile=not teacher,
        )
        p.set_default_timeout(30000)
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.route("**/peerjs.min.js", lambda r: r.abort())
        p.route("**/mqtt.min.js", lambda r: r.abort())
        p.add_init_script("window.RTCPeerConnection=undefined")
        p.goto(link)
        p.wait_for_function("ws?.readyState===1")
        return p

    h = open_game(url, True)
    h.click("text=수업 방 만들기")
    h.select_option("#num", "1")
    if race:
        h.select_option("#mode", "race")
    h.click("text=방 열기")
    h.wait_for_function("state?.network?.relays>=1")
    code = h.evaluate("state.code")
    log("room", h.evaluate("state.network"))
    players = [open_game(url + "#join=" + code) for _ in range(4)]
    for i, p in enumerate(players):
        p.fill("#nick", "작업시험" + str(i))
        p.evaluate('document.querySelector("dialog form").requestSubmit()')
    for p in players:
        p.wait_for_function('state?.phase==="lobby"')
        p.locator("#room").get_by_text("준비 완료", exact=True).tap()
    players.sort(key=lambda p: p.evaluate("state.b"))
    h.wait_for_function("state.seats.flat().filter(s=>s[2]).length===4")
    log("ready", h.evaluate("state.network"))
    assert h.evaluate("state.network.seoul===4&&state.network.synced")
    if os.getenv("REJOIN"):
        p = players[1]
        p.evaluate("ws.channel.bus.socket.close()")
        p.wait_for_function("!ws.joined")
        p.wait_for_function("ws?.joined&&state.seoulRelay&&ws.channel?.bus?.ready")
        p.wait_for_timeout(1200)
        assert p.evaluate("state.b===1")
        log("rejoined")
        h.reload()
        h.wait_for_function("state?.network?.seoul===4")
        for i, p in enumerate(players):
            p.wait_for_function("state?.phase==='lobby'&&ws.joined&&state.seoulRelay")
            assert p.evaluate("state.b") == i
            if not p.evaluate("state.seats[0][state.b][2]"):
                p.locator("#room").get_by_text("준비 완료", exact=True).tap()
        h.wait_for_function("state.seats.flat().filter(s=>s[2]).length===4")
        log("same four after teacher refresh")
    h.click("text=근무 시작")
    for p in players:
        p.wait_for_function('state?.phase==="work"')

    def tap(i, id):
        p = players[i]
        approach(p,id)
        xy = p.evaluate(
            """id=>{let b=$('factory').getBoundingClientRect(); return [b.x+spots[id][0]*b.width/1152,b.y+spots[id][1]*b.height/672]}""",
            id,
        )
        p.touchscreen.tap(*xy)
        log("tap", i, id)

    def wait(s):
        h.wait_for_function("state.g && (" + s + ")")
        log("teacher confirmed", s)

    tap(0, "P")
    tap(2, "GEN")
    tap(3, "BOX_S")
    wait('state.g.ps[0].h[0]==="P"')
    tap(0, "G")
    wait('state.g.ps[3].h[0]==="S"')
    tap(3, "PACK_A")
    wait("state.g.ps[0].h.length===2")
    tap(0, "IN_A")
    wait('state.g.ps[2].h[0]==="PACK"')
    tap(2, "POWER_A")
    wait("state.g.lines[0].power && !state.g.lines[0].need.length")
    tap(1, "PRESS_A")
    control = players[1].locator("#pressControl.ready")
    control.wait_for(state="visible")
    assert control.evaluate("""el => {
      const rect = el.getBoundingClientRect()
      return el.dataset.line === 'A' && rect.top >= $('factory').getBoundingClientRect().bottom
        && rect.bottom <= innerHeight && el.innerText.includes('지금 눌러요')
    }""")
    control.tap()
    wait("state.g.lines[0].stage===4")
    assert h.evaluate("state.g.hits===1 && state.g.tries===1")
    log("precision", h.evaluate("[state.g.hits,state.g.tries]"))
    tap(3, "PACK_A")
    wait('state.g.ps[3].h[0]==="A"')
    tap(3, "TRUCK")
    wait("state.g.ships===1")
    score = h.evaluate("state.g.points")
    for p in players:
        p.wait_for_function(
            "score=>state.g.ships===1&&state.g.points===score", arg=score
        )
    log("score", score)
    h.evaluate('send("pause")')
    for p in players:
        p.wait_for_function("state.paused")
    if race:
        # After the real four-player first shipment, use helpers and advance
        # simulation time only in this private test room. Check each split
        # both on the teacher and on all four remote relay pages.
        assert h.evaluate("state.mode==='race' && state.g.race[0]===1")
        h.evaluate("""()=>{
            for (const p of ws.host.r.teams[0].g.ps)p.bot=true
            send('resume')
        }""")
        for level in [2, 3, 4, 5]:
            h.evaluate(
                """level=>{
              const r=ws.host.r,g=r.teams[0].g
              for(let i=0;i<125&&r.phase!=='result'&&g.level<level;i++)
                ws.game.until(r.time+5000)
              r.time=Date.now()
              ws.flush()
            }""",
                level,
            )
            if level <= 4:
                for p in players:
                    p.wait_for_function(
                        "n=>state?.g?.level===n && state.race[0][6].length===n-1",
                        arg=level,
                    )
                log("live split", level - 1, h.evaluate("state.race[0][6]"))
        h.wait_for_function("state.phase==='result'")
        times, score, n = h.evaluate(
            "[state.list[0].laps,state.list[0].score,state.list[0].ships]"
        )
        assert len(times) == 4 and sum(times) == score and n == 19
        log("race complete with accelerated helpers", times, score)
    else:
        h.evaluate('send("end")')
    for p in players:
        p.wait_for_function('state.phase==="result"')
    h.wait_for_function("state.synced")
    for p in players:
        p.wait_for_function("state.synced")
        assert p.evaluate("state.list[0].score") == score
        if race:
            assert p.evaluate("state.list[0].laps") == times
            assert p.locator(".race-records>div").count() == 4
    log("all scores verified")
    h.evaluate('send("close")')
    for p in players:
        p.wait_for_function("!state")
    assert not errors, errors
    log("PASS live shipment")
    b.close()

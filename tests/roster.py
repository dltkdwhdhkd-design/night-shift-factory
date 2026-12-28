"""Test the teacher's actual Pages controls against four independent student sessions."""

import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get("ROSTER_URL", "http://127.0.0.1:3172/")
live = url.startswith("https://dltkdwhdhkd-design.github.io/night-shift-factory/")
broker = None
if not live:
    assert url == "http://127.0.0.1:3172/"
    broker = subprocess.Popen(
        ["node", str(Path(__file__).resolve().parent / "rtc/perf-room.cjs")],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        text=True,
    )
    addr = broker.stdout.readline().strip()
    assert addr.startswith("ws://127.0.0.1:")
try:
    with sync_playwright() as w:
        browser = w.chromium.launch(executable_path="/usr/bin/chromium")
        errors = []

        def page(teacher=False):
            p = browser.new_page(
                viewport=dict(width=1366, height=768)
                if teacher
                else dict(width=390, height=844),
                is_mobile=not teacher,
                has_touch=not teacher,
            )
            p.set_default_timeout(26000 if live else 12000)
            p.on("pageerror", lambda e: errors.append(str(e)))
            p.route("**/peerjs.min.js", lambda r: r.abort())
            p.add_init_script("window.RTCPeerConnection=undefined")
            p.on("dialog", lambda d: d.accept())
            if live:
                p.route("**/mqtt.min.js", lambda r: r.abort())
            else:

                def mqtt(route):
                    code = (
                        Path(__file__).resolve().parents[1] / "docs/mqtt.min.js"
                    ).read_text()
                    route.fulfill(
                        content_type="text/javascript",
                        body=code
                        + '\n;{const connect=mqtt.connect;window.mqtt={connect:(u,o)=>{if(!u.includes("emqx"))throw Error("local test"); return connect("'
                        + addr
                        + '",o)}}}',
                    )

                p.route("**/mqtt.min.js", mqtt)
            p.goto(url)
            p.wait_for_function("ws?.readyState===1")
            return p

        h = page(True)
        h.click("text=수업 방 만들기")
        h.select_option("#num", "2")
        h.select_option("#mode", "race")
        h.click("text=방 열기")
        h.wait_for_function("state?.network?.relays===1")
        code = h.evaluate("state.code")
        ps = [page() for _ in range(4)]

        def enter(p, name, i):
            p.evaluate("join()")
            p.fill("#code", code)
            p.fill("#nick", name)
            p.get_by_text("직접 자리 고르기", exact=True).tap()
            p.locator("#pick button").nth(i).tap()

        def at(p, i):
            p.wait_for_function("i=>ws.joined && state?.a*4+state?.b===i", arg=i)

        def click(text, container="#room"):
            h.locator(container).get_by_text(text, exact=True).click()

        def slot(i, container="#room"):
            return h.locator(container + " .seat").nth(i)

        for i, name in enumerate(["노랑오리", "초록별", "보라기차", "주황로켓"]):
            enter(ps[i], name, [0, 1, 4, 5][i])
            at(ps[i], [0, 1, 4, 5][i])
            ps[i].get_by_text("준비 완료", exact=True).tap()
        h.wait_for_function("state.seats.flat().filter(x=>x[2]).length===4")
        if live:
            assert h.evaluate("state.network.seoul===4")
        click("학생 자리 잠금")
        ps[0].wait_for_function("state.lockSeats")
        ps[0].evaluate(
            "send('seat',{a:1,b:3});send('kick',{a:0,b:1,name:'초록별',number:2})"
        )
        h.wait_for_timeout(400)
        assert h.evaluate("state.seats[0][0][0]==='노랑오리'&&state.seats[0][1][1]")
        slot(0).click()
        assert slot(5).get_by_text("교환", exact=True).is_visible()
        slot(5).click()
        at(ps[0], 5)
        at(ps[3], 0)
        assert ps[0].evaluate("!state.seats[1][1][2] && !state.seats[0][0][2]")
        click("좌석 관리")
        slot(1, "#seatRoster").click()
        if os.getenv("ROSTER_SHOT"):
            h.screenshot(path=os.environ["ROSTER_SHOT"])
        slot(6, "#seatRoster").click()
        at(ps[1], 6)
        ps[1].reload()
        at(ps[1], 6)
        print("PASS lobby lock, swap, move, readiness and student reload", flush=True)
        h.locator("#modal .x").click()
        click("근무 시작")
        for p in ps:
            p.wait_for_function("state?.phase==='work'")
        h.locator("#bar").get_by_text("좌석 관리", exact=True).click()
        slot(5, "#seatRoster").click()
        slot(0, "#seatRoster").click()
        at(ps[0], 0)
        at(ps[3], 5)
        slot(6, "#seatRoster").click()
        slot(2, "#seatRoster").click()
        at(ps[1], 2)
        assert h.evaluate(
            "ws.host.r.teams[1].g.ps[2].bot&&!ws.host.r.teams[0].g.ps[2].bot"
        )
        assert ps[1].evaluate("state.g.ps[2].role===2 && !state.g.ps[2].bot")
        # The helper may already be charging when the new worker takes over.
        # A tap during that job would correctly cancel it.
        p = ps[1]
        if p.evaluate(
            "state.g.ps[2].target==='GEN' && !state.g.ps[2].job && !state.g.ps[2].h.length"
        ):
            p.locator("#operate").tap()
        p.wait_for_function("state.g.ps[2].h.includes('PACK')")
        print("PASS live transfer and control of new station", flush=True)
        old = ps[1].evaluate("JSON.parse(sessionStorage.shift)")
        slot(2, "#seatRoster").click()
        click("추방", "#seatRoster")
        click("돌아가기", "#seatRoster")
        assert h.evaluate("state.network.online===4")
        click("추방", "#seatRoster")
        click("추방 확정", "#seatRoster")
        ps[1].wait_for_function(
            "!state && !ws.joined && !sessionStorage.shift && !localStorage.getItem('ns-student') && modal.open"
        )
        assert ps[1].locator("#modal h2").inner_text().startswith("교사")
        assert h.evaluate(
            "state.network.online===3 && state.g.ps[2].bot && !state.seats[0][2][0] && state.blocked.length===1"
        )
        assert ps[0].evaluate("!state.blocked")
        print("PASS confirmed kick, credential cleanup, helper takeover", flush=True)
        h.reload()
        h.wait_for_function("state?.paused && state.network.online===3")
        assert h.evaluate("state.blocked[0]==='초록별'")
        for i, index in [(0, 0), (2, 4), (3, 5)]:
            at(ps[i], index)
        h.locator("#bar").get_by_text("좌석 관리", exact=True).click()
        slot(2, "#seatRoster").click()
        h.wait_for_function("state.seats[0][2][3]")
        p = ps[1]
        p.reload()
        p.wait_for_function("ws?.readyState===1")
        assert p.evaluate("!sessionStorage.shift&&!state")
        enter(p, "다른이름", 2)
        p.wait_for_function(
            "!state && !ws.joined && modal.open && modal.querySelector('h2').innerText.includes('내보냈어요')"
        )
        print(
            "PASS teacher reload, seat persistence, nickname change blocked", flush=True
        )
        click("초록별 · 재입장 허용", "#seatRoster")
        h.wait_for_function("state.blocked.length===0")
        p.locator("#modal .x").click()
        enter(p, "초록별", 2)
        at(p, 2)
        assert p.evaluate("JSON.parse(sessionStorage.shift).key") != old["key"]
        h.wait_for_function("state.network.online===4&&!state.g.ps[2].bot")
        h.evaluate("send('close')")
        for p in ps:
            p.wait_for_function("!state")
        assert not errors, errors
        print("PASS manual readmission, fresh seat key and room closure", flush=True)
        browser.close()
finally:
    if broker:
        broker.terminate()
        broker.wait()

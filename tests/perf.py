"""Render a teacher and one touch player, with 31 local MQTT input clients.
Public checks use only the two real pages. See README for setup.
"""

import json
import os
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
live = os.environ.get("LIVE") == "1"
full = os.getenv("FULL") == "1"
final_stage = os.getenv("FINAL_STAGE") == "1"
if final_stage:
    assert not live and not full, "The level jump is for the local broker only"
url = os.getenv("URL", "http://127.0.0.1:3172/")
if not live:
    assert url.startswith(("http://127.0.0.1:", "http://localhost:"))
else:
    assert url.startswith("https://dltkdwhdhkd-design.github.io/night-shift-factory/")
probe = (root / "perf.js").read_text()
rooms = None
errors = []


def run():
    global rooms
    if not live:
        rooms = subprocess.Popen(
            ["node", str(root / "rtc/perf-room.cjs")],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            text=True,
        )
        broker = rooms.stdout.readline().strip()
        assert broker.startswith("ws://127.0.0.1:")
    with sync_playwright() as w:
        b = w.chromium.launch(
            executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium")
        )

        def page(teacher, addr):
            width, height = (1366, 768) if teacher else (390, 844)
            p = b.new_page(
                viewport={"width": width, "height": height},
                has_touch=not teacher,
                device_scale_factor=1 if teacher else float(os.getenv("DPR", "1")),
                is_mobile=not teacher,
            )
            p.on("pageerror", lambda e: errors.append(str(e)))
            p.set_default_timeout(46000)
            p.route("**/peerjs.min.js", lambda r: r.abort())
            p.goto(addr)
            p.wait_for_function("ws?.readyState===1")
            p.evaluate("window.Peer=window.RTCPeerConnection=undefined")
            if not live:
                p.evaluate(
                    """([url,delay])=>{const orig=mqtt.connect; window.mqtt={connect(address,opts){
                    if(!address.includes('emqx'))throw Error('one private broker')
                    const client=orig(url,opts)
                    const publish=client.publish.bind(client)
                    client.publish=(...args)=>{
                       if(state?.phase==='work'&&delay)setTimeout(()=>publish(...args),delay)
                       else publish(...args)
                       return client
                    }
                    return client
                }}}""",
                    [broker, int(os.getenv("DELAY", "0"))],
                )
            if os.getenv("LOW"):
                p.evaluate("low=true")
            if os.getenv("CPU") and not teacher:
                p.context.new_cdp_session(p).send(
                    "Emulation.setCPUThrottlingRate", {"rate": float(os.environ["CPU"])}
                )
            return p

        h = page(True, url)
        h.click("text=수업 방 만들기")
        h.select_option("#num", "1" if live else "8")
        if full or final_stage:
            h.select_option("#mode", index=1)
        h.click("text=방 열기")
        h.wait_for_function("state?.teacher && state.network.relays>=1")
        code = h.evaluate("state.code")
        p = page(False, url + "#join=" + code)
        p.fill("#nick", "시험운반")
        p.evaluate('document.querySelector("dialog form").requestSubmit()')
        p.wait_for_function('state?.phase==="lobby"')
        assert p.evaluate("state.b===0&&state.a===0&&!!ws.channel.relay")
        p.locator("#room").get_by_text("준비 완료", exact=True).tap()
        if rooms:
            rooms.stdin.write(code + "\n")
            rooms.stdin.flush()
        h.wait_for_function(
            "n=>state.seats.flat().filter(s=>s[2]).length===n", arg=1 if live else 32
        )
        h.click("text=근무 시작")
        p.wait_for_function('state?.phase==="work" && state.g.t>12')
        if final_stage:
            # Advance only the simulation, then benchmark at normal wall time.
            h.evaluate("""()=>{
              const r=ws.host.r
              for (let k=0;k<23;k++)ws.game.until(r.time+5000)
              // No one is filling orders in this movement-only test. Expire
              // old stock so both tracks start their final layout together.
              for(const team of r.teams)for(const line of team.g.lines){
                if(line.stage)line.end=team.g.t+1
              }
              ws.game.until(r.time+5000)
              r.time=Date.now()
              ws.flush()
            }""")
            p.wait_for_function(
                "state.g.level===4 && state.g.lines.every(l=>l.rail===4)"
            )
            p.wait_for_timeout(700)
        print(
            "start",
            h.evaluate("state.network"),
            "relay",
            p.evaluate(
                "ws.channel.bus.realtime?'Supabase':ws.channel.bus.client.options.hostname"
            ),
            "CPU",
            os.getenv("CPU", "1"),
            "DELAY",
            os.getenv("DELAY", "0"),
            flush=True,
        )
        if os.getenv("SHOT"):
            p.screenshot(path=os.environ["SHOT"])
        h.evaluate(probe)
        p.evaluate(probe)
        if rooms and os.getenv("TEAM"):
            p.evaluate((root / "team.js").read_text())
        cdp = p.context.new_cdp_session(p)
        rect = p.locator("#stick").bounding_box()
        coords = [
            dict(x=rect["x"] + rect["width"] * u, y=rect["y"] + rect["height"] * 0.5)
            for u in (0.88, 0.12)
        ]
        for i in range(200 if full else int(os.getenv("TAPS", "20"))):
            if full and p.evaluate('state?.phase!=="work"||state.left<40'):
                break
            cdp.send(
                "Input.dispatchTouchEvent",
                dict(type="touchStart", touchPoints=[coords[i % 2]]),
            )
            p.wait_for_timeout(1150 + ((i * 37) % 180))
            cdp.send("Input.dispatchTouchEvent", dict(type="touchEnd", touchPoints=[]))
        if full:
            p.wait_for_function('state.phase==="result"')
            h.wait_for_function('state.phase==="result"')
            print("round completed")
        out = {
            "student": p.evaluate("measure()"),
            "teacher": h.evaluate("measure()"),
            "network": h.evaluate("state.network"),
            "errors": errors,
        }
        if rooms:
            rooms.stdin.write("stats\n")
            rooms.stdin.flush()
            out["load"] = json.loads(rooms.stdout.readline())
            commands = out["load"].pop("commands")
            if os.getenv("TEAM"):
                from team_metrics import metrics

                out["peers"] = metrics(p.evaluate("teamFrames"), commands)
        print(json.dumps(out, ensure_ascii=False), flush=True)
        h.evaluate("send('close')")
        p.wait_for_function("!state")
        b.close()
        assert not errors, errors
        assert out["network"]["online"] == (1 if live else 32)
        assert (
            out["student"]["tapped"]
            == out["teacher"]["distinct"]
            == out["student"]["drawn"]
            == out["student"]["localMotion"]
            > 0
        )
        if rooms:
            assert not out["load"]["errors"] and out["load"]["minInputs"] > 0


try:
    run()
finally:
    if rooms:
        rooms.terminate()
        rooms.wait()

"""Exercise actual join deadlines, lost auth, manual retry and a network return."""

import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
broker = subprocess.Popen(
    ["node", str(root / "rtc/perf-room.cjs")],
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE,
    text=True,
)
addr = broker.stdout.readline().strip()
assert addr.startswith("ws://127.0.0.1:")
try:
    with sync_playwright() as w:
        b = w.chromium.launch(executable_path="/usr/bin/chromium")
        errors = []

        def page():
            p = b.new_page(has_touch=True, viewport={"width": 390, "height": 844})
            p.on("pageerror", lambda e: errors.append(str(e)))
            p.set_default_timeout(55000)
            p.goto("http://127.0.0.1:3172/")
            p.wait_for_function("ws?.readyState===1")
            p.evaluate(
                """url=>{
              window.Peer=window.RTCPeerConnection=undefined
              const connect=mqtt.connect
              window.mqtt={connect:(address,opts)=>{
                if(!address.includes('emqx')||window.block)throw Error('blocked')
                return connect(url,opts)
              }}
            }""",
                addr,
            )
            return p

        h, p = page(), page()
        h.evaluate("send('create',{n:1})")
        h.wait_for_function("state?.network?.relays===1")
        h.evaluate("""()=>{
            const accept = ws.accept.bind(ws)
            window.dropGrant=true
            ws.accept=c=>{
              const send=c.send.bind(c)
              c.send=(m,...args)=>{if(!m.auth||!window.dropGrant)send(m,...args)}
              accept(c)
            }
        }""")
        p.evaluate(
            "code=>{join(); $('code').value=code; $('nick').value='복귀시험'; enter(0,1)}",
            h.evaluate("state.code"),
        )
        h.wait_for_function('state.seats[0][1][0]==="복귀시험"')
        print("allocated seat, withholding all grants", flush=True)
        p.wait_for_selector("#retrySeat")
        assert p.input_value("#nick") == "복귀시험"
        h.evaluate("window.dropGrant=false")
        p.locator("#retrySeat").tap()
        p.wait_for_function("state?.phase==='lobby' && state.b===1")
        assert h.evaluate("state.seats.flat().filter(s=>s[0]).length===1")
        print("PASS actual join timeout and manual retry, same seat", flush=True)
        p.evaluate(
            "setReady=>{document.querySelector('#room button[onclick*=ready]').click()}"
        )
        h.wait_for_function("state.seats[0][1][2]")
        h.evaluate("send('start')")
        p.wait_for_function("state?.phase==='work'")
        p.evaluate("window.block=true;ws.channel.bus.client.end(true)")
        p.wait_for_selector("#retrySeat", timeout=66000)
        assert p.evaluate("!!sessionStorage.shift")
        p.evaluate("window.block=false; window.dispatchEvent(new Event('online'))")
        p.wait_for_function("state?.phase==='work' && state.b===1 && ws.joined")
        assert h.evaluate(
            "state.network.online===1 && state.seats.flat().filter(s=>s[0]).length===1"
        )
        h.evaluate("send('close')")
        p.wait_for_function("!state")
        assert not errors, errors
        print("PASS actual recovery timeout and online event", flush=True)
        b.close()
finally:
    broker.terminate()
    broker.wait()

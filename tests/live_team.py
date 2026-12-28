"""One teacher and four real Pages clients. Each teammate changes direction independently."""

import os, time
from playwright.sync_api import sync_playwright

url = os.environ["URL"]
assert url.startswith(
    (
        "https://dltkdwhdhkd-design.github.io/night-shift-factory/",
        "http://127.0.0.1:3172/?seoul=1",
    )
)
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
        p.add_init_script("window.RTCPeerConnection=undefined")
        if os.getenv("SEOUL"):
            p.route("**/mqtt.min.js", lambda r: r.abort())
        p.goto(link)
        p.wait_for_function("ws?.readyState===1")
        return p

    h = open_game(url, True)
    h.click("text=수업 방 만들기")
    h.select_option("#num", "1")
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
    if os.getenv("SEOUL"):
        assert h.evaluate("state.network.seoul===4&&state.network.synced")
    h.click("text=근무 시작")
    for p in players:
        p.wait_for_function('state?.phase==="work"')

    from pathlib import Path
    from team_metrics import metrics
    import json

    source = Path(__file__).parent
    listen = players[0]
    cid = listen.evaluate("ws.channel.id")
    h.evaluate(
        """id=>{
        const connection = [...ws.links.keys()].find(c=>c.id===id)
        const trace=window.outgoing=[]
        const send=connection.send.bind(connection)
        connection.send=m=>{
            send(m)
            if(m.phase==='work')trace.push([connection.sent,Date.now(),m.g.t,0])
        }
        const publish=connection.bus.publish.bind(connection.bus)
        connection.bus.publish=(topic,...args)=>{
          if(topic===connection.bus.frameTopic){
            const n=connection.bus.frames.get(id)?.n
            const row=trace.find(v=>v[0]===n)
            if(row)row[3]=Date.now()
          }else if(topic===connection.down){
            const row=trace.find(v=>!v[3])
            if(row)row[3]=Date.now()
          }
          return publish(topic,...args)
        }
    }""",
        cid,
    )
    listen.evaluate("""()=>{
        const trace=window.incoming=[]
        const c=ws.channel
        const read=c.read.bind(c)
        let packetAt
        c.read=(...args)=>{packetAt=Date.now();return read(...args)}
        const message=ws.onmessage
        ws.onmessage=e=>{
          message(e)
          if(state?.g)trace.push([c.received,packetAt,Date.now(),state.g.t])
        }
    }""")
    listen.evaluate((source / "perf.js").read_text())
    listen.evaluate((source / "team.js").read_text())
    for i, p in enumerate(players[1:], 1):
        p.evaluate(
            """i=>{
       window.emitted=[]
       const fire=()=>{
         if(state?.phase!=="work")return
         const dx=(emitted.length+1)%2?-1:1
         emitted.push([Date.now(),dx])
         keys={ [dx>0?'KeyD':'KeyA']:1 }
         move()
       }
       fire()
       window.changes=setInterval(fire,1100+i*100)
    }""",
            i,
        )
    listen.wait_for_timeout(int(os.getenv("DURATION", "24500")))
    commands = [
        p.evaluate("()=>{clearInterval(window.changes);release();return emitted}")
        for p in players[1:]
    ]
    stats = listen.evaluate("measure()")
    frames = listen.evaluate("teamFrames")
    data = metrics(frames, commands)
    if os.getenv("TIMELINE"):
        timeline = dict(
            teacher=h.evaluate("outgoing"),
            student=listen.evaluate("incoming"),
            frames=[v[0] for v in frames],
            commands=commands,
            relay=listen.evaluate(
                "ws.channel.bus.realtime?'Supabase':ws.channel.bus.client.options.hostname"
            ),
        )
        Path(os.environ["TIMELINE"]).write_text(json.dumps(timeline))
    print(
        json.dumps(
            dict(
                student=stats,
                peers=data,
                network=h.evaluate("state.network"),
                errors=errors,
            )
        ),
        flush=True,
    )
    h.evaluate('send("end")')
    for p in players:
        p.wait_for_function('state.phase==="result"')
    if os.getenv("SEOUL"):
        for p in players:
            p.wait_for_function("state.synced===true")
        h.wait_for_function("state.synced===true")
        log("PASS checked team scores")
    h.evaluate('send("close")')
    for p in players:
        p.wait_for_function("!state")
    b.close()
    assert not errors, errors
    assert all(p["towards"] and p["walkingMs"] > 0 for p in data)

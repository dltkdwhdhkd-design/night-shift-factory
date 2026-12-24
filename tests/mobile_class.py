"""Private 32-phone rehearsal. Use localhost Pages, 33 isolated Chromium sessions
and an in-process private MQTT relay. No load is sent to any shared service."""

import asyncio
import json
import os
import statistics
import time
from pathlib import Path

from playwright.async_api import async_playwright

root = Path(__file__).resolve().parent
url = "http://127.0.0.1:3172/"
sizes = [
    (844, 390),
    (390, 844),
    (800, 360),
    (412, 915),
    (915, 412),
    (360, 800),
    (740, 360),
    (393, 852),
]
stamp = time.monotonic()


def log(*args):
    print(round(time.monotonic() - stamp, 1), *args, flush=True)


# Delay both halves of the mobile link. The reliable channel stays FIFO.
# Drop occasional complete state updates, never part of an encrypted packet.
profile = """([url, seat])=>{
  window.Peer=window.RTCPeerConnection=undefined
  const orig=mqtt.connect
  window.loss=0
  const base=seat<0 ? 4 : 16+(seat%8)*6
  let seed=32479+seat
  const random=()=>((seed=(seed*16807)%2147483647)/2147483647)
  window.mqtt={connect(host,opts){
    if (!host.includes("emqx")) throw Error("test broker only")
    const client=orig(url,opts)
    const publish=client.publish.bind(client), emit=client.emit.bind(client)
    let up=0,down=0
    const delay=()=>base+(seat<0?0:random()*35+(random()<.04?125:0))
    client.publish=(...args)=>{
      const t=performance.now()
      up=Math.max(t+delay(),up+1)
      setTimeout(()=>{if(client.connected)publish(...args)},up-t)
      return client
    }
    client.emit=(ev,...args)=>{
      if(ev!=='message')return emit(ev,...args)
      if(seat>=0 && args[0].endsWith('/frames') && random()<.02){window.loss++;return true}
      const t=performance.now()
      down=Math.max(t+delay(),down+1)
      setTimeout(()=>{if(client.connected)emit(ev,...args)},down-t)
      return true
    }
    return client
  }}
}"""
play = """()=>{
  const trace=window.trial={frames:0,gaps:0,max:0,taps:0,seen:[],last:0,first:0,servers:0,presses:0,parts:0}
  const paint=draw
  draw=function(...args){
    paint(...args)
    if(state.phase!=='work'||state.paused||ws.busy)return
    const now=performance.now()
    if(!trace.first)trace.first=now
    if(trace.last){
      const gap=now-trace.last
      if(gap>100)trace.gaps++
      trace.max=Math.max(gap,trace.max)
    }
    trace.last=now
    trace.frames++
    if(!trace.seen.includes(state.g.level))trace.seen.push(state.g.level)
  }
  let last='',at=0
  window.act=setInterval(()=>{
    if(!active() || !state.g)return
    const btn=document.querySelector('#bottom .tip')
    if(!btn || btn.disabled)return
    const target=task(state.g,state.g.ps[state.b]).id
    if(!target)return
    const press=btn.id==='pressControl'
    if(press && !btn.matches('.ready'))return
    const key=target+press
    if(key===last && performance.now()-at<850)return
    last=key;at=performance.now();trace.taps++
    if(press)trace.presses++
    if(target.startsWith('FIT'))trace.parts++
    btn.click()
  },185)
}"""


async def run(addr):
    errors = []
    async with async_playwright() as w:
        b = await w.chromium.launch(executable_path="/usr/bin/chromium")
        sem = asyncio.Semaphore(5)

        async def page(i):
            async with sem:
                x, y = (1366, 768) if i < 0 else sizes[i % len(sizes)]
                p = await b.new_page(
                    viewport={"width": x, "height": y},
                    is_mobile=i >= 0,
                    has_touch=i >= 0,
                )
                p.on(
                    "pageerror",
                    lambda e: (
                        log("page error", i, str(e)) if not errors else None,
                        errors.append((i, str(e))),
                    ),
                )
                p.set_default_timeout(60000)
                await p.goto(url)
                await p.wait_for_function("ws?.readyState===1")
                await p.evaluate(profile, [addr, i])
                return p

        h = await page(-1)
        ps = await asyncio.gather(*(page(i) for i in range(32)))
        log("mobile contexts", len(ps))
        race = bool(os.getenv("RACE"))
        if race:
            await h.get_by_text("수업 방 만들기", exact=True).click()
            await h.select_option("#num", "8")
            await h.select_option("#mode", "race")
            await h.get_by_text("방 열기", exact=True).click()
        else:
            await h.evaluate("send('create',{n:8,quick:true})")
        await h.wait_for_function("state?.network?.relays===1")
        code = await h.evaluate("state.code")

        async def join(i, p):
            await p.evaluate(
                """([code,i])=>{join();$('code').value=code;$('nick').value='학생'+i;enter(i>>2,i%4)}""",
                [code, i],
            )
            await p.wait_for_function('state?.phase==="lobby"')
            await p.get_by_text("준비 완료", exact=True).tap()
            await p.evaluate(play)
            return await p.evaluate("[state.a,state.b]")

        start = time.monotonic()
        seats = await asyncio.gather(*(join(i, p) for i, p in enumerate(ps)))
        await h.wait_for_function("state.seats.flat().filter(s=>s[2]).length===32")
        assert seats == [[i // 4, i % 4] for i in range(32)]
        ready = round(time.monotonic() - start, 1)
        log("ready32", ready)
        await h.get_by_text("근무 시작", exact=True).click()
        await h.wait_for_function("state.phase==='work'&&state.g.t>=100")
        # Four simultaneous handovers against the real recovery logic.
        sample = [1, 10, 19, 28]
        keys = await asyncio.gather(*(ps[i].evaluate("ws.studentKey") for i in sample))

        async def resume(i, key):
            p = ps[i]
            await p.evaluate("ws.channel.bus.client.end(true)")
            await p.wait_for_function("!ws.joined || ws.busy")
            await p.wait_for_function("ws.joined && !ws.busy && state?.phase==='work'")
            assert await p.evaluate(
                "([key,i])=>ws.studentKey===key&&state.a===(i>>2)&&state.b===i%4",
                [key, i],
            )

        cut = time.monotonic()
        await asyncio.gather(*(resume(i, k) for i, k in zip(sample, keys)))
        restored = round(time.monotonic() - cut, 1)
        log("4/4 restored", restored)
        await h.wait_for_function(
            "ws.quality().filter(x=>x.fps>=0 && x.gap>0).length===32"
        )
        await h.locator("#watch").get_by_text("연결 점검", exact=True).click()
        assert await h.locator("#quality tbody tr").count() == 32
        log("monitor", await h.locator("#qualityCount").inner_text())
        assert await h.evaluate("ws.quality().filter(r=>r.returns>0).length>=4")
        if os.getenv("SHOT"):
            await h.screenshot(path=os.getenv("SHOT"))
        await h.locator("#modal .x").click()
        await h.wait_for_function("state.network.online===32")
        if race:
            await h.wait_for_function("state.race?.length===8 && state.g.ships>0")
            assert await h.locator("#watch .lane").count() == 8
            await h.locator("#bar .race-rank").click()
            assert await h.locator("#raceBoard .lane").count() == 8
            await h.locator("#raceBoard .lane").last.click()
            for _ in range(22):
                if await h.evaluate("state.phase==='result'"):
                    break
                await h.wait_for_timeout(30000)
                log("checkpoints", await h.evaluate("state.list.map(x=>x.ships)"))
            assert await h.evaluate("state.phase==='result'")
            ref = await h.evaluate(
                "state.list.map(v=>[v.rank,v.laps,v.lost,v.score,v.ships])"
            )
            log("race final", ref)
            assert all(
                len(laps) == 4 and sum(laps) == total and count == 19
                for _, laps, _, total, count in ref
            )
            if os.getenv("AWARDS"):
                await h.screenshot(path=os.getenv("AWARDS"), full_page=True)
        elif os.getenv("FULL"):
            await h.wait_for_function("state.phase==='result'", timeout=240000)
        else:
            await h.wait_for_function("state.g.t>=620")
            await h.evaluate("send('end')")
        await asyncio.gather(
            *(p.wait_for_function("state?.phase==='result'") for p in ps)
        )
        if race:
            assert all(
                await asyncio.gather(
                    *(
                        p.evaluate(
                            "ref=>JSON.stringify(ref)===JSON.stringify(state.list.map(v=>[v.rank,v.laps,v.lost,v.score,v.ships]))",
                            ref,
                        )
                        for p in ps
                    )
                )
            )
        stats = await asyncio.gather(
            *(
                p.evaluate("""()=>{clearInterval(act);return {...trial,
            fps:+(trial.frames*1000/(trial.last-trial.first)).toFixed(1),loss,score:state.list[state.a].score,
            seat:[state.a,state.b],connected:ws.joined}}""")
                for p in ps
            )
        )
        teams = await h.evaluate("state.list.map(t=>[t.score,t.ships,t.hits])")
        log("teams", teams, "errors", errors[:4])
        fps = [s["fps"] for s in stats]
        log(
            "fps min/median/max",
            min(fps),
            statistics.median(fps),
            max(fps),
            "total drops",
            sum(s["loss"] for s in stats),
        )
        log(
            "shots",
            sum(s["taps"] for s in stats),
            "press",
            sum(s["presses"] for s in stats),
            "parts",
            sum(s["parts"] for s in stats),
        )
        quality = await h.evaluate("ws.quality().map(({name,...r})=>r)")
        if os.getenv("REPORT"):
            Path(os.environ["REPORT"]).write_text(
                json.dumps(
                    {
                        "scenario": "1 teacher, 32 isolated mobile Chromium contexts on one computer via a private relay, synthetic delay, jitter and 2% state loss, not physical phones or 5G",
                        "readySeconds": ready,
                        "reconnectSeconds": restored,
                        "reconnectSeats": sample,
                        "teams": teams,
                        "standings": ref if race else None,
                        "phones": stats,
                        "errors": errors,
                        "monitor": quality,
                    },
                    indent=2,
                )
            )
        assert not errors
        assert all(
            s["connected"]
            and s["seat"] == seats[i]
            and s["score"] == teams[i // 4][0]
            and s["taps"]
            for i, s in enumerate(stats)
        )
        if os.getenv("FULL"):
            assert all(s["seen"] == [1, 2, 3, 4] for s in stats) and all(
                t[1] > 0 for t in teams
            )
        await h.evaluate("send('close')")
        await b.close()
        log("PASS 32 mobile sessions and teacher, same teams and scores")


async def main():
    proc = await asyncio.create_subprocess_exec(
        "node",
        str(root / "rtc/perf-room.cjs"),
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
    )
    try:
        addr = (await proc.stdout.readline()).decode().strip()
        assert addr.startswith("ws://127.0.0.1:")
        await run(addr)
    finally:
        proc.terminate()
        await proc.wait()


asyncio.run(main())

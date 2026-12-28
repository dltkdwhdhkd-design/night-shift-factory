"""Exercise the first shipment on a static Pages build or a local server."""

import os
from playwright.sync_api import sync_playwright


def run(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)
    page.goto(os.getenv("URL", "http://localhost:3000/") + "#join=0342")
    page.wait_for_selector("#nick")
    assert page.input_value("#code") == "0342"
    page.fill("#nick", "오리팀")
    page.locator("dialog .try-lesson").tap()
    page.wait_for_function("state?.g?.lesson?.step === 0")
    assert page.evaluate("state.mode === 'practice' && !state.g.ps.some(p=>p.bot)")

    def touch(machine):
        x, y = page.evaluate(
            """id => {
              const r = document.querySelector('#factory').getBoundingClientRect()
              const [x, y] = spots[id]
              return [r.left+x*r.width/1152, r.top+y*r.height/672]
            }""",
            machine,
        )
        page.touchscreen.tap(x, y)

    # Hold the actual joystick at one of its eight directions until the
    # player reaches the indicated coordinate. Releasing must stop movement.
    cdp = page.context.new_cdp_session(page)

    def walk(axis, direction, stop):
        rect = page.locator("#stick").bounding_box()
        center = dict(
            x=rect["x"] + rect["width"] * 0.5, y=rect["y"] + rect["height"] * 0.5
        )

        def event(kind, points):
            cdp.send("Input.dispatchTouchEvent", dict(type=kind, touchPoints=points))

        event("touchStart", [center])
        center[axis] += rect["width"] * 0.4 * direction
        event("touchMove", [center])
        try:
            page.wait_for_function(
                "([k,d,end])=>d*(state.g.ps[state.b][k]-end)>=0",
                arg=[axis, direction, stop],
                timeout=3000,
            )
        finally:
            event("touchEnd", [])
        page.wait_for_timeout(135)
        before = page.evaluate("[state.g.ps[state.b].x,state.g.ps[state.b].y]")
        page.wait_for_timeout(150)
        assert page.evaluate("[state.g.ps[state.b].x,state.g.ps[state.b].y]") == before

    def walk_to_step(step):
        for a in {
            0: [("x", -1, 2.6), ("y", -1, 3.9)],
            1: [("y", 1, 6.0)],
            2: [("x", 1, 5.2), ("y", -1, 5.6)],
            4: [("x", -1, 10.6), ("y", -1, 5.6)],
            5: [("y", -1, 5.6)],
            8: [("x", -1, 16.8), ("y", -1, 5.55)],
            10: [("x", 1, 21.9)],
        }.get(step, []):
            walk(*a)

    touch("C")
    page.wait_for_function("!document.querySelector('#toast').hidden")
    assert page.evaluate("state.g.lesson.step === 0")
    touch("P")
    page.keyboard.press("Space")
    page.evaluate("send('go',{id:'P',seq:1})")
    page.wait_for_timeout(650)
    assert page.evaluate(
        "state.g.lesson.step===0 && !state.g.ps[0].auto && state.g.ps[0].x===3.5 && state.g.ps[0].y===6.5"
    )
    assert page.locator("#operate").is_disabled()
    for step, role in enumerate([0, 0, 0, 2, 2, 1, 1, 3, 3, 3, 3]):
        page.wait_for_function("n=>state.g.lesson.step===n", arg=step)
        assert page.evaluate("state.b") == role
        walk_to_step(step)
        if step == 6:
            page.wait_for_function("state.g.lines[0].progress===40")
            page.wait_for_timeout(800)
            assert page.evaluate("state.g.lines[0].progress===40")
            assert page.locator(".meter.sweet").is_visible()
            control = page.locator("#pressControl")
            assert control.is_enabled() and "지금 눌러요" in control.inner_text()
            for width, height in [(320, 568), (844, 390), (1366, 768), (390, 844)]:
                page.set_viewport_size(dict(width=width, height=height))
                assert control.evaluate("""button=>{
                    const screen=$('factory').getBoundingClientRect()
                    const box=button.getBoundingClientRect()
                    const bar=button.querySelector('.meter').getBoundingClientRect()
                    const msg=button.querySelector('strong').getBoundingClientRect()
                    return box.top>=screen.bottom && box.bottom<=innerHeight &&
                      box.x>=0 && box.right<=innerWidth && bar.width>=100 &&
                      bar.right<=msg.left && msg.right<=box.right &&
                      button.contains(document.elementFromPoint(bar.x+bar.width/2,bar.y+5))
                }"""), (width, height)
        if step == 7:
            page.set_viewport_size({"width": 844, "height": 390})
        if step == 9:
            page.set_viewport_size({"width": 1366, "height": 768})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if step in (0, 4, 10):
            touch(page.evaluate("state.g.lesson.id"))
        elif step == 3:
            page.keyboard.press("Space")
        else:
            page.locator("#pressControl" if step == 6 else "#operate").tap()
    page.wait_for_function("state?.phase==='result'")
    assert page.evaluate("state.history[0].ships===1 && state.history[0].hits===1")
    page.locator(".graduation .gold").tap()
    page.wait_for_selector("#nick")
    assert page.input_value("#code") == "0342"
    assert page.input_value("#nick") == "오리팀"
    page.locator("dialog .x").tap()
    page.locator("#home .learn").tap()
    page.wait_for_function("state?.g?.lesson?.step===0")
    page.keyboard.down("ArrowLeft")
    page.wait_for_function("state.g.ps[0].x<2.6")
    page.keyboard.up("ArrowLeft")
    page.keyboard.down("KeyW")
    page.wait_for_function("state.g.ps[0].target==='P'")
    page.keyboard.up("KeyW")
    page.keyboard.press("Space")
    page.wait_for_function("state.g.lesson.step===1")
    page.locator(".restart").tap()
    page.wait_for_function("state.g.lesson.step===0")
    page.locator("#bar").get_by_text("나가기", exact=True).tap()
    page.wait_for_selector("#home")
    page.goto("about:blank")
    page.goto(os.getenv("URL", "http://localhost:3000/") + "#tutorial")
    page.wait_for_function("state?.g?.lesson?.step===0")
    assert not errors, errors
    print("PASS · tutorial, touch, Space, timing, hand-offs, invitation, restart, exit")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
        )
        run(browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True))
        browser.close()

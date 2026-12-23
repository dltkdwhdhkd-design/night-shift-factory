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

    touch("C")
    page.wait_for_function("!document.querySelector('#toast').hidden")
    assert page.evaluate("state.g.lesson.step === 0")
    for step, role in enumerate([0, 0, 0, 2, 2, 1, 1, 3, 3, 3, 3]):
        page.wait_for_function("n=>state.g.lesson.step===n", arg=step)
        assert page.evaluate("state.b") == role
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
            page.locator(".lesson-action").tap()
    page.wait_for_function("state?.phase==='result'")
    assert page.evaluate("state.history[0].ships===1 && state.history[0].hits===1")
    page.locator(".graduation .gold").tap()
    page.wait_for_selector("#nick")
    assert page.input_value("#code") == "0342"
    assert page.input_value("#nick") == "오리팀"
    page.locator("dialog .x").tap()
    page.locator("#home .learn").tap()
    page.wait_for_function("state?.g?.lesson?.step===0")
    page.locator(".lesson-action").tap()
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

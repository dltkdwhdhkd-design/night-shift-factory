"""Test-only controls. Never bundled by the Pages build."""

from pathlib import Path

root = Path(__file__).resolve().parent
# Reuse the map geometry in the harness to issue separate input commands. It
# has no access to the teacher simulation or to any hidden game state.
source = (root.parent / "engine.js").read_text()
driver = (
    "()=>{"
    + source[source.index("const devices =") : source.index("const incident =")]
    + (root / "manual_input.js").read_text()
    + "}"
)


def approach(page, machine):
    """Hold direction keys along the first order's corridors, then stop."""
    routes = {
        "P": [("x", -1, 2.7), ("y", -1, 4)],
        "G": [("y", 1, 6)],
        "IN_A": [("x", 1, 5.2), ("y", -1, 5.7)],
        "POWER_A": [("x", -1, 10.7), ("y", -1, 5.7)],
        "PRESS_A": [("y", -1, 5.7)],
        "PACK_A": [("x", -1, 16.8), ("y", -1, 5.6)],
        "TRUCK": [("x", 1, 21.9)],
    }
    for axis, direction, stop in routes.get(machine, []):
        key = {
            ("x", 1): "ArrowRight",
            ("x", -1): "ArrowLeft",
            ("y", 1): "ArrowDown",
            ("y", -1): "ArrowUp",
        }[axis, direction]
        at = "([k,d,n])=>d*(state.g.ps[state.b][k]-n)>=0"
        if page.evaluate(at, [axis, direction, stop]):
            continue
        page.keyboard.down(key)
        try:
            page.wait_for_function(at, arg=[axis, direction, stop], timeout=4500)
        finally:
            page.keyboard.up(key)
        page.wait_for_timeout(220)

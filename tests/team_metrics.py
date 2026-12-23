"""Compare game-canvas motion on a teammate's screen with real command times."""

import math


def quantile(values, q):
    return round(sorted(values)[math.ceil(len(values) * q) - 1], 1) if values else None


def metrics(frames, commands):
    rows = []
    for i in (1, 2, 3):
        still = slow = longest = elapsed = run = 0
        steps = []
        for prev, now in zip(frames, frames[1:]):
            x, y, id = now[i]
            x0, y0, old = prev[i]
            dt = now[0] - prev[0]
            if not id or id != old or dt <= 0:
                run = 0
                continue
            elapsed += dt
            distance = math.hypot(x - x0, y - y0)
            steps.append(distance * 48)
            if distance < 1e-7:
                still += dt
            if distance < dt * 0.001:
                slow += dt
                run += dt
                longest = max(longest, run)
            else:
                run = 0
        seen = []
        moving = []
        trials = 0
        times = commands[i - 1]
        for j, (at, target) in enumerate(times):
            if at < frames[0][0] or at > frames[-1][0] - 850:
                continue
            end = times[j + 1][0] if j + 1 < len(times) else frames[-1][0]
            trials += 1
            ack = False
            for prev, now in zip(frames, frames[1:]):
                if now[0] < at or now[0] >= end or now[i][2] != target:
                    continue
                if not ack:
                    seen.append(now[0] - at)
                    ack = True
                if (now[i][0] - prev[i][0]) * (1 if target == "TRUCK" else -1) > 0.005:
                    moving.append(now[0] - at)
                    break
        rows.append(
            dict(
                seat=i,
                walkingMs=elapsed,
                stillPct=round(100 * still / max(elapsed, 1), 2),
                slowPct=round(100 * slow / max(elapsed, 1), 2),
                maxSlowMs=longest,
                step95=quantile(steps, 0.95),
                turns=trials,
                seen=len(seen),
                towards=len(moving),
                goal95=quantile(seen, 0.95),
                direction50=quantile(moving, 0.5),
                direction95=quantile(moving, 0.95),
                directionMax=quantile(moving, 1),
            )
        )
    return rows

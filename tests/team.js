// Read actual sprite coordinates on the observing student's screen.
// Each row holds a wall clock time and the three peer positions and goals.
() => {
  const frames = []
  const paint = draw
  draw = function (...args) {
    paint(...args)
    if (!state?.g) return
    frames.push([
      Date.now(),
      ...[1, 2, 3].map((i) => [
        lastPaint[i]?.x,
        lastPaint[i]?.y,
        state.g.ps[i].auto || '',
      ]),
    ])
  }
  window.teamFrames = frames
}

// VOIDLIGHT EXPEDITION — input: keyboard state plus mouse position and clicks.
// The game is played with WASD/arrows to fly, E to survey, Space to mine,
// mouse click to set an autopilot waypoint, P pause, M mute, R restart.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, inside: false, clicked: false, clickX: 0, clickY: 0 };
  let paused = false;
  let muted = false;
  let started = false;
  let restart = false;

  function keyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'KeyP') paused = !paused;
    if (e.code === 'KeyM') muted = !muted;
    if (e.code === 'Enter') started = true;
    if (e.code === 'KeyR') restart = true;
  }
  function keyUp(e) {
    keys.delete(e.code);
  }
  function mouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    mouse.inside = true;
  }
  function mouseDown(e) {
    mouseMove(e);
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
    started = true;
  }
  function mouseLeave() {
    mouse.inside = false;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousemove', mouseMove);
  canvas.addEventListener('mousedown', mouseDown);
  canvas.addEventListener('mouseleave', mouseLeave);

  return {
    keys, mouse,
    get paused() { return paused; },
    set paused(v) { paused = v; },
    get muted() { return muted; },
    get started() { return started; },
    consumeClick() {
      const was = mouse.clicked;
      mouse.clicked = false;
      return was;
    },
    consumeRestart() {
      const was = restart;
      restart = false;
      return was;
    },
    destroy() {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      canvas.removeEventListener('mousemove', mouseMove);
      canvas.removeEventListener('mousedown', mouseDown);
      canvas.removeEventListener('mouseleave', mouseLeave);
    },
  };
}

// True when any of the codes in the group is currently held.
export function held(input, codes) {
  return codes.some((c) => input.keys.has(c.code || c));
}

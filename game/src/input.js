// Keyboard + mouse input. The game reads a snapshot each step:
// jumpPressed is an edge (true only on the step the key went down),
// jumpHeld / slideHeld are levels, and clicks carry a position so the
// title and end screens can use real buttons.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let click = null;
  let clickConsumed = true;

  function isJumpKey(code) {
    return code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
  }
  function isSlideKey(code) {
    return code === 'ArrowDown' || code === 'KeyS';
  }

  function onKeyDown(event) {
    if (isJumpKey(event.code) || isSlideKey(event.code) || event.code === 'KeyP' || event.code === 'KeyM' || event.code === 'KeyR' || event.code === 'Enter') {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return { x: (event.clientX - rect.left - ox) / scale, y: (event.clientY - rect.top - oy) / scale };
  }
  function onPointerDown(event) {
    const p = toLogical(event);
    click = { x: p.x, y: p.y, at: performance.now() };
    clickConsumed = false;
    pressed.add('Pointer');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    snapshot() {
      const snap = {
        jumpPressed: pressed.has('Space') || pressed.has('ArrowUp') || pressed.has('KeyW') || pressed.has('Pointer'),
        jumpHeld: keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW'),
        slideHeld: keys.has('ArrowDown') || keys.has('KeyS'),
        pausePressed: pressed.has('KeyP'),
        mutePressed: pressed.has('KeyM'),
        restartPressed: pressed.has('KeyR') || pressed.has('Enter'),
        click: clickConsumed ? null : click,
      };
      pressed.clear();
      clickConsumed = true;
      return snap;
    },
  };
}

// Keyboard + mouse input. Keys tracked live; "pressed" fires once per keydown.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const clicks = [];

  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Enter: 'enter', Space: 'enter',
    KeyP: 'pause', Escape: 'pause',
    KeyM: 'mute', KeyR: 'restart',
  };

  window.addEventListener('keydown', (e) => {
    const k = keyMap[e.code];
    if (!k) return;
    e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    const k = keyMap[e.code];
    if (k) keys.delete(k);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    clicks.push({ x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) });
  });
  // Keep focus so keys work after a click.
  canvas.tabIndex = 0;
  canvas.addEventListener('mousedown', () => canvas.focus());

  return {
    get up() { return keys.has('up'); },
    get down() { return keys.has('down'); },
    get left() { return keys.has('left'); },
    get right() { return keys.has('right'); },
    wasPressed(name) {
      if (pressed.has(name)) {
        pressed.delete(name);
        return true;
      }
      return false;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    endFrame() {
      pressed.clear();
    },
  };
}

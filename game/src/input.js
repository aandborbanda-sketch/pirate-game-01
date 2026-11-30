// input.js — keyboard and mouse for the helm. The game reads a plain
// state object each frame; this file only listens and records.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false },
    anyKey: false,
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    input.keys.add(event.key.toLowerCase());
    input.anyKey = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => input.keys.clear());

  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  };
  canvas.addEventListener('mousemove', toGame);
  canvas.addEventListener('mousedown', (event) => {
    toGame(event);
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.anyKey = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });

  input.held = (...names) => names.some((n) => input.keys.has(n));
  input.endFrame = () => { input.mouse.clicked = false; };
  return input;
}

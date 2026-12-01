// Keyboard and mouse, read once a frame. The game never reads a key twice for one press.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };

  const onKeyDown = (event) => {
    const key = event.key.toLowerCase();
    if (!held.has(key)) pressed.add(key);
    held.add(key);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  };
  const onKeyUp = (event) => held.delete(event.key.toLowerCase());
  const onMouseMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  };
  const onMouseDown = (event) => {
    if (event.button === 0) {
      mouse.down = true;
      mouse.clicked = true;
    }
  };
  const onMouseUp = () => { mouse.down = false; };
  const onBlur = () => { held.clear(); mouse.down = false; };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    held,
    mouse,
    isDown: (key) => held.has(key),
    wasPressed: (key) => pressed.has(key),
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}

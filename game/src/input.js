// Keyboard and mouse (plus touch buttons): steer, accelerate, brake, drift,
// fire the item, pause and restart. Mouse held left/right of centre steers.

export function makeInput(canvas) {
  const keys = new Set();
  const state = {
    left: false, right: false, up: false, down: false,
    drift: false, itemPressed: false, pausePressed: false, restartPressed: false,
    mouseSteer: 0, anyKey: false,
  };

  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) {
      if (k === ' ' || k === 'x' || k === 'enter') state.itemPressed = true;
      if (k === 'p' || k === 'escape') state.pausePressed = true;
      if (k === 'r') state.restartPressed = true;
    }
    keys.add(k);
    state.anyKey = true;
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => keys.clear());

  let mouseDown = false;
  canvas.addEventListener('pointerdown', (e) => {
    mouseDown = true;
    state.anyKey = true;
    const r = canvas.getBoundingClientRect();
    state.mouseSteer = ((e.clientX - r.left) / r.width) * 2 - 1;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!mouseDown) return;
    const r = canvas.getBoundingClientRect();
    state.mouseSteer = ((e.clientX - r.left) / r.width) * 2 - 1;
  });
  window.addEventListener('pointerup', () => { mouseDown = false; state.mouseSteer = 0; });
  canvas.addEventListener('dblclick', () => { state.itemPressed = true; });

  const bindButton = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); keys.add(key); state.anyKey = true; });
    el.addEventListener('pointerup', () => keys.delete(key));
    el.addEventListener('pointerleave', () => keys.delete(key));
  };
  bindButton('btn-left', 'arrowleft');
  bindButton('btn-right', 'arrowright');
  const itemBtn = document.getElementById('btn-item');
  if (itemBtn) itemBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); state.itemPressed = true; });

  state.poll = () => {
    state.left = keys.has('arrowleft') || keys.has('a');
    state.right = keys.has('arrowright') || keys.has('d');
    state.up = keys.has('arrowup') || keys.has('w');
    state.down = keys.has('arrowdown') || keys.has('s');
    state.drift = keys.has('shift') || keys.has('z');
    return state;
  };
  state.consume = () => {
    const out = {
      item: state.itemPressed,
      pause: state.pausePressed,
      restart: state.restartPressed,
    };
    state.itemPressed = false;
    state.pausePressed = false;
    state.restartPressed = false;
    return out;
  };
  return state;
}

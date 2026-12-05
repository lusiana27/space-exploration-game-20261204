// input.js — keyboard and mouse, one small job: turn presses into intent.
// The game reads intent once per frame; nothing here touches the world.

export function newInput() {
  return {
    up: false, down: false, left: false, right: false,
    brake: false,
    scanPressed: false, // edge-triggered: true for one frame
    dockPressed: false, // edge-triggered
    targetCycle: false, // edge-triggered
    restartPressed: false, // edge-triggered: R restarts after a loss
    mouseX: 0, mouseY: 0, clicked: false, // edge-triggered click
    paused: false,
    help: false,
    muted: false,
    _scanEdge: false, _dockEdge: false, _cycleEdge: false, _clickEdge: false, _restartEdge: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'brake',
};

// Attach listeners to window + canvas. Returns the input object.
export function attachInput(canvas) {
  const input = newInput();

  window.addEventListener('keydown', (e) => {
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = true;
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyE' && !input._scanEdge) { input.scanPressed = true; input._scanEdge = true; }
    if (e.code === 'Enter' && !input._scanEdge) { input.scanPressed = true; input._scanEdge = true; }
    if (e.code === 'KeyR' && !input._restartEdge) { input.restartPressed = true; input._restartEdge = true; }
    if (e.code === 'KeyF' && !input._dockEdge) { input.dockPressed = true; input._dockEdge = true; }
    if (e.code === 'Tab' && !input._cycleEdge) { input.targetCycle = true; input._cycleEdge = true; e.preventDefault(); }
    if (e.code === 'KeyP') input.paused = !input.paused;
    if (e.code === 'KeyH') input.help = !input.help;
    if (e.code === 'KeyM') input.muted = !input.muted;
  });

  window.addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
    if (e.code === 'KeyE' || e.code === 'Enter') input._scanEdge = false;
    if (e.code === 'KeyR') input._restartEdge = false;
    if (e.code === 'KeyF') input._dockEdge = false;
    if (e.code === 'Tab') input._cycleEdge = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0 && !input._clickEdge) { input.clicked = true; input._clickEdge = true; }
  });
  window.addEventListener('mouseup', () => { input._clickEdge = false; });

  return input;
}

// Thrust vector from held keys, -1..1 per axis.
export function thrustVector(input) {
  return {
    x: (input.right ? 1 : 0) - (input.left ? 1 : 0),
    y: (input.down ? 1 : 0) - (input.up ? 1 : 0),
  };
}

// Clear the one-frame edges after the frame has read them.
export function clearEdges(input) {
  input.scanPressed = false;
  input.dockPressed = false;
  input.targetCycle = false;
  input.restartPressed = false;
  input.clicked = false;
}

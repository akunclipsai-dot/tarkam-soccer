// Tarkam — input: keyboard and mouse, read as edges so one key press is one
// pass or one shot, never a held-down repeat.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    sprint: false,
    passPressed: false, shootPressed: false,
    confirmPressed: false,
    diveLeft: false, diveCenter: false, diveRight: false,
    mouseX: null, mouseY: null, mouseClicked: false,
    anyKey: false, restartPressed: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

/** Wire the input state to the page. Call once from main.js. */
export function bindInput(input, element) {
  element.addEventListener('keydown', (event) => {
    const field = KEYMAP[event.code];
    if (field) { input[field] = true; event.preventDefault(); }
    if (event.code === 'KeyX') input.passPressed = true;
    if (event.code === 'Space') { input.shootPressed = true; input.confirmPressed = true; event.preventDefault(); }
    if (event.code === 'Enter') input.confirmPressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    // Shootout aim: arrows already set up/down/left/right above.
    if (event.code === 'KeyA') input.diveLeft = true;
    if (event.code === 'KeyS') input.diveCenter = true;
    if (event.code === 'KeyD') input.diveRight = true;
    input.anyKey = true;
  });
  element.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  });
  element.addEventListener('mousedown', (event) => {
    const rect = element.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (1280 / rect.width);
    input.mouseY = (event.clientY - rect.top) * (800 / rect.height);
    input.mouseClicked = true;
    input.anyKey = true;
  });
}

/** Clear the one-shot edges after a tick has read them. */
export function clearEdges(input) {
  input.passPressed = false;
  input.shootPressed = false;
  input.confirmPressed = false;
  input.diveLeft = false;
  input.diveCenter = false;
  input.diveRight = false;
  input.mouseClicked = false;
  input.restartPressed = false;
  input.anyKey = false;
}

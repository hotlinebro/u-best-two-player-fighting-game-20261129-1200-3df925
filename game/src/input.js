// Keyboard and mouse input for both players, plus the on-screen buttons the mouse
// uses. Player 1: A/D move, W jump, S block, F jab, G kick, H special. Player 2:
// arrows move/jump/block, J jab, K kick, L special. Clicking the left half of the
// arena throws Player 1's jab, the right half Player 2's. Enter/Space confirms.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  jab: ['KeyF'],
  kick: ['KeyG'],
  special: ['KeyH'],
};

const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  jab: ['KeyJ'],
  kick: ['KeyK'],
  special: ['KeyL'],
};

/** Fresh per-player input: held directions plus edge-triggered presses consumed each step. */
export function blankPlayerInput() {
  return { move: 0, jump: false, block: false, jab: false, kick: false, special: false };
}

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;
  let mouseJab = { p1: false, p2: false };

  function keyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
  }

  function keyUp(event) {
    held.delete(event.code);
  }

  function mouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    if (x < 0.5) mouseJab.p1 = true;
    else mouseJab.p2 = true;
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', mouseDown);

  function readPlayer(keys) {
    const input = blankPlayerInput();
    const left = keys.left.some((c) => held.has(c));
    const right = keys.right.some((c) => held.has(c));
    input.move = (right ? 1 : 0) - (left ? 1 : 0);
    input.jump = keys.jump.some((c) => pressed.has(c));
    input.block = keys.block.some((c) => held.has(c));
    input.jab = keys.jab.some((c) => pressed.has(c));
    input.kick = keys.kick.some((c) => pressed.has(c));
    input.special = keys.special.some((c) => pressed.has(c));
    return input;
  }

  return {
    /** Read both players' inputs for this step and clear the edge-triggered presses. */
    takeStepInputs() {
      const p1 = readPlayer(P1_KEYS);
      const p2 = readPlayer(P2_KEYS);
      if (mouseJab.p1) p1.jab = true;
      if (mouseJab.p2) p2.jab = true;
      mouseJab = { p1: false, p2: false };
      pressed.clear();
      return { p1, p2 };
    },
    /** Confirm/pause actions pressed since the last read. */
    takeActions() {
      const value = actions;
      actions = 0;
      return value;
    },
  };
}

// The screenshot scenes behind ?shot=cover|clash|win. Each one plays the real rules
// forward from a fresh match with a scripted autopilot — walk in, trade blows, block,
// finish — so the frame is what a short real game looks like, and the same seed always
// gives the same frame. The renderer then paints it exactly as it paints live play.

import { STEP } from './config.js';
import { blankPlayerInput } from './input.js';
import { PHASE_FIGHT, PHASE_MATCH_END, createWorld, worldResetMatch, worldStep } from './world.js';

function blankInputs() {
  return { p1: blankPlayerInput(), p2: blankPlayerInput() };
}

/** Walk toward the rival, jab when in range, kick when the meter is low, block sometimes. */
function autopilot(world, self, foe, frame) {
  const input = blankPlayerInput();
  const dist = Math.abs(self.x - foe.x);
  const toward = foe.x > self.x ? 1 : -1;
  if (self.state === 'attack' || self.state === 'hit' || self.state === 'ko') return input;
  if (frame % 97 < 12 && dist < 200) {
    input.block = true;
    return input;
  }
  if (dist > 130) {
    input.move = toward;
    return input;
  }
  if (frame % 5 === 0) {
    if (self.meter >= 50 && frame % 10 === 0) input.special = true;
    else if (frame % 10 < 5) input.jab = true;
    else input.kick = true;
  }
  return input;
}

function runSteps(world, steps, pilot) {
  for (let frame = 0; frame < steps; frame += 1) {
    const inputs = pilot ? pilot(frame) : blankInputs();
    worldStep(world, inputs, STEP);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: mid-fight, Kodo's kick landing on Lyra with a spark. clash: Lyra blocking
 * Kodo's kick, blue block spark. win: Kodo takes the deciding round, Lyra down.
 */
export function stageShot(name, world) {
  worldResetMatch(world);
  world.phase = PHASE_FIGHT;
  world.phaseTime = 1;
  world.banner = '';
  if (name === 'clash') {
    world.p1.hp = 88;
    world.p2.hp = 91;
    world.p1.meter = 34;
    world.p2.meter = 58;
    runSteps(world, 150, (frame) => {
      const inputs = blankInputs();
      inputs.p1.move = world.p2.x > world.p1.x ? 1 : -1;
      inputs.p2.move = world.p1.x > world.p2.x ? 1 : -1;
      if (frame === 120) inputs.p2.block = true;
      return inputs;
    });
    // Freeze the block at the moment of impact: Kodo's kick active, Lyra guarding.
    world.p2.blocking = true;
    world.p2.state = 'block';
    world.p2.x = world.p1.x + 150;
    world.p1.state = 'attack';
    world.p1.attackId = 'kick';
    world.p1.attackFrame = 11;
    world.p1.attackHasHit = true;
    world.sparks.push({ x: world.p2.x - 34, y: 110, kind: 'block', age: 0.05, life: 0.3 });
    return { screen: 'play' };
  }
  if (name === 'win') {
    world.p1.wins = 1;
    world.p1.hp = 71;
    world.p2.hp = 9;
    world.p1.meter = 80;
    world.p2.meter = 20;
    runSteps(world, 400, (frame) => {
      const inputs = blankInputs();
      const dist = Math.abs(world.p2.x - world.p1.x);
      if (dist > 120) inputs.p1.move = world.p2.x > world.p1.x ? 1 : -1;
      else if (frame % 6 === 0) inputs.p1.jab = true;
      return inputs;
    });
    // Let the round-end pause play out into the match-end banner.
    runSteps(world, 140, () => blankInputs());
    return { screen: 'play' };
  }
  // cover (default): a real exchange, frozen as Kodo's kick connects.
  world.p1.hp = 78;
  world.p2.hp = 64;
  world.p1.meter = 62;
  world.p2.meter = 45;
  runSteps(world, 210, (frame) => ({
    p1: autopilot(world, world.p1, world.p2, frame),
    p2: autopilot(world, world.p2, world.p1, frame + 40),
  }));
  world.p2.x = world.p1.x + 148;
  world.p2.facing = -1;
  world.p1.facing = 1;
  world.p1.state = 'attack';
  world.p1.attackId = 'kick';
  world.p1.attackFrame = 11;
  world.p1.attackHasHit = true;
  world.p2.state = 'hit';
  world.p2.stun = 12;
  world.sparks.push({ x: world.p2.x - 30, y: 110, kind: 'hit', age: 0.05, life: 0.3 });
  world.phase = PHASE_FIGHT;
  world.phaseTime = 1;
  return { screen: 'play' };
}

export { PHASE_MATCH_END };

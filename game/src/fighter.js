// One fighter: position, facing, health, meter, and the state machine that turns
// inputs into walks, jumps, blocks, attacks, hits and knockouts. A fighter never reads
// the other fighter directly; the world resolves contact between the two.

import { BODY, MATCH, MOVE_PHYSICS } from './config.js';
import { MOVES, moveIsDone } from './moves.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_ATTACK = 'attack';
export const STATE_BLOCK = 'block';
export const STATE_HIT = 'hit';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

/** A fresh fighter standing on the ground at `x`, facing `facing` (1 = right, -1 = left). */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0, // height above the ground; 0 means feet on the floor
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    wins: 0,
    state: STATE_IDLE,
    stateTime: 0,
    attackId: null,
    attackFrame: 0,
    attackHasHit: false,
    stun: 0,
    blocking: false,
    grounded: true,
  };
}

export function fighterIsBusy(f) {
  return f.state === STATE_ATTACK || f.state === STATE_HIT || f.state === STATE_KO || f.state === STATE_WIN;
}

export function fighterCanAct(f) {
  return (f.state === STATE_IDLE || f.state === STATE_WALK || f.state === STATE_JUMP || f.state === STATE_BLOCK) && f.stun <= 0;
}

/** Start an attack if the fighter can act and (for the special) can afford it. */
export function fighterStartAttack(f, moveId) {
  if (!fighterCanAct(f)) return false;
  const move = MOVES[moveId];
  if (!move) return false;
  if (moveId === 'special' && f.meter < MATCH.specialCost) return false;
  if (moveId === 'special') f.meter -= MATCH.specialCost;
  f.state = STATE_ATTACK;
  f.attackId = moveId;
  f.attackFrame = 0;
  f.attackHasHit = false;
  f.stateTime = 0;
  f.vx = 0;
  return true;
}

/** Put the fighter into hitstun (or blockstun) after taking a blow. */
export function fighterTakeHit(f, damage, knockback, stunFrames, blocked) {
  f.hp = Math.max(0, f.hp - damage);
  f.stun = stunFrames;
  f.state = blocked ? STATE_BLOCK : STATE_HIT;
  f.stateTime = 0;
  f.attackId = null;
  f.vx = knockback * f.facing * -1;
  if (f.hp <= 0) {
    f.state = STATE_KO;
    f.vx = knockback * 1.6 * f.facing * -1;
  }
}

/** Advance one fixed step from the held input: walk, jump, block, or finish an attack. */
export function fighterStep(f, input, dt) {
  f.stateTime += dt;
  if (f.stun > 0) f.stun -= 1;

  if (f.state === STATE_KO || f.state === STATE_WIN) {
    f.vx *= 0.86;
    f.x += f.vx * dt;
    return;
  }

  if (f.state === STATE_ATTACK) {
    const move = MOVES[f.attackId];
    f.attackFrame += 1;
    if (moveIsDone(move, f.attackFrame)) {
      f.state = STATE_IDLE;
      f.attackId = null;
    }
    f.x += f.vx * dt;
    return;
  }

  if (f.state === STATE_HIT) {
    f.x += f.vx * dt;
    f.vx *= 0.88;
    if (f.stun <= 0) f.state = STATE_IDLE;
    return;
  }

  // Standing / walking / jumping / blocking.
  const wantBlock = input.block && f.grounded;
  f.blocking = wantBlock;
  if (wantBlock) {
    f.state = STATE_BLOCK;
    f.vx = 0;
  } else if (!f.grounded) {
    f.state = STATE_JUMP;
    f.vx = input.move * MOVE_PHYSICS.walkSpeed * 0.85;
  } else if (input.move !== 0) {
    f.state = STATE_WALK;
    f.vx = input.move * MOVE_PHYSICS.walkSpeed;
  } else {
    f.state = STATE_IDLE;
    f.vx = 0;
  }

  if (input.jump && f.grounded && !wantBlock) {
    f.vy = MOVE_PHYSICS.jumpSpeed;
    f.grounded = false;
    f.state = STATE_JUMP;
  }

  f.x += f.vx * dt;
  if (!f.grounded) {
    f.y += f.vy * dt;
    f.vy -= MOVE_PHYSICS.gravity * dt;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
      f.grounded = true;
      if (f.state === STATE_JUMP) f.state = STATE_IDLE;
    }
  }
  f.x = Math.max(BODY.halfWidth, Math.min(1280 - BODY.halfWidth, f.x));
}

/** The attack's hit rectangle in world coordinates, or null when not attacking. */
export function fighterAttackBox(f) {
  if (f.state !== STATE_ATTACK || !f.attackId) return null;
  const move = MOVES[f.attackId];
  const front = f.x + f.facing * BODY.halfWidth;
  const x0 = f.facing === 1 ? front : front - move.range;
  return { x: x0, y: f.y + 40, width: move.range, height: move.height };
}

/** The fighter's body rectangle, used for push-apart and projectile hits. */
export function fighterBodyBox(f) {
  return { x: f.x - BODY.halfWidth, y: f.y, width: BODY.halfWidth * 2, height: BODY.height };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

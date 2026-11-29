// The match: rounds, timer, hit resolution, hitstop, meter, projectiles, sparks and
// the win. The world owns both fighters and advances them in fixed steps; the renderer
// only paints what the world holds, so a staged screenshot is a real match state.

import { FIELD, FIGHTERS, MATCH, STEP } from './config.js';
import { MOVES, moveIsActive } from './moves.js';
import {
  STATE_KO,
  STATE_WIN,
  boxesOverlap,
  createFighter,
  fighterAttackBox,
  fighterBodyBox,
  fighterStartAttack,
  fighterStep,
  fighterTakeHit,
} from './fighter.js';

export const EVENT_HIT = 1;
export const EVENT_ROUND_END = 2;
export const EVENT_MATCH_END = 4;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export function createWorld() {
  return {
    p1: createFighter(FIGHTERS.kodo, 420, 1),
    p2: createFighter(FIGHTERS.lyra, 860, -1),
    phase: PHASE_INTRO,
    phaseTime: 0,
    round: 1,
    timer: MATCH.roundSeconds,
    hitstop: 0,
    shake: 0,
    time: 0,
    sparks: [],
    projectiles: [],
    banner: 'ROUND 1',
    bannerSub: 'KODO  vs  LYRA',
    winner: null,
    loser: null,
  };
}

export function worldResetMatch(world) {
  world.p1.wins = 0;
  world.p2.wins = 0;
  world.round = 1;
  worldStartRound(world, 0, 0);
}

export function worldStartRound(world, p1Wins = 0, p2Wins = 0) {
  world.p1 = createFighter(FIGHTERS.kodo, 420, 1);
  world.p2 = createFighter(FIGHTERS.lyra, 860, -1);
  world.p1.wins = p1Wins;
  world.p2.wins = p2Wins;
  world.phase = PHASE_INTRO;
  world.phaseTime = 0;
  world.timer = MATCH.roundSeconds;
  world.hitstop = 0;
  world.shake = 0;
  world.sparks = [];
  world.projectiles = [];
  world.banner = `ROUND ${world.round}`;
  world.bannerSub = 'First to 2 rounds wins the match';
  world.winner = null;
  world.loser = null;
}

function addSpark(world, x, y, kind) {
  world.sparks.push({ x, y, kind, age: 0, life: kind === 'block' ? 0.22 : 0.3 });
  if (world.sparks.length > 24) world.sparks.shift();
}

function spawnProjectile(world, owner, target) {
  const move = MOVES.special;
  world.projectiles.push({
    x: owner.x + owner.facing * 60,
    y: owner.y + 96,
    vx: owner.facing * move.projectileSpeed,
    owner,
    target,
    damage: move.projectileDamage,
    travelled: 0,
    range: move.projectileRange,
    color: owner.def.main,
  });
}

function resolveAttack(world, attacker, defender) {
  if (attacker.state !== 'attack' || !attacker.attackId || attacker.attackHasHit) return 0;
  const move = MOVES[attacker.attackId];
  if (!moveIsActive(move, attacker.attackFrame)) return 0;
  const box = fighterAttackBox(attacker);
  if (!box) return 0;
  if (!boxesOverlap(box, fighterBodyBox(defender))) return 0;
  attacker.attackHasHit = true;

  if (attacker.attackId === 'special') {
    spawnProjectile(world, attacker, defender);
    return EVENT_HIT;
  }

  const blocked = defender.blocking && defender.grounded && defender.facing === -attacker.facing;
  const damage = blocked ? move.chip : move.damage;
  const stun = blocked ? move.blockstun : move.hitstun;
  fighterTakeHit(defender, damage, move.knockback, stun, blocked);
  attacker.meter = Math.min(MATCH.maxMeter, attacker.meter + move.meterGain);
  defender.meter = Math.min(MATCH.maxMeter, defender.meter + (blocked ? move.meterOnBlock : 3));
  const hitX = defender.x - defender.facing * 30;
  addSpark(world, hitX, defender.y + 110, blocked ? 'block' : 'hit');
  world.hitstop = move.hitstop / 60;
  world.shake = blocked ? 3 : 6;
  return EVENT_HIT;
}

function resolveProjectiles(world, dt) {
  let events = 0;
  for (const proj of world.projectiles) {
    proj.x += proj.vx * dt;
    proj.travelled += Math.abs(proj.vx * dt);
    const target = proj.target;
    const box = { x: proj.x - 14, y: proj.y - 14, width: 28, height: 28 };
    if (boxesOverlap(box, fighterBodyBox(target)) && target.state !== STATE_KO) {
      const blocked = target.blocking && target.grounded;
      fighterTakeHit(target, blocked ? 2 : proj.damage, 260, blocked ? 10 : 16, blocked);
      addSpark(world, proj.x, proj.y, blocked ? 'block' : 'hit');
      world.hitstop = 4 / 60;
      world.shake = 5;
      proj.travelled = proj.range + 1;
      events |= EVENT_HIT;
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.travelled <= p.range && p.x > -40 && p.x < FIELD.width + 40);
  return events;
}

/** Advance the match one fixed step. `inputs` is { p1, p2 } from input.js. */
export function worldStep(world, inputs, dt = STEP) {
  world.time += dt;
  for (const spark of world.sparks) spark.age += dt;
  world.sparks = world.sparks.filter((s) => s.age < s.life);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);

  if (world.phase === PHASE_INTRO) {
    world.phaseTime += dt;
    if (world.phaseTime >= MATCH.introSeconds) {
      world.phase = PHASE_FIGHT;
      world.phaseTime = 0;
      world.banner = 'FIGHT!';
      world.bannerSub = '';
    }
    return 0;
  }

  if (world.phase === PHASE_ROUND_END) {
    world.phaseTime += dt;
    fighterStep(world.p1, { move: 0, jump: false, block: false }, dt);
    fighterStep(world.p2, { move: 0, jump: false, block: false }, dt);
    if (world.phaseTime >= MATCH.roundEndSeconds) {
      if (world.winner && world.winner.wins >= MATCH.roundsToWin) {
        world.phase = PHASE_MATCH_END;
        world.phaseTime = 0;
        world.winner.state = STATE_WIN;
        world.banner = `${world.winner.def.name} WINS THE MATCH`;
        world.bannerSub = `${world.p1.wins} — ${world.p2.wins}  ·  press Enter or click to play again`;
      } else {
        const p1Wins = world.p1.wins;
        const p2Wins = world.p2.wins;
        world.round += 1;
        worldStartRound(world, p1Wins, p2Wins);
      }
    }
    return 0;
  }

  if (world.phase === PHASE_MATCH_END) {
    world.phaseTime += dt;
    return 0;
  }

  // PHASE_FIGHT — hitstop freezes both fighters for a beat after a clean hit.
  if (world.hitstop > 0) {
    world.hitstop -= dt;
    return 0;
  }

  world.timer -= dt;
  world.phaseTime += dt;
  let events = 0;
  const p1 = world.p1;
  const p2 = world.p2;
  if (p1.state !== 'attack' && p1.state !== 'hit' && p1.state !== 'ko') p1.facing = p2.x >= p1.x ? 1 : -1;
  if (p2.state !== 'attack' && p2.state !== 'hit' && p2.state !== 'ko') p2.facing = p1.x >= p2.x ? 1 : -1;

  if (inputs.p1.jab) fighterStartAttack(p1, 'jab');
  else if (inputs.p1.kick) fighterStartAttack(p1, 'kick');
  else if (inputs.p1.special) fighterStartAttack(p1, 'special');
  if (inputs.p2.jab) fighterStartAttack(p2, 'jab');
  else if (inputs.p2.kick) fighterStartAttack(p2, 'kick');
  else if (inputs.p2.special) fighterStartAttack(p2, 'special');

  fighterStep(p1, inputs.p1, dt);
  fighterStep(p2, inputs.p2, dt);

  // Bodies push apart so the fighters never overlap.
  const overlap = 68 - Math.abs(p1.x - p2.x);
  if (overlap > 0 && p1.y < 120 && p2.y < 120) {
    const push = (overlap / 2) * (p1.x < p2.x ? -1 : 1);
    p1.x += push;
    p2.x -= push;
  }
  p1.x = Math.max(34, Math.min(FIELD.width - 34, p1.x));
  p2.x = Math.max(34, Math.min(FIELD.width - 34, p2.x));

  events |= resolveAttack(world, p1, p2);
  events |= resolveAttack(world, p2, p1);
  events |= resolveProjectiles(world, dt);

  const roundOver = p1.hp <= 0 || p2.hp <= 0 || world.timer <= 0;
  if (roundOver) {
    let winner;
    let loser;
    if (p1.hp > p2.hp) {
      winner = p1;
      loser = p2;
    } else if (p2.hp > p1.hp) {
      winner = p2;
      loser = p1;
    } else {
      winner = p1; // double KO goes to Kodo by the arena rule
      loser = p2;
    }
    winner.wins += 1;
    loser.state = STATE_KO;
    world.winner = winner;
    world.loser = loser;
    world.phase = PHASE_ROUND_END;
    world.phaseTime = 0;
    world.banner = `${winner.def.name} WINS ROUND ${world.round}`;
    world.bannerSub = `Rounds  ${world.p1.wins} — ${world.p2.wins}`;
    events |= EVENT_ROUND_END;
    if (winner.wins >= MATCH.roundsToWin) events |= EVENT_MATCH_END;
  }
  return events;
}

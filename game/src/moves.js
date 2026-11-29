// The move list: every attack's frame data, reach, damage and feel. The depth of the
// game lives here — jab is fast and short, kick is long and slow to recover, the special
// is a projectile that costs meter, and blocking trades chip damage for safety.

export const MOVES = {
  jab: {
    id: 'jab',
    label: 'Jab',
    startup: 4,
    active: 4,
    recovery: 9,
    range: 82,
    height: 92,
    damage: 6,
    chip: 1,
    knockback: 240,
    hitstop: 4,
    blockstun: 10,
    hitstun: 13,
    meterGain: 9,
    meterOnBlock: 4,
  },
  kick: {
    id: 'kick',
    label: 'Sweep Kick',
    startup: 10,
    active: 5,
    recovery: 17,
    range: 118,
    height: 62,
    damage: 12,
    chip: 2,
    knockback: 430,
    hitstop: 7,
    blockstun: 16,
    hitstun: 22,
    meterGain: 13,
    meterOnBlock: 6,
  },
  special: {
    id: 'special',
    label: 'Ember Blast / Gale Slash',
    startup: 15,
    active: 2,
    recovery: 22,
    range: 60,
    height: 80,
    damage: 4,
    chip: 0,
    knockback: 120,
    hitstop: 5,
    blockstun: 8,
    hitstun: 10,
    meterGain: 0,
    meterOnBlock: 0,
    projectileDamage: 13,
    projectileSpeed: 620,
    projectileRange: 900,
  },
};

/** Frame counters for a fighter's current attack, derived from the move table. */
export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}

/** True while the attack is in its active (hitting) frames. */
export function moveIsActive(move, frame) {
  return frame >= move.startup && frame < move.startup + move.active;
}

/** True once the attack has finished all its frames. */
export function moveIsDone(move, frame) {
  return frame >= moveTotalFrames(move);
}

// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between three screens: title, play and paused; the match itself
// (intro, fight, round end, match end) lives in the world.
//
// ?shot=cover|clash|win stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createWorld, EVENT_HIT, EVENT_MATCH_END, EVENT_ROUND_END, worldResetMatch, worldStep } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { playHitSound, playJumpSound, playRoundSound, playSpecialSound, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startMatch() {
    worldResetMatch(world);
    screen = SCREEN_PLAY;
    announce('Round 1. Kodo versus Lyra. Fight!');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      unlockAudio();
      if (screen === SCREEN_TITLE) startMatch();
      else if (world.phase === 'matchEnd') startMatch();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function step(inputs) {
    const events = worldStep(world, inputs, STEP);
    if (events & EVENT_HIT) playHitSound(false);
    if (events & EVENT_ROUND_END) playRoundSound();
    if (events & EVENT_MATCH_END) announce(`${world.winner ? world.winner.def.name : 'Nobody'} wins the match.`);
    if (inputs.p1.special || inputs.p2.special) playSpecialSound();
    if (inputs.p1.jump || inputs.p2.jump) playJumpSound();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      const inputs = input.takeStepInputs();
      while (accumulator >= STEP) {
        step(inputs);
        accumulator -= STEP;
        // Edge-triggered presses belong to the first step of the frame only.
        inputs.p1.jab = inputs.p1.kick = inputs.p1.special = inputs.p1.jump = false;
        inputs.p2.jab = inputs.p2.kick = inputs.p2.special = inputs.p2.jump = false;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen);
  }

  // Leaving the tab pauses a running game rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember and Gale. Press Enter or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// arena is scaled to fit the window and centred. Fighters are drawn as original vector
// figures — KODO bulky and horned in ember orange, LYRA slim with a flowing scarf in
// gale teal — over a sunset arena that never fights the sprites. Health bars, timer,
// meter, round pips and banners are drawn big enough to read at a glance.

import { FIELD, FONT, PALETTE } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let ghostHp1 = 100;
  let ghostHp2 = 100;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawStage(world) {
    const t = world.time;
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low sun and its glow.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(640, 430, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 122, 0.18)';
    ctx.beginPath();
    ctx.arc(640, 430, 150, 0, Math.PI * 2);
    ctx.fill();
    // Mountain silhouettes, far then near.
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    ctx.lineTo(180, 380); ctx.lineTo(360, FIELD.groundY);
    ctx.lineTo(620, 330); ctx.lineTo(880, FIELD.groundY);
    ctx.lineTo(1080, 400); ctx.lineTo(1280, FIELD.groundY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    ctx.lineTo(260, 470); ctx.lineTo(520, FIELD.groundY);
    ctx.lineTo(820, 440); ctx.lineTo(1120, FIELD.groundY);
    ctx.lineTo(1280, 520); ctx.lineTo(1280, FIELD.groundY);
    ctx.closePath(); ctx.fill();
    // Arena floor.
    const floor = ctx.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
    floor.addColorStop(0, PALETTE.floorTop);
    floor.addColorStop(1, PALETTE.floor);
    ctx.fillStyle = floor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.floorLine;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 4);
    // Torches at both edges, flames flickering with time.
    for (const x of [70, 1210]) {
      ctx.fillStyle = '#241a2e';
      ctx.fillRect(x - 5, FIELD.groundY - 96, 10, 96);
      const flick = Math.sin(t * 9 + x) * 4;
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY - 128 + flick);
      ctx.quadraticCurveTo(x + 14, FIELD.groundY - 108, x, FIELD.groundY - 94);
      ctx.quadraticCurveTo(x - 14, FIELD.groundY - 108, x, FIELD.groundY - 128 + flick);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 154, 60, 0.25)';
      ctx.beginPath();
      ctx.arc(x, FIELD.groundY - 110, 26 + flick, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFighter(f) {
    const groundY = FIELD.groundY;
    ctx.save();
    ctx.translate(f.x, groundY - f.y);
    ctx.scale(f.facing, 1);
    const def = f.def;
    const bulky = def.build === 'bulky';
    const w = bulky ? 40 : 24; // half torso width
    const legSwing = f.state === 'walk' ? Math.sin(f.stateTime * 11) * 10 : 0;
    const lean = f.state === 'hit' ? -14 : f.state === 'block' ? 8 : f.state === 'attack' ? 10 : 0;
    const crouch = f.state === 'block' ? 14 : 0;

    if (f.state === 'ko') {
      // Lying flat on the floor, head away from the winner.
      ctx.fillStyle = def.dark;
      roundRect(ctx, -30, -34, 150, 34, 16);
      ctx.fill();
      ctx.fillStyle = def.main;
      ctx.beginPath(); ctx.arc(138, -16, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.light;
      ctx.beginPath(); ctx.arc(138, -16, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    ctx.rotate((lean * Math.PI) / 180);
    ctx.translate(0, crouch);
    // Back leg, front leg.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-w + 4 - legSwing, -72, 20, 72);
    ctx.fillRect(w - 24 + legSwing, -72, 20, 72);
    // Torso.
    ctx.fillStyle = def.main;
    roundRect(ctx, -w, -148, w * 2, 82, 14);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.fillRect(-w, -118, w * 2, 10);
    // Belt / sash.
    ctx.fillStyle = def.accent;
    ctx.fillRect(-w, -76, w * 2, 8);
    if (bulky) {
      // Shoulder pads and horned helmet.
      ctx.fillStyle = def.light;
      ctx.beginPath(); ctx.arc(-w - 4, -138, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w + 4, -138, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.main;
      ctx.beginPath(); ctx.arc(0, -168, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.light;
      ctx.beginPath(); ctx.moveTo(-16, -182); ctx.lineTo(-30, -204); ctx.lineTo(-6, -188); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(16, -182); ctx.lineTo(30, -204); ctx.lineTo(6, -188); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1c1226';
      ctx.fillRect(2, -172, 14, 6);
    } else {
      // Slim duelist: long hair and a scarf streaming behind.
      const wave = Math.sin(f.stateTime * 6) * 6;
      ctx.strokeStyle = def.light;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, -176);
      ctx.quadraticCurveTo(-52, -160 + wave, -86, -128 + wave);
      ctx.stroke();
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-10, -140);
      ctx.quadraticCurveTo(-56, -128 + wave, -96, -146 + wave);
      ctx.stroke();
      ctx.fillStyle = def.main;
      ctx.beginPath(); ctx.arc(0, -166, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1226';
      ctx.fillRect(4, -170, 11, 5);
    }
    // Arms by pose.
    const armY = -128;
    ctx.fillStyle = def.main;
    if (f.state === 'attack' && f.attackId === 'kick') {
      // Sweep kick: front leg extended low, arms back.
      ctx.fillStyle = def.dark;
      ctx.fillRect(w - 6, -52, 74, 18);
      ctx.fillStyle = def.main;
      ctx.fillRect(-w - 30, armY, 26, 14);
    } else if (f.state === 'attack' && f.attackId === 'special') {
      // Both arms forward, glow gathering between the fists.
      ctx.fillRect(4, armY - 4, 62, 16);
      ctx.fillRect(4, armY + 16, 62, 16);
      ctx.fillStyle = def.accent;
      ctx.beginPath(); ctx.arc(76, armY + 8, 12 + Math.sin(f.stateTime * 20) * 3, 0, Math.PI * 2); ctx.fill();
    } else if (f.state === 'attack') {
      // Jab: front fist punched out, ember glow on Kodo's fist.
      ctx.fillRect(4, armY, 66, 16);
      ctx.fillStyle = bulky ? def.accent : def.light;
      ctx.beginPath(); ctx.arc(76, armY + 8, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.main;
      ctx.fillRect(-w - 26, armY + 6, 24, 14);
    } else if (f.state === 'block') {
      // Guard up in front of the face.
      ctx.fillStyle = def.light;
      roundRect(ctx, w - 6, -158, 16, 52, 8);
      ctx.fill();
      ctx.fillStyle = def.main;
      ctx.fillRect(-w - 22, armY, 22, 14);
    } else if (f.state === 'win') {
      // Both arms raised in victory.
      ctx.fillRect(-w - 8, -196, 14, 52);
      ctx.fillRect(w - 6, -196, 14, 52);
    } else {
      // Guard stance.
      ctx.fillRect(2, armY, 34, 14);
      ctx.fillRect(-w - 24, armY + 8, 24, 14);
    }
    ctx.restore();
  }

  function drawSparks(world) {
    for (const s of world.sparks) {
      const p = 1 - s.age / s.life;
      const color = s.kind === 'block' ? PALETTE.blockSpark : PALETTE.spark;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p);
      ctx.translate(s.x, FIELD.groundY - s.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + s.age * 6;
        const r = 12 + p * 26;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 6 + p * 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawProjectiles(world) {
    for (const p of world.projectiles) {
      ctx.save();
      ctx.translate(p.x, FIELD.groundY - p.y);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.arc(-26 * Math.sign(p.vx), 0, 18, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function healthBar(x, y, w, hp, ghost, alignRight, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x - 3, y - 3, w + 6, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#3a2438';
    ctx.fillRect(x, y, w, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, w * (ghost / 100), 26);
    ctx.fillStyle = color;
    const fillW = w * (hp / 100);
    if (alignRight) ctx.fillRect(x + w - fillW, y, fillW, 26);
    else ctx.fillRect(x, y, fillW, 26);
    ctx.strokeStyle = '#fff6e8';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, 26);
  }

  function drawHud(world) {
    ghostHp1 += (world.p1.hp - ghostHp1) * 0.12;
    ghostHp2 += (world.p2.hp - ghostHp2) * 0.12;
    // Names.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('KODO', 40, 24);
    ctx.fillText('EMBER BRAWLER', 150, 24);
    ctx.textAlign = 'right';
    ctx.fillText('LYRA', 1240, 24);
    ctx.fillText('GALE DUELIST', 1130, 24);
    // Health bars.
    healthBar(40, 34, 480, world.p1.hp, ghostHp1, false, '#ff7a2f');
    healthBar(760, 34, 480, world.p2.hp, ghostHp2, true, '#2fd6c8');
    // Timer in the middle.
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath(); ctx.arc(640, 48, 32, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.timer;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.timer;
    ctx.font = `bold 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(world.timer))), 640, 58);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < world.p1.wins ? '#ff7a2f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(56 + i * 26, 84, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < world.p2.wins ? '#2fd6c8' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1224 - i * 26, 84, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'left';
    ctx.fillText(`ROUND ${world.round}  ·  FIRST TO 2`, 100, 89);
    // Meter bars.
    const meterLabel = (x, f, key, alignRight) => {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x, 100, 300, 14);
      ctx.fillStyle = f.meter >= 50 ? '#ffd97a' : '#8a6a9a';
      const mw = 300 * (f.meter / 100);
      if (alignRight) ctx.fillRect(x + 300 - mw, 100, mw, 14);
      else ctx.fillRect(x, 100, mw, 14);
      ctx.fillStyle = f.meter >= 50 ? '#ffd97a' : PALETTE.muted;
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = alignRight ? 'right' : 'left';
      ctx.fillText(f.meter >= 50 ? `SPECIAL READY — ${key}` : `SPECIAL ${key} · ${Math.floor(f.meter)}%`, alignRight ? x + 300 : x, 130);
    };
    meterLabel(40, world.p1, 'H', false);
    meterLabel(940, world.p2, 'L', true);
    // Controls footer.
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'left';
    ctx.fillText('P1  A/D move · W jump · S block · F jab · G kick · H special', 40, 706);
    ctx.textAlign = 'right';
    ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · J jab · K kick · L special', 1240, 706);
  }

  function drawBanner(world) {
    if (world.phase === PHASE_FIGHT && world.phaseTime > 0.6) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20, 10, 26, 0.45)';
    ctx.fillRect(0, 250, FIELD.width, 130);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText(world.banner, 640, 312);
    if (world.bannerSub) {
      ctx.font = `22px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(world.bannerSub, 640, 352);
    }
    ctx.restore();
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(16, 8, 24, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.sun;
    ctx.font = `bold 92px ${FONT}`;
    ctx.fillText('EMBER & GALE', 640, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('A TWO-PLAYER FIGHTING GAME', 640, 238);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('KODO the ember brawler  vs  LYRA the gale duelist  —  first to 2 rounds', 640, 280);
    ctx.fillStyle = '#ff7a2f';
    roundRect(ctx, 300, 330, 300, 120, 12);
    ctx.fill();
    ctx.fillStyle = '#2fd6c8';
    roundRect(ctx, 680, 330, 300, 120, 12);
    ctx.fill();
    ctx.fillStyle = '#1c1226';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('P1 · KODO', 450, 372);
    ctx.fillText('P2 · LYRA', 830, 372);
    ctx.font = `17px ${FONT}`;
    ctx.fillText('A/D move · W jump · S block', 450, 404);
    ctx.fillText('F jab · G kick · H special', 450, 428);
    ctx.fillText('←/→ move · ↑ jump · ↓ block', 830, 404);
    ctx.fillText('J jab · K kick · L special', 830, 428);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('Press ENTER or click to fight  ·  P pauses', 640, 520);
    ctx.font = `18px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Jab is fast and short. Sweep kick reaches far but recovers slow. Block the kick,', 640, 566);
    ctx.fillText('punish the whiff, and spend 50 meter on a fireball when your rival overcommits.', 640, 592);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(16, 8, 24, 0.7)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('PAUSED', 640, 350);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or Enter to keep fighting', 640, 392);
  }

  return {
    /** Paint the world for `screen` (title / play / paused). */
    draw(world, screen) {
      const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
      const ox = (canvas.width - FIELD.width * scale) / 2;
      const oy = (canvas.height - FIELD.height * scale) / 2;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#17101c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, ox, oy);
      if (world.shake > 0) {
        ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
      }
      drawStage(world);
      if (screen === SCREEN_TITLE) {
        drawFighter(world.p1);
        drawFighter(world.p2);
        drawTitle(world);
        return;
      }
      drawProjectiles(world);
      // Far fighter first so the near one overlaps correctly.
      drawFighter(world.p2);
      drawFighter(world.p1);
      drawSparks(world);
      drawHud(world);
      if (world.phase === PHASE_INTRO || world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END) drawBanner(world);
      else if (world.phase === PHASE_FIGHT && world.phaseTime < 0.6) drawBanner(world);
      if (screen === SCREEN_PAUSED) drawPaused();
    },
  };
}

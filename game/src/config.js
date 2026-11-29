// Every tuning number, colour and fighter identity in one place. The arena is a fixed
// 1280x720 logical stage; the renderer scales it to the window, so no rule below depends
// on the screen size. Two original fighters: KODO, a bulky ember brawler, and LYRA, a
// quick gale duelist. Nothing here copies any commercial game.

export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const MATCH = {
  roundsToWin: 2,
  roundSeconds: 60,
  introSeconds: 1.1,
  roundEndSeconds: 1.6,
  maxMeter: 100,
  specialCost: 50,
};

export const BODY = { halfWidth: 34, height: 168 };

export const MOVE_PHYSICS = {
  walkSpeed: 300,
  jumpSpeed: 980,
  gravity: 2600,
  pushApart: 260,
};

export const FIGHTERS = {
  kodo: {
    id: 'kodo',
    name: 'KODO',
    title: 'Ember Brawler',
    main: '#ff7a2f',
    dark: '#b83a12',
    light: '#ffc46b',
    accent: '#ffdf8a',
    build: 'bulky',
    blurb: 'Slow, heavy, huge reach. His ember blast burns from afar.',
  },
  lyra: {
    id: 'lyra',
    name: 'LYRA',
    title: 'Gale Duelist',
    main: '#2fd6c8',
    dark: '#0f7a72',
    light: '#9ff5e8',
    accent: '#e6fff9',
    build: 'slim',
    blurb: 'Fast, light, slippery. Her gale slash cuts across the stage.',
  },
};

export const PALETTE = {
  skyTop: '#2b1a4a',
  skyMid: '#7a2e4d',
  skyLow: '#e2693f',
  sun: '#ffd97a',
  mountainFar: '#4a2a5e',
  mountainNear: '#33204a',
  floorTop: '#5a3a52',
  floor: '#3a2438',
  floorLine: '#ff9a5c',
  panel: '#1c1226',
  text: '#fff6e8',
  muted: '#d8b8a8',
  timer: '#ffd97a',
  chip: '#ffffff',
  spark: '#ffe066',
  blockSpark: '#7ad7ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

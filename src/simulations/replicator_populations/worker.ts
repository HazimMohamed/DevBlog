// Replicator populations (rock-paper-scissors) worker (colocated)
export type RepPopInit = {
  dt?: number; // integration step
  population?: number; // for scaling to counts
  rate?: number; // frames per second emitted
  seed?: number;
};

export type RepPopMsg =
  | { type: 'init'; payload: RepPopInit }
  | { type: 'start' }
  | { type: 'stop' };

export type RepPopSnapshot = {
  type: 'snapshot';
  t: number;
  counts: [number, number, number];
  proportions: [number, number, number];
};

let running = false;
let timer: number | null = null;
let dt = 0.02;
let N = 500;
let fps = 30;
let t = 0;

// seeded RNG (LCG)
let rand = Math.random;
function seedRandom(seed: number) {
  let s = seed >>> 0;
  rand = () => (s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff;
}

let x: [number, number, number] = [1 / 3, 1 / 3, 1 / 3];

// Rock-Paper-Scissors payoff matrix
const A = [
  [0, -1, 1],
  [1, 0, -1],
  [-1, 1, 0],
];

function init(payload: RepPopInit) {
  if (payload.dt != null) dt = payload.dt;
  if (payload.population != null) N = payload.population;
  if (payload.rate != null) fps = payload.rate;
  if (payload.seed != null) seedRandom(payload.seed);
  // random initial simplex point
  const a = rand();
  const b = rand();
  const c = rand();
  const s = a + b + c;
  x = [a / s, b / s, c / s];
  t = 0;
}

function step() {
  // compute Ax
  const Ax: [number, number, number] = [
    A[0][0] * x[0] + A[0][1] * x[1] + A[0][2] * x[2],
    A[1][0] * x[0] + A[1][1] * x[1] + A[1][2] * x[2],
    A[2][0] * x[0] + A[2][1] * x[1] + A[2][2] * x[2],
  ];
  const avg = x[0] * Ax[0] + x[1] * Ax[1] + x[2] * Ax[2];
  const dx0 = x[0] * (Ax[0] - avg);
  const dx1 = x[1] * (Ax[1] - avg);
  const dx2 = x[2] * (Ax[2] - avg);
  const noise = 0.002;
  x[0] += dt * dx0 + (rand() - 0.5) * noise;
  x[1] += dt * dx1 + (rand() - 0.5) * noise;
  x[2] += dt * dx2 + (rand() - 0.5) * noise;
  const sum = Math.max(1e-6, x[0] + x[1] + x[2]);
  x[0] = Math.max(0, x[0]) / sum;
  x[1] = Math.max(0, x[1]) / sum;
  x[2] = Math.max(0, x[2]) / sum;
  t += dt;
}

function emit() {
  const counts: [number, number, number] = [
    Math.round(N * x[0]),
    Math.round(N * x[1]),
    Math.round(N * x[2]),
  ];
  const msg: RepPopSnapshot = {
    type: 'snapshot',
    t,
    counts,
    proportions: [x[0], x[1], x[2]],
  };
  // @ts-ignore: Worker global scope
  postMessage(msg);
}

function start() {
  if (running) return;
  running = true;
  const interval = 1000 / fps;
  timer = setInterval(() => {
    // integrate multiple steps per emitted frame for stability
    const subSteps = Math.max(1, Math.floor((1 / fps) / dt));
    for (let i = 0; i < subSteps; i++) step();
    emit();
  }, interval) as unknown as number;
}

function stop() {
  running = false;
  if (timer != null) {
    clearInterval(timer as unknown as number);
    timer = null;
  }
}

self.onmessage = (ev: MessageEvent<RepPopMsg>) => {
  const m = ev.data;
  if (m.type === 'init') init(m.payload);
  else if (m.type === 'start') start();
  else if (m.type === 'stop') stop();
};

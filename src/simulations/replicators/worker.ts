// Replicators simulation worker (colocated)
export type ReplicatorsInit = {
  width: number;
  height: number;
  count?: number;
  seed?: number;
};

export type ReplicatorsMessage =
  | { type: 'init'; payload: ReplicatorsInit }
  | { type: 'start' }
  | { type: 'stop' }
  | { type: 'updateConfig'; payload: Partial<ReplicatorsInit> };

export type ReplicatorsSnapshot = {
  type: 'snapshot';
  particles: { x: number; y: number }[];
};

let W = 800;
let H = 600;
let running = false;
let timer: number | null = null;

let rand = Math.random;
function seedRandom(seed: number) {
  let s = seed >>> 0;
  rand = () => (s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff;
}

type Particle = { x: number; y: number; vx: number; vy: number; e: number };
let particles: Particle[] = [];

function spawnParticle(): Particle {
  return {
    x: rand() * W,
    y: rand() * H,
    vx: (rand() - 0.5) * 1.2,
    vy: (rand() - 0.5) * 1.2,
    e: rand() * 0.5,
  };
}

function init(payload: ReplicatorsInit) {
  W = payload.width;
  H = payload.height;
  if (payload.seed != null) seedRandom(payload.seed);
  const n = payload.count ?? 100;
  particles = Array.from({ length: n }, spawnParticle);
}

function step() {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.vx += (rand() - 0.5) * 0.3;
    p.vy += (rand() - 0.5) * 0.3;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.x += p.vx;
    p.y += p.vy;

    if (p.x < 0) p.x += W;
    if (p.x >= W) p.x -= W;
    if (p.y < 0) p.y += H;
    if (p.y >= H) p.y -= H;

    p.e += 0.01 - 0.001 * (p.vx * p.vx + p.vy * p.vy);
    if (p.e > 1) {
      p.e = 0.5;
      particles.push({ x: p.x + (rand() - 0.5) * 5, y: p.y + (rand() - 0.5) * 5, vx: -p.vx, vy: -p.vy, e: 0.25 });
    }
  }
  if (particles.length > 1500) particles.splice(0, particles.length - 1500);
}

function emit() {
  const pts = particles.map(({ x, y }) => ({ x, y }));
  const msg: ReplicatorsSnapshot = { type: 'snapshot', particles: pts };
  // @ts-ignore
  postMessage(msg);
}

function loop() { step(); emit(); }

function start() {
  if (running) return;
  running = true;
  timer = setInterval(loop, 33) as unknown as number;
}

function stop() {
  running = false;
  if (timer != null) { clearInterval(timer as unknown as number); timer = null; }
}

self.onmessage = (ev: MessageEvent<ReplicatorsMessage>) => {
  const msg = ev.data;
  if (msg.type === 'init') init(msg.payload);
  else if (msg.type === 'start') start();
  else if (msg.type === 'stop') stop();
  else if (msg.type === 'updateConfig') Object.assign({ W, H }, msg.payload);
};

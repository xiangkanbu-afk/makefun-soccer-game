// Street Cup: Rooftop Derby — game loop, state machine, wiring.

import { createMatch, update } from './world.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const match = createMatch();
const input = createInput(canvas);

if (shot === 'start' || shot === 'play' || shot === 'end') {
  applyShot(match, shot);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
  last = now;
  if (!shot) update(match, input, dt);
  draw(ctx, match, input, now / 1000);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

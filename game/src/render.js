// Street Cup: Rooftop Derby — canvas drawing: pitch, goals, players, ball, HUD.

import {
  CANVAS_W, CANVAS_H, PITCH, GOAL_DEPTH, GOAL_MOUTH,
  PLAYER_R, BALL_R, HOME, AWAY,
} from './config.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSkyline(ctx) {
  ctx.fillStyle = '#0e1620';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Rooftop skyline blocks, deterministic so every render matches.
  ctx.fillStyle = '#182636';
  for (let x = 0; x < CANVAS_W; x += 86) {
    const h = 26 + ((x * 37 + 11) % 52);
    ctx.fillRect(x + 8, 0, 62, h);
  }
  for (let x = 20; x < CANVAS_W; x += 86) {
    const h = 22 + ((x * 53 + 7) % 40);
    ctx.fillRect(x + 4, CANVAS_H - h, 58, h);
  }
  // Lit windows.
  ctx.fillStyle = 'rgba(255, 214, 120, 0.75)';
  for (let x = 16; x < CANVAS_W; x += 86) {
    const h = 26 + ((x * 37 + 11) % 52);
    for (let wy = 8; wy < h - 6; wy += 14) {
      if (((x + wy) * 13) % 3 === 0) ctx.fillRect(x + 14, wy, 7, 9);
      if (((x + wy) * 29) % 5 === 0) ctx.fillRect(x + 34, wy, 7, 9);
    }
  }
  // Concrete rooftop slab under the pitch.
  ctx.fillStyle = '#3a3f47';
  rr(ctx, PITCH.x - 46, PITCH.y - 34, PITCH.w + 92, PITCH.h + 68, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawPitch(ctx) {
  ctx.fillStyle = '#2e9e44';
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.fillStyle = '#27913c';
  const stripe = PITCH.w / 11;
  for (let i = 0; i < 11; i += 2) {
    ctx.fillRect(PITCH.x + i * stripe, PITCH.y, stripe, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(CX, PITCH.y);
  ctx.lineTo(CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CX, CY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(CX, CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes.
  const boxW = 132;
  const boxH = 300;
  ctx.strokeRect(PITCH.x, CY - boxH / 2, boxW, boxH);
  ctx.strokeRect(PITCH.x + PITCH.w - boxW, CY - boxH / 2, boxW, boxH);
  const sixW = 58;
  const sixH = 200;
  ctx.strokeRect(PITCH.x, CY - sixH / 2, sixW, sixH);
  ctx.strokeRect(PITCH.x + PITCH.w - sixW, CY - sixH / 2, sixW, sixH);
  ctx.beginPath();
  ctx.arc(PITCH.x + 96, CY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w - 96, CY, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoal(ctx, side) {
  const top = CY - GOAL_MOUTH / 2;
  const x0 = side === 'left' ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
  const lineX = side === 'left' ? PITCH.x : PITCH.x + PITCH.w;
  // Net.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x0, top, GOAL_DEPTH, GOAL_MOUTH);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let gy = top; gy <= top + GOAL_MOUTH; gy += 18) {
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.lineTo(x0 + GOAL_DEPTH, gy);
    ctx.stroke();
  }
  for (let gx = 0; gx <= GOAL_DEPTH; gx += 13) {
    ctx.beginPath();
    ctx.moveTo(x0 + gx, top);
    ctx.lineTo(x0 + gx, top + GOAL_MOUTH);
    ctx.stroke();
  }
  // Frame and posts.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeRect(x0, top, GOAL_DEPTH, GOAL_MOUTH);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(lineX, top, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(lineX, top + GOAL_MOUTH, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, p) {
  const team = p.team === 'home' ? HOME : AWAY;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 12, PLAYER_R, PLAYER_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.isUser) {
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 16);
    ctx.lineTo(p.x - 8, p.y - PLAYER_R - 4);
    ctx.lineTo(p.x + 8, p.y - PLAYER_R - 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fillStyle = team.color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.isUser ? '#ffd60a' : team.dark;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 1);
}

function drawBall(ctx, m) {
  const b = m.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + 7, BALL_R, BALL_R * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#222222';
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(b.x - 2, b.y - 2, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, m) {
  const w = 620;
  const h = 66;
  const x = (CANVAS_W - w) / 2;
  const y = 16;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(8,12,18,0.9)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = HOME.color;
  rr(ctx, x + 16, y + 21, 26, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('REDS', x + 50, y + 34);
  ctx.fillStyle = AWAY.color;
  rr(ctx, x + w - 42, y + 21, 26, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText('BLUES', x + w - 50, y + 34);
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText(`${m.scoreHome}  -  ${m.scoreAway}`, CANVAS_W / 2, y + 30);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(fmtClock(m.clock), CANVAS_W / 2, y + 54);
}

function drawBanner(ctx, m) {
  if (!m.banner || m.now >= m.bannerUntil) return;
  ctx.font = 'bold 44px sans-serif';
  const w = ctx.measureText(m.banner).width + 64;
  const x = (CANVAS_W - w) / 2;
  const y = CY - 44;
  rr(ctx, x, y, w, 88, 16);
  ctx.fillStyle = 'rgba(8,12,18,0.85)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd60a';
  ctx.stroke();
  ctx.fillStyle = '#ffd60a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(m.banner, CANVAS_W / 2, y + 46);
}

function drawMenu(ctx) {
  ctx.fillStyle = 'rgba(6,10,16,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('STREET CUP', CANVAS_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Rooftop Derby · 3 v 3 street soccer', CANVAS_W / 2, 310);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Move  WASD / Arrow keys      Pass / Shoot  Space', CANVAS_W / 2, 380);
  ctx.fillText('You are Reds #9 — beat the Blues before the 2:00 clock runs out.', CANVAS_W / 2, 414);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press Enter or click to kick off', CANVAS_W / 2, 480);
}

function drawEnd(ctx, m) {
  ctx.fillStyle = 'rgba(6,10,16,0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`${m.scoreHome}  -  ${m.scoreAway}`, CANVAS_W / 2, 320);
  ctx.font = 'bold 30px sans-serif';
  const result = m.winner === 'draw'
    ? "It's a draw!"
    : m.winner === 'home' ? 'Reds win the Rooftop Derby!' : 'Blues win the Rooftop Derby!';
  ctx.fillStyle = m.winner === 'home' ? '#ff6b6b' : m.winner === 'away' ? '#6aa5ff' : '#ffffff';
  ctx.fillText(result, CANVAS_W / 2, 380);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '20px sans-serif';
  ctx.fillText('Press Enter or click to play again', CANVAS_W / 2, 450);
}

export function draw(ctx, m, input, now) {
  drawSkyline(ctx);
  drawPitch(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
  for (const p of m.players) drawPlayer(ctx, p);
  drawBall(ctx, m);
  drawScoreboard(ctx, m);
  drawBanner(ctx, m);
  if (m.phase === 'menu') drawMenu(ctx);
  if (m.phase === 'end') drawEnd(ctx, m);
  if (m.phase === 'play') {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('WASD / arrows to move · Space to pass / shoot · You are Reds #9', CANVAS_W / 2, CANVAS_H - 14);
  }
}

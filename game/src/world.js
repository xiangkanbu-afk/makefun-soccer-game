// Street Cup: Rooftop Derby — match state, teams, ball physics, goals, clock.

import {
  PITCH, GOAL_MOUTH, MATCH_SECONDS, PLAYER_R, BALL_R,
  PLAYER_SPEED, AI_SPEED, KEEPER_SPEED, KICK_RANGE, KICK_COOLDOWN,
  SHOOT_POWER, PASS_POWER, BALL_DAMPING, BALL_MAX_SPEED,
  GOAL_BANNER_MS, THROWIN_BANNER_MS,
} from './config.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function makePlayer(team, num, role, x, y, isUser) {
  return {
    team, num, role, x, y, vx: 0, vy: 0,
    homeX: x, homeY: y,
    isUser: !!isUser,
    kickTimer: 0,
  };
}

function setupTeams(m) {
  m.players = [
    makePlayer('home', 1, 'keeper', PITCH.x + 42, CY, false),
    makePlayer('home', 6, 'mid', CX - 260, CY + 110, false),
    makePlayer('home', 9, 'forward', CX - 140, CY - 70, true),
    makePlayer('away', 1, 'keeper', PITCH.x + PITCH.w - 42, CY, false),
    makePlayer('away', 4, 'mid', CX + 260, CY - 110, false),
    makePlayer('away', 9, 'forward', CX + 140, CY + 70, false),
  ];
}

export function createMatch() {
  const m = {
    phase: 'menu',
    clock: MATCH_SECONDS,
    scoreHome: 0,
    scoreAway: 0,
    banner: '',
    bannerUntil: 0,
    now: 0,
    players: [],
    ball: { x: CX, y: CY, vx: 0, vy: 0 },
    lastTouch: 'home',
    kickoffTeam: 'home',
    winner: null,
    scorer: '',
  };
  setupTeams(m);
  resetKickoff(m, 'home');
  return m;
}

export function resetKickoff(m, team) {
  m.kickoffTeam = team;
  for (const p of m.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.kickTimer = 0;
  }
  const fwd = m.players.find((p) => p.team === team && p.role === 'forward');
  if (fwd) {
    fwd.x = CX - (team === 'home' ? 26 : -26);
    fwd.y = CY;
  }
  m.ball.x = CX;
  m.ball.y = CY;
  m.ball.vx = 0;
  m.ball.vy = 0;
  m.lastTouch = team;
}

export function startMatch(m) {
  m.phase = 'play';
  m.banner = 'KICK OFF!';
  m.bannerUntil = m.now + 1.2;
}

function goalMouthTop() { return CY - GOAL_MOUTH / 2; }
function goalMouthBottom() { return CY + GOAL_MOUTH / 2; }
function attackGoalX(team) { return team === 'home' ? PITCH.x + PITCH.w : PITCH.x; }

function kickBall(m, p, tx, ty, power) {
  const dx = tx - m.ball.x;
  const dy = ty - m.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  m.ball.vx = (dx / d) * power;
  m.ball.vy = (dy / d) * power;
  m.lastTouch = p.team;
  p.kickTimer = KICK_COOLDOWN;
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

function userKick(m, p) {
  const d = Math.hypot(m.ball.x - p.x, m.ball.y - p.y);
  if (d > KICK_RANGE + 12 || p.kickTimer > 0) return;
  if (p.x < CX - 40) {
    // Own half: pass to the most advanced teammate.
    let mate = null;
    let best = -Infinity;
    for (const q of m.players) {
      if (q.team !== p.team || q === p || q.role === 'keeper') continue;
      const adv = q.x - p.x;
      if (adv > best) { best = adv; mate = q; }
    }
    if (mate) {
      kickBall(m, p, mate.x + 30, mate.y, PASS_POWER);
      return;
    }
  }
  // Attacking half: shoot at the far corner.
  const gx = attackGoalX(p.team);
  const gy = m.ball.y < CY ? CY + GOAL_MOUTH / 2 - 24 : CY - GOAL_MOUTH / 2 + 24;
  kickBall(m, p, gx, gy, SHOOT_POWER);
}

function aiKick(m, p) {
  const b = m.ball;
  const gx = attackGoalX(p.team);
  const distGoal = Math.abs(gx - b.x);
  if (distGoal < 340) {
    const gy = CY + (b.y < CY ? 1 : -1) * (GOAL_MOUTH / 2 - 26);
    kickBall(m, p, gx, gy + (Math.random() * 30 - 15), SHOOT_POWER);
    return;
  }
  const mate = m.players.find((q) => (
    q.team === p.team && q !== p && q.role !== 'keeper' &&
    Math.abs(attackGoalX(p.team) - q.x) < Math.abs(attackGoalX(p.team) - p.x)
  ));
  if (mate && Math.random() < 0.6) {
    kickBall(m, p, mate.x, mate.y, PASS_POWER);
  } else {
    kickBall(m, p, gx, CY + (Math.random() * 160 - 80), PASS_POWER);
  }
}

function updateAI(m, dt) {
  const b = m.ball;
  for (const team of ['home', 'away']) {
    const fielders = m.players.filter((p) => p.team === team && p.role !== 'keeper' && !p.isUser);
    const keeper = m.players.find((p) => p.team === team && p.role === 'keeper');
    let chaser = fielders[0];
    for (const p of fielders) {
      if (Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(b.x - chaser.x, b.y - chaser.y)) chaser = p;
    }
    for (const p of fielders) {
      if (p === chaser) {
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < KICK_RANGE && p.kickTimer <= 0) aiKick(m, p);
        moveToward(p, b.x, b.y, AI_SPEED, dt);
      } else {
        // Support: hold a spot shifted toward the ball from home position.
        moveToward(p, p.homeX + (b.x - CX) * 0.25, p.homeY + (b.y - CY) * 0.35, AI_SPEED, dt);
      }
    }
    // Keeper hugs the goal line and tracks the ball; clears it when close.
    const kx = team === 'home' ? PITCH.x + 34 : PITCH.x + PITCH.w - 34;
    const ky = CY + clamp(b.y - CY, -GOAL_MOUTH / 2, GOAL_MOUTH / 2) * 0.8;
    const kd = Math.hypot(b.x - keeper.x, b.y - keeper.y);
    if (kd < KICK_RANGE + 6 && keeper.kickTimer <= 0) {
      kickBall(m, keeper, CX + (team === 'home' ? 260 : -260), CY + (keeper.y > CY ? -120 : 120), PASS_POWER + 80);
    } else {
      moveToward(keeper, kx, ky, KEEPER_SPEED, dt);
    }
  }
}

function collideBall(m) {
  const b = m.ball;
  for (const p of m.players) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = PLAYER_R + BALL_R;
    if (d > 0 && d < min) {
      const nx = dx / d;
      const ny = dy / d;
      b.x = p.x + nx * min;
      b.y = p.y + ny * min;
      b.vx += nx * 60 + p.vx * 0.35;
      b.vy += ny * 60 + p.vy * 0.35;
      m.lastTouch = p.team;
    }
  }
}

function updateBall(m, dt) {
  const b = m.ball;
  const damp = Math.exp(-BALL_DAMPING * dt);
  b.vx *= damp;
  b.vy *= damp;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > BALL_MAX_SPEED) {
    b.vx *= BALL_MAX_SPEED / sp;
    b.vy *= BALL_MAX_SPEED / sp;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
}

function nearestFielder(m, team, x, y) {
  let best = null;
  let bd = Infinity;
  for (const p of m.players) {
    if (p.team !== team || p.role === 'keeper') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return best || m.players.find((p) => p.team === team);
}

function doThrowIn(m, side) {
  const b = m.ball;
  const team = m.lastTouch === 'home' ? 'away' : 'home';
  b.y = side === 'top' ? PITCH.y + BALL_R + 2 : PITCH.y + PITCH.h - BALL_R - 2;
  b.x = clamp(b.x, PITCH.x + 60, PITCH.x + PITCH.w - 60);
  b.vx = 0;
  b.vy = 0;
  const taker = nearestFielder(m, team, b.x, b.y);
  if (taker) {
    taker.x = b.x + (team === 'home' ? -30 : 30);
    taker.y = b.y;
  }
  m.banner = `THROW-IN · ${team === 'home' ? 'REDS' : 'BLUES'} BALL`;
  m.bannerUntil = m.now + THROWIN_BANNER_MS / 1000;
  m.lastTouch = team;
}

function doGoal(m, team) {
  if (team === 'home') m.scoreHome += 1;
  else m.scoreAway += 1;
  m.phase = 'goal';
  m.scorer = team;
  m.banner = `GOAL! ${team === 'home' ? 'REDS' : 'BLUES'} SCORE`;
  m.bannerUntil = m.now + GOAL_BANNER_MS / 1000;
  m.ball.vx = 0;
  m.ball.vy = 0;
}

function checkGoalsAndBounds(m) {
  const b = m.ball;
  const top = goalMouthTop();
  const bottom = goalMouthBottom();
  if (b.x < PITCH.x && b.y > top && b.y < bottom) { doGoal(m, 'away'); return; }
  if (b.x > PITCH.x + PITCH.w && b.y > top && b.y < bottom) { doGoal(m, 'home'); return; }
  if (b.x - BALL_R < PITCH.x) { b.x = PITCH.x + BALL_R; b.vx = Math.abs(b.vx) * 0.55; }
  if (b.x + BALL_R > PITCH.x + PITCH.w) { b.x = PITCH.x + PITCH.w - BALL_R; b.vx = -Math.abs(b.vx) * 0.55; }
  if (b.y - BALL_R < PITCH.y) doThrowIn(m, 'top');
  else if (b.y + BALL_R > PITCH.y + PITCH.h) doThrowIn(m, 'bottom');
}

export function update(m, input, dt) {
  m.now += dt;
  for (const p of m.players) if (p.kickTimer > 0) p.kickTimer -= dt;

  if (m.phase === 'menu') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.clicked) startMatch(m);
    return;
  }
  if (m.phase === 'end') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.clicked) {
      const fresh = createMatch();
      Object.assign(m, fresh);
      startMatch(m);
    }
    return;
  }
  if (m.phase === 'goal') {
    updateBall(m, dt);
    if (m.now >= m.bannerUntil) {
      resetKickoff(m, m.scorer === 'home' ? 'away' : 'home');
      m.phase = 'play';
      m.banner = '';
    }
    return;
  }

  // Play phase.
  m.clock -= dt;
  if (m.clock <= 0) {
    m.clock = 0;
    m.phase = 'end';
    m.winner = m.scoreHome === m.scoreAway ? 'draw' : (m.scoreHome > m.scoreAway ? 'home' : 'away');
    m.banner = '';
    return;
  }

  const user = m.players.find((p) => p.isUser);
  const mv = input.moveVector();
  user.vx = mv.x * PLAYER_SPEED;
  user.vy = mv.y * PLAYER_SPEED;
  user.x = clamp(user.x + user.vx * dt, PITCH.x - 20, PITCH.x + PITCH.w + 20);
  user.y = clamp(user.y + user.vy * dt, PITCH.y - 20, PITCH.y + PITCH.h + 20);
  if (input.wasPressed('Space')) userKick(m, user);

  updateAI(m, dt);
  for (const p of m.players) {
    if (p.isUser) continue;
    p.x = clamp(p.x, PITCH.x - 20, PITCH.x + PITCH.w + 20);
    p.y = clamp(p.y, PITCH.y - 20, PITCH.y + PITCH.h + 20);
  }

  collideBall(m);
  updateBall(m, dt);
  checkGoalsAndBounds(m);
}

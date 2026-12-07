// Street Cup: Rooftop Derby — deterministic screenshot states.
// Reads ?shot=start|play|end&seed=1 and poses the match for a still frame.
// No randomness here: every position is fixed so repeated shots match.

import { PITCH, MATCH_SECONDS } from './config.js';
import { resetKickoff } from './world.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

export function applyShot(m, shot) {
  const byId = (team, num) => m.players.find((p) => p.team === team && p.num === num);
  const set = (p, x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; };

  if (shot === 'start') {
    // Kickoff formation, 0-0, clock at 2:00.
    m.phase = 'play';
    m.clock = MATCH_SECONDS;
    m.scoreHome = 0;
    m.scoreAway = 0;
    m.winner = null;
    resetKickoff(m, 'home');
    m.banner = 'KICK OFF!';
    m.bannerUntil = 999;
  } else if (shot === 'play') {
    // Mid-match action: Reds #9 driving at the Blues goal, 1-0, 1:03 left.
    m.phase = 'play';
    m.clock = 63;
    m.scoreHome = 1;
    m.scoreAway = 0;
    m.winner = null;
    m.banner = '';
    m.bannerUntil = 0;
    set(byId('home', 9), 985, 372);
    set(byId('home', 6), 880, 500);
    set(byId('home', 1), 150, CY);
    set(byId('away', 9), 1030, 430);
    set(byId('away', 4), 930, 300);
    set(byId('away', 1), 1150, 400);
    m.ball.x = 1022;
    m.ball.y = 398;
    m.ball.vx = 320;
    m.ball.vy = 40;
    m.lastTouch = 'home';
  } else if (shot === 'end') {
    // Full time: Reds win 2-1, result screen over the pitch.
    m.phase = 'end';
    m.clock = 0;
    m.scoreHome = 2;
    m.scoreAway = 1;
    m.winner = 'home';
    m.banner = '';
    m.bannerUntil = 0;
    resetKickoff(m, 'home');
  }
}

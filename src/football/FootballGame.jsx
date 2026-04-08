import { useEffect, useRef, useState } from 'react';

const W = 800;
const H = 500;
const PLAYER_R = 16;
const BALL_R = 10;
const GOAL_H = 140;
const GOAL_W = 14; // visual depth of net
const GOAL_Y = (H - GOAL_H) / 2;
const FRICTION = 0.965;
const PLAYER_SPEED = 3.8;
const PLAYER_FRICTION = 0.80;
const GAME_DURATION = 90; // seconds

function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function normalize(dx, dy) {
  const d = Math.sqrt(dx * dx + dy * dy) || 1;
  return [dx / d, dy / d];
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function makeGameState(mode) {
  return {
    players: [
      { x: 180, y: H / 2, vx: 0, vy: 0, color: '#29b6f6', teamColor: '#0277bd' },
      { x: W - 180, y: H / 2, vx: 0, vy: 0, color: '#ef5350', teamColor: '#b71c1c' },
    ],
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
    score: [0, 0],
    timeLeft: GAME_DURATION,
    mode,
    celebration: 0,
    scoringTeam: -1,
    frameCount: 0,
  };
}

export default function FootballGame({ onBack }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const keysRef = useRef({});
  const animRef = useRef(null);
  const prevTimeRef = useRef(null);
  const secondAccRef = useRef(0);

  const [screen, setScreen] = useState('setup'); // 'setup' | 'playing' | 'gameover'
  const [score, setScore] = useState([0, 0]);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [finalScore, setFinalScore] = useState(null);

  function startGame(mode) {
    gameRef.current = makeGameState(mode);
    setScore([0, 0]);
    setTimeLeft(GAME_DURATION);
    setFinalScore(null);
    setScreen('playing');
  }

  useEffect(() => {
    if (screen !== 'playing') return;

    const handleKeyDown = (e) => {
      keysRef.current[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    };
    const handleKeyUp = (e) => { keysRef.current[e.code] = false; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    function resetPositions(g) {
      g.players[0].x = 180; g.players[0].y = H / 2;
      g.players[0].vx = 0; g.players[0].vy = 0;
      g.players[1].x = W - 180; g.players[1].y = H / 2;
      g.players[1].vx = 0; g.players[1].vy = 0;
      g.ball.x = W / 2; g.ball.y = H / 2;
      g.ball.vx = 0; g.ball.vy = 0;
    }

    function update(dt) {
      const g = gameRef.current;
      if (!g) return;
      const keys = keysRef.current;

      // Celebration freeze
      if (g.celebration > 0) {
        g.celebration -= dt * 60;
        if (g.celebration <= 0) {
          g.celebration = 0;
          resetPositions(g);
        }
        return;
      }

      if (g.timeLeft <= 0) return;

      // Real-time seconds
      secondAccRef.current += dt;
      if (secondAccRef.current >= 1) {
        secondAccRef.current -= 1;
        g.timeLeft = Math.max(0, g.timeLeft - 1);
        setTimeLeft(g.timeLeft);
        if (g.timeLeft <= 0) {
          setFinalScore([...g.score]);
          setScreen('gameover');
          return;
        }
      }

      const spd = PLAYER_SPEED * dt * 60;

      // Player 1: WASD
      const p1 = g.players[0];
      if (keys['KeyW']) p1.vy -= spd * 0.3;
      if (keys['KeyS']) p1.vy += spd * 0.3;
      if (keys['KeyA']) p1.vx -= spd * 0.3;
      if (keys['KeyD']) p1.vx += spd * 0.3;

      // Player 2: Arrows or CPU
      const p2 = g.players[1];
      if (g.mode === '2p') {
        if (keys['ArrowUp']) p2.vy -= spd * 0.3;
        if (keys['ArrowDown']) p2.vy += spd * 0.3;
        if (keys['ArrowLeft']) p2.vx -= spd * 0.3;
        if (keys['ArrowRight']) p2.vx += spd * 0.3;
      } else {
        // CPU: chase ball, aim toward left goal
        const ball = g.ball;
        const dx = ball.x - p2.x;
        const dy = ball.y - p2.y;
        const [nx, ny] = normalize(dx, dy);
        const d = dist(p2, ball);
        if (d > PLAYER_R + BALL_R + 2) {
          p2.vx += nx * spd * 0.28;
          p2.vy += ny * spd * 0.28;
        } else {
          // Aim toward goal (left side = player 1's goal)
          const goalX = 0;
          const goalY = H / 2;
          const [gx, gy] = normalize(goalX - ball.x, goalY - ball.y);
          p2.vx += gx * spd * 0.4;
          p2.vy += gy * spd * 0.4;
        }
      }

      // Update players
      for (const p of g.players) {
        const friction = Math.pow(PLAYER_FRICTION, dt * 60);
        p.vx *= friction;
        p.vy *= friction;
        const speed = Math.sqrt(p.vx ** 2 + p.vy ** 2);
        if (speed > PLAYER_SPEED) {
          p.vx = (p.vx / speed) * PLAYER_SPEED;
          p.vy = (p.vy / speed) * PLAYER_SPEED;
        }
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.x = clamp(p.x, PLAYER_R + 2, W - PLAYER_R - 2);
        p.y = clamp(p.y, PLAYER_R + 2, H - PLAYER_R - 2);
      }

      // Update ball
      const ball = g.ball;
      const bFriction = Math.pow(FRICTION, dt * 60);
      ball.vx *= bFriction;
      ball.vy *= bFriction;
      ball.x += ball.vx * dt * 60;
      ball.y += ball.vy * dt * 60;

      // Ball wall collisions (top/bottom)
      if (ball.y - BALL_R < 0) {
        ball.y = BALL_R;
        ball.vy = Math.abs(ball.vy) * 0.75;
      }
      if (ball.y + BALL_R > H) {
        ball.y = H - BALL_R;
        ball.vy = -Math.abs(ball.vy) * 0.75;
      }

      // Ball left wall / goal
      const inLeftGoal = ball.y > GOAL_Y && ball.y < GOAL_Y + GOAL_H;
      const inRightGoal = ball.y > GOAL_Y && ball.y < GOAL_Y + GOAL_H;

      if (ball.x - BALL_R < 0) {
        if (inLeftGoal) {
          // GOAL: team 2 scores (red)
          g.score[1]++;
          setScore([...g.score]);
          g.celebration = 120;
          g.scoringTeam = 1;
        } else {
          ball.x = BALL_R;
          ball.vx = Math.abs(ball.vx) * 0.75;
        }
      }
      if (ball.x + BALL_R > W) {
        if (inRightGoal) {
          // GOAL: team 1 scores (blue)
          g.score[0]++;
          setScore([...g.score]);
          g.celebration = 120;
          g.scoringTeam = 0;
        } else {
          ball.x = W - BALL_R;
          ball.vx = -Math.abs(ball.vx) * 0.75;
        }
      }

      // Player-ball collision
      for (const p of g.players) {
        const d = dist(p, ball);
        const minD = PLAYER_R + BALL_R;
        if (d < minD && d > 0.5) {
          const dx = ball.x - p.x;
          const dy = ball.y - p.y;
          const [nx, ny] = normalize(dx, dy);
          ball.x = p.x + nx * (minD + 0.5);
          ball.y = p.y + ny * (minD + 0.5);
          const relVx = ball.vx - p.vx;
          const relVy = ball.vy - p.vy;
          const dot = relVx * nx + relVy * ny;
          if (dot < 0) {
            ball.vx -= dot * nx * 1.5;
            ball.vy -= dot * ny * 1.5;
          }
          ball.vx += p.vx * 0.5 + nx * 1.2;
          ball.vy += p.vy * 0.5 + ny * 1.2;
          const bSpd = Math.sqrt(ball.vx ** 2 + ball.vy ** 2);
          if (bSpd > 13) {
            ball.vx = (ball.vx / bSpd) * 13;
            ball.vy = (ball.vy / bSpd) * 13;
          }
        }
      }

      // Player-player collision
      const [pp1, pp2] = g.players;
      const pd = dist(pp1, pp2);
      if (pd < PLAYER_R * 2 && pd > 0.1) {
        const dx = pp2.x - pp1.x;
        const dy = pp2.y - pp1.y;
        const [nx, ny] = normalize(dx, dy);
        const overlap = (PLAYER_R * 2 - pd) / 2;
        pp1.x -= nx * overlap;
        pp1.y -= ny * overlap;
        pp2.x += nx * overlap;
        pp2.y += ny * overlap;
      }
    }

    function drawField(ctx) {
      // Grass gradient
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#2e7d32');
      grad.addColorStop(0.5, '#388e3c');
      grad.addColorStop(1, '#2e7d32');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Stripe pattern
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      for (let i = 0; i < 8; i++) {
        if (i % 2 === 0) ctx.fillRect(i * (W / 8), 0, W / 8, H);
      }

      // Field border
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(30, 15, W - 60, H - 30);

      // Center line
      ctx.beginPath();
      ctx.moveTo(W / 2, 15);
      ctx.lineTo(W / 2, H - 15);
      ctx.stroke();

      // Center circle
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 65, 0, Math.PI * 2);
      ctx.stroke();

      // Center dot
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 4, 0, Math.PI * 2);
      ctx.fill();

      // Penalty areas
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(30, GOAL_Y - 40, 110, GOAL_H + 80);
      ctx.strokeRect(W - 140, GOAL_Y - 40, 110, GOAL_H + 80);

      // Penalty spots
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(105, H / 2, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(W - 105, H / 2, 3, 0, Math.PI * 2); ctx.fill();

      // Goals (nets)
      // Left goal
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(0, GOAL_Y, GOAL_W, GOAL_H);
      // Net lines left
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(0, GOAL_Y + (GOAL_H / 5) * i);
        ctx.lineTo(GOAL_W, GOAL_Y + (GOAL_H / 5) * i);
        ctx.stroke();
      }
      for (let i = 1; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo((GOAL_W / 3) * i, GOAL_Y);
        ctx.lineTo((GOAL_W / 3) * i, GOAL_Y + GOAL_H);
        ctx.stroke();
      }
      // Left goal posts
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, GOAL_Y - 3, GOAL_W + 3, 6);
      ctx.fillRect(0, GOAL_Y + GOAL_H - 3, GOAL_W + 3, 6);

      // Right goal
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(W - GOAL_W, GOAL_Y, GOAL_W, GOAL_H);
      // Net lines right
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(W - GOAL_W, GOAL_Y + (GOAL_H / 5) * i);
        ctx.lineTo(W, GOAL_Y + (GOAL_H / 5) * i);
        ctx.stroke();
      }
      for (let i = 1; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(W - GOAL_W + (GOAL_W / 3) * i, GOAL_Y);
        ctx.lineTo(W - GOAL_W + (GOAL_W / 3) * i, GOAL_Y + GOAL_H);
        ctx.stroke();
      }
      // Right goal posts
      ctx.fillStyle = '#fff';
      ctx.fillRect(W - GOAL_W - 3, GOAL_Y - 3, GOAL_W + 3, 6);
      ctx.fillRect(W - GOAL_W - 3, GOAL_Y + GOAL_H - 3, GOAL_W + 3, 6);
    }

    function drawPlayer(ctx, p, index) {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(p.x + 3, p.y + 6, PLAYER_R * 0.9, PLAYER_R * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Body glow
      const grd = ctx.createRadialGradient(p.x - 4, p.y - 4, 2, p.x, p.y, PLAYER_R);
      grd.addColorStop(0, lighten(p.color));
      grd.addColorStop(1, p.teamColor);
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Jersey number
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(index + 1, p.x, p.y);
    }

    function lighten(hex) {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `rgb(${Math.min(255, r + 60)},${Math.min(255, g + 60)},${Math.min(255, b + 60)})`;
    }

    function drawBall(ctx, ball) {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(ball.x + 2, ball.y + 5, BALL_R * 0.9, BALL_R * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ball body
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      // Ball pattern (pentagon-like)
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(ball.x - 3, ball.y - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ball.x + 4, ball.y - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ball.x, ball.y + 4, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Shine
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(ball.x - 3, ball.y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    function draw(g) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      drawField(ctx);

      // Players
      g.players.forEach((p, i) => drawPlayer(ctx, p, i));

      // Ball
      drawBall(ctx, g.ball);

      // Celebration overlay
      if (g.celebration > 0) {
        const alpha = Math.min(1, g.celebration / 60) * 0.35;
        ctx.fillStyle = g.scoringTeam === 0
          ? `rgba(41, 182, 246, ${alpha})`
          : `rgba(239, 83, 80, ${alpha})`;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 72px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 10;
        ctx.fillText('GOL!', W / 2, H / 2 - 10);
        ctx.font = '24px system-ui';
        ctx.fillStyle = '#fff';
        ctx.fillText(
          g.scoringTeam === 0 ? 'Equipo Azul anota' : 'Equipo Rojo anota',
          W / 2, H / 2 + 50
        );
        ctx.shadowBlur = 0;
      }
    }

    function loop(timestamp) {
      if (prevTimeRef.current === null) prevTimeRef.current = timestamp;
      const rawDt = (timestamp - prevTimeRef.current) / 1000;
      prevTimeRef.current = timestamp;
      const dt = Math.min(rawDt, 0.05); // cap at 50ms to avoid spiral of death

      const g = gameRef.current;
      if (g) {
        update(dt);
        draw(g);
      }
      animRef.current = requestAnimationFrame(loop);
    }

    prevTimeRef.current = null;
    secondAccRef.current = 0;
    animRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animRef.current);
    };
  }, [screen]);

  const BG = 'linear-gradient(135deg, #1a3a1a 0%, #0d2b0d 50%, #1a3a1a 100%)';

  if (screen === 'setup') {
    return (
      <div style={{
        minHeight: '100vh',
        background: BG,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif',
        gap: 32,
      }}>
        <button
          onClick={onBack}
          style={{
            position: 'fixed', top: 20, left: 20,
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: '#fff', borderRadius: 8,
            padding: '8px 16px', cursor: 'pointer', fontSize: 14,
          }}
        >
          ← Menú
        </button>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 72, marginBottom: 8 }}>⚽</div>
          <h1 style={{ color: '#fff', margin: 0, fontSize: 36, letterSpacing: 4, fontWeight: 200 }}>
            FÚTBOL
          </h1>
          <p style={{ color: '#81c784', margin: '8px 0 0', fontSize: 14 }}>
            Juego de campo completo
          </p>
        </div>

        <div style={{
          background: 'rgba(255,255,255,0.07)',
          border: '2px solid rgba(255,255,255,0.12)',
          borderRadius: 16,
          padding: '28px 36px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
          minWidth: 340,
        }}>
          <p style={{ color: '#aaa', margin: 0, fontSize: 14, textTransform: 'uppercase', letterSpacing: 2 }}>
            Modo de juego
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
            <button
              onClick={() => startGame('cpu')}
              style={{
                padding: '14px 32px',
                background: '#43a047',
                color: '#fff',
                border: 'none',
                borderRadius: 10,
                cursor: 'pointer',
                fontSize: 16,
                fontWeight: 600,
                width: '100%',
              }}
            >
              ⚽ Jugar contra la CPU
            </button>
            <button
              onClick={() => startGame('2p')}
              style={{
                padding: '14px 32px',
                background: 'rgba(255,255,255,0.1)',
                color: '#e0e0e0',
                border: '2px solid rgba(255,255,255,0.2)',
                borderRadius: 10,
                cursor: 'pointer',
                fontSize: 16,
                fontWeight: 600,
                width: '100%',
              }}
            >
              👥 Dos jugadores
            </button>
          </div>

          <div style={{
            background: 'rgba(0,0,0,0.3)',
            borderRadius: 8,
            padding: '12px 16px',
            width: '100%',
            boxSizing: 'border-box',
          }}>
            <p style={{ color: '#81c784', margin: '0 0 6px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
              Controles
            </p>
            <p style={{ color: '#aaa', margin: 0, fontSize: 13, lineHeight: 1.7 }}>
              <span style={{ color: '#29b6f6' }}>Jugador 1 (Azul):</span> WASD<br />
              <span style={{ color: '#ef5350' }}>Jugador 2 (Rojo):</span> Flechas ↑↓←→<br />
              Duración: 90 segundos
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'gameover') {
    const s = finalScore || [0, 0];
    const winner = s[0] > s[1] ? 'Azul' : s[1] > s[0] ? 'Rojo' : null;
    return (
      <div style={{
        minHeight: '100vh',
        background: BG,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif',
        gap: 24,
      }}>
        <div style={{ fontSize: 72 }}>🏆</div>
        <h1 style={{ color: '#ffd700', margin: 0, fontSize: 32, fontWeight: 700 }}>
          {winner ? `Gana el equipo ${winner}!` : 'Empate!'}
        </h1>
        <div style={{
          display: 'flex',
          gap: 32,
          alignItems: 'center',
          background: 'rgba(255,255,255,0.07)',
          borderRadius: 16,
          padding: '24px 48px',
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#29b6f6', fontSize: 14, fontWeight: 700, marginBottom: 4 }}>AZUL</div>
            <div style={{ color: '#fff', fontSize: 64, fontWeight: 900, lineHeight: 1 }}>{s[0]}</div>
          </div>
          <div style={{ color: '#555', fontSize: 32 }}>—</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#ef5350', fontSize: 14, fontWeight: 700, marginBottom: 4 }}>ROJO</div>
            <div style={{ color: '#fff', fontSize: 64, fontWeight: 900, lineHeight: 1 }}>{s[1]}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            onClick={onBack}
            style={{
              padding: '12px 24px',
              background: 'rgba(255,255,255,0.1)',
              color: '#ccc',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            ← Menú
          </button>
          <button
            onClick={() => startGame(gameRef.current?.mode || 'cpu')}
            style={{
              padding: '12px 28px',
              background: '#43a047',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            Jugar de nuevo
          </button>
        </div>
      </div>
    );
  }

  // Playing screen
  const mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const secs = (timeLeft % 60).toString().padStart(2, '0');

  return (
    <div style={{
      minHeight: '100vh',
      background: BG,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif',
      gap: 12,
    }}>
      {/* HUD */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 24,
        background: 'rgba(0,0,0,0.4)',
        borderRadius: 12,
        padding: '10px 32px',
        minWidth: W,
        justifyContent: 'space-between',
        boxSizing: 'border-box',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ color: '#29b6f6', fontWeight: 900, fontSize: 28 }}>{score[0]}</span>
          <span style={{ color: '#29b6f6', fontSize: 13, fontWeight: 600 }}>AZUL (WASD)</span>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#ffd700', fontSize: 22, fontWeight: 700, letterSpacing: 2 }}>
            {mins}:{secs}
          </div>
          <div style={{ color: '#555', fontSize: 11, letterSpacing: 1 }}>TIEMPO</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ color: '#ef5350', fontSize: 13, fontWeight: 600 }}>
            {gameRef.current?.mode === '2p' ? 'ROJO (↑↓←→)' : 'CPU'}
          </span>
          <span style={{ color: '#ef5350', fontWeight: 900, fontSize: 28 }}>{score[1]}</span>
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ borderRadius: 8, boxShadow: '0 8px 40px rgba(0,0,0,0.6)', display: 'block' }}
      />

      {/* Controls legend */}
      <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        <button
          onClick={onBack}
          style={{
            padding: '8px 16px',
            background: 'rgba(255,255,255,0.08)',
            color: '#aaa',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          ← Menú
        </button>
        <span style={{ color: '#555', fontSize: 12 }}>
          Jugador 1: <span style={{ color: '#29b6f6' }}>W A S D</span>
          &nbsp;&nbsp;|&nbsp;&nbsp;
          {gameRef.current?.mode === '2p'
            ? <>Jugador 2: <span style={{ color: '#ef5350' }}>↑ ↓ ← →</span></>
            : <span style={{ color: '#ef5350' }}>CPU controlado por IA</span>
          }
        </span>
      </div>
    </div>
  );
}

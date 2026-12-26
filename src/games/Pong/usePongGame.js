import { useState, useEffect, useCallback, useRef } from 'react';
import { sounds } from '../../utils/sound';

export const CANVAS_WIDTH = 600;
export const CANVAS_HEIGHT = 450;
const PADDLE_WIDTH = 10;
const PADDLE_HEIGHT = 70;
const PADDLE_SPEED = 6;
const BALL_SIZE = 8;
const INITIAL_BALL_SPEED = 4;
// Capped below PADDLE_WIDTH so the ball can never move farther than a paddle's
// width in one frame — otherwise a long rally could speed the ball up enough
// to tunnel straight through a paddle without ever triggering the collision check.
const MAX_BALL_SPEED = 9;
const WINNING_SCORE = 7;

function initialState() {
  return {
    leftY: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
    rightY: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
    ballX: CANVAS_WIDTH / 2,
    ballY: CANVAS_HEIGHT / 2,
    ballVX: INITIAL_BALL_SPEED * (Math.random() > 0.5 ? 1 : -1),
    ballVY: (Math.random() * 2 - 1) * INITIAL_BALL_SPEED,
  };
}

export default function usePongGame() {
  const [leftScore, setLeftScore] = useState(0);
  const [rightScore, setRightScore] = useState(0);
  const [gameState, setGameState] = useState('idle'); // idle | playing | paused | over
  const [winner, setWinner] = useState(null);
  const [cpuWins, setCpuWins] = useState(() => parseInt(localStorage.getItem('pong_cpu_wins') || '0', 10));
  // Scores and the CPU win count are mirrored in refs so the game loop computes the
  // next value and runs side effects (sounds, win detection, localStorage) exactly
  // once per point, outside any state-updater function. Updaters are double-invoked
  // by React.StrictMode in development, which used to count one CPU win twice.
  const leftScoreRef = useRef(0);
  const rightScoreRef = useRef(0);
  const cpuWinsRef = useRef(parseInt(localStorage.getItem('pong_cpu_wins') || '0', 10));
  const [leftScorePop, setLeftScorePop] = useState(false);
  const [rightScorePop, setRightScorePop] = useState(false);
  const [mode, setMode] = useState('ai'); // 'ai' or '2p'
  const [aiDifficulty, setAiDifficultyState] = useState(
    () => localStorage.getItem('pong_ai_difficulty') || 'medium'
  ); // 'easy' | 'medium' | 'hard'
  const setAiDifficulty = useCallback((d) => {
    setAiDifficultyState(d);
    localStorage.setItem('pong_ai_difficulty', d);
  }, []);

  const stateRef = useRef(initialState());
  const [phones, setPhones] = useState([]);
  const p1 = phones.find(phone => phone.seat === 1);
  const p2 = phones.find(phone => phone.seat === 2);
  const pause = useCallback(() => setGameState(s => s === 'playing' ? 'paused' : s), []);
  const resume = useCallback(() => setGameState(s => s === 'paused' ? 'playing' : s), []);
  const keysRef = useRef({});
  const rafRef = useRef(null);

  const resetGame = useCallback((selectedMode = mode, nextState = 'playing') => {
    setMode(selectedMode);
    setLeftScore(0);
    setRightScore(0);
    leftScoreRef.current = 0;
    rightScoreRef.current = 0;
    setWinner(null);
    stateRef.current = initialState();
    setGameState(nextState);
  }, [mode]);

  const resetBall = useCallback((direction) => {
    stateRef.current.ballX = CANVAS_WIDTH / 2;
    stateRef.current.ballY = CANVAS_HEIGHT / 2;
    stateRef.current.ballVX = INITIAL_BALL_SPEED * direction;
    stateRef.current.ballVY = (Math.random() * 2 - 1) * INITIAL_BALL_SPEED;
  }, []);

  // Keyboard input
  useEffect(() => {
    const handleDown = (e) => { keysRef.current[e.key] = true; };
    const handleUp = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    return () => {
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
    };
  }, []);

  // Pause toggle
  useEffect(() => {
    const handlePause = (e) => {
      if (e.target.closest?.('dialog')) return;
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        setGameState(s => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s));
      }
    };
    window.addEventListener('keydown', handlePause);
    return () => window.removeEventListener('keydown', handlePause);
  }, []);

  // Main game loop
  useEffect(() => {
    if (gameState !== 'playing') {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const tick = () => {
      const s = stateRef.current;
      const keys = keysRef.current;

      // Read held input once per frame. Keyboard still works if a phone goes away.
      const left = Number(!!(keys.s || keys.S)) - Number(!!(keys.w || keys.W));
      s.leftY += PADDLE_SPEED * (left || p1?.move() || 0);
      s.leftY = Math.max(0, Math.min(CANVAS_HEIGHT - PADDLE_HEIGHT, s.leftY));

      if (mode === '2p') {
        const right = Number(!!keys.ArrowDown) - Number(!!keys.ArrowUp);
        s.rightY += PADDLE_SPEED * (right || p2?.move() || 0);
        s.rightY = Math.max(0, Math.min(CANVAS_HEIGHT - PADDLE_HEIGHT, s.rightY));
      } else {
        // AI: track ball with lag that scales by difficulty
        const AI_SPEED_MULT = { easy: 0.5, medium: 0.75, hard: 0.95 };
        const paddleCenter = s.rightY + PADDLE_HEIGHT / 2;
        const diff = s.ballY - paddleCenter;
        const aiSpeed = PADDLE_SPEED * (AI_SPEED_MULT[aiDifficulty] || 0.75);
        if (Math.abs(diff) > 4) {
          s.rightY += Math.sign(diff) * aiSpeed;
        }
        s.rightY = Math.max(0, Math.min(CANVAS_HEIGHT - PADDLE_HEIGHT, s.rightY));
      }

      // Ball movement
      s.ballX += s.ballVX;
      s.ballY += s.ballVY;

      // Top/bottom collision
      if (s.ballY <= 0 || s.ballY >= CANVAS_HEIGHT - BALL_SIZE) {
        s.ballVY *= -1;
        s.ballY = Math.max(0, Math.min(CANVAS_HEIGHT - BALL_SIZE, s.ballY));
        sounds.wallBounce();
      }

      // Left paddle collision
      if (
        s.ballX <= PADDLE_WIDTH + 10 &&
        s.ballX >= 10 &&
        s.ballY + BALL_SIZE >= s.leftY &&
        s.ballY <= s.leftY + PADDLE_HEIGHT &&
        s.ballVX < 0
      ) {
        s.ballVX *= -1.05;
        s.ballVX = Math.sign(s.ballVX) * Math.min(Math.abs(s.ballVX), MAX_BALL_SPEED);
        const hitPos = (s.ballY - s.leftY) / PADDLE_HEIGHT - 0.5;
        s.ballVY += hitPos * 3;
        s.ballVY = Math.sign(s.ballVY) * Math.min(Math.abs(s.ballVY), MAX_BALL_SPEED);
        sounds.paddleHit();
      }

      // Right paddle collision
      if (
        s.ballX + BALL_SIZE >= CANVAS_WIDTH - PADDLE_WIDTH - 10 &&
        s.ballX <= CANVAS_WIDTH - 10 &&
        s.ballY + BALL_SIZE >= s.rightY &&
        s.ballY <= s.rightY + PADDLE_HEIGHT &&
        s.ballVX > 0
      ) {
        s.ballVX *= -1.05;
        s.ballVX = Math.sign(s.ballVX) * Math.min(Math.abs(s.ballVX), MAX_BALL_SPEED);
        const hitPos = (s.ballY - s.rightY) / PADDLE_HEIGHT - 0.5;
        s.ballVY += hitPos * 3;
        s.ballVY = Math.sign(s.ballVY) * Math.min(Math.abs(s.ballVY), MAX_BALL_SPEED);
        sounds.paddleHit();
      }

      // Scoring
      if (s.ballX < 0) {
        const ns = ++rightScoreRef.current;
        setRightScore(ns);
        if (ns >= WINNING_SCORE) {
          setWinner('right');
          setGameState('over');
          sounds.pongLose();
        } else if (ns === WINNING_SCORE - 1) {
          sounds.matchPoint();
        } else {
          sounds.pongScore();
        }
        setRightScorePop(true);
        setTimeout(() => setRightScorePop(false), 300);
        resetBall(1);
      } else if (s.ballX > CANVAS_WIDTH) {
        const ns = ++leftScoreRef.current;
        setLeftScore(ns);
        if (ns >= WINNING_SCORE) {
          setWinner('left');
          setGameState('over');
          sounds.pongWin();
          if (mode === 'ai') {
            cpuWinsRef.current += 1;
            setCpuWins(cpuWinsRef.current);
            localStorage.setItem('pong_cpu_wins', cpuWinsRef.current);
          }
        } else if (ns === WINNING_SCORE - 1) {
          sounds.matchPoint();
        } else {
          sounds.pongScore();
        }
        setLeftScorePop(true);
        setTimeout(() => setLeftScorePop(false), 300);
        resetBall(-1);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [gameState, mode, aiDifficulty, resetBall, p1, p2]);

  return {
    leftScore, rightScore, gameState, winner, mode, cpuWins, aiDifficulty, setAiDifficulty,
    leftScorePop, rightScorePop,
    stateRef, resetGame, setMode, pause, resume, phones, setPhones, p1, p2,
    CANVAS_WIDTH, CANVAS_HEIGHT, PADDLE_WIDTH, PADDLE_HEIGHT, BALL_SIZE, WINNING_SCORE,
  };
}

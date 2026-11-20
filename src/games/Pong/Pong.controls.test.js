import { render, screen, fireEvent } from '@testing-library/react';
import Pong from './Pong';
import usePongGame from './usePongGame';

// Pong.test.js covers the mode buttons and a few overlays. This file covers the rest of the
// screen: the difficulty buttons, the score-bar labels, the retry button and what each overlay
// shows in each game mode. The hook is mocked so each test controls exactly what the screen is
// handed; jsdom has no canvas, so its drawing context is stubbed.
jest.mock('./usePongGame');

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => ({
    clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
    setLineDash() {},
  });
});

function mockState(overrides = {}) {
  return {
    leftScore: 0, rightScore: 0, gameState: 'idle', winner: null,
    mode: 'ai', cpuWins: 0, aiDifficulty: 'medium', setAiDifficulty: jest.fn(),
    leftScorePop: false, rightScorePop: false,
    stateRef: { current: { leftY: 0, rightY: 0, ballX: 0, ballY: 0, ballVX: 0, ballVY: 0 } },
    resetGame: jest.fn(), setMode: jest.fn(),
    CANVAS_WIDTH: 600, CANVAS_HEIGHT: 450, PADDLE_WIDTH: 10, PADDLE_HEIGHT: 70,
    BALL_SIZE: 8, WINNING_SCORE: 7,
    ...overrides,
  };
}

function renderWith(overrides) {
  usePongGame.mockReturnValue(mockState(overrides));
  return render(<Pong />);
}

describe('the idle screen', () => {
  test('shows the title and the controls', () => {
    renderWith();
    expect(screen.getByText('🏓 PONG')).toBeInTheDocument();
    expect(screen.getByText('W/S')).toBeInTheDocument();
    expect(screen.getByText('MOVE')).toBeInTheDocument();
    expect(screen.getByText('PAUSE')).toBeInTheDocument();
  });

  test.each([
    ['🟢 EASY', 'easy'],
    ['🟡 MEDIUM', 'medium'],
    ['🔴 HARD', 'hard'],
  ])('the %s button chooses that CPU difficulty', (label, difficulty) => {
    const setAiDifficulty = jest.fn();
    renderWith({ setAiDifficulty });
    fireEvent.click(screen.getByText(label));
    expect(setAiDifficulty).toHaveBeenCalledTimes(1);
    expect(setAiDifficulty).toHaveBeenCalledWith(difficulty);
  });

  test('only the current difficulty is highlighted', () => {
    renderWith({ aiDifficulty: 'hard' });
    expect(screen.getByText('🔴 HARD')).toHaveClass('active');
    expect(screen.getByText('🟡 MEDIUM')).not.toHaveClass('active');
    expect(screen.getByText('🟢 EASY')).not.toHaveClass('active');
  });

  test('the count of wins against the CPU is shown only once there is one', () => {
    const { unmount } = renderWith({ cpuWins: 3 });
    expect(screen.getByText('🏆 BEAT CPU: 3x')).toBeInTheDocument();
    unmount();
    renderWith({ cpuWins: 0 });
    expect(screen.queryByText(/BEAT CPU/)).not.toBeInTheDocument();
  });
});

describe('the score bar', () => {
  test('the left side is always YOU', () => {
    renderWith({ gameState: 'playing' });
    expect(screen.getByText('YOU')).toBeInTheDocument();
  });

  test.each([
    ['easy', 'CPU (E)'],
    ['medium', 'CPU (M)'],
    ['hard', 'CPU (H)'],
  ])('against the CPU on %s the right side reads %s', (aiDifficulty, label) => {
    renderWith({ gameState: 'playing', mode: 'ai', aiDifficulty });
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  test('in 2-player mode the right side is P2, whatever the CPU difficulty', () => {
    renderWith({ gameState: 'playing', mode: '2p', aiDifficulty: 'hard' });
    expect(screen.getByText('P2')).toBeInTheDocument();
    expect(screen.queryByText(/CPU \(/)).not.toBeInTheDocument();
  });

  test('MATCH POINT shows under whichever side is one point from winning', () => {
    renderWith({ gameState: 'playing', rightScore: 6, leftScore: 2 });
    expect(screen.getAllByText('MATCH POINT')).toHaveLength(1);
  });

  test('both sides can be at match point at once', () => {
    renderWith({ gameState: 'playing', leftScore: 6, rightScore: 6 });
    expect(screen.getAllByText('MATCH POINT')).toHaveLength(2);
  });

  test('MATCH POINT is not shown when the game is not being played', () => {
    renderWith({ gameState: 'paused', leftScore: 6, rightScore: 6 });
    expect(screen.queryByText('MATCH POINT')).not.toBeInTheDocument();
  });
});

describe('the game-over screen', () => {
  test('shows the final score', () => {
    renderWith({ gameState: 'over', winner: 'left', leftScore: 7, rightScore: 3 });
    expect(screen.getByText('7 - 3')).toBeInTheDocument();
  });

  test.each(['ai', '2p'])('RETRY starts another game in the same mode (%s)', (mode) => {
    const resetGame = jest.fn();
    renderWith({ gameState: 'over', winner: 'left', mode, resetGame });
    fireEvent.click(screen.getByText('↺ RETRY'));
    expect(resetGame).toHaveBeenCalledTimes(1);
    expect(resetGame).toHaveBeenCalledWith(mode);
  });

  test('the winner is named for the mode: CPU WINS against the CPU, P2 WINS in 2-player', () => {
    const { unmount } = renderWith({ gameState: 'over', winner: 'right', mode: 'ai' });
    expect(screen.getByText('💻 CPU WINS')).toBeInTheDocument();
    unmount();
    renderWith({ gameState: 'over', winner: 'right', mode: '2p' });
    expect(screen.getByText('🏆 P2 WINS!')).toBeInTheDocument();
  });

  test('a loss is shown in red and a win is not', () => {
    const { unmount } = renderWith({ gameState: 'over', winner: 'right', mode: 'ai' });
    expect(screen.getByText('💻 CPU WINS')).toHaveClass('red');
    unmount();
    renderWith({ gameState: 'over', winner: 'left', mode: 'ai', aiDifficulty: 'medium' });
    expect(screen.getByText('🏆 YOU WIN!')).not.toHaveClass('red');
  });

  test('LEGENDARY WIN is for beating the CPU on hard only', () => {
    // 2-player mode has no CPU, and easier difficulties are an ordinary win
    const cases = [
      [{ mode: 'ai', aiDifficulty: 'hard' }, '🏆 LEGENDARY WIN!'],
      [{ mode: 'ai', aiDifficulty: 'medium' }, '🏆 YOU WIN!'],
      [{ mode: 'ai', aiDifficulty: 'easy' }, '🏆 YOU WIN!'],
      [{ mode: '2p', aiDifficulty: 'hard' }, '🏆 YOU WIN!'],
    ];
    cases.forEach(([setup, headline]) => {
      const { unmount } = renderWith({ gameState: 'over', winner: 'left', ...setup });
      expect(screen.getByText(headline)).toBeInTheDocument();
      unmount();
    });
  });

  test('shows which difficulty it was against the CPU, and nothing in 2-player mode', () => {
    const { unmount } = renderWith({ gameState: 'over', winner: 'left', mode: 'ai', aiDifficulty: 'hard' });
    expect(screen.getByText('🔴 HARD')).toBeInTheDocument();
    unmount();
    renderWith({ gameState: 'over', winner: 'left', mode: '2p', aiDifficulty: 'hard' });
    expect(screen.queryByText('🔴 HARD')).not.toBeInTheDocument();
  });
});

describe('the pause screen', () => {
  test('shows the score and how to resume', () => {
    renderWith({ gameState: 'paused', leftScore: 3, rightScore: 2 });
    expect(screen.getByText('⏸ PAUSED')).toBeInTheDocument();
    expect(screen.getByText('3 - 2')).toBeInTheDocument();
    expect(screen.getByText('PRESS P TO RESUME')).toBeInTheDocument();
  });

  test('shows the CPU difficulty in a CPU game and not in a 2-player game', () => {
    const { unmount } = renderWith({ gameState: 'paused', mode: 'ai', aiDifficulty: 'easy' });
    expect(screen.getByText('🟢 EASY')).toBeInTheDocument();
    unmount();
    renderWith({ gameState: 'paused', mode: '2p', aiDifficulty: 'easy' });
    expect(screen.queryByText('🟢 EASY')).not.toBeInTheDocument();
  });
});

test('no overlay covers the board while a game is being played', () => {
  renderWith({ gameState: 'playing' });
  expect(screen.queryByText('🏓 PONG')).not.toBeInTheDocument();
  expect(screen.queryByText('⏸ PAUSED')).not.toBeInTheDocument();
  expect(screen.queryByText('↺ RETRY')).not.toBeInTheDocument();
});

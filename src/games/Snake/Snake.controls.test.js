import { render, screen, fireEvent } from '@testing-library/react';
import Snake from './Snake';
import useSnakeGame, { DIFFICULTIES } from './useSnakeGame';

// Snake.test.js covers the idle and game-over overlays and the D-pad. This file covers the control
// bar (difficulty and walls), the speed meter and the eat burst. The hook is mocked so each test
// controls exactly what the screen is handed.
jest.mock('./useSnakeGame', () => ({
  __esModule: true,
  default: jest.fn(),
  DIFFICULTIES: jest.requireActual('./useSnakeGame').DIFFICULTIES,
}));

function mockState(overrides = {}) {
  return {
    snake: [], food: { x: 5, y: 5 }, score: 0, highScore: 0, bestLength: 0,
    gameState: 'idle', speed: DIFFICULTIES.medium.speed, eatBurst: null,
    milestone: null, scoreBump: false,
    difficulty: 'medium', setDifficulty: jest.fn(), walls: false, setWalls: jest.fn(),
    resetGame: jest.fn(), setDirection: jest.fn(), BOARD_SIZE: 20,
    ...overrides,
  };
}

function renderWith(overrides) {
  useSnakeGame.mockReturnValue(mockState(overrides));
  return render(<Snake />);
}

describe('the difficulty buttons', () => {
  test.each(Object.keys(DIFFICULTIES))('the %s button chooses that difficulty', (key) => {
    const setDifficulty = jest.fn();
    renderWith({ setDifficulty });
    fireEvent.click(screen.getByText(DIFFICULTIES[key].label));
    expect(setDifficulty).toHaveBeenCalledTimes(1);
    expect(setDifficulty).toHaveBeenCalledWith(key);
  });

  test('each button explains its starting speed', () => {
    renderWith();
    Object.values(DIFFICULTIES).forEach((val) => {
      expect(screen.getByTitle(`${val.label} — starting speed ${val.speed}ms`)).toBeInTheDocument();
    });
  });

  test('they cannot be changed in the middle of a game', () => {
    renderWith({ gameState: 'playing' });
    Object.values(DIFFICULTIES).forEach((val) => {
      expect(screen.getByText(val.label)).toBeDisabled();
    });
  });

  test('they can be changed before a game and after one', () => {
    ['idle', 'over'].forEach((gameState) => {
      const { unmount } = renderWith({ gameState });
      expect(screen.getByText(DIFFICULTIES.hard.label)).toBeEnabled();
      unmount();
    });
  });
});

describe('the walls button', () => {
  test('says WRAP ON by default and WALLS ON when walls are on, with a matching explanation', () => {
    const { unmount } = renderWith({ walls: false });
    expect(screen.getByText('🌀 WRAP ON')).toHaveAttribute('title', 'Wrap ON: you pass through walls');
    unmount();
    renderWith({ walls: true });
    expect(screen.getByText('🧱 WALLS ON')).toHaveAttribute('title', 'Walls ON: hitting the border kills you');
  });

  test('is highlighted only while walls are on', () => {
    const { unmount } = renderWith({ walls: true });
    expect(screen.getByText('🧱 WALLS ON')).toHaveClass('walls-on');
    unmount();
    renderWith({ walls: false });
    expect(screen.getByText('🌀 WRAP ON')).not.toHaveClass('walls-on');
  });

  test('clicking it toggles walls (it hands the hook an updater that flips the value)', () => {
    const setWalls = jest.fn();
    renderWith({ setWalls });
    fireEvent.click(screen.getByText('🌀 WRAP ON'));
    expect(setWalls).toHaveBeenCalledTimes(1);
    const updater = setWalls.mock.calls[0][0];
    expect(updater(false)).toBe(true);
    expect(updater(true)).toBe(false);
  });

  test('cannot be changed in the middle of a game', () => {
    renderWith({ gameState: 'playing' });
    expect(screen.getByText('🌀 WRAP ON')).toBeDisabled();
  });

  test('the board gets its walls border only while walls are on', () => {
    const { container, unmount } = renderWith({ walls: true });
    expect(container.querySelector('.board')).toHaveClass('walls-active');
    unmount();
    const off = renderWith({ walls: false });
    expect(off.container.querySelector('.board')).not.toHaveClass('walls-active');
  });
});

describe('the speed meter', () => {
  const activeDots = (container) => container.querySelectorAll('.speed-dot.active').length;

  test('always has five dots', () => {
    const { container } = renderWith();
    expect(container.querySelectorAll('.speed-dot')).toHaveLength(5);
  });

  // Medium starts at 130ms and bottoms out at 40ms: five steps of 18ms each.
  test.each([
    [130, 1], [113, 1], [112, 2], [94, 3], [76, 4], [58, 5], [40, 5], [10, 5],
  ])('on medium at %ims the meter shows %i dot(s) lit', (speed, lit) => {
    const { container } = renderWith({ difficulty: 'medium', speed });
    expect(activeDots(container)).toBe(lit);
  });

  test('each difficulty starts with one dot lit at its own starting speed', () => {
    Object.entries(DIFFICULTIES).forEach(([difficulty, val]) => {
      const { container, unmount } = renderWith({ difficulty, speed: val.speed });
      expect(activeDots(container)).toBe(1);
      unmount();
    });
  });
});

describe('the score and the eat burst', () => {
  test('the score bumps (a brief animation class) when scoreBump is on', () => {
    const { container, unmount } = renderWith({ scoreBump: true, score: 10 });
    expect(container.querySelector('.score-value.bump')).not.toBeNull();
    unmount();
    const off = renderWith({ scoreBump: false, score: 10 });
    expect(off.container.querySelector('.score-value.bump')).toBeNull();
  });

  test('a burst of six particles appears where food was eaten', () => {
    const { container } = renderWith({ gameState: 'playing', eatBurst: { x: 7, y: 3, id: 1 } });
    expect(container.querySelectorAll('.eat-burst')).toHaveLength(1);
    expect(container.querySelectorAll('.burst-particle')).toHaveLength(6);
  });

  test('there is no burst when nothing was just eaten', () => {
    const { container } = renderWith({ gameState: 'playing', eatBurst: null });
    expect(container.querySelector('.eat-burst')).toBeNull();
  });
});

describe('the game-over screen', () => {
  const snakeOfLength = (n) => Array.from({ length: n }, (_, i) => ({ x: i, y: 0 }));

  test('RETRY starts again with the same difficulty and walls setting', () => {
    const resetGame = jest.fn();
    renderWith({ gameState: 'over', difficulty: 'hard', walls: true, resetGame });
    fireEvent.click(screen.getByText('↺ RETRY'));
    expect(resetGame).toHaveBeenCalledTimes(1);
    expect(resetGame).toHaveBeenCalledWith('hard', true);
  });

  test('shows the length reached, the best length, and the settings played on', () => {
    renderWith({
      gameState: 'over', snake: snakeOfLength(12), bestLength: 15, difficulty: 'hard', walls: true,
    });
    expect(screen.getByText('LENGTH: 12 · BEST: 15')).toBeInTheDocument();
    expect(screen.getByText(`${DIFFICULTIES.hard.label} · 🧱 WALLS`)).toBeInTheDocument();
  });

  test('says WRAP when walls were off', () => {
    renderWith({ gameState: 'over', snake: snakeOfLength(3), difficulty: 'easy', walls: false });
    expect(screen.getByText(`${DIFFICULTIES.easy.label} · 🌀 WRAP`)).toBeInTheDocument();
  });

  describe('the badges', () => {
    test('LONGEST SNAKE when this was the longest snake yet but not the best score', () => {
      renderWith({
        gameState: 'over', snake: snakeOfLength(20), bestLength: 20, score: 100, highScore: 500,
      });
      expect(screen.getByText('🐍 LONGEST SNAKE!')).toBeInTheDocument();
      expect(screen.queryByText(/NEW RECORD/)).not.toBeInTheDocument();
    });

    test('NEW RECORD takes the place of LONGEST SNAKE when both happened', () => {
      renderWith({
        gameState: 'over', snake: snakeOfLength(20), bestLength: 20, score: 500, highScore: 500,
      });
      expect(screen.getByText('🏆 NEW RECORD!')).toBeInTheDocument();
      expect(screen.queryByText(/LONGEST SNAKE/)).not.toBeInTheDocument();
    });

    test('no badge when neither the score nor the length was a best', () => {
      renderWith({
        gameState: 'over', snake: snakeOfLength(8), bestLength: 20, score: 100, highScore: 500,
      });
      expect(screen.queryByText(/NEW RECORD/)).not.toBeInTheDocument();
      expect(screen.queryByText(/LONGEST SNAKE/)).not.toBeInTheDocument();
    });

    test('no badge for an empty snake, even though its length equals a best of zero', () => {
      renderWith({ gameState: 'over', snake: [], bestLength: 0, score: 0, highScore: 0 });
      expect(screen.queryByText(/NEW RECORD/)).not.toBeInTheDocument();
      expect(screen.queryByText(/LONGEST SNAKE/)).not.toBeInTheDocument();
    });
  });
});

describe('the idle screen', () => {
  test.each([
    [false, '🌀 WRAP'],
    [true, '🧱 WALLS'],
  ])('shows the difficulty and the walls mode it will start with (walls %s)', (walls, mode) => {
    renderWith({ gameState: 'idle', difficulty: 'hard', walls });
    expect(screen.getByText(`${DIFFICULTIES.hard.label} · ${mode}`)).toBeInTheDocument();
  });
});

describe('the flash on the head where food was eaten', () => {
  const snakeFrom = (x, y) => [{ x, y }, { x: x - 1, y }, { x: x - 2, y }];
  const flashed = (container) => container.querySelectorAll('.flash');

  test('the head flashes when it is on the burst position', () => {
    const { container } = renderWith({
      gameState: 'playing', snake: snakeFrom(8, 4), eatBurst: { x: 8, y: 4, id: 1 },
    });
    expect(flashed(container)).toHaveLength(1);
  });

  test('nothing flashes when the burst is somewhere else', () => {
    const { container } = renderWith({
      gameState: 'playing', snake: snakeFrom(8, 4), eatBurst: { x: 12, y: 9, id: 1 },
    });
    expect(flashed(container)).toHaveLength(0);
  });

  test('a body segment on the burst position does not flash, only the head does', () => {
    // the burst is on the second segment, not on the head
    const { container } = renderWith({
      gameState: 'playing', snake: snakeFrom(8, 4), eatBurst: { x: 7, y: 4, id: 1 },
    });
    expect(flashed(container)).toHaveLength(0);
  });

  // Only matching BOTH coordinates counts: a burst in the head's column or in the head's row,
  // but not on the head itself, must not flash it.
  test('a burst in the same column as the head but a different row does not flash it', () => {
    const { container } = renderWith({
      gameState: 'playing', snake: snakeFrom(8, 4), eatBurst: { x: 8, y: 9, id: 1 },
    });
    expect(flashed(container)).toHaveLength(0);
  });

  test('a burst in the same row as the head but a different column does not flash it', () => {
    const { container } = renderWith({
      gameState: 'playing', snake: snakeFrom(8, 4), eatBurst: { x: 15, y: 4, id: 1 },
    });
    expect(flashed(container)).toHaveLength(0);
  });

  test('nothing flashes when nothing was just eaten', () => {
    const { container } = renderWith({ gameState: 'playing', snake: snakeFrom(8, 4), eatBurst: null });
    expect(flashed(container)).toHaveLength(0);
  });
});

import { render, screen, fireEvent, within } from '@testing-library/react';
import Minesweeper from './Minesweeper';
import useMinesweeper, { useChord } from './useMinesweeper';
import { buildFixtureBoard } from './testFixtures';

// Minesweeper.test.js covers a few overlay headlines and Minesweeper.cells.test.js the board. This
// file covers the two counters (mines left and the timer), the face, and the details on the win and
// lose screens. The hook is mocked so each test controls exactly what the screen is handed.
jest.mock('./useMinesweeper', () => ({
  __esModule: true,
  default: jest.fn(),
  useChord: jest.fn(),
}));

function mockState(overrides = {}) {
  return {
    board: null, difficulty: 'easy', gameState: 'idle', minesLeft: 10, time: 0,
    bestTimes: {}, halfwayCelebrated: false, rows: 9, cols: 9,
    resetGame: jest.fn(), handleReveal: jest.fn(),
    handleChordReveal: jest.fn(), handleFlag: jest.fn(),
    ...overrides,
  };
}

function renderWith(overrides) {
  useMinesweeper.mockReturnValue(mockState(overrides));
  return render(<Minesweeper />);
}

beforeEach(() => {
  useChord.mockReturnValue(jest.fn());
});

// The header holds two seven-segment readouts: mines left, then the timer.
const counters = (container) => [...container.querySelectorAll('.seven-seg')].map(el => el.textContent);
const overlayOf = (container) => within(container.querySelector('.mine-overlay'));

describe('the mine counter', () => {
  test.each([
    [10, '010'], [5, '005'], [0, '000'], [999, '999'], [1500, '999'],
    [-3, '-03'], [-99, '-99'], [-150, '-99'],
  ])('%i mines left reads %s', (minesLeft, shown) => {
    const { container } = renderWith({ minesLeft });
    expect(counters(container)[0]).toBe(shown);
  });
});

describe('the timer', () => {
  test.each([
    [0, '000'], [5, '005'], [59, '059'],
    [60, '01:00'], [65, '01:05'], [600, '10:00'], [3599, '59:59'],
    [5999, '99:59'], [9999, '99:59'],
  ])('%i seconds reads %s', (time, shown) => {
    const { container } = renderWith({ time });
    expect(counters(container)[1]).toBe(shown);
  });
});

describe('the face button', () => {
  test.each([
    ['idle', '🙂'], ['playing', '🙂'], ['won', '😎'], ['lost', '😵'],
  ])('shows the %s face', (gameState, face) => {
    renderWith({ gameState, board: [] });
    expect(screen.getByTitle('New game')).toHaveTextContent(face);
  });
});

describe('the win screen', () => {
  test.each([
    ['easy', '😎', 'YOU WIN!', '🟢 EASY'],
    ['medium', '😎', 'YOU WIN!', '🟡 MEDIUM'],
    ['hard', '🏆', 'LEGENDARY WIN!', '🔴 HARD'],
  ])('on %s shows %s, %s and %s', (difficulty, icon, headline, badge) => {
    const { container } = renderWith({ gameState: 'won', difficulty, time: 42, board: [] });
    const overlay = overlayOf(container);
    expect(overlay.getByText(icon)).toBeInTheDocument();
    expect(overlay.getByText(headline)).toBeInTheDocument();
    expect(overlay.getByText(badge)).toBeInTheDocument();
  });

  test('shows the time, in minutes and seconds once it passes a minute', () => {
    const slow = renderWith({ gameState: 'won', time: 65, board: [] });
    expect(overlayOf(slow.container).getByText('TIME: 1:05')).toBeInTheDocument();
    slow.unmount();
    const quick = renderWith({ gameState: 'won', time: 42, board: [] });
    expect(overlayOf(quick.container).getByText('TIME: 42s')).toBeInTheDocument();
  });

  test('PLAY AGAIN starts a new game at the same difficulty', () => {
    const resetGame = jest.fn();
    renderWith({ gameState: 'won', difficulty: 'medium', resetGame, board: [] });
    fireEvent.click(screen.getByText('▶ PLAY AGAIN'));
    expect(resetGame).toHaveBeenCalledTimes(1);
    expect(resetGame).toHaveBeenCalledWith('medium');
  });

  describe('the NEW BEST badge', () => {
    const newBest = (overrides) => {
      const { container, unmount } = renderWith({ gameState: 'won', board: [], ...overrides });
      const shown = within(container.querySelector('.mine-overlay')).queryByText(/NEW BEST/) !== null;
      unmount();
      return shown;
    };

    test('is shown for a first win, when there is no best time yet', () => {
      expect(newBest({ time: 50, bestTimes: {} })).toBe(true);
    });
    test('is shown when this time is the best, which is what a faster win becomes', () => {
      expect(newBest({ time: 40, bestTimes: { easy: 40 } })).toBe(true);
    });
    test('is not shown for a win slower than the saved best', () => {
      expect(newBest({ time: 50, bestTimes: { easy: 40 } })).toBe(false);
    });
    test('looks only at the difficulty that was played', () => {
      // a fast hard time must not stop an easy first win from being a best
      expect(newBest({ difficulty: 'easy', time: 50, bestTimes: { hard: 10 } })).toBe(true);
    });
    // Regression: the check was `!bestTime || ...`, so a saved best of 0 seconds (falsy) counted as
    // "no best yet" and any slower win was announced as a new best.
    test('is not shown for a slower win when the saved best is zero seconds', () => {
      expect(newBest({ time: 5, bestTimes: { easy: 0 } })).toBe(false);
    });
    test('is shown for another zero-second win, which ties the best', () => {
      expect(newBest({ time: 0, bestTimes: { easy: 0 } })).toBe(true);
    });
    test('is never shown when the game was not won', () => {
      const { container } = renderWith({ gameState: 'lost', board: [], time: 5, bestTimes: {} });
      expect(within(container).queryByText(/NEW BEST/)).toBeNull();
    });
  });
});

describe('the lose screen', () => {
  // A board with 10 mines. Flag two of them and one safe cell: only the two on mines count.
  const boardWithFlags = () => {
    const board = buildFixtureBoard();
    board[3][8].flagged = true; // a mine
    board[4][8].flagged = true; // a mine
    board[0][0].flagged = true; // not a mine
    return board;
  };

  test('shows BOOM! and the time', () => {
    const { container } = renderWith({ gameState: 'lost', time: 65, board: boardWithFlags() });
    const overlay = overlayOf(container);
    expect(overlay.getByText('💥')).toBeInTheDocument();
    expect(overlay.getByText('BOOM!')).toBeInTheDocument();
    expect(overlay.getByText('TIME: 1:05')).toBeInTheDocument();
  });

  test('counts only the flags that were on real mines, out of all the mines', () => {
    const { container } = renderWith({ gameState: 'lost', board: boardWithFlags() });
    expect(overlayOf(container).getByText('FOUND: 2/10 🚩')).toBeInTheDocument();
  });

  test('RETRY starts a new game at the same difficulty', () => {
    const resetGame = jest.fn();
    renderWith({ gameState: 'lost', difficulty: 'hard', resetGame, board: boardWithFlags() });
    fireEvent.click(screen.getByText('↺ RETRY'));
    expect(resetGame).toHaveBeenCalledTimes(1);
    expect(resetGame).toHaveBeenCalledWith('hard');
  });
});

test('neither result screen is showing while the game is in play', () => {
  renderWith({ gameState: 'playing', board: [] });
  expect(screen.queryByText('YOU WIN!')).not.toBeInTheDocument();
  expect(screen.queryByText('BOOM!')).not.toBeInTheDocument();
});

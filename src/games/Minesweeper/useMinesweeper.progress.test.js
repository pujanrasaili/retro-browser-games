import { renderHook, act } from '@testing-library/react';
import useMinesweeper, { useChord } from './useMinesweeper';
import { createBoard } from './mineUtils';
import { buildFixtureBoard } from './testFixtures';

// The halfway celebration (a chime and a callout) fires once per game, the first time at least half
// of the safe cells are revealed, and not on the move that wins the game. It had no tests.
jest.mock('./mineUtils', () => ({
  ...jest.requireActual('./mineUtils'),
  createBoard: jest.fn(),
}));

// Mines in a wall down column 4 (all nine rows) plus one in the far top-right corner: 10 mines,
// 71 safe cells. The wall splits the board. Clicking anywhere in columns 0-2 clears columns 0-3
// (36 cells, 50.7% of the safe cells); cells touching the wall (columns 3 and 5) show a number
// and reveal only themselves.
const WALL = [...Array.from({ length: 9 }, (_, row) => [row, 4]), [0, 8]];

beforeEach(() => {
  createBoard.mockReset();
  createBoard.mockImplementation(() => buildFixtureBoard(WALL));
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
  localStorage.clear();
});

const click = (hook, row, col) => act(() => hook.result.current.handleReveal(row, col));
const revealedSafeCells = (hook) =>
  hook.result.current.board.flat().filter(cell => cell.revealed && !cell.mine).length;

describe('the halfway celebration', () => {
  test('clearing just over half of the safe cells celebrates, and the callout fades after 1.2s', () => {
    const hook = renderHook(() => useMinesweeper());
    click(hook, 4, 0);
    expect(revealedSafeCells(hook)).toBe(36);                 // 36 of 71 safe cells
    expect(hook.result.current.gameState).toBe('playing');
    expect(hook.result.current.halfwayCelebrated).toBe(true);
    act(() => { jest.advanceTimersByTime(1199); });
    expect(hook.result.current.halfwayCelebrated).toBe(true);
    act(() => { jest.advanceTimersByTime(1); });
    expect(hook.result.current.halfwayCelebrated).toBe(false);
  });

  test('a small reveal does not celebrate; the big one afterwards does', () => {
    const hook = renderHook(() => useMinesweeper());
    click(hook, 4, 3);                                        // a number: opens only itself
    expect(revealedSafeCells(hook)).toBe(1);
    expect(hook.result.current.halfwayCelebrated).toBe(false);
    click(hook, 4, 0);
    expect(hook.result.current.halfwayCelebrated).toBe(true);
  });

  test('happens only once per game: more reveals afterwards do not celebrate again', () => {
    const hook = renderHook(() => useMinesweeper());
    click(hook, 4, 0);
    act(() => { jest.advanceTimersByTime(1200); });
    expect(hook.result.current.halfwayCelebrated).toBe(false);
    click(hook, 4, 5);                                        // still more than half revealed
    expect(hook.result.current.halfwayCelebrated).toBe(false);
  });

  test('is not shown on the move that wins the game', () => {
    createBoard.mockImplementation(() => buildFixtureBoard()); // one click clears everything
    const hook = renderHook(() => useMinesweeper());
    click(hook, 4, 0);
    expect(hook.result.current.gameState).toBe('won');
    expect(hook.result.current.halfwayCelebrated).toBe(false);
  });

  test('is not shown when the game is lost', () => {
    const hook = renderHook(() => useMinesweeper());
    click(hook, 4, 3);
    click(hook, 4, 4);                                        // a mine in the wall
    expect(hook.result.current.gameState).toBe('lost');
    expect(hook.result.current.halfwayCelebrated).toBe(false);
  });

  test('a new game can celebrate again', () => {
    const hook = renderHook(() => useMinesweeper());
    click(hook, 4, 0);
    act(() => { jest.advanceTimersByTime(1200); });
    expect(hook.result.current.halfwayCelebrated).toBe(false);

    act(() => hook.result.current.resetGame('easy'));
    click(hook, 4, 0);
    expect(hook.result.current.halfwayCelebrated).toBe(true);
  });
});

// The chord handler (a double-click on a number whose flags are all placed) has its own copy of the
// halfway logic, separate from the one for an ordinary click, so it needs its own tests. On the wall
// board, (4,3) touches three wall mines. With those flagged, chording it opens its other neighbours,
// which cascade through columns 0-3: the same 36 of 71 safe cells.
describe('the halfway celebration through a chord', () => {
  const flag = (hook, row, col) =>
    act(() => hook.result.current.handleFlag({ preventDefault() {} }, row, col));
  const chord = (hook, row, col) => {
    const h = hook.result.current;
    act(() => useChord(h.board, h.gameState, h.rows, h.cols, h.handleChordReveal)(row, col));
  };
  const readyToChord = () => {
    const hook = renderHook(() => useMinesweeper());
    click(hook, 4, 3);                       // a 3: opens only itself
    [[3, 4], [4, 4], [5, 4]].forEach(([row, col]) => flag(hook, row, col));
    return hook;
  };

  test('a chord that clears over half the board celebrates, fading after 1.2s', () => {
    const hook = readyToChord();
    expect(hook.result.current.halfwayCelebrated).toBe(false);
    chord(hook, 4, 3);
    expect(revealedSafeCells(hook)).toBe(36);
    expect(hook.result.current.gameState).toBe('playing');
    expect(hook.result.current.halfwayCelebrated).toBe(true);
    act(() => { jest.advanceTimersByTime(1199); });
    expect(hook.result.current.halfwayCelebrated).toBe(true);
    act(() => { jest.advanceTimersByTime(1); });
    expect(hook.result.current.halfwayCelebrated).toBe(false);
  });

  test('only once per game: a click after a celebrating chord does not celebrate again', () => {
    const hook = readyToChord();
    chord(hook, 4, 3);
    act(() => { jest.advanceTimersByTime(1200); });
    click(hook, 4, 5);                       // still more than half revealed
    expect(hook.result.current.halfwayCelebrated).toBe(false);
  });

  test('a celebration from a click is not repeated by a later chord', () => {
    const hook = readyToChord();
    click(hook, 4, 0);                       // an ordinary click clears the left side: celebrates
    expect(hook.result.current.halfwayCelebrated).toBe(true);
    act(() => { jest.advanceTimersByTime(1200); });
    chord(hook, 4, 3);                       // nothing new to open, and it must not celebrate again
    expect(hook.result.current.halfwayCelebrated).toBe(false);
  });

  test('a chord that wins the game does not celebrate halfway', () => {
    createBoard.mockImplementation(() => buildFixtureBoard());  // the right-hand wall layout
    const hook = renderHook(() => useMinesweeper());
    click(hook, 4, 7);
    [[3, 8], [4, 8], [5, 8]].forEach(([row, col]) => flag(hook, row, col));
    chord(hook, 4, 7);
    expect(hook.result.current.gameState).toBe('won');
    expect(hook.result.current.halfwayCelebrated).toBe(false);
  });
});

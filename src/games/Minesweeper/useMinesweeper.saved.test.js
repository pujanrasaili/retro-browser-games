import { render, screen, fireEvent, renderHook, act } from '@testing-library/react';
import App from '../../App';
import useMinesweeper from './useMinesweeper';
import { createBoard } from './mineUtils';
import { buildFixtureBoard } from './testFixtures';

// Best times are saved as JSON under mine_best. Whatever is found there when the game loads, the
// hook must hand the screen a plain object of valid times, or the screen crashes on
// bestTimes[difficulty]. (The app only ever writes valid data, so this guards against a damaged or
// tampered value, the same class of failure as Snake's corrupted saved difficulty.)
jest.mock('./mineUtils', () => ({
  ...jest.requireActual('./mineUtils'),
  createBoard: jest.fn(),
}));

beforeEach(() => {
  createBoard.mockReset();
  createBoard.mockImplementation(() => buildFixtureBoard());
});
afterEach(() => {
  jest.useRealTimers();
  localStorage.clear();
});

const loaded = (saved) => {
  localStorage.setItem('mine_best', saved);
  return renderHook(() => useMinesweeper()).result.current.bestTimes;
};

describe('loading saved best times', () => {
  test('valid times are loaded as they are', () => {
    expect(loaded('{"easy":42,"medium":65,"hard":95}')).toEqual({ easy: 42, medium: 65, hard: 95 });
  });

  test('nothing saved is an empty set of times', () => {
    expect(renderHook(() => useMinesweeper()).result.current.bestTimes).toEqual({});
  });

  test('a time of zero seconds is kept (it is a real time)', () => {
    expect(loaded('{"easy":0}')).toEqual({ easy: 0 });
  });

  test.each([
    ['text that is not JSON', 'this is not json{'],
    ['JSON null', 'null'],
    ['a JSON number', '5'],
    ['a JSON string', '"text"'],
    ['a JSON array', '[1,2]'],
    ['an empty object', '{}'],
  ])('%s loads as an empty set of times', (_name, saved) => {
    expect(loaded(saved)).toEqual({});
  });

  test.each([
    ['a time that is text', '{"easy":"fast"}', {}],
    ['a negative time', '{"easy":-3}', {}],
    ['a null time', '{"easy":null}', {}],
    ['an infinite time (JSON 1e999 parses to Infinity)', '{"easy":1e999}', {}],
    ['one good time among bad entries and an unknown difficulty', '{"easy":42,"hard":"x","bogus":1}', { easy: 42 }],
  ])('drops invalid entries: %s', (_name, saved, expected) => {
    expect(loaded(saved)).toEqual(expected);
  });
});

describe('after loading damaged data', () => {
  test('a win still works and saves the time', () => {
    jest.useFakeTimers();
    localStorage.setItem('mine_best', 'null');
    const { result } = renderHook(() => useMinesweeper());
    act(() => result.current.handleReveal(4, 7));
    act(() => { jest.advanceTimersByTime(5000); });
    act(() => result.current.handleReveal(4, 0)); // clears the board: a win at 5 seconds
    expect(result.current.gameState).toBe('won');
    expect(JSON.parse(localStorage.getItem('mine_best'))).toEqual({ easy: 5 });
  });

  test.each(['null', '5', '[1,2]', 'not json{'])(
    'the Minesweeper screen still opens when the saved times are %s', (saved) => {
      localStorage.setItem('mine_best', saved);
      render(<App />);
      fireEvent.click(screen.getByText('💣 MINES'));
      expect(screen.getByTitle('New game')).toBeInTheDocument();
    });
});

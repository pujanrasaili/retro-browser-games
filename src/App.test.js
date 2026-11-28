import { render, screen, fireEvent, within } from '@testing-library/react';
import App from './App';

// App-level tests: the shell, the nav tabs, and the games mounted through them. Pong draws to a
// canvas, which jsdom does not provide, so the tests that open the Pong tab stub the drawing
// context (see the 'nav tabs' tests below).

test('renders the app without crashing', () => {
  render(<App />);
  expect(screen.getByText('🎮 RETRO GAMES')).toBeInTheDocument();
});

test('shows all 5 game nav buttons', () => {
  render(<App />);
  const nav = screen.getByRole('navigation');
  expect(within(nav).getByText('🐍 SNAKE')).toBeInTheDocument();
  expect(within(nav).getByText('🧱 TETRIS')).toBeInTheDocument();
  expect(within(nav).getByText('💣 MINES')).toBeInTheDocument();
  expect(within(nav).getByText('🏓 PONG')).toBeInTheDocument();
  expect(within(nav).getByText('🔢 2048')).toBeInTheDocument();
});

test('Snake is the active game by default', () => {
  render(<App />);
  const nav = screen.getByRole('navigation');
  expect(within(nav).getByText('🐍 SNAKE')).toHaveClass('active');
  expect(within(nav).getByText('🧱 TETRIS')).not.toHaveClass('active');
});

test('clicking the Tetris tab switches the active game and mounts it correctly', () => {
  render(<App />);
  const nav = screen.getByRole('navigation');
  fireEvent.click(within(nav).getByText('🧱 TETRIS'));
  expect(within(nav).getByText('🧱 TETRIS')).toHaveClass('active');
  expect(within(nav).getByText('🐍 SNAKE')).not.toHaveClass('active');
  // Regression guard: Tetris previously threw a ReferenceError on mount due to
  // a temporal-dead-zone bug (holdPiece referenced before its declaration in
  // useTetrisGame.js). Asserting on the idle screen's hold-key hint confirms
  // the component actually rendered its content, not just that the nav class
  // toggled — a silent mount failure wouldn't necessarily fail the class check
  // above if React's error boundary swallowed it differently in some setup.
  expect(screen.getByText('🧱 TETRIS', { selector: 'h2' })).toBeInTheDocument();
  expect(screen.getByText('Hold')).toBeInTheDocument();
});

test('clicking the Minesweeper tab switches the active game', () => {
  render(<App />);
  const nav = screen.getByRole('navigation');
  fireEvent.click(within(nav).getByText('💣 MINES'));
  expect(within(nav).getByText('💣 MINES')).toHaveClass('active');
});

test('the mute button toggles its icon when clicked', () => {
  render(<App />);
  const muteBtn = screen.getByTitle(/mute/i);
  const initialText = muteBtn.textContent;
  fireEvent.click(muteBtn);
  expect(muteBtn.textContent).not.toBe(initialText);
});

test('the app still loads when a corrupted snake_difficulty is saved in localStorage', () => {
  // A previous build saved a function's source text here; the app must recover
  // (fall back to medium) rather than crash on the default Snake tab.
  localStorage.setItem('snake_difficulty', 'diff => {\n  return diff;\n}');
  try {
    render(<App />);
    expect(screen.getByText('▶ START')).toBeInTheDocument();
  } finally {
    localStorage.removeItem('snake_difficulty');
  }
});

test('clicking the 2048 tab opens the 2048 game and closes the one before it', () => {
  render(<App />);
  const nav = screen.getByRole('navigation');
  fireEvent.click(within(nav).getByText('🔢 2048'));
  expect(within(nav).getByText('🔢 2048')).toHaveClass('active');
  expect(within(nav).getByText('🐍 SNAKE')).not.toHaveClass('active');
  // 2048's own idle screen is showing, and Snake's is gone
  expect(screen.getByRole('heading', { name: '2048' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: /SNAKE/ })).not.toBeInTheDocument();
});

test('the 2048 game can be started from its tab', () => {
  render(<App />);
  fireEvent.click(within(screen.getByRole('navigation')).getByText('🔢 2048'));
  fireEvent.click(screen.getByText('▶ START'));
  // two starting tiles are dealt
  expect(document.querySelectorAll('.g2048-tile')).toHaveLength(2);
});

describe('the nav tabs', () => {
  // jsdom has no canvas, and Pong draws to one as soon as it mounts, so give it a stub context.
  beforeAll(() => {
    HTMLCanvasElement.prototype.getContext = () => ({
      clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
      setLineDash() {},
    });
  });

  // One marker per game, found on that game's own screen and nowhere else.
  const markers = {
    snake: () => screen.queryByRole('heading', { name: '🐍 SNAKE' }),
    tetris: () => screen.queryByRole('heading', { name: '🧱 TETRIS' }),
    mines: () => screen.queryByTitle('New game'),
    pong: () => screen.queryByRole('heading', { name: '🏓 PONG' }),
    '2048': () => screen.queryByRole('heading', { name: '2048' }),
  };
  const visibleGames = () => Object.keys(markers).filter(key => markers[key]() !== null);
  const tabs = [
    ['snake', '🐍 SNAKE'], ['tetris', '🧱 TETRIS'], ['mines', '💣 MINES'],
    ['pong', '🏓 PONG'], ['2048', '🔢 2048'],
  ];
  const nav = () => screen.getByRole('navigation');

  test('the app starts on Snake and shows only Snake', () => {
    render(<App />);
    expect(visibleGames()).toEqual(['snake']);
  });

  test.each(tabs)('the %s tab opens its own game and no other', (key, label) => {
    render(<App />);
    // Go somewhere else first, so that clicking this tab is a real change (Snake is the default)
    fireEvent.click(within(nav()).getByText(key === '2048' ? '🐍 SNAKE' : '🔢 2048'));
    fireEvent.click(within(nav()).getByText(label));
    expect(visibleGames()).toEqual([key]);
  });

  test('going through every tab in turn always shows exactly the chosen game', () => {
    render(<App />);
    tabs.forEach(([key, label]) => {
      fireEvent.click(within(nav()).getByText(label));
      expect(visibleGames()).toEqual([key]);
    });
  });

  test('exactly one tab is highlighted, and it is the open one', () => {
    render(<App />);
    tabs.forEach(([, label]) => {
      fireEvent.click(within(nav()).getByText(label));
      const active = [...nav().querySelectorAll('.nav-btn.active')];
      expect(active.map(button => button.textContent)).toEqual([label]);
    });
  });

  test('coming back to a game starts it fresh rather than where it was left', () => {
    render(<App />);
    fireEvent.click(within(nav()).getByText('🔢 2048'));
    fireEvent.click(screen.getByText('▶ START'));
    expect(document.querySelectorAll('.g2048-tile')).toHaveLength(2); // a game is under way
    fireEvent.click(within(nav()).getByText('🐍 SNAKE'));
    fireEvent.click(within(nav()).getByText('🔢 2048'));
    expect(document.querySelectorAll('.g2048-tile')).toHaveLength(0);
    expect(screen.getByText('▶ START')).toBeInTheDocument(); // back to the idle screen
  });
});

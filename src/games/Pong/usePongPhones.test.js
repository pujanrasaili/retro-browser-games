import { renderHook, act } from '@testing-library/react';
import usePongGame from './usePongGame';
import usePongPhones from './usePongPhones';

afterEach(() => { jest.useRealTimers(); });

function events() {
  const handlers = {};
  return {
    on(name, fn) {
      (handlers[name] ||= new Set()).add(fn);
      return () => handlers[name].delete(fn);
    },
    emit(name, data) {
      handlers[name]?.forEach(fn => fn(data));
    },
  };
}

function setup() {
  const room = { ...events(), session: events(), view: jest.fn(), close: jest.fn(), remove: jest.fn() };
  const players = new Map();
  players.online = true;
  players.close = jest.fn();
  const trackPlayers = jest.fn((_, { changed }) => {
    changed(players);
    return players;
  });
  const surface = Object.fromEntries(['surface', 'column', 'row', 'keys', 'lcd'].map(k => [k, value => value]));
  const connect = jest.fn().mockResolvedValue({ room, trackPlayers, surface });
  const hook = renderHook(() => {
    const game = usePongGame();
    return { ...game, ...usePongPhones(game, connect) };
  });
  function join(id) {
    const { changed, create } = trackPlayers.mock.calls[0][1];
    const player = players.get(id) || { ...create(), id, input: { buttons: Array(16).fill(0) } };
    player.connected = true;
    players.set(id, player);
    act(() => changed(players));
    return player;
  }
  const send = (playerId, event) => act(() => room.emit('event', { playerId, event }));
  return { ...hook, room, connect, players, join, send };
}

test('only an assigned phone can serve, and player two cannot take over the CPU', async () => {
  const { result, connect, join, send, room, unmount, players } = setup();
  expect(connect).not.toHaveBeenCalled();
  await act(async () => result.current.start());
  join('a');
  join('b');
  send('a', 'cpu');
  expect(result.current.gameState).toBe('idle');
  act(() => result.current.assign('a', 1));
  send('a', 'cpu');
  act(() => result.current.assign('b', 2));
  expect(result.current.p2).toBeUndefined();
  send('b', 'pause');
  expect(result.current.gameState).toBe('playing');
  send('a', 'pause');
  expect(result.current.gameState).toBe('paused');
  send('a', 'local');
  expect(result.current.mode).toBe('ai');
  send('a', 'resume');
  expect(result.current.gameState).toBe('playing');
  unmount();
  expect(players.close).toHaveBeenCalled();
  expect(room.close).toHaveBeenCalled();
});

test('two held directions stay independent through a drop, return and leave', async () => {
  jest.useFakeTimers();
  const { result, join, send, room } = setup();
  await act(async () => result.current.start());
  const a = join('a'), b = join('b');
  act(() => result.current.assign('a', 2));
  act(() => result.current.assign('b', 2));
  act(() => result.current.assign('b', 1));
  send('b', 'cpu');
  expect(result.current.gameState).toBe('idle');
  send('a', 'local');
  a.input.buttons[12] = 1;
  b.input.buttons[13] = b.input.buttons[0] = 1;
  const paddle = result.current.stateRef.current;
  act(() => jest.advanceTimersByTime(48));
  expect(paddle.leftY).toBe(196);
  expect(paddle.rightY).toBe(172);
  a.connected = false;
  act(() => room.emit('leave', { playerId: 'a' }));
  expect(result.current.gameState).toBe('paused');
  expect(result.current.p2.move()).toBe(0);
  act(() => jest.advanceTimersByTime(48));
  expect(paddle.leftY).toBe(196);
  expect(paddle.rightY).toBe(172);
  a.input.buttons[12] = 0;
  join('a');
  expect(result.current.p2.id).toBe('a');
  expect(result.current.p1.id).toBe('b');
  send('a', 'resume');
  act(() => jest.advanceTimersByTime(48));
  expect(paddle.leftY).toBe(202);
  expect(paddle.rightY).toBe(172);
  send('a', 'controller-leave');
  expect(room.remove).toHaveBeenCalledWith('a');
});

test('cancel closes a late room and a failed connection can be retried', async () => {
  const { result, connect, room } = setup();
  let resolve;
  connect.mockRejectedValueOnce(new Error('offline'))
    .mockReturnValueOnce(new Promise(done => { resolve = done; }));
  await act(async () => result.current.start());
  expect(result.current.error).toBe(true);
  await act(async () => result.current.start());
  act(() => result.current.stop());
  await act(async () => resolve({ room }));
  expect(room.close).toHaveBeenCalled();
  expect(result.current.room).toBeUndefined();
});

test('cancel aborts room creation and a late invitation cannot replace the retry', async () => {
  const sdk = new URL('/pong-sdk/src/', window.location.href);
  const room = { ...events(), session: events(), close: jest.fn() };
  let resolve;
  const createRoom = jest.fn().mockReturnValueOnce(new Promise(done => { resolve = done; }))
    .mockResolvedValue(room);
  jest.doMock(sdk + 'relay-host.mjs', () => ({
    createRoom, trackPlayers: () => ({ close: jest.fn() }),
  }), { virtual: true });
  jest.doMock(sdk + 'surface.mjs', () => ({}), { virtual: true });

  const { result, unmount } = renderHook(() => usePongPhones(usePongGame()));
  await act(async () => result.current.start());
  const [{ signal: first }] = createRoom.mock.calls[0];
  expect(first).toBeInstanceOf(AbortSignal);
  act(() => result.current.stop());
  expect(first.aborted).toBe(true);

  await act(async () => result.current.start());
  const [{ signal: retry }] = createRoom.mock.calls[1];
  expect(retry.aborted).toBe(false);
  const late = { close: jest.fn() };
  await act(async () => resolve(late));
  expect(late.close).toHaveBeenCalledTimes(1);
  expect(result.current.room).toBe(room);

  act(() => { window.dispatchEvent(new Event('pagehide')); });
  expect(retry.aborted).toBe(true);
  unmount();
  expect(room.close).toHaveBeenCalledTimes(1);
});

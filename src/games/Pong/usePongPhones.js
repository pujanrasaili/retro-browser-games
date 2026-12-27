import { useEffect, useState } from 'react';

export const relay = process.env.REACT_APP_PONG_RELAY;
export const labels = ['Choose a paddle', 'P1 GREEN', 'P2 RED'];
const colors = [null, '#39ff14', '#ff4757'];

// Load the pinned modules from this build only after Connect.
async function openRoom(signal) {
  const src = new URL(`${process.env.PUBLIC_URL}/pong-sdk/src/`, window.location.href);
  if (src.origin !== window.location.origin) throw new Error('Host the Pong SDK locally');
  const { createRoom, trackPlayers } = await import(/* webpackIgnore: true */ src + 'relay-host.mjs');
  const surface = await import(/* webpackIgnore: true */ src + 'surface.mjs');
  if (signal.aborted) return;
  const room = await createRoom({
    relay, signal, game: { id: 'pong', name: 'Pong' }, maxPlayers: 2, localControllers: false, peer: false,
  });
  return { room, trackPlayers, surface };
}

function phoneView({ surface, column, row, keys, lcd }, { number, seat }, state, solo) {
  const color = colors[seat];
  const action = (event, label) => ({ id: event, event, label, color });
  const tray = list => keys(list, { shape: 'paddle', columns: 1 });
  const display = lcd({
    title: `PONG / PHONE ${number}`, text: labels[seat],
    sub: !seat ? 'Choose on the computer' : {
      idle: 'Start a match', playing: 'Hold FINE to slow down', paused: 'Paused', over: 'Match over',
    }[state],
  });
  let root = display;
  if (seat && state === 'playing') {
    root = row([
      tray([{ id: 'up', label: 'UP', button: 12, color }, { id: 'down', label: 'DOWN', button: 13, color }]),
      display,
      tray([action('pause', 'PAUSE'), { id: 'fine', label: 'FINE', button: 0, color }]),
    ]);
  } else if (seat) {
    const actions = state === 'idle' ? [
      ...(solo ? [action('cpu', 'VS CPU')] : []), action('local', '2 PLAYER'),
    ] : state === 'paused' ? [action('resume', 'RESUME')]
      : [action('retry', 'REMATCH'), action('title', 'TITLE')];
    root = column([display, keys(actions, { shape: 'tile', columns: actions.length })]);
  }
  return {
    ...surface({ id: `pong-${seat}-${state}`, root, accent: color }),
    ...(seat && { playerLabel: labels[seat], playerColor: color }),
  };
}

// The SDK keeps this record across reconnects and neutralizes it on interruption.
function movement(player) {
  const { buttons } = player.input;
  return player.connected ? (buttons[13] - buttons[12]) * (buttons[0] ? 1 / 3 : 1) : 0;
}

export default function usePongPhones(game, connect = openRoom) {
  const { phones = [], setPhones, gameState, mode, resetGame, pause, resume, p2 } = game;
  const [requested, setRequested] = useState(false);
  const [session, setSession] = useState(null);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!requested) return;
    const controller = new AbortController();
    const { signal } = controller;
    let room, players, number = 0;
    const close = () => {
      if (signal.aborted) return;
      controller.abort();
      players?.close();
      room?.close();
    };
    const end = () => { close(); setRequested(false); };
    const fail = () => {
      if (signal.aborted) return;
      setError(true);
      pause();
      end();
    };
    window.addEventListener('pagehide', end);
    connect(signal).then(result => {
      if (signal.aborted) return result?.room.close();
      room = result.room;
      players = result.trackPlayers(room, {
        create: () => ({ number: ++number }),
        changed: all => {
          setOnline(all.online);
          const roster = Array.from(all.values(), player => ({
            id: player.id, number: player.number, connected: player.connected,
            move: () => movement(player),
          }));
          setPhones(previous => roster.map(phone => ({
            ...phone, seat: previous.find(p => p.id === phone.id)?.seat || 0,
          })));
        },
      });
      room.on('error', ({ code }) => {
        if (['room_expired', 'room_closed', 'unauthorized'].includes(code)) fail();
      });
      room.on('connection', ({ state }) => {
        if (state === 'disconnected' || state === 'moved') fail();
      });
      setSession(result);
    }).catch(fail);
    return () => {
      window.removeEventListener('pagehide', end);
      close();
      setSession(null);
      setPhones([]);
    };
  }, [requested, connect, setPhones, pause]);

  useEffect(() => {
    if (!session) return;
    const { room, surface } = session;
    for (const phone of phones) {
      if (phone.connected) room.view(phone.id, phoneView(surface, phone, gameState, !p2));
    }
    const onLeave = room.on('leave', ({ playerId }) => {
      if (phones.some(p => p.id === playerId && p.seat)) pause();
    });
    const onDrop = room.session.on('disconnected', () => {
      if (phones.some(p => p.seat)) pause();
    });
    const onEvent = room.on('event', ({ playerId, event }) => {
      if (event === 'controller-leave') return room.remove(playerId);
      const phone = phones.find(p => p.id === playerId);
      if (!phone?.connected || !phone.seat) return;
      if (gameState === 'idle' && event === 'cpu' && !p2) resetGame('ai');
      if (gameState === 'idle' && event === 'local') resetGame('2p');
      if (gameState === 'playing' && event === 'pause') pause();
      if (gameState === 'paused' && event === 'resume') resume();
      if (gameState === 'over' && event === 'retry') resetGame(mode);
      if (gameState === 'over' && event === 'title') resetGame(mode, 'idle');
    });
    return () => { onEvent(); onLeave(); onDrop(); };
  }, [session, phones, gameState, mode, resetGame, pause, resume, p2]);

  const assign = (id, seat) => {
    if (seat === 2 && gameState !== 'idle' && mode === 'ai') return;
    setPhones(list => list.some(p => p.seat === seat) ? list :
      list.map(p => p.id === id && p.connected && !p.seat ? { ...p, seat } : p));
  };

  return {
    room: session?.room, online, error, requested, assign,
    start: () => { setError(false); setRequested(true); },
    stop: () => { setError(false); setRequested(false); },
  };
}

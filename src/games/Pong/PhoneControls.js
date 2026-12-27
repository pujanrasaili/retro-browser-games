import React, { useEffect, useRef, useState } from 'react';
import usePongPhones, { labels, relay } from './usePongPhones';
import './PhoneControls.css';

export default function PhoneControls({ game }) {
  const { gameState, mode, pause, resume, resetGame, phones = [], p1, p2 } = game;
  const { room, requested, online, error, start, stop, assign } = usePongPhones(game);
  const dialog = useRef(null);
  const [invite, setInvite] = useState(false);
  const cpu = gameState !== 'idle' && mode === 'ai';
  const connecting = requested && !room;
  const service = relay === window.location.origin ? 'this site' : relay;

  useEffect(() => {
    if (gameState === 'playing' && dialog.current.open) dialog.current.close();
  }, [gameState]);

  useEffect(() => {
    setInvite(false);
  }, [phones.length]);

  const open = () => {
    pause();
    dialog.current.showModal();
  };

  const device = (phone, keys) => !phone ? keys :
    `Phone ${phone.number}${phone.connected ? '' : ' · Reconnecting…'}`;

  return (
    <div className="pong-phones">
      <div className="pong-devices" aria-live="polite">
        <span><b>{labels[1]}</b>{device(p1, 'W / S')}</span>
        <button onClick={open} aria-haspopup="dialog">
          {error ? 'Retry phones' : 'Phone controls'}
        </button>
        <span><b>{labels[2]}</b>{cpu ? 'CPU' : device(p2, '↑ / ↓')}</span>
      </div>
      {(gameState === 'paused' || gameState === 'over') && (
        <div className="pong-phone-actions">
          {gameState === 'paused' && <button onClick={resume}>Resume</button>}
          <button onClick={() => resetGame(mode, 'idle')}>Back to title</button>
        </div>
      )}
      <dialog ref={dialog} aria-label="Pong phone controls" onCancel={() => {
        if (!phones.length) stop();
      }}>
        <h3 className="pixel-font">PONG / PHONE CONTROLS</h3>
        {!room && <>
          <p>Play with one or two phones. Keyboard and touch stay available.</p>
          <p>Connect uses {service} to pair phones
            and relay controls. The hosted phone page collects usage counts.
            No account or app needed.</p>
          {error && <p role="alert">Room unavailable or expired. Check your connection and retry.</p>}
          {connecting && <p role="status">Connecting…</p>}
        </>}
        {room && !online && <p role="status">Reconnecting… Your seats are reserved.</p>}
        {room && online && (invite || !phones.length) && <>
          <p>Scan with your phone camera. Choose <strong>Join in your browser</strong>,
            then Play or Skip. Pick a paddle here.</p>
          <img alt="Scan to join Pong" width="192" height="192"
            src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(room.qrSVG)} />
          {room.joinCode && <p>No camera? Open {service} on your phone and select ENTER CODE. <strong>{room.joinCode}</strong></p>}
        </>}
        {room && online && phones.some(p => !p.seat) &&
          <p>Match your phone number, then choose a free paddle.</p>}
        {room && online && phones.some(p => !p.connected) &&
          <p>Return in the same phone tab or disconnect to free the paddle.</p>}
        {room && phones.map(phone => (
          <div className="pong-phone-row" key={phone.id}>
            <strong>Phone {phone.number} · {phone.connected ? 'Connected' : 'Reconnecting…'}</strong>
            <div className="pong-phone-actions">
              {phone.seat ? <b className={phone.seat === 2 ? 'red' : ''}>{labels[phone.seat]}</b> : <>
                <button disabled={!phone.connected || !!p1} onClick={() => assign(phone.id, 1)}>{labels[1]}</button>
                <button className="red" disabled={!phone.connected || cpu || !!p2}
                  onClick={() => assign(phone.id, 2)}>{labels[2]}</button>
              </>}
              <button onClick={() => room.remove(phone.id)}>Disconnect</button>
            </div>
          </div>
        ))}
        <div className="pong-phone-actions">
          {!requested && <button onClick={start}>{error ? 'Retry' : 'Connect'}</button>}
          {room && online && phones.length === 1 && !invite && !cpu &&
            <button onClick={() => setInvite(true)}>Add phone</button>}
          <button onClick={() => { stop(); dialog.current.close(); }}>
            {room && phones.length ? 'End room' : 'Cancel'}
          </button>
          {room && phones.length > 0 && <button onClick={() => dialog.current.close()}>Done</button>}
        </div>
      </dialog>
    </div>
  );
}

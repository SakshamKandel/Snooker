'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [hostName, setHostName] = useState('');
  const [roomName, setRoomName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const createRoom = async (e) => {
    e.preventDefault();
    setError('');
    if (!hostName.trim()) { setError('Enter your name!'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostName: hostName.trim(), roomName: roomName.trim() || undefined, maxPlayers }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setLoading(false); return; }
      localStorage.setItem(`player_token_${data.room.code}`, data.playerToken);
      localStorage.setItem(`player_name_${data.room.code}`, hostName.trim());
      router.push(`/room/${data.room.code}`);
    } catch (err) {
      setError('Connection failed. Ty again!');
      setLoading(false);
    }
  };

  const joinRoom = async (e) => {
    e.preventDefault();
    setError('');
    if (!joinName.trim()) { setError('Enter your name!'); return; }
    if (!joinCode.trim()) { setError('Enter a room code!'); return; }
    setLoading(true);
    try {
      const code = joinCode.trim().toUpperCase();
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: joinName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setLoading(false); return; }
      localStorage.setItem(`player_token_${code}`, data.playerToken);
      localStorage.setItem(`player_name_${code}`, joinName.trim());
      router.push(`/room/${code}`);
    } catch (err) {
      setError('Connection failed. Try again!');
      setLoading(false);
    }
  };

  const Spinner = () => (
    <div className="spinner-container" style={{ margin: 0, transform: 'scale(0.8)' }}>
      <div className="spinner-dot"></div><div className="spinner-dot"></div><div className="spinner-dot"></div>
    </div>
  );

  return (
    <>
      <section className="hero">
        <div>
          <h1 className="clash-title">Pick Your<br />Ball!</h1>
          <p className="clash-subtitle">
            Create a room, shuffle for a perfectly secret snooker color, and reveal when everyone's ready.
          </p>
          <div className="hero-actions">
            <button className="btn-clash btn-blue" onClick={() => { setShowCreate(true); setError(''); }}>
              Create Room
            </button>
            <button className="btn-clash btn-green" onClick={() => { setShowJoin(true); setError(''); }}>
              Join Room
            </button>
          </div>
        </div>

        <div className="hero-graphics">
          <img src="/man-with-stick.png" alt="Player" className="hero-img-main" />
          <img src="/snooker-ball-character.png" alt="Ball" className="hero-img-sub" />
        </div>
      </section>

      {showCreate && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowCreate(false)}>
          <div className="modal-container clash-card">
            <h2 className="clash-title" style={{ fontSize: '3rem', marginBottom: '1.5rem', background: 'linear-gradient(180deg, #60a5fa 0%, #3b82f6 50%, #1d4ed8 100%)', WebkitBackgroundClip: 'text' }}>New Lobby</h2>
            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={createRoom}>
              <div className="clash-form-group">
                <label className="clash-label">Your Name</label>
                <input className="clash-input" autoFocus value={hostName} onChange={e => setHostName(e.target.value)} maxLength={20} />
              </div>
              <div className="clash-form-group">
                <label className="clash-label">Room Name (Optional)</label>
                <input className="clash-input" value={roomName} onChange={e => setRoomName(e.target.value)} maxLength={30} />
              </div>
              <button className="btn-clash btn-blue" disabled={loading} style={{ width: '100%', marginTop: '1.5rem' }}>
                {loading ? <Spinner /> : 'Launch!'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showJoin && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowJoin(false)}>
          <div className="modal-container clash-card">
            <h2 className="clash-title" style={{ fontSize: '3rem', marginBottom: '1.5rem', background: 'linear-gradient(180deg, #4ade80 0%, #16a34a 50%, #14532d 100%)', WebkitBackgroundClip: 'text' }}>Join Lobby</h2>
            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={joinRoom}>
              <div className="clash-form-group">
                <label className="clash-label">Your Name</label>
                <input className="clash-input" autoFocus value={joinName} onChange={e => setJoinName(e.target.value)} maxLength={20} />
              </div>
              <div className="clash-form-group">
                <label className="clash-label">Room Code</label>
                <input className="clash-input" value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} maxLength={6} style={{ textTransform: 'uppercase', letterSpacing: '6px', textAlign: 'center', fontSize: '1.8rem' }} />
              </div>
              <button className="btn-clash btn-green" disabled={loading} style={{ width: '100%', marginTop: '1.5rem' }}>
                {loading ? <Spinner /> : 'Jump In!'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

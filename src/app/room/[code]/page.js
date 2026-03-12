'use client';

import { useState, useEffect, useCallback, use } from 'react';
import { useRouter } from 'next/navigation';

const BALL_COLORS = {
    Yellow: { hex: '#eab308', className: 'ball-2' },
    Green: { hex: '#16a34a', className: 'ball-3' },
    Brown: { hex: '#d97706', className: 'ball-4' },
    Blue: { hex: '#2563eb', className: 'ball-5' },
    Pink: { hex: '#db2777', className: 'ball-6' },
    Black: { hex: '#0f172a', className: 'ball-7' },
};

export default function RoomPage({ params }) {
    const { code } = use(params);
    const router = useRouter();
    const [room, setRoom] = useState(null);
    const [players, setPlayers] = useState([]);
    const [isHost, setIsHost] = useState(false);
    const [myColor, setMyColor] = useState(null);
    const [myNumber, setMyNumber] = useState(null);
    const [hasShuffled, setHasShuffled] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [shuffling, setShuffling] = useState(false);
    const [showReveal, setShowReveal] = useState(false);
    const [copied, setCopied] = useState(false);
    const [toasts, setToasts] = useState([]);
    const [prevPlayerCount, setPrevPlayerCount] = useState(0);

    const playerToken = typeof window !== 'undefined' ? localStorage.getItem(`player_token_${code}`) : null;

    const addToast = useCallback((message) => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3800);
    }, []);

    const fetchRoom = useCallback(async () => {
        try {
            const res = await fetch(`/api/rooms/${code}`, {
                headers: { 'x-player-token': playerToken || '' },
            });
            if (!res.ok) {
                if (res.status === 404) { setError('Room entirely gone!'); setLoading(false); return; }
                throw new Error('Sync error');
            }
            const data = await res.json();
            setRoom(data.room);
            setPlayers(data.players);
            setIsHost(data.isHost);

            // Perfectly sync player state from backend
            setMyColor(data.myColor || null);
            setMyNumber(data.myNumber || null);
            setHasShuffled(data.hasShuffled || false);

            // Force hide reveal if player shuffle state is wiped (reset occurred)
            if (!(data.hasShuffled || false) && showReveal) {
                setShowReveal(false);
            }

            if (prevPlayerCount > 0 && data.players.length > prevPlayerCount) {
                const newPlayer = data.players[data.players.length - 1];
                addToast(`👋 ${newPlayer.displayName} joined the lobby!`);
            }
            setPrevPlayerCount(data.players.length);
            setLoading(false);
        } catch (err) {
            console.error(err);
            setLoading(false);
        }
    }, [code, playerToken, prevPlayerCount, addToast, myColor]);

    // 1. Polling System
    useEffect(() => {
        if (!playerToken) {
            router.push('/');
            return;
        }
        fetchRoom();
        const interval = setInterval(fetchRoom, 2000);

        return () => clearInterval(interval);
    }, [fetchRoom, playerToken, router]);

    // 2. Auto-Leave System (Tab close OR SPA navigation away)
    useEffect(() => {
        if (!playerToken) return;

        const handleUnload = () => {
            const formData = new FormData();
            formData.append('playerToken', playerToken);
            navigator.sendBeacon(`/api/rooms/${code}/leave`, formData);
        };

        window.addEventListener('beforeunload', handleUnload);

        return () => {
            window.removeEventListener('beforeunload', handleUnload);
            // If the component gracefully unmounts (e.g., user hits Back button in SPA), 
            // we manually fire the beacon.
            handleUnload();
        };
    }, []); // Empty dependency array ensures this NEVER runs on state updates, only exact unmount.

    const handleShuffle = async () => {
        setShuffling(true); setError('');
        await new Promise(r => setTimeout(r, 1200));
        try {
            const res = await fetch(`/api/rooms/${code}/shuffle`, {
                method: 'POST',
                headers: { 'x-player-token': playerToken },
            });
            const data = await res.json();
            if (!res.ok) { setError(data.error); setShuffling(false); return; }
            setMyColor(data.color); setMyNumber(data.number);
            setHasShuffled(true); setShowReveal(true); setShuffling(false);
        } catch (err) { setError('Shuffle failed! Internet blink?'); setShuffling(false); }
    };

    const executeAction = async (actionPath, successMsg) => {
        try {
            const res = await fetch(`/api/rooms/${code}/${actionPath}`, {
                method: 'POST',
                headers: { 'x-player-token': playerToken },
            });
            const data = await res.json();
            if (!res.ok) { addToast(`🚨 ${data.error}`); return; }
            addToast(successMsg); fetchRoom();
            if (actionPath === 'reset') {
                setMyColor(null); setMyNumber(null); setHasShuffled(false); setShowReveal(false);
            }
        } catch (err) { addToast(`🚨 Action failed!`); }
    };

    const copyCode = () => {
        navigator.clipboard.writeText(code);
        setCopied(true); addToast('📋 Boxcode Copied!');
        setTimeout(() => setCopied(false), 2000);
    };

    const Spinner = () => (
        <div className="spinner-container">
            <div className="spinner-dot"></div><div className="spinner-dot"></div><div className="spinner-dot"></div>
        </div>
    );

    if (loading) {
        return (
            <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
                <Spinner />
                <h2 className="clash-subtitle" style={{ marginTop: '2rem' }}>Connecting...</h2>
            </div>
        );
    }

    if (error && !room) {
        return (
            <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
                <div className="clash-card text-center" style={{ maxWidth: 450 }}>
                    <h2 className="clash-title" style={{ fontSize: '4rem', background: 'linear-gradient(180deg, #f87171 0%, #dc2626 100%)', WebkitBackgroundClip: 'text' }}>Yikes!</h2>
                    <p className="clash-subtitle">{error}</p>
                    <button className="btn-clash btn-blue" style={{ width: '100%' }} onClick={() => router.push('/')}>Return</button>
                </div>
            </div>
        );
    }

    const ballColor = myColor ? BALL_COLORS[myColor] : null;

    return (
        <>
            <div className="toast-container">
                {toasts.map(t => <div key={t.id} className="toast">{t.message}</div>)}
            </div>

            <header className="room-header">
                <div>
                    <h1 className="room-title">{room?.name}</h1>
                    <p className="room-status" style={{ color: room?.status === 'revealed' ? '#f87171' : '#fbbf24' }}>
                        STATE: {room?.status}
                    </p>
                </div>
                <div className="code-badge" onClick={copyCode}>
                    <span style={{ fontWeight: 800, color: '#451a03', fontSize: '1rem' }}>ID</span>
                    <span>{copied ? 'SECURED' : code}</span>
                </div>
            </header>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="room-grid">

                {/* Play Area */}
                <section className="clash-card text-center" style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)', borderColor: '#020617' }}>
                    <h2 className="clash-title" style={{ fontSize: '3rem', marginBottom: '3rem', background: 'linear-gradient(180deg, #fef08a 0%, #f59e0b 100%)', WebkitBackgroundClip: 'text' }}>My Color</h2>

                    {!hasShuffled && !shuffling && (
                        <div>
                            <div>
                                <img src="/snooker-ball-character.png" alt="Happy ball" style={{ display: 'block', margin: '0 auto', height: '220px', marginBottom: '3rem', filter: 'drop-shadow(0 15px 15px rgba(0,0,0,0.8))', animation: 'floatBounce 3s infinite alternate' }} />
                                <br />
                                <button className="btn-clash btn-blue" style={{ width: '80%', maxWidth: '300px', fontSize: '2rem' }} onClick={handleShuffle} disabled={room?.status === 'revealed'}>
                                    Shuffle!
                                </button>
                            </div>
                        </div>
                    )}

                    {shuffling && (
                        <div style={{ margin: '5rem 0' }}>
                            <Spinner />
                            <h3 className="clash-subtitle" style={{ marginTop: '3rem' }}>Choosing Fate...</h3>
                        </div>
                    )}

                    {hasShuffled && showReveal && ballColor && (
                        <div>
                            <div className={`snooker-ball ball-huge ${ballColor.className}`}>
                                {myNumber}
                            </div>
                            <h2 className="clash-title" style={{ fontSize: '4.5rem', marginTop: '3rem', background: `linear-gradient(180deg, #fff 0%, ${ballColor.hex} 100%)`, WebkitBackgroundClip: 'text' }}>
                                {myColor}
                            </h2>
                        </div>
                    )}

                    {hasShuffled && !showReveal && (
                        <div style={{ marginTop: '2rem' }}>
                            <button className="btn-clash btn-green" onClick={() => setShowReveal(true)}>Peak 👀</button>
                        </div>
                    )}

                    {hasShuffled && showReveal && (
                        <div style={{ marginTop: '3rem' }}>
                            <button className="btn-clash" style={{ background: '#64748b' }} onClick={() => setShowReveal(false)}>
                                Hide Again
                            </button>
                        </div>
                    )}
                </section>

                {/* Players Panel */}
                <aside className="clash-card" style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '2px solid rgba(255,255,255,0.1)' }}>
                        <h2 className="clash-title" style={{ fontSize: '2rem', margin: 0, textAlign: 'left' }}>Roster</h2>
                        <span style={{ fontWeight: 900, color: '#fff', backgroundColor: '#f59e0b', padding: '0.4rem 1rem', borderRadius: '12px', border: '3px solid #451a03', boxShadow: '0 4px 0 #451a03', textShadow: '0 2px 0 #451a03' }}>
                            {players.length} / {room?.max_players}
                        </span>
                    </div>

                    <div className="player-list">
                        {players.map(p => {
                            const pColor = BALL_COLORS[p.assignedColor];
                            return (
                                <div key={p.id} className="player-item">
                                    <div className={`avatar ${(room?.status === 'revealed' && p.assignedColor) ? 'revealed' : ''}`} style={{
                                        background: (room?.status === 'revealed' && p.assignedColor) ? pColor.hex : ''
                                    }}>
                                        {(room?.status === 'revealed' && p.assignedColor) ? p.assignedNumber : p.displayName.charAt(0).toUpperCase()}
                                    </div>

                                    <div className="player-info">
                                        <div className="player-name">
                                            {p.displayName}
                                            {p.isHost && <span className="badge-host">HOST</span>}
                                        </div>
                                        <div className="player-status" style={{ color: p.hasShuffled ? '#4ade80' : '#f87171' }}>
                                            {p.hasShuffled ? 'Shuffled! ✅' : 'Waiting...'}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Host Controls */}
                    {isHost && (
                        <div style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '2px solid rgba(255,255,255,0.1)' }}>
                            <h3 className="clash-subtitle" style={{ fontSize: '1.2rem', textAlign: 'left', marginBottom: '1.5rem' }}>Host Tools</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                {room?.status === 'waiting' && <button className="btn-clash btn-green" style={{ width: '100%' }} onClick={() => executeAction('start', '🚀 Game Activated!')}>Start Game</button>}
                                {room?.status !== 'revealed' && <button className="btn-clash btn-red" style={{ width: '100%' }} onClick={() => executeAction('reveal', '💥 MASS REVEAL!')}>Reveal All Colors</button>}
                                <button className="btn-clash" style={{ background: '#475569', width: '100%' }} onClick={() => executeAction('reset', '♻️ Room Wiped!')}>Start New Round</button>
                            </div>
                        </div>
                    )}
                </aside>

            </div>
        </>
    );
}

import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function generateRoomId(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function Home() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState(() => localStorage.getItem('displayName') || '');
  const [roomId, setRoomId] = useState('');

  const goToRoom = (id: string) => {
    const name = displayName.trim();
    if (!name) return;
    localStorage.setItem('displayName', name);
    navigate(`/room/${id.trim().toUpperCase()}`);
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    goToRoom(generateRoomId());
  };

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    if (!roomId.trim()) return;
    goToRoom(roomId);
  };

  return (
    <div className="home">
      <div className="home-card">
        <h1>VideoChat</h1>
        <p className="subtitle">Open-source video meetings powered by mediasoup</p>

        <label className="field">
          <span>Your name</span>
          <input
            type="text"
            placeholder="Enter your name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={40}
          />
        </label>

        <form onSubmit={handleCreate}>
          <button type="submit" className="btn btn-primary" disabled={!displayName.trim()}>
            New Meeting
          </button>
        </form>

        <div className="divider">or</div>

        <form onSubmit={handleJoin} className="join-form">
          <input
            type="text"
            placeholder="Enter meeting code"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            maxLength={12}
          />
          <button type="submit" className="btn btn-secondary" disabled={!displayName.trim() || !roomId.trim()}>
            Join
          </button>
        </form>
      </div>
    </div>
  );
}

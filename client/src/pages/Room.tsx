import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoom } from '../hooks/useRoom';
import VideoGrid from '../components/VideoGrid';
import Controls from '../components/Controls';
import Chat from '../components/Chat';
import ParticipantList from '../components/ParticipantList';

export default function Room() {
  const { roomId = '' } = useParams();
  const navigate = useNavigate();
  const displayName = localStorage.getItem('displayName') || '';

  const [sidePanel, setSidePanel] = useState<'chat' | 'participants' | null>(null);
  const [unreadChat, setUnreadChat] = useState(0);

  const room = useRoom(roomId, displayName);

  useEffect(() => {
    if (!displayName) {
      navigate('/');
    }
  }, [displayName, navigate]);

  useEffect(() => {
    if (room.removedNotice) {
      alert('You have been removed from the meeting by the host.');
      navigate('/');
    }
  }, [room.removedNotice, navigate]);

  useEffect(() => {
    if (sidePanel !== 'chat' && room.chatMessages.length > 0) {
      setUnreadChat((n) => n + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.chatMessages.length]);

  const openPanel = (panel: 'chat' | 'participants') => {
    setSidePanel((current) => (current === panel ? null : panel));
    if (panel === 'chat') setUnreadChat(0);
  };

  const handleLeave = () => {
    room.leaveRoom();
    navigate('/');
  };

  if (!displayName) return null;

  if (room.error) {
    return (
      <div className="home">
        <div className="home-card">
          <h1>Unable to join</h1>
          <p>{room.error}</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Back to home
          </button>
        </div>
      </div>
    );
  }

  if (room.connecting) {
    return (
      <div className="home">
        <div className="home-card">
          <h1>Joining meeting…</h1>
          <p className="subtitle">Setting up your camera and microphone</p>
        </div>
      </div>
    );
  }

  return (
    <div className="room">
      <header className="room-header">
        <span className="room-id">Meeting code: {roomId}</span>
        <button
          className="btn btn-secondary btn-small"
          onClick={() => {
            navigator.clipboard?.writeText(window.location.href);
          }}
        >
          Copy link
        </button>
      </header>

      <main className="room-main">
        <VideoGrid
          selfId={room.selfId}
          selfName={displayName}
          isHost={room.isHost}
          audioEnabled={room.audioEnabled}
          videoEnabled={room.videoEnabled}
          localStream={room.localStream}
          screenStream={room.screenStream}
          peers={room.peers}
          remoteStreams={room.remoteStreams}
        />

        {sidePanel === 'chat' && (
          <Chat messages={room.chatMessages} selfId={room.selfId} onSend={room.sendMessage} onClose={() => setSidePanel(null)} />
        )}

        {sidePanel === 'participants' && (
          <ParticipantList
            peers={room.peers}
            selfId={room.selfId}
            selfName={displayName}
            isHost={room.isHost}
            audioEnabled={room.audioEnabled}
            videoEnabled={room.videoEnabled}
            onMute={room.muteParticipant}
            onRemove={room.removeParticipant}
            onClose={() => setSidePanel(null)}
          />
        )}
      </main>

      <Controls
        audioEnabled={room.audioEnabled}
        videoEnabled={room.videoEnabled}
        screenSharing={room.screenSharing}
        chatOpen={sidePanel === 'chat'}
        participantsOpen={sidePanel === 'participants'}
        unreadChat={unreadChat}
        participantCount={1 + room.peers.size}
        onToggleAudio={room.toggleAudio}
        onToggleVideo={room.toggleVideo}
        onToggleScreenShare={room.toggleScreenShare}
        onToggleChat={() => openPanel('chat')}
        onToggleParticipants={() => openPanel('participants')}
        onLeave={handleLeave}
      />
    </div>
  );
}

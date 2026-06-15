import { PeerInfo } from '../types';

interface ParticipantListProps {
  peers: Map<string, PeerInfo>;
  selfId: string;
  selfName: string;
  isHost: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
  onMute: (peerId: string) => void;
  onRemove: (peerId: string) => void;
  onClose: () => void;
}

export default function ParticipantList({
  peers,
  selfId,
  selfName,
  isHost,
  audioEnabled,
  videoEnabled,
  onMute,
  onRemove,
  onClose,
}: ParticipantListProps) {
  const allParticipants: (PeerInfo & { isSelf: boolean })[] = [
    { id: selfId, displayName: selfName, isHost, audioEnabled, videoEnabled, isSelf: true },
    ...Array.from(peers.values()).map((p) => ({ ...p, isSelf: false })),
  ];

  return (
    <div className="side-panel">
      <div className="side-panel-header">
        <h3>Participants ({allParticipants.length})</h3>
        <button className="icon-btn" onClick={onClose} title="Close">
          ✕
        </button>
      </div>

      <div className="participant-list">
        {allParticipants.map((p) => (
          <div key={p.id} className="participant-row">
            <div className="participant-info">
              <span className="participant-name">
                {p.displayName} {p.isSelf && '(You)'}
              </span>
              {p.isHost && <span className="tag tag-host">Host</span>}
            </div>
            <div className="participant-status">
              <span title={p.audioEnabled ? 'Mic on' : 'Mic off'}>{p.audioEnabled ? '🎤' : '🔇'}</span>
              <span title={p.videoEnabled ? 'Camera on' : 'Camera off'}>{p.videoEnabled ? '📹' : '📷'}</span>
            </div>
            {isHost && !p.isSelf && (
              <div className="participant-actions">
                {p.audioEnabled && (
                  <button className="link-btn" onClick={() => onMute(p.id)}>
                    Mute
                  </button>
                )}
                <button className="link-btn link-danger" onClick={() => onRemove(p.id)}>
                  Remove
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

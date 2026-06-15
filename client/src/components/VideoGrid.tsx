import { PeerInfo } from '../types';
import { RemotePeerStreams } from '../hooks/useRoom';
import VideoTile from './VideoTile';

interface VideoGridProps {
  selfId: string;
  selfName: string;
  isHost: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
  localStream: MediaStream | null;
  screenStream: MediaStream | null;
  peers: Map<string, PeerInfo>;
  remoteStreams: Map<string, RemotePeerStreams>;
}

export default function VideoGrid({
  selfId,
  selfName,
  isHost,
  audioEnabled,
  videoEnabled,
  localStream,
  screenStream,
  peers,
  remoteStreams,
}: VideoGridProps) {
  // Collect any active screen-share streams (own + remote) to feature prominently
  const screenShares: { id: string; name: string; stream: MediaStream }[] = [];
  if (screenStream) screenShares.push({ id: selfId, name: `${selfName} (You)`, stream: screenStream });
  remoteStreams.forEach((streams, peerId) => {
    if (streams.screen) {
      const peer = peers.get(peerId);
      screenShares.push({ id: peerId, name: `${peer?.displayName || 'Participant'}'s screen`, stream: streams.screen });
    }
  });

  const participantCount = 1 + peers.size;
  const gridClass = `video-grid grid-${Math.min(participantCount, 9)}`;

  return (
    <div className="video-area">
      {screenShares.length > 0 && (
        <div className="screen-share-area">
          {screenShares.map((share) => (
            <div key={share.id} className="screen-share-tile">
              <video
                autoPlay
                playsInline
                muted
                className="video-el"
                ref={(el) => {
                  if (el) el.srcObject = share.stream;
                }}
              />
              <div className="tile-overlay">
                <span className="tile-name">{share.name}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={gridClass}>
        <VideoTile
          stream={localStream}
          displayName={selfName}
          isLocal
          isHost={isHost}
          audioEnabled={audioEnabled}
          videoEnabled={videoEnabled}
        />

        {Array.from(peers.values()).map((peer) => (
          <VideoTile
            key={peer.id}
            stream={remoteStreams.get(peer.id)?.webcam || null}
            displayName={peer.displayName}
            isHost={peer.isHost}
            audioEnabled={peer.audioEnabled}
            videoEnabled={peer.videoEnabled}
          />
        ))}
      </div>
    </div>
  );
}

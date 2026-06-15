import { useEffect, useRef } from 'react';

interface VideoTileProps {
  stream: MediaStream | null;
  displayName: string;
  isLocal?: boolean;
  isHost?: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
  muted?: boolean;
}

export default function VideoTile({ stream, displayName, isLocal, isHost, audioEnabled, videoEnabled, muted }: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="video-tile">
      {videoEnabled && stream ? (
        <video ref={videoRef} autoPlay playsInline muted={muted ?? isLocal} className="video-el" />
      ) : (
        <div className="video-placeholder">
          <div className="avatar">{initials || '?'}</div>
        </div>
      )}

      <div className="tile-overlay">
        <span className="tile-name">
          {displayName} {isLocal && '(You)'}
        </span>
        <span className="tile-icons">
          {isHost && <span title="Host" className="icon-host">★</span>}
          {!audioEnabled && <span title="Muted" className="icon-muted">🔇</span>}
        </span>
      </div>
    </div>
  );
}

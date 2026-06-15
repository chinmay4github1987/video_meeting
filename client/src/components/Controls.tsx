interface ControlsProps {
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  chatOpen: boolean;
  participantsOpen: boolean;
  unreadChat: number;
  participantCount: number;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
  onToggleChat: () => void;
  onToggleParticipants: () => void;
  onLeave: () => void;
}

export default function Controls({
  audioEnabled,
  videoEnabled,
  screenSharing,
  chatOpen,
  participantsOpen,
  unreadChat,
  participantCount,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onToggleChat,
  onToggleParticipants,
  onLeave,
}: ControlsProps) {
  return (
    <div className="controls">
      <button
        className={`control-btn ${audioEnabled ? '' : 'control-off'}`}
        onClick={onToggleAudio}
        title={audioEnabled ? 'Mute microphone' : 'Unmute microphone'}
      >
        {audioEnabled ? '🎤' : '🔇'}
      </button>

      <button
        className={`control-btn ${videoEnabled ? '' : 'control-off'}`}
        onClick={onToggleVideo}
        title={videoEnabled ? 'Turn off camera' : 'Turn on camera'}
      >
        {videoEnabled ? '📹' : '📷'}
      </button>

      <button
        className={`control-btn ${screenSharing ? 'control-active' : ''}`}
        onClick={onToggleScreenShare}
        title={screenSharing ? 'Stop sharing screen' : 'Share screen'}
      >
        🖥️
      </button>

      <button
        className={`control-btn ${participantsOpen ? 'control-active' : ''}`}
        onClick={onToggleParticipants}
        title="Participants"
      >
        👥 <span className="badge">{participantCount}</span>
      </button>

      <button className={`control-btn ${chatOpen ? 'control-active' : ''}`} onClick={onToggleChat} title="Chat">
        💬 {unreadChat > 0 && <span className="badge badge-alert">{unreadChat}</span>}
      </button>

      <button className="control-btn control-leave" onClick={onLeave} title="Leave meeting">
        📞
      </button>
    </div>
  );
}

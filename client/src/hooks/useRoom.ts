import { useCallback, useEffect, useRef, useState } from 'react';
import { RoomClient, RemoteTrackEvent } from '../services/RoomClient';
import { ChatMessage, PeerInfo, ProducerSource } from '../types';

export interface RemotePeerStreams {
  webcam?: MediaStream;
  screen?: MediaStream;
}

export interface UseRoomResult {
  connecting: boolean;
  error: string | null;
  peers: Map<string, PeerInfo>;
  remoteStreams: Map<string, RemotePeerStreams>;
  localStream: MediaStream | null;
  screenStream: MediaStream | null;
  chatMessages: ChatMessage[];
  selfId: string;
  isHost: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  removedNotice: boolean;
  toggleAudio: () => void;
  toggleVideo: () => void;
  toggleScreenShare: () => void;
  sendMessage: (text: string) => void;
  muteParticipant: (peerId: string) => void;
  removeParticipant: (peerId: string) => void;
  leaveRoom: () => void;
}

/**
 * Requests camera + microphone, falling back to whichever device is available
 * (or no media at all) so a missing camera/mic doesn't block joining the room.
 */
async function getLocalStreamWithFallback(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
  } catch {
    // fall through to single-device attempts
  }

  try {
    return await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
  } catch {
    // fall through
  }

  try {
    return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  } catch {
    // no media devices available at all
  }

  return new MediaStream();
}

export function useRoom(roomId: string, displayName: string): UseRoomResult {
  const clientRef = useRef<RoomClient | null>(null);

  const [connecting, setConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [peers, setPeers] = useState<Map<string, PeerInfo>>(new Map());
  const [remoteStreams, setRemoteStreams] = useState<Map<string, RemotePeerStreams>>(new Map());
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [selfId, setSelfId] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [removedNotice, setRemovedNotice] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const client = new RoomClient();
    clientRef.current = client;

    function addRemoteTrack({ peerId, track, source }: RemoteTrackEvent) {
      setRemoteStreams((prev) => {
        const next = new Map(prev);
        const entry = { ...(next.get(peerId) || {}) };
        const key: keyof RemotePeerStreams = source === 'screen' ? 'screen' : 'webcam';
        let stream = entry[key];
        if (!stream) stream = new MediaStream();
        stream.addTrack(track);
        entry[key] = stream;
        next.set(peerId, entry);
        return next;
      });
    }

    function removeRemoteTrack({ peerId, source, track }: { peerId: string; source: ProducerSource; track?: MediaStreamTrack }) {
      setRemoteStreams((prev) => {
        const next = new Map(prev);
        const entry = { ...(next.get(peerId) || {}) };
        const key: keyof RemotePeerStreams = source === 'screen' ? 'screen' : 'webcam';
        const stream = entry[key];
        if (stream && track) stream.removeTrack(track);
        if (stream && stream.getTracks().length === 0) {
          delete entry[key];
        }
        next.set(peerId, entry);
        return next;
      });
    }

    client.on('peer-joined', (peer: PeerInfo) => {
      setPeers((prev) => new Map(prev).set(peer.id, peer));
    });

    client.on('peer-left', (peerId: string) => {
      setPeers((prev) => {
        const next = new Map(prev);
        next.delete(peerId);
        return next;
      });
      setRemoteStreams((prev) => {
        const next = new Map(prev);
        next.delete(peerId);
        return next;
      });
    });

    client.on('peer-state-changed', ({ peerId, audioEnabled, videoEnabled }: { peerId: string; audioEnabled: boolean; videoEnabled: boolean }) => {
      setPeers((prev) => {
        const peer = prev.get(peerId);
        if (!peer) return prev;
        const next = new Map(prev);
        next.set(peerId, { ...peer, audioEnabled, videoEnabled });
        return next;
      });
    });

    client.on('host-changed', (peerId: string) => {
      if (peerId === client.peerId) setIsHost(true);
      setPeers((prev) => {
        const next = new Map(prev);
        next.forEach((p, id) => next.set(id, { ...p, isHost: id === peerId }));
        return next;
      });
    });

    client.on('chat-message', (message: ChatMessage) => {
      setChatMessages((prev) => [...prev, message]);
    });

    client.on('remote-track', (evt: RemoteTrackEvent) => addRemoteTrack(evt));

    client.on('remote-track-removed', (evt: { peerId: string; source: ProducerSource; track?: MediaStreamTrack }) => {
      removeRemoteTrack(evt);
    });

    client.on('force-mute', () => {
      setAudioEnabled(false);
    });

    client.on('removed', () => {
      setRemovedNotice(true);
    });

    async function start() {
      try {
        const stream = await getLocalStreamWithFallback();
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        setLocalStream(stream);

        const hasVideo = stream.getVideoTracks().length > 0;
        const hasAudio = stream.getAudioTracks().length > 0;
        if (!hasVideo) setVideoEnabled(false);
        if (!hasAudio) setAudioEnabled(false);

        const { peers: existingPeers, chatHistory } = await client.join(roomId, displayName);
        if (cancelled) return;

        setSelfId(client.peerId);
        setIsHost(client.isHost);
        setPeers(new Map(existingPeers.map((p) => [p.id, p])));
        setChatMessages(chatHistory);

        await client.produceWebcamMic(stream);
        if (!hasVideo) await client.setVideoEnabled(false);
        if (!hasAudio) await client.setAudioEnabled(false);

        setConnecting(false);
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to join room');
          setConnecting(false);
        }
      }
    }

    start();

    return () => {
      cancelled = true;
      client.leave();
      setLocalStream((s) => {
        s?.getTracks().forEach((t) => t.stop());
        return null;
      });
      setScreenStream((s) => {
        s?.getTracks().forEach((t) => t.stop());
        return null;
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, displayName]);

  const toggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      clientRef.current?.setAudioEnabled(next);
      localStream?.getAudioTracks().forEach((t) => (t.enabled = next));
      return next;
    });
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    setVideoEnabled((prev) => {
      const next = !prev;
      clientRef.current?.setVideoEnabled(next);
      localStream?.getVideoTracks().forEach((t) => (t.enabled = next));
      return next;
    });
  }, [localStream]);

  const toggleScreenShare = useCallback(async () => {
    const client = clientRef.current;
    if (!client) return;

    if (screenSharing) {
      await client.stopScreenShare();
      setScreenStream((s) => {
        s?.getTracks().forEach((t) => t.stop());
        return null;
      });
      setScreenSharing(false);
    } else {
      try {
        const stream = await client.startScreenShare();
        setScreenStream(stream);
        setScreenSharing(true);

        stream.getVideoTracks()[0]?.addEventListener('ended', () => {
          setScreenStream(null);
          setScreenSharing(false);
        });
      } catch {
        // user cancelled the screen-share picker
      }
    }
  }, [screenSharing]);

  const sendMessage = useCallback((text: string) => {
    if (!text.trim()) return;
    clientRef.current?.sendChatMessage(text.trim());
  }, []);

  const muteParticipant = useCallback((peerId: string) => {
    clientRef.current?.muteParticipant(peerId);
  }, []);

  const removeParticipant = useCallback((peerId: string) => {
    clientRef.current?.removeParticipant(peerId);
  }, []);

  const leaveRoom = useCallback(() => {
    clientRef.current?.leave();
  }, []);

  return {
    connecting,
    error,
    peers,
    remoteStreams,
    localStream,
    screenStream,
    chatMessages,
    selfId,
    isHost,
    audioEnabled,
    videoEnabled,
    screenSharing,
    removedNotice,
    toggleAudio,
    toggleVideo,
    toggleScreenShare,
    sendMessage,
    muteParticipant,
    removeParticipant,
    leaveRoom,
  };
}

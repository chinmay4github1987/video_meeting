export interface PeerInfo {
  id: string;
  displayName: string;
  isHost: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
}

export type ProducerSource = 'webcam' | 'mic' | 'screen';

export interface ChatMessage {
  id: string;
  peerId: string;
  displayName: string;
  text: string;
  timestamp: number;
}

export interface RemoteProducerInfo {
  peerId: string;
  producerId: string;
  kind: 'audio' | 'video';
  appData: { source?: ProducerSource };
}

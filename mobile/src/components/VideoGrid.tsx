import { StyleSheet, View } from 'react-native';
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
  peers,
  remoteStreams,
}: VideoGridProps) {
  return (
    <View style={styles.grid}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    padding: 4,
  },
});

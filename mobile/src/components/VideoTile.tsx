import { StyleSheet, Text, View } from 'react-native';
import { RTCView } from 'react-native-webrtc';

interface VideoTileProps {
  stream: MediaStream | null;
  displayName: string;
  isLocal?: boolean;
  isHost?: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
  style?: object;
}

export default function VideoTile({ stream, displayName, isLocal, isHost, audioEnabled, videoEnabled, style }: VideoTileProps) {
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={[styles.tile, style]}>
      {videoEnabled && stream ? (
        // @ts-expect-error streamURL is provided by react-native-webrtc
        <RTCView streamURL={stream.toURL()} style={styles.video} objectFit="cover" mirror={isLocal} />
      ) : (
        <View style={styles.placeholder}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials || '?'}</Text>
          </View>
        </View>
      )}

      <View style={styles.overlay}>
        <Text style={styles.name} numberOfLines={1}>
          {displayName} {isLocal && '(You)'}
        </Text>
        <View style={styles.icons}>
          {isHost && <Text style={styles.icon}>⭐</Text>}
          {!audioEnabled && <Text style={styles.icon}>🔇</Text>}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: '45%',
    aspectRatio: 4 / 3,
    backgroundColor: '#1e1e2a',
    borderRadius: 12,
    overflow: 'hidden',
    margin: 4,
  },
  video: {
    flex: 1,
    backgroundColor: '#000',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2a2a3a',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4a4a6a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  name: {
    color: '#fff',
    fontSize: 12,
    flexShrink: 1,
  },
  icons: {
    flexDirection: 'row',
    gap: 4,
  },
  icon: {
    fontSize: 12,
    marginLeft: 4,
  },
});

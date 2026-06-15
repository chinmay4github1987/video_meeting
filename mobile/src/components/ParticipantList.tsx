import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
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
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>Participants ({allParticipants.length})</Text>
        <Pressable onPress={onClose}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>

      <FlatList
        data={allParticipants}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: p }) => (
          <View style={styles.row}>
            <View style={styles.info}>
              <Text style={styles.name}>
                {p.displayName} {p.isSelf && '(You)'}
              </Text>
              {p.isHost && (
                <View style={styles.tag}>
                  <Text style={styles.tagText}>Host</Text>
                </View>
              )}
            </View>
            <View style={styles.status}>
              <Text style={styles.statusIcon}>{p.audioEnabled ? '🎤' : '🔇'}</Text>
              <Text style={styles.statusIcon}>{p.videoEnabled ? '📹' : '📷'}</Text>
            </View>
            {isHost && !p.isSelf && (
              <View style={styles.actions}>
                {p.audioEnabled && (
                  <Pressable onPress={() => onMute(p.id)}>
                    <Text style={styles.link}>Mute</Text>
                  </Pressable>
                )}
                <Pressable onPress={() => onRemove(p.id)}>
                  <Text style={[styles.link, styles.linkDanger]}>Remove</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    backgroundColor: '#181822',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#33334a',
  },
  title: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  close: {
    color: '#aaa',
    fontSize: 18,
  },
  list: {
    paddingHorizontal: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a3a',
    gap: 8,
  },
  info: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    color: '#fff',
    fontSize: 14,
  },
  tag: {
    backgroundColor: '#4a7dff',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tagText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  status: {
    flexDirection: 'row',
    gap: 8,
    marginRight: 8,
  },
  statusIcon: {
    fontSize: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  link: {
    color: '#4a7dff',
    fontSize: 13,
    fontWeight: '600',
  },
  linkDanger: {
    color: '#e0445e',
  },
});

import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useRoom } from '../hooks/useRoom';
import VideoGrid from '../components/VideoGrid';
import Controls from '../components/Controls';
import Chat from '../components/Chat';
import ParticipantList from '../components/ParticipantList';

type Props = NativeStackScreenProps<RootStackParamList, 'Room'>;

export default function RoomScreen({ route, navigation }: Props) {
  const { roomId, displayName } = route.params;

  const [sidePanel, setSidePanel] = useState<'chat' | 'participants' | null>(null);
  const [unreadChat, setUnreadChat] = useState(0);

  const room = useRoom(roomId, displayName);

  useEffect(() => {
    if (room.removedNotice) {
      Alert.alert('Removed', 'You have been removed from the meeting by the host.', [
        { text: 'OK', onPress: () => navigation.popToTop() },
      ]);
    }
  }, [room.removedNotice, navigation]);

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
    navigation.popToTop();
  };

  if (room.error) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Unable to join</Text>
        <Text style={styles.subtitle}>{room.error}</Text>
        <Pressable style={styles.btn} onPress={() => navigation.popToTop()}>
          <Text style={styles.btnText}>Back to home</Text>
        </Pressable>
      </View>
    );
  }

  if (room.connecting) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Joining meeting…</Text>
        <Text style={styles.subtitle}>Setting up your camera and microphone</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.roomId}>Meeting code: {roomId}</Text>
      </View>

      <VideoGrid
        selfId={room.selfId}
        selfName={displayName}
        isHost={room.isHost}
        audioEnabled={room.audioEnabled}
        videoEnabled={room.videoEnabled}
        localStream={room.localStream}
        peers={room.peers}
        remoteStreams={room.remoteStreams}
      />

      <Controls
        audioEnabled={room.audioEnabled}
        videoEnabled={room.videoEnabled}
        chatOpen={sidePanel === 'chat'}
        participantsOpen={sidePanel === 'participants'}
        unreadChat={unreadChat}
        participantCount={1 + room.peers.size}
        onToggleAudio={room.toggleAudio}
        onToggleVideo={room.toggleVideo}
        onToggleChat={() => openPanel('chat')}
        onToggleParticipants={() => openPanel('participants')}
        onLeave={handleLeave}
      />

      <Modal visible={sidePanel !== null} animationType="slide" onRequestClose={() => setSidePanel(null)}>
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
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f17',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#33334a',
  },
  roomId: {
    color: '#ccc',
    fontSize: 13,
    fontWeight: '600',
  },
  center: {
    flex: 1,
    backgroundColor: '#0f0f17',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  btn: {
    backgroundColor: '#4a7dff',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  btnText: {
    color: '#fff',
    fontWeight: '600',
  },
});

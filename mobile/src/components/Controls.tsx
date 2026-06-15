import { Pressable, StyleSheet, Text, View } from 'react-native';

interface ControlsProps {
  audioEnabled: boolean;
  videoEnabled: boolean;
  chatOpen: boolean;
  participantsOpen: boolean;
  unreadChat: number;
  participantCount: number;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleChat: () => void;
  onToggleParticipants: () => void;
  onLeave: () => void;
}

export default function Controls({
  audioEnabled,
  videoEnabled,
  chatOpen,
  participantsOpen,
  unreadChat,
  participantCount,
  onToggleAudio,
  onToggleVideo,
  onToggleChat,
  onToggleParticipants,
  onLeave,
}: ControlsProps) {
  return (
    <View style={styles.controls}>
      <Pressable style={[styles.btn, !audioEnabled && styles.btnOff]} onPress={onToggleAudio}>
        <Text style={styles.icon}>{audioEnabled ? '🎤' : '🔇'}</Text>
      </Pressable>

      <Pressable style={[styles.btn, !videoEnabled && styles.btnOff]} onPress={onToggleVideo}>
        <Text style={styles.icon}>{videoEnabled ? '📹' : '📷'}</Text>
      </Pressable>

      <Pressable style={[styles.btn, participantsOpen && styles.btnActive]} onPress={onToggleParticipants}>
        <Text style={styles.icon}>👥</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{participantCount}</Text>
        </View>
      </Pressable>

      <Pressable style={[styles.btn, chatOpen && styles.btnActive]} onPress={onToggleChat}>
        <Text style={styles.icon}>💬</Text>
        {unreadChat > 0 && (
          <View style={[styles.badge, styles.badgeAlert]}>
            <Text style={styles.badgeText}>{unreadChat}</Text>
          </View>
        )}
      </Pressable>

      <Pressable style={[styles.btn, styles.btnLeave]} onPress={onLeave}>
        <Text style={styles.icon}>📞</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#1a1a24',
    borderTopWidth: 1,
    borderTopColor: '#33334a',
  },
  btn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2a2a3a',
  },
  btnOff: {
    backgroundColor: '#e0445e',
  },
  btnActive: {
    backgroundColor: '#4a7dff',
  },
  btnLeave: {
    backgroundColor: '#e0445e',
  },
  icon: {
    fontSize: 22,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#555',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeAlert: {
    backgroundColor: '#e0445e',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
});

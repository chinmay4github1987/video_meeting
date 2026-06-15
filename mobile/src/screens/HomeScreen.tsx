import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

function generateRoomId(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const [displayName, setDisplayName] = useState('');
  const [roomId, setRoomId] = useState('');

  useEffect(() => {
    AsyncStorage.getItem('displayName').then((value) => {
      if (value) setDisplayName(value);
    });
  }, []);

  const goToRoom = (id: string) => {
    const name = displayName.trim();
    if (!name) return;
    AsyncStorage.setItem('displayName', name);
    navigation.navigate('Room', { roomId: id.trim().toUpperCase(), displayName: name });
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>VideoChat</Text>
        <Text style={styles.subtitle}>Open-source video meetings powered by mediasoup</Text>

        <Text style={styles.label}>Your name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your name"
          placeholderTextColor="#888"
          value={displayName}
          onChangeText={setDisplayName}
          maxLength={40}
        />

        <Pressable
          style={[styles.btn, styles.btnPrimary, !displayName.trim() && styles.btnDisabled]}
          onPress={() => goToRoom(generateRoomId())}
          disabled={!displayName.trim()}
        >
          <Text style={styles.btnText}>New Meeting</Text>
        </Pressable>

        <Text style={styles.divider}>or</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter meeting code"
          placeholderTextColor="#888"
          value={roomId}
          onChangeText={setRoomId}
          maxLength={12}
          autoCapitalize="characters"
        />
        <Pressable
          style={[styles.btn, styles.btnSecondary, (!displayName.trim() || !roomId.trim()) && styles.btnDisabled]}
          onPress={() => goToRoom(roomId)}
          disabled={!displayName.trim() || !roomId.trim()}
        >
          <Text style={styles.btnText}>Join</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f17',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#1a1a24',
    borderRadius: 16,
    padding: 24,
  },
  title: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: '#999',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  label: {
    color: '#bbb',
    fontSize: 13,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#2a2a3a',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#fff',
    marginBottom: 16,
  },
  btn: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnPrimary: {
    backgroundColor: '#4a7dff',
  },
  btnSecondary: {
    backgroundColor: '#33334a',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  divider: {
    color: '#666',
    textAlign: 'center',
    marginVertical: 16,
  },
});

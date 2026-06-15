import { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ChatMessage } from '../types';

interface ChatProps {
  messages: ChatMessage[];
  selfId: string;
  onSend: (text: string) => void;
  onClose: () => void;
}

export default function Chat({ messages, selfId, onSend, onClose }: ChatProps) {
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.panel}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Chat</Text>
        <Pressable onPress={onClose}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        style={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={<Text style={styles.empty}>No messages yet. Say hello!</Text>}
        renderItem={({ item }) => (
          <View style={[styles.message, item.peerId === selfId && styles.ownMessage]}>
            <View style={styles.meta}>
              <Text style={styles.author}>{item.peerId === selfId ? 'You' : item.displayName}</Text>
              <Text style={styles.time}>
                {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
            <Text style={styles.text}>{item.text}</Text>
          </View>
        )}
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Type a message"
          placeholderTextColor="#888"
          value={text}
          onChangeText={setText}
          maxLength={2000}
          onSubmitEditing={handleSend}
        />
        <Pressable style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]} onPress={handleSend} disabled={!text.trim()}>
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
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
    flex: 1,
    paddingHorizontal: 12,
  },
  empty: {
    color: '#888',
    textAlign: 'center',
    marginTop: 24,
  },
  message: {
    backgroundColor: '#2a2a3a',
    borderRadius: 8,
    padding: 8,
    marginVertical: 4,
    alignSelf: 'flex-start',
    maxWidth: '85%',
  },
  ownMessage: {
    backgroundColor: '#3a5fcc',
    alignSelf: 'flex-end',
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
    gap: 8,
  },
  author: {
    color: '#bbb',
    fontSize: 11,
    fontWeight: '600',
  },
  time: {
    color: '#888',
    fontSize: 11,
  },
  text: {
    color: '#fff',
    fontSize: 14,
  },
  inputRow: {
    flexDirection: 'row',
    padding: 8,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#33334a',
  },
  input: {
    flex: 1,
    backgroundColor: '#2a2a3a',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    color: '#fff',
  },
  sendBtn: {
    backgroundColor: '#4a7dff',
    borderRadius: 20,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#3a3a4a',
  },
  sendText: {
    color: '#fff',
    fontWeight: '600',
  },
});

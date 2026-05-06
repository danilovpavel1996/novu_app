import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../../stores/authStore';
import { useChat } from '../../../hooks/useChat';
import { ChatBubble } from '../../../components/ChatBubble';
import { ProfileAvatar } from '../../../components/ProfileAvatar';
import type { Message } from '../../../types';

// ─── Header ───────────────────────────────────────────────────────────────────

function ChatHeader({
  name,
  photo,
  onBack,
  topInset,
}: {
  name: string;
  photo: string;
  onBack: () => void;
  topInset: number;
}) {
  return (
    <View style={[styles.header, { paddingTop: topInset + 8 }]}>
      <TouchableOpacity
        onPress={onBack}
        style={styles.backBtn}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={styles.backIcon}>‹</Text>
      </TouchableOpacity>

      <ProfileAvatar uri={photo || null} name={name} size={38} />
      <Text style={styles.headerName} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

// ─── Message item ─────────────────────────────────────────────────────────────

function MessageItem({ msg, userId }: { msg: Message; userId: string }) {
  return (
    <ChatBubble
      content={msg.content}
      isMine={msg.sender_id === userId}
      readAt={msg.read_at}
    />
  );
}

// ─── Input bar ────────────────────────────────────────────────────────────────

function InputBar({
  onSend,
  sending,
}: {
  onSend: (text: string) => void;
  sending: boolean;
}) {
  const [text, setText] = useState('');

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    onSend(trimmed);
    setText('');
  };

  return (
    <View style={styles.inputBar}>
      <TextInput
        style={styles.textInput}
        value={text}
        onChangeText={setText}
        placeholder="Message..."
        placeholderTextColor="#AAAAAA"
        multiline
        maxLength={1000}
        returnKeyType="send"
        onSubmitEditing={handleSend}
        blurOnSubmit={false}
      />
      <TouchableOpacity
        style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
        onPress={handleSend}
        disabled={!text.trim() || sending}
        activeOpacity={0.8}
      >
        {sending ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.sendIcon}>↑</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);

  const { matchId, name, photo } = useLocalSearchParams<{
    matchId: string;
    name: string;
    photo: string;
  }>();

  const { messages, loading, sending, sendMessage } = useChat(matchId, user?.id);

  // Inverted FlatList needs messages newest-first
  const reversed = useMemo(() => [...messages].reverse(), [messages]);

  const handleSend = useCallback(
    async (text: string) => {
      try {
        await sendMessage(text);
      } catch {
        // Silently fail for MVP — message just won't appear
      }
    },
    [sendMessage]
  );

  return (
    <View style={styles.screen}>
      <ChatHeader
        name={name ?? 'Chat'}
        photo={photo ?? ''}
        onBack={() => router.back()}
        topInset={insets.top}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#FF6B6B" />
          </View>
        ) : (
          <FlatList
            data={reversed}
            keyExtractor={(item: Message) => item.id}
            renderItem={({ item }) => (
              <MessageItem msg={item} userId={user!.id} />
            )}
            inverted
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Text style={styles.emptyChatText}>
                  Send a message to start the conversation!
                </Text>
              </View>
            }
          />
        )}

        <View style={[styles.inputWrapper, { paddingBottom: insets.bottom + 8 }]}>
          <InputBar onSend={handleSend} sending={sending} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#fff',
  },
  backBtn: { marginRight: 4 },
  backIcon: { fontSize: 32, color: '#FF6B6B', lineHeight: 36 },
  headerName: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: '#1A1A1A',
  },

  // Messages
  messageList: {
    paddingVertical: 12,
    flexGrow: 1,
  },
  emptyChat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyChatText: {
    fontSize: 14,
    color: '#AAAAAA',
    textAlign: 'center',
    lineHeight: 21,
  },

  // Input
  inputWrapper: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: '#fff',
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  textInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
    borderRadius: 21,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    color: '#1A1A1A',
    backgroundColor: '#FAFAFA',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FF6B6B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  sendBtnDisabled: { opacity: 0.45 },
  sendIcon: { fontSize: 20, color: '#fff', fontWeight: '700' },
});

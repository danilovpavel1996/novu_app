import { View, Text, StyleSheet } from 'react-native';

interface Props {
  content: string;
  isMine: boolean;
  readAt?: string | null;
}

export function ChatBubble({ content, isMine, readAt }: Props) {
  return (
    <View style={[styles.bubble, isMine ? styles.mine : styles.theirs]}>
      <Text style={[styles.text, isMine ? styles.textMine : styles.textTheirs]}>
        {content}
      </Text>
      {isMine && (
        <Text style={styles.status}>{readAt ? '✓✓' : '✓'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    padding: 12,
    borderRadius: 18,
    maxWidth: '78%',
    marginVertical: 3,
    marginHorizontal: 12,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: '#FF6B6B',
    borderBottomRightRadius: 4,
  },
  theirs: {
    alignSelf: 'flex-start',
    backgroundColor: '#f0f0f0',
    borderBottomLeftRadius: 4,
  },
  text: { fontSize: 15, lineHeight: 20 },
  textMine: { color: '#fff' },
  textTheirs: { color: '#1a1a1a' },
  status: { fontSize: 10, color: 'rgba(255,255,255,0.7)', alignSelf: 'flex-end', marginTop: 2 },
});

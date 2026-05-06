import { Image, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Profile } from '../types';

interface Props {
  visible: boolean;
  matchedProfile: Profile | null;
  onClose: () => void;
}

export function MatchModal({ visible, matchedProfile, onClose }: Props) {
  const router = useRouter();

  const handleMessage = () => {
    onClose();
    router.push('/(tabs)/matches');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Avatar */}
          {matchedProfile?.photos?.[0] ? (
            <Image
              source={{ uri: matchedProfile.photos[0] }}
              style={styles.avatar}
            />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarLetter}>
                {matchedProfile?.name?.charAt(0)?.toUpperCase() ?? '?'}
              </Text>
            </View>
          )}

          <Text style={styles.title}>It's a Match!</Text>
          <Text style={styles.subtitle}>
            You and{' '}
            <Text style={styles.name}>{matchedProfile?.name}</Text>
            {' '}liked each other
          </Text>

          <TouchableOpacity style={styles.messageBtn} onPress={handleMessage} activeOpacity={0.85}>
            <Text style={styles.messageBtnText}>Send a Message</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.laterBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.laterBtnText}>Keep Swiping</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    gap: 12,
  },

  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 4,
    borderWidth: 3,
    borderColor: '#FF6B6B',
  },
  avatarFallback: {
    backgroundColor: '#FF6B6B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontSize: 40, fontWeight: '700', color: '#fff' },

  title: { fontSize: 30, fontWeight: '800', color: '#FF6B6B' },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22 },
  name: { fontWeight: '700', color: '#1A1A1A' },

  messageBtn: {
    width: '100%',
    height: 52,
    backgroundColor: '#FF6B6B',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  messageBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  laterBtn: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterBtnText: { fontSize: 14, color: '#AAAAAA', fontWeight: '500' },
});

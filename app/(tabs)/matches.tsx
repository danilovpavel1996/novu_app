import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../stores/authStore';
import { useMatches, type MatchWithProfile } from '../../hooks/useMatches';
import { ProfileAvatar } from '../../components/ProfileAvatar';
import { EmptyState } from '../../components/EmptyState';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  if (h < 24) return `${h}h`;
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ─── Match row ────────────────────────────────────────────────────────────────

function MatchRow({ match, userId, onPress }: {
  match: MatchWithProfile;
  userId: string;
  onPress: () => void;
}) {
  const isNewMatch = !match.lastMessage;
  const isMine = match.lastMessage?.sender_id === userId;
  const preview = match.lastMessage
    ? `${isMine ? 'You: ' : ''}${match.lastMessage.content}`
    : 'Say hello!';
  const timestamp = match.lastMessage?.created_at ?? match.created_at;

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.avatarWrapper}>
        <ProfileAvatar
          uri={match.profile.photos?.[0]}
          name={match.profile.name}
          size={58}
        />
        {isNewMatch && <View style={styles.newDot} />}
      </View>

      <View style={styles.rowContent}>
        <View style={styles.rowHeader}>
          <Text style={styles.name} numberOfLines={1}>{match.profile.name}</Text>
          <Text style={styles.time}>{timeAgo(timestamp)}</Text>
        </View>
        <Text
          style={[styles.preview, isNewMatch && styles.previewNew]}
          numberOfLines={1}
        >
          {preview}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function MatchesScreen() {
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches, loading, error, refetch } = useMatches(user?.id);

  const handlePress = (match: MatchWithProfile) => {
    // pathname cast needed until Metro regenerates router.d.ts with the new [matchId] route
    router.push({
      pathname: '/(tabs)/chat/[matchId]' as never,
      params: {
        matchId: match.id,
        name: match.profile.name,
        photo: match.profile.photos?.[0] ?? '',
      },
    });
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#FF6B6B" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity onPress={refetch} style={styles.retryBtn}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Text style={styles.screenTitle}>Matches</Text>

      <FlatList
        data={matches}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MatchRow
            match={item}
            userId={user!.id}
            onPress={() => handlePress(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="heart-outline"
            title="No matches yet"
            subtitle="Start swiping on the Discover tab to get your first match!"
          />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refetch}
            tintColor="#FF6B6B"
          />
        }
        contentContainerStyle={matches.length === 0 ? styles.emptyContainer : undefined}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  screenTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 14,
  },
  avatarWrapper: { position: 'relative' },
  newDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FF6B6B',
    borderWidth: 2,
    borderColor: '#fff',
  },

  rowContent: { flex: 1, gap: 4 },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: { fontSize: 16, fontWeight: '700', color: '#1A1A1A', flex: 1 },
  time: { fontSize: 12, color: '#AAAAAA', marginLeft: 8 },
  preview: { fontSize: 14, color: '#888888', lineHeight: 18 },
  previewNew: { color: '#FF6B6B', fontWeight: '600' },

  separator: { height: 1, backgroundColor: '#F5F5F5', marginLeft: 92 },

  emptyContainer: { flexGrow: 1 },

  errorText: { fontSize: 15, color: '#CC0000', textAlign: 'center', marginBottom: 12 },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: '#FF6B6B',
    borderRadius: 10,
  },
  retryText: { color: '#fff', fontWeight: '600' },
});

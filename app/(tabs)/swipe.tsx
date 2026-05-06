import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Swiper from 'react-native-deck-swiper';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../stores/authStore';
import { useSwipeLimit } from '../../hooks/useSwipeLimit';
import { SwipeCard } from '../../components/SwipeCard';
import { MatchModal } from '../../components/MatchModal';
import type { Profile } from '../../types';

// ─── Fetch helpers ────────────────────────────────────────────────────────────

async function fetchSwipedIds(userId: string): Promise<string[]> {
  const { data } = await supabase
    .from('swipes')
    .select('swiped_id')
    .eq('swiper_id', userId);
  return data?.map((r) => r.swiped_id) ?? [];
}

async function fetchProfiles(userId: string, swipedIds: string[]): Promise<Profile[]> {
  let query = supabase
    .from('profiles')
    .select('*')
    .neq('id', userId)
    .limit(30);

  if (swipedIds.length > 0) {
    query = query.not('id', 'in', `(${swipedIds.join(',')})`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Profile[];
}

async function saveSwipe(
  swiperId: string,
  swipedId: string,
  direction: 'like' | 'dislike'
): Promise<void> {
  await supabase.from('swipes').insert({ swiper_id: swiperId, swiped_id: swipedId, direction });
}

async function checkAndCreateMatch(
  userId: string,
  likedProfile: Profile
): Promise<boolean> {
  const { data } = await supabase
    .from('swipes')
    .select('id')
    .eq('swiper_id', likedProfile.id)
    .eq('swiped_id', userId)
    .eq('direction', 'like')
    .maybeSingle();

  if (!data) return false;

  // Canonical ordering prevents duplicate rows
  const [id1, id2] = [userId, likedProfile.id].sort();
  await supabase.from('matches').insert({ user1_id: id1, user2_id: id2 });
  return true;
}

// ─── Sub-views ────────────────────────────────────────────────────────────────

function LoadingView() {
  return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color="#FF6B6B" />
    </View>
  );
}

function EmptyView({ reason }: { reason: 'empty' | 'limit' }) {
  const isLimit = reason === 'limit';
  return (
    <View style={styles.centered}>
      <Text style={styles.emptyEmoji}>{isLimit ? '🔥' : '👀'}</Text>
      <Text style={styles.emptyTitle}>
        {isLimit ? "You've reached today's limit" : 'No more profiles nearby'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {isLimit
          ? `Come back tomorrow — limit resets at midnight`
          : 'Check back soon as new people join'}
      </Text>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function SwipeScreen() {
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();

  const { count, limit, canSwipe, loading: limitLoading, increment } = useSwipeLimit(user?.id);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [deckEmpty, setDeckEmpty] = useState(false);
  const [matchProfile, setMatchProfile] = useState<Profile | null>(null);
  const [processing, setProcessing] = useState(false);

  // react-native-deck-swiper is a class component
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const swiperRef = useRef<any>(null);

  // ── Load profiles ──────────────────────────────────────────────────────────
  const loadProfiles = useCallback(async () => {
    if (!user) return;
    setLoadingProfiles(true);
    try {
      const swipedIds = await fetchSwipedIds(user.id);
      const data = await fetchProfiles(user.id, swipedIds);
      setProfiles(data);
      setDeckEmpty(data.length === 0);
    } catch (err) {
      console.error('Failed to load profiles:', err);
    } finally {
      setLoadingProfiles(false);
    }
  }, [user]);

  useEffect(() => { loadProfiles(); }, [loadProfiles]);

  // ── Swipe handlers ─────────────────────────────────────────────────────────
  const handleLike = useCallback(async (index: number) => {
    if (!user || processing) return;
    const liked = profiles[index];
    if (!liked) return;

    setProcessing(true);
    try {
      await saveSwipe(user.id, liked.id, 'like');
      const isMatch = await checkAndCreateMatch(user.id, liked);
      if (isMatch) setMatchProfile(liked);
      await increment();
    } catch (err) {
      console.error('Like error:', err);
    } finally {
      setProcessing(false);
    }
  }, [user, profiles, processing, increment]);

  const handlePass = useCallback(async (index: number) => {
    if (!user || processing) return;
    const passed = profiles[index];
    if (!passed) return;

    setProcessing(true);
    try {
      await saveSwipe(user.id, passed.id, 'dislike');
      await increment();
    } catch (err) {
      console.error('Pass error:', err);
    } finally {
      setProcessing(false);
    }
  }, [user, profiles, processing, increment]);

  // ── Render states ──────────────────────────────────────────────────────────
  if (loadingProfiles || limitLoading) return <LoadingView />;
  if (!canSwipe) return <EmptyView reason="limit" />;
  if (deckEmpty) return <EmptyView reason="empty" />;

  const progress = Math.min(count / limit, 1);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>

      {/* ── Counter bar ──────────────────────────────────────────────────── */}
      <View style={styles.counterRow}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.counterText}>
          {count}
          <Text style={styles.counterLimit}>/{limit} today</Text>
        </Text>
      </View>

      {/* ── Swiper deck ──────────────────────────────────────────────────── */}
      <View style={styles.deckContainer}>
        <Swiper
          ref={swiperRef}
          cards={profiles}
          cardIndex={0}
          renderCard={(profile: Profile) => <SwipeCard profile={profile} />}
          onSwipedRight={handleLike}
          onSwipedLeft={handlePass}
          onSwipedAll={() => setDeckEmpty(true)}
          backgroundColor="transparent"
          stackSize={3}
          stackSeparation={14}
          stackScale={4}
          animateCardOpacity
          infinite={false}
          cardVerticalMargin={0}
          cardHorizontalMargin={0}
          overlayLabels={{
            left: {
              title: 'NOPE',
              style: {
                label: {
                  borderColor: '#FF4444',
                  color: '#FF4444',
                  borderWidth: 3,
                  fontSize: 28,
                  fontWeight: '800',
                  borderRadius: 6,
                  padding: 6,
                },
                wrapper: {
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  justifyContent: 'flex-start',
                  marginTop: 36,
                  marginLeft: -20,
                },
              },
            },
            right: {
              title: 'LIKE',
              style: {
                label: {
                  borderColor: '#00CC66',
                  color: '#00CC66',
                  borderWidth: 3,
                  fontSize: 28,
                  fontWeight: '800',
                  borderRadius: 6,
                  padding: 6,
                },
                wrapper: {
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  justifyContent: 'flex-start',
                  marginTop: 36,
                  marginLeft: 20,
                },
              },
            },
          }}
        />
      </View>

      {/* ── Action buttons ───────────────────────────────────────────────── */}
      <View style={[styles.actions, { paddingBottom: insets.bottom + 8 }]}>
        {/* Pass */}
        <TouchableOpacity
          style={[styles.actionBtn, styles.passBtn]}
          onPress={() => swiperRef.current?.swipeLeft()}
          disabled={processing}
          activeOpacity={0.8}
        >
          <Text style={styles.passBtnText}>✕</Text>
        </TouchableOpacity>

        {/* Like */}
        <TouchableOpacity
          style={[styles.actionBtn, styles.likeBtn]}
          onPress={() => swiperRef.current?.swipeRight()}
          disabled={processing}
          activeOpacity={0.8}
        >
          <Text style={styles.likeBtnText}>♥</Text>
        </TouchableOpacity>
      </View>

      {/* ── Match modal ──────────────────────────────────────────────────── */}
      <MatchModal
        visible={matchProfile !== null}
        matchedProfile={matchProfile}
        onClose={() => setMatchProfile(null)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8F8F8' },

  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    backgroundColor: '#F8F8F8',
  },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 21,
  },

  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  progressTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E8E8E8',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#FF6B6B',
  },
  counterText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
    minWidth: 70,
    textAlign: 'right',
  },
  counterLimit: { fontWeight: '400', color: '#AAAAAA' },

  deckContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },

  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 36,
    paddingTop: 16,
  },
  actionBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  passBtn: {
    backgroundColor: '#fff',
    shadowColor: '#FF4444',
    borderWidth: 1.5,
    borderColor: '#FFE0E0',
  },
  likeBtn: {
    backgroundColor: '#FF6B6B',
    shadowColor: '#FF6B6B',
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  passBtnText: { fontSize: 24, color: '#FF4444', fontWeight: '700' },
  likeBtnText: { fontSize: 28, color: '#fff' },
});

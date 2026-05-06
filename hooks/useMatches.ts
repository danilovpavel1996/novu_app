import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';

export interface MatchWithProfile {
  id: string;
  user1_id: string;
  user2_id: string;
  created_at: string;
  profile: Pick<Profile, 'id' | 'name' | 'age' | 'photos'>;
  lastMessage: {
    content: string;
    created_at: string;
    sender_id: string;
  } | null;
}

export function useMatches(userId: string | undefined) {
  const [matches, setMatches] = useState<MatchWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMatches = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);

    try {
      // 1. All matches for this user
      const { data: matchRows, error: matchErr } = await supabase
        .from('matches')
        .select('id, user1_id, user2_id, created_at')
        .or(`user1_id.eq.${userId},user2_id.eq.${userId}`);

      if (matchErr) throw matchErr;
      if (!matchRows?.length) {
        setMatches([]);
        return;
      }

      // 2. Profiles of the other users
      const otherIds = matchRows.map((m) =>
        m.user1_id === userId ? m.user2_id : m.user1_id
      );
      const { data: profileRows, error: profErr } = await supabase
        .from('profiles')
        .select('id, name, age, photos')
        .in('id', otherIds);

      if (profErr) throw profErr;

      const profileMap = Object.fromEntries(
        (profileRows ?? []).map((p) => [p.id, p])
      );

      // 3. Last message per match (all messages ordered DESC, dedupe client-side)
      const matchIds = matchRows.map((m) => m.id);
      const { data: msgRows, error: msgErr } = await supabase
        .from('messages')
        .select('match_id, content, created_at, sender_id')
        .in('match_id', matchIds)
        .order('created_at', { ascending: false });

      if (msgErr) throw msgErr;

      const lastMsgMap: Record<string, (typeof msgRows)[0]> = {};
      (msgRows ?? []).forEach((msg) => {
        if (!lastMsgMap[msg.match_id]) lastMsgMap[msg.match_id] = msg;
      });

      // 4. Combine and sort by most recent activity
      const combined: MatchWithProfile[] = matchRows
        .map((m) => {
          const otherId = m.user1_id === userId ? m.user2_id : m.user1_id;
          return {
            ...m,
            profile: profileMap[otherId],
            lastMessage: lastMsgMap[m.id] ?? null,
          };
        })
        .filter((m) => m.profile) // skip if profile was deleted
        .sort((a, b) => {
          const ta = a.lastMessage?.created_at ?? a.created_at;
          const tb = b.lastMessage?.created_at ?? b.created_at;
          return new Date(tb).getTime() - new Date(ta).getTime();
        });

      setMatches(combined);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  return { matches, loading, error, refetch: fetchMatches };
}

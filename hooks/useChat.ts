import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Message } from '../types';

export function useChat(matchId: string | undefined, userId: string | undefined) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Fetch history ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!matchId || !userId) return;
    let active = true;

    supabase
      .from('messages')
      .select('*')
      .eq('match_id', matchId)
      .order('created_at', { ascending: true })
      .then(({ data, error: err }) => {
        if (!active) return;
        if (err) setError(err.message);
        else setMessages((data ?? []) as Message[]);
        setLoading(false);
      });

    return () => { active = false; };
  }, [matchId, userId]);

  // ── Realtime subscription ────────────────────────────────────────────────
  useEffect(() => {
    if (!matchId || !userId) return;

    const channel = supabase
      .channel(`chat_${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            // Deduplicate in case we somehow get the same message twice
            if (prev.find((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [matchId, userId]);

  // ── Send ─────────────────────────────────────────────────────────────────
  const sendMessage = useCallback(
    async (content: string) => {
      if (!matchId || !userId || !content.trim()) return;
      setSending(true);
      try {
        const { error: err } = await supabase.from('messages').insert({
          match_id: matchId,
          sender_id: userId,
          content: content.trim(),
        });
        if (err) throw err;
        // Realtime subscription adds the message to state automatically
      } finally {
        setSending(false);
      }
    },
    [matchId, userId]
  );

  return { messages, loading, sending, error, sendMessage };
}

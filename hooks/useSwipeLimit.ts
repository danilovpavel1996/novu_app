import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const DAILY_LIMIT = 50;

export function useSwipeLimit(userId: string | undefined) {
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!userId) return;
    let active = true;

    (async () => {
      try {
        const { data } = await supabase
          .from('daily_limits')
          .select('count')
          .eq('user_id', userId)
          .eq('date', today)
          .maybeSingle();
        if (active) setCount(data?.count ?? 0);
      } catch {
        // leave count at default 0
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, [userId, today]);

  const increment = useCallback(async () => {
    if (!userId) return;
    const next = count + 1;
    setCount(next);
    await supabase
      .from('daily_limits')
      .upsert({ user_id: userId, date: today, count: next }, { onConflict: 'user_id,date' });
  }, [userId, today, count]);

  return {
    count,
    limit: DAILY_LIMIT,
    canSwipe: count < DAILY_LIMIT,
    loading,
    increment,
  };
}

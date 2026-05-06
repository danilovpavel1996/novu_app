import { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';

export default function RootLayout() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const setInitialized = useAuthStore((s) => s.setInitialized);
  const session = useAuthStore((s) => s.session);
  const initialized = useAuthStore((s) => s.initialized);

  // Auth listener — runs once on mount
  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data: { session } }) => { setSession(session); })
      .catch(() => { /* session stays null */ })
      .finally(() => { setInitialized(); });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => { setSession(session); }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Redirect once we know the auth state.
  // requestAnimationFrame defers until after the Stack has mounted and the
  // navigation container is ready, avoiding the "navigate before mounting" error.
  useEffect(() => {
    if (!initialized) return;
    const target = session ? '/(tabs)/swipe' : '/(auth)/login';
    requestAnimationFrame(() => {
      router.replace(target as never);
    });
  }, [initialized, session]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

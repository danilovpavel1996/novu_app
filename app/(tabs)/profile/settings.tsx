import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';
import { useAuthStore } from '../../../stores/authStore';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

// ─── Row component ────────────────────────────────────────────────────────────

function SettingsRow({
  icon,
  label,
  onPress,
  destructive,
  loading,
}: {
  icon: IoniconName;
  label: string;
  onPress: () => void;
  destructive?: boolean;
  loading?: boolean;
}) {
  const color = destructive ? '#FF3B30' : '#1A1A1A';
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7} disabled={loading}>
      <View style={[styles.iconWrap, destructive && styles.iconWrapRed]}>
        {loading ? (
          <ActivityIndicator size="small" color={color} />
        ) : (
          <Ionicons name={icon} size={20} color={color} />
        )}
      </View>
      <Text style={[styles.rowLabel, destructive && styles.rowLabelRed]}>{label}</Text>
      {!destructive && <Ionicons name="chevron-forward" size={18} color="#CCCCCC" />}
    </TouchableOpacity>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const clear = useAuthStore((s) => s.clear);
  const user = useAuthStore((s) => s.user);

  const [loggingOut, setLoggingOut] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await supabase.auth.signOut();
    clear();
    setLoggingOut(false);
    router.replace('/(auth)/login' as never);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete account',
      'This will permanently delete your profile, matches, and messages. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              if (user?.id) {
                await supabase.from('profiles').delete().eq('id', user.id);
              }
              await supabase.auth.signOut();
              clear();
              router.replace('/(auth)/login' as never);
            } catch {
              Alert.alert('Error', 'Could not delete account. Please try again.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={26} color="#FF6B6B" />
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 26 }} />
      </View>

      {/* Account section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={styles.card}>
          <SettingsRow
            icon="person-outline"
            label="Edit Profile"
            onPress={() => router.back()}
          />
          <View style={styles.divider} />
          <SettingsRow
            icon="log-out-outline"
            label="Log Out"
            onPress={handleLogout}
            loading={loggingOut}
          />
        </View>
      </View>

      {/* Danger zone */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>DANGER ZONE</Text>
        <View style={styles.card}>
          <SettingsRow
            icon="trash-outline"
            label="Delete Account"
            onPress={handleDeleteAccount}
            destructive
            loading={deleting}
          />
        </View>
      </View>

      {/* Version */}
      <Text style={styles.version}>Novu v1.0.0</Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F7F7' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F7F7F7',
  },
  title: { fontSize: 17, fontWeight: '700', color: '#1A1A1A' },

  section: { marginTop: 28, paddingHorizontal: 16 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#AAAAAA',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapRed: { backgroundColor: '#FFF0F0' },
  rowLabel: { flex: 1, fontSize: 15, color: '#1A1A1A', fontWeight: '500' },
  rowLabelRed: { color: '#FF3B30' },

  divider: { height: 1, backgroundColor: '#F0F0F0', marginLeft: 62 },

  version: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    fontSize: 13,
    color: '#CCCCCC',
  },
});

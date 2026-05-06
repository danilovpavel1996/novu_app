import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../../../lib/supabase';
import { useAuthStore } from '../../../stores/authStore';
import { PhotoGrid } from '../../../components/PhotoGrid';
import type { Gender, UserPreferences } from '../../../types';

// ─── Types ────────────────────────────────────────────────────────────────────

type InterestedIn = 'male' | 'female' | 'everyone';

interface FormState {
  name: string;
  age: string;
  gender: Gender | '';
  bio: string;
  photos: string[];
  interestedIn: InterestedIn;
  ageMin: string;
  ageMax: string;
  maxDistance: string;
}

const DEFAULT_FORM: FormState = {
  name: '',
  age: '',
  gender: '',
  bio: '',
  photos: [],
  interestedIn: 'everyone',
  ageMin: '18',
  ageMax: '50',
  maxDistance: '50',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toInterestedIn(interested_in: Gender[]): InterestedIn {
  if (interested_in.length === 1 && interested_in[0] === 'male') return 'male';
  if (interested_in.length === 1 && interested_in[0] === 'female') return 'female';
  return 'everyone';
}

function fromInterestedIn(v: InterestedIn): Gender[] {
  if (v === 'male') return ['male'];
  if (v === 'female') return ['female'];
  return ['male', 'female', 'other'];
}

function validate(form: FormState): string | null {
  if (!form.name.trim() || form.name.trim().length < 2) return 'Name must be at least 2 characters.';
  const age = parseInt(form.age, 10);
  if (!form.age || isNaN(age) || age < 18 || age > 99) return 'Age must be between 18 and 99.';
  if (!form.gender) return 'Please select your gender.';
  if (form.photos.length === 0) return 'Add at least one photo.';
  const ageMin = parseInt(form.ageMin, 10);
  const ageMax = parseInt(form.ageMax, 10);
  if (isNaN(ageMin) || ageMin < 18) return 'Minimum age must be 18 or older.';
  if (isNaN(ageMax) || ageMax > 99) return 'Maximum age must be 99 or lower.';
  if (ageMin >= ageMax) return 'Minimum age must be less than maximum age.';
  return null;
}

async function uploadPhoto(uri: string, userId: string): Promise<string> {
  const ext = uri.split('.').pop()?.toLowerCase() ?? 'jpg';
  const filename = `${userId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
  const arrayBuffer = await fetch(uri).then((r) => r.arrayBuffer());

  const { data, error } = await supabase.storage
    .from('profile-photos')
    .upload(filename, arrayBuffer, { contentType: 'image/jpeg', upsert: true });

  if (error) throw new Error(error.message);

  const { data: { publicUrl } } = supabase.storage
    .from('profile-photos')
    .getPublicUrl(data.path);

  return publicUrl;
}

// ─── Selector components ──────────────────────────────────────────────────────

interface ChipGroupProps<T extends string> {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}

function ChipGroup<T extends string>({ options, value, onChange }: ChipGroupProps<T>) {
  return (
    <View style={chipStyles.row}>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt.value}
          style={[chipStyles.chip, value === opt.value && chipStyles.chipActive]}
          onPress={() => onChange(opt.value)}
          activeOpacity={0.75}
        >
          <Text style={[chipStyles.chipText, value === opt.value && chipStyles.chipTextActive]}>
            {opt.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const chipStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
  },
  chipActive: { borderColor: '#FF6B6B', backgroundColor: '#FFF0F0' },
  chipText: { fontSize: 14, color: '#888888', fontWeight: '500' },
  chipTextActive: { color: '#FF6B6B', fontWeight: '700' },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const setProfile = useAuthStore((s) => s.setProfile);

  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const patch = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => ({ ...prev, [key]: value })),
    []
  );

  // ── Load existing profile ──────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;

    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (data) {
        const prefs: UserPreferences = data.preferences ?? {};
        setForm({
          name: data.name ?? '',
          age: data.age?.toString() ?? '',
          gender: data.gender ?? '',
          bio: data.bio ?? '',
          photos: data.photos ?? [],
          interestedIn: toInterestedIn(prefs.interested_in ?? []),
          ageMin: prefs.age_min?.toString() ?? '18',
          ageMax: prefs.age_max?.toString() ?? '50',
          maxDistance: prefs.max_distance_km?.toString() ?? '50',
        });
      } else if (user.user_metadata?.name) {
        patch('name', user.user_metadata.name as string);
      }

      setLoading(false);
    })();
  }, [user]);

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    const error = validate(form);
    if (error) {
      Alert.alert('Check your info', error);
      return;
    }

    setSaving(true);
    setSaved(false);

    try {
      const uploadedPhotos = await Promise.all(
        form.photos.map((uri) =>
          uri.startsWith('http') ? Promise.resolve(uri) : uploadPhoto(uri, user!.id)
        )
      );

      const preferences: UserPreferences = {
        interested_in: fromInterestedIn(form.interestedIn),
        age_min: parseInt(form.ageMin, 10),
        age_max: parseInt(form.ageMax, 10),
        max_distance_km: parseInt(form.maxDistance, 10),
      };

      const { data, error: dbError } = await supabase
        .from('profiles')
        .upsert({
          id: user!.id,
          name: form.name.trim(),
          age: parseInt(form.age, 10),
          gender: form.gender,
          bio: form.bio.trim(),
          photos: uploadedPhotos,
          preferences,
        })
        .select()
        .single();

      if (dbError) throw new Error(dbError.message);

      setForm((prev) => ({ ...prev, photos: uploadedPhotos }));
      setProfile(data);
      setSaved(true);
    } catch (err: any) {
      Alert.alert('Save failed', err.message ?? 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#FF6B6B" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 16 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header row */}
        <View style={styles.titleRow}>
          <Text style={styles.screenTitle}>My Profile</Text>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/profile/settings' as never)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="settings-outline" size={24} color="#888888" />
          </TouchableOpacity>
        </View>

        {/* ── Photos ──────────────────────────────────────────────────────── */}
        <Section title="Photos" subtitle={`${form.photos.length}/5`}>
          <PhotoGrid photos={form.photos} onChange={(p) => patch('photos', p)} />
        </Section>

        {/* ── Basic info ──────────────────────────────────────────────────── */}
        <Section title="About you">
          <Field label="Name">
            <TextInput
              style={styles.input}
              value={form.name}
              onChangeText={(t) => patch('name', t)}
              placeholder="Your name"
              placeholderTextColor="#BBBBBB"
              autoCapitalize="words"
              maxLength={50}
            />
          </Field>

          <Field label="Age">
            <TextInput
              style={[styles.input, styles.inputShort]}
              value={form.age}
              onChangeText={(t) => patch('age', t.replace(/\D/g, ''))}
              placeholder="e.g. 25"
              placeholderTextColor="#BBBBBB"
              keyboardType="number-pad"
              maxLength={2}
            />
          </Field>

          <Field label="Gender">
            <ChipGroup
              options={[
                { label: 'Man', value: 'male' },
                { label: 'Woman', value: 'female' },
                { label: 'Other', value: 'other' },
              ]}
              value={form.gender as Gender}
              onChange={(v) => patch('gender', v)}
            />
          </Field>

          <Field label={`Bio (${form.bio.length}/300)`}>
            <TextInput
              style={[styles.input, styles.inputBio]}
              value={form.bio}
              onChangeText={(t) => patch('bio', t)}
              placeholder="Tell others something about yourself..."
              placeholderTextColor="#BBBBBB"
              multiline
              maxLength={300}
              textAlignVertical="top"
            />
          </Field>
        </Section>

        {/* ── Preferences ─────────────────────────────────────────────────── */}
        <Section title="I'm looking for">
          <Field label="Interested in">
            <ChipGroup
              options={[
                { label: 'Men', value: 'male' },
                { label: 'Women', value: 'female' },
                { label: 'Everyone', value: 'everyone' },
              ]}
              value={form.interestedIn}
              onChange={(v) => patch('interestedIn', v)}
            />
          </Field>

          <Field label="Age range">
            <View style={styles.rangeRow}>
              <TextInput
                style={[styles.input, styles.inputShort]}
                value={form.ageMin}
                onChangeText={(t) => patch('ageMin', t.replace(/\D/g, ''))}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="18"
                placeholderTextColor="#BBBBBB"
              />
              <Text style={styles.rangeDash}>to</Text>
              <TextInput
                style={[styles.input, styles.inputShort]}
                value={form.ageMax}
                onChangeText={(t) => patch('ageMax', t.replace(/\D/g, ''))}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="50"
                placeholderTextColor="#BBBBBB"
              />
              <Text style={styles.rangeUnit}>years</Text>
            </View>
          </Field>

          <Field label="Max distance">
            <View style={styles.rangeRow}>
              <TextInput
                style={[styles.input, styles.inputShort]}
                value={form.maxDistance}
                onChangeText={(t) => patch('maxDistance', t.replace(/\D/g, ''))}
                keyboardType="number-pad"
                maxLength={3}
                placeholder="50"
                placeholderTextColor="#BBBBBB"
              />
              <Text style={styles.rangeUnit}>km</Text>
            </View>
          </Field>
        </Section>

        {/* ── Save button ──────────────────────────────────────────────────── */}
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>{saved ? 'Saved!' : 'Save Profile'}</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Layout helpers ───────────────────────────────────────────────────────────

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#fff' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  container: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
  },

  section: { marginBottom: 28 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#1A1A1A' },
  sectionSubtitle: { fontSize: 13, color: '#AAAAAA' },
  sectionBody: { gap: 16 },

  field: { gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#555555' },

  input: {
    height: 50,
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#1A1A1A',
    backgroundColor: '#FAFAFA',
  },
  inputShort: { width: 80 },
  inputBio: {
    height: 110,
    paddingTop: 14,
    paddingBottom: 14,
  },

  rangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rangeDash: { fontSize: 14, color: '#888', fontWeight: '500' },
  rangeUnit: { fontSize: 14, color: '#888', fontWeight: '500' },

  saveBtn: {
    height: 54,
    backgroundColor: '#FF6B6B',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnDisabled: { opacity: 0.65 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

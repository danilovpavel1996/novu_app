import { Dimensions, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Profile } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Props {
  profile: Profile;
}

export function SwipeCard({ profile }: Props) {
  const photos = profile.photos ?? [];
  const coverPhoto = photos[0];

  return (
    <View style={styles.card}>
      {/* Photo */}
      {coverPhoto ? (
        <Image
          source={{ uri: coverPhoto }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.avatarFallback]}>
          <Text style={styles.avatarLetter}>
            {profile.name?.charAt(0)?.toUpperCase() ?? '?'}
          </Text>
        </View>
      )}

      {/* Photo count dots */}
      {photos.length > 1 && (
        <View style={styles.dots}>
          {photos.map((_, i) => (
            <View key={i} style={[styles.dot, i === 0 && styles.dotActive]} />
          ))}
        </View>
      )}

      {/* Bottom gradient + info */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.82)']}
        locations={[0, 0.45, 1]}
        style={styles.gradient}
      >
        <Text style={styles.name}>
          {profile.name}
          <Text style={styles.age}>,  {profile.age}</Text>
        </Text>
        {profile.bio ? (
          <Text style={styles.bio} numberOfLines={2}>
            {profile.bio}
          </Text>
        ) : null}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: SCREEN_WIDTH - 32,
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#EEEEEE',
    alignSelf: 'center',
  },

  avatarFallback: {
    backgroundColor: '#FF6B6B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 96,
    fontWeight: '700',
    color: '#fff',
  },

  dots: {
    position: 'absolute',
    top: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  dotActive: {
    backgroundColor: '#fff',
    width: 18,
    borderRadius: 3,
  },

  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 28,
  },

  name: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.2,
  },
  age: {
    fontSize: 24,
    fontWeight: '400',
  },
  bio: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.82)',
    lineHeight: 20,
    marginTop: 6,
  },
});

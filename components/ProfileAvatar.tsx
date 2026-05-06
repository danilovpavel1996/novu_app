import { Image, View, Text, StyleSheet } from 'react-native';

interface Props {
  uri?: string | null;
  name?: string;
  size?: number;
}

export function ProfileAvatar({ uri, name, size = 48 }: Props) {
  const initials = name ? name.charAt(0).toUpperCase() : '?';
  const borderRadius = size / 2;

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius }]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size, borderRadius }}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.placeholder, { width: size, height: size, borderRadius }]}>
          <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  placeholder: {
    backgroundColor: '#FF6B6B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: '#fff', fontWeight: '700' },
});

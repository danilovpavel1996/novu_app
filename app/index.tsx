import { ActivityIndicator, StyleSheet, View } from 'react-native';

// Pure loading screen — all redirect logic lives in app/_layout.tsx
export default function Index() {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#FF6B6B" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
});

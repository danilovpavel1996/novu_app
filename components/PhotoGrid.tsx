import {
  Alert,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

interface Props {
  photos: string[];
  onChange: (photos: string[]) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const H_PADDING = 20;
const GAP = 6;
const SMALL_WIDTH = (SCREEN_WIDTH - H_PADDING * 2 - GAP) / 2;

async function pickImage(): Promise<string | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permission needed', 'Allow Novu to access your photos in Settings.');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [4, 5],
    quality: 0.8,
  });
  return result.canceled ? null : result.assets[0].uri;
}

export function PhotoGrid({ photos, onChange }: Props) {
  const handleAdd = async (index: number) => {
    const uri = await pickImage();
    if (!uri) return;
    const updated = [...photos];
    updated[index] = uri;
    // Remove undefined gaps — keep contiguous
    onChange(updated.filter(Boolean));
  };

  const handleRemove = (index: number) => {
    Alert.alert('Remove photo', 'Remove this photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => onChange(photos.filter((_, i) => i !== index)),
      },
    ]);
  };

  const renderCover = () => {
    const uri = photos[0];
    if (uri) {
      return (
        <TouchableOpacity
          style={styles.coverSlot}
          onPress={() => handleAdd(0)}
          onLongPress={() => handleRemove(0)}
          activeOpacity={0.9}
        >
          <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <View style={styles.coverBadge}>
            <Text style={styles.coverBadgeText}>Cover</Text>
          </View>
          <View style={styles.removeBtn}>
            <Text style={styles.removeBtnText}>×</Text>
          </View>
        </TouchableOpacity>
      );
    }
    return (
      <TouchableOpacity
        style={[styles.coverSlot, styles.empty]}
        onPress={() => handleAdd(0)}
        activeOpacity={0.7}
      >
        <Text style={styles.addIcon}>+</Text>
        <Text style={styles.addLabel}>Add cover photo</Text>
      </TouchableOpacity>
    );
  };

  const renderSmall = (index: number) => {
    const uri = photos[index];
    const isLocked = index > photos.length;

    if (uri) {
      return (
        <TouchableOpacity
          key={index}
          style={styles.smallSlot}
          onPress={() => handleAdd(index)}
          onLongPress={() => handleRemove(index)}
          activeOpacity={0.9}
        >
          <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <View style={styles.removeBtn}>
            <Text style={styles.removeBtnText}>×</Text>
          </View>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={index}
        style={[styles.smallSlot, styles.empty, isLocked && styles.locked]}
        onPress={() => !isLocked && handleAdd(index)}
        disabled={isLocked}
        activeOpacity={0.7}
      >
        <Text style={[styles.addIcon, isLocked && styles.lockedIcon]}>+</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {renderCover()}
      <View style={styles.row}>
        {[1, 2, 3, 4].map(renderSmall)}
      </View>
      <Text style={styles.hint}>Tap to change · Long press to remove</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: GAP },

  coverSlot: {
    height: 224,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F5F5F5',
  },

  row: {
    flexDirection: 'row',
    gap: GAP,
  },

  smallSlot: {
    width: SMALL_WIDTH,
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F5F5F5',
  },

  empty: {
    borderWidth: 1.5,
    borderColor: '#DEDEDE',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },

  locked: { opacity: 0.4 },

  addIcon: { fontSize: 28, color: '#BBBBBB', lineHeight: 32 },
  lockedIcon: { fontSize: 20 },
  addLabel: { fontSize: 12, color: '#AAAAAA', marginTop: 4 },

  coverBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  coverBadgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  removeBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: { color: '#fff', fontSize: 18, lineHeight: 20 },

  hint: { fontSize: 11, color: '#BBBBBB', textAlign: 'center' },
});

import React from 'react';
import {
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isSafeImageDataUrl } from '../services/imageBase64';
import { Colors, Radii } from '../theme/colors';

export function ImageLightboxModal({
  visible,
  imageUri,
  title,
  onClose,
}: {
  visible: boolean;
  imageUri?: string | null;
  title?: string;
  onClose: () => void;
}) {
  if (!visible || !isSafeImageDataUrl(imageUri)) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {title || 'Image Preview'}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close preview">
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity activeOpacity={1} style={styles.body} onPress={onClose}>
          <View style={styles.imgWrap}>
            <Image source={{ uri: imageUri }} style={styles.image} resizeMode="contain" />
          </View>
        </TouchableOpacity>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 12,
  },
  title: {
    flex: 1,
    color: Colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imgWrap: {
    width: '100%',
    height: '88%',
    backgroundColor: Colors.white,
    borderRadius: Radii.md,
    padding: 6,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});

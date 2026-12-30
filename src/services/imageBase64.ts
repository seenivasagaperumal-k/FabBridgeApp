import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

const MAX_DIMENSION = 1000;
const MAX_BASE64_LENGTH = 700 * 1024; // Keep safely below Firestore 1 MB document limit

export interface CompressedImageResult {
  base64: string;
  name: string;
  type: string;
  sizeBytes: number;
}

export function isSafeImageDataUrl(value?: string | null): value is string {
  if (typeof value !== 'string') return false;
  return /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(value.trim());
}

export function estimateDataUrlBytes(dataUrl?: string | null): number {
  if (!dataUrl || typeof dataUrl !== 'string') return 0;
  const commaIdx = dataUrl.indexOf(',');
  const base64Part = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.ceil((base64Part.length * 3) / 4);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function pickAndCompressImage(
  source: 'library' | 'camera' = 'library'
): Promise<CompressedImageResult | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Camera permission is required to capture an image.');
    }
  } else {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Media library permission is required to select an image.');
    }
  }

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.9,
          allowsEditing: false,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.9,
          allowsEditing: false,
        });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const fileName = asset.fileName || `image_${Date.now()}.jpg`;
  const origWidth = asset.width || MAX_DIMENSION;
  const origHeight = asset.height || MAX_DIMENSION;

  const qualitySteps = [0.8, 0.7, 0.55, 0.4];
  const dimScales = [1, 0.8, 0.65];

  for (const scale of dimScales) {
    const targetMax = Math.max(300, Math.round(MAX_DIMENSION * scale));
    const actions: ImageManipulator.Action[] = [];
    if (Math.max(origWidth, origHeight) > targetMax) {
      if (origWidth >= origHeight) {
        actions.push({ resize: { width: targetMax } });
      } else {
        actions.push({ resize: { height: targetMax } });
      }
    }

    for (const quality of qualitySteps) {
      const manipulated = await ImageManipulator.manipulateAsync(asset.uri, actions, {
        compress: quality,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      });

      if (!manipulated.base64) continue;
      const dataUrl = `data:image/jpeg;base64,${manipulated.base64}`;
      if (dataUrl.length <= MAX_BASE64_LENGTH && isSafeImageDataUrl(dataUrl)) {
        return {
          base64: dataUrl,
          name: fileName.replace(/\.[^.]+$/, '') + '.jpg',
          type: 'image/jpeg',
          sizeBytes: estimateDataUrlBytes(dataUrl),
        };
      }
    }
  }

  throw new Error('Selected image is too large even after compression. Please pick a smaller image.');
}

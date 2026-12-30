import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  getSubcategoriesForCategory,
  MANUFACTURING_CATEGORIES,
} from '../../constants/categories';
import { useAuth } from '../../context/AuthContext';
import {
  CompressedImageResult,
  formatFileSize,
  pickAndCompressImage,
} from '../../services/imageBase64';
import { postRequirement } from '../../services/requirementService';
import { AppButton, Card } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function PostRequirementScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [drawing, setDrawing] = useState<CompressedImageResult | null>(null);
  const [loading, setLoading] = useState(false);

  const subcategories = category ? getSubcategoriesForCategory(category) : [];

  const handlePickImage = async (source: 'library' | 'camera') => {
    try {
      const picked = await pickAndCompressImage(source);
      if (picked) setDrawing(picked);
    } catch (err: any) {
      Alert.alert('Image Error', err?.message || 'Unable to select image.');
    }
  };

  const handleSubmit = async () => {
    if (!user) return;
    if (!title.trim() || !category || !description.trim() || !quantity.trim() || !budget.trim() || !deadline.trim()) {
      Alert.alert('Missing Fields', 'Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      await postRequirement({
        userId: user.uid,
        customerEmail: user.email || '',
        title,
        category,
        subcategory,
        description,
        quantity,
        budget,
        deadline,
        drawingImage: drawing?.base64,
        drawingName: drawing?.name,
        drawingType: drawing?.type,
      });
      Alert.alert(
        'Requirement Posted!',
        'Matching verified companies have been notified automatically.',
        [{ text: 'View My Requirements', onPress: () => navigation.navigate('MyRequirements') }]
      );
      setTitle('');
      setCategory('');
      setSubcategory('');
      setDescription('');
      setQuantity('');
      setBudget('');
      setDeadline('');
      setDrawing(null);
    } catch (err: any) {
      Alert.alert('Failed', err?.message || 'Unable to post requirement.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Card style={styles.card}>
            <Text style={styles.heading}>➕ Post Manufacturing Requirement</Text>
            <Text style={styles.sub}>
              Approved companies matching your category will be notified immediately.
            </Text>

            <View style={styles.field}>
              <Text style={styles.label}>Requirement Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 500 CNC Aluminum Brackets"
                placeholderTextColor={Colors.slate400}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Manufacturing Category *</Text>
              <View style={styles.chipWrap}>
                {MANUFACTURING_CATEGORIES.map((cat) => {
                  const active = category === cat.name;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => {
                        setCategory(cat.name);
                        setSubcategory('');
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {cat.icon} {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {subcategories.length > 0 ? (
              <View style={styles.field}>
                <Text style={styles.label}>Subcategory (Optional)</Text>
                <View style={styles.chipWrap}>
                  {subcategories.map((sub) => {
                    const active = subcategory === sub;
                    return (
                      <TouchableOpacity
                        key={sub}
                        onPress={() => setSubcategory(active ? '' : sub)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{sub}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>Description / Specifications *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Material, dimensions, tolerances, finish..."
                placeholderTextColor={Colors.slate400}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <View style={styles.row2}>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>Quantity *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 500 pcs"
                  placeholderTextColor={Colors.slate400}
                  value={quantity}
                  onChangeText={setQuantity}
                />
              </View>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>Budget (₹) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 50000"
                  placeholderTextColor={Colors.slate400}
                  keyboardType="numeric"
                  value={budget}
                  onChangeText={setBudget}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Deadline *</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD (e.g. 2027-01-30)"
                placeholderTextColor={Colors.slate400}
                value={deadline}
                onChangeText={setDeadline}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Drawing / Reference Image (Optional)</Text>
              <View style={styles.row2}>
                <AppButton
                  title="🖼️ Gallery"
                  variant="secondary"
                  onPress={() => handlePickImage('library')}
                  style={{ flex: 1, paddingVertical: 9 }}
                />
                <AppButton
                  title="📷 Camera"
                  variant="secondary"
                  onPress={() => handlePickImage('camera')}
                  style={{ flex: 1, paddingVertical: 9 }}
                />
              </View>
              {drawing ? (
                <View style={styles.previewBox}>
                  <Image source={{ uri: drawing.base64 }} style={styles.previewImg} resizeMode="cover" />
                  <View style={styles.previewFooter}>
                    <Text style={styles.previewMeta} numberOfLines={1}>
                      {drawing.name} ({formatFileSize(drawing.sizeBytes)})
                    </Text>
                    <TouchableOpacity onPress={() => setDrawing(null)}>
                      <Text style={styles.removeText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null}
            </View>

            <AppButton
              title="Submit Requirement"
              onPress={handleSubmit}
              loading={loading}
              style={{ marginTop: 6, paddingVertical: 13 }}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, paddingBottom: 30 },
  card: { gap: 14 },
  heading: { fontSize: 19, fontWeight: '800', color: Colors.navy },
  sub: { fontSize: 13, color: Colors.slate500, marginTop: -8 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: Colors.slate700 },
  input: {
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
    borderRadius: Radii.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.navy,
  },
  textArea: { minHeight: 96 },
  row2: { flexDirection: 'row', gap: 10 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
  },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.slate600 },
  chipTextActive: { color: Colors.primaryHover, fontWeight: '700' },
  previewBox: {
    borderRadius: Radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
    marginTop: 4,
  },
  previewImg: { width: '100%', height: 170 },
  previewFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    gap: 10,
  },
  previewMeta: { flex: 1, fontSize: 12, color: Colors.slate600 },
  removeText: { fontSize: 12.5, fontWeight: '700', color: Colors.danger },
});

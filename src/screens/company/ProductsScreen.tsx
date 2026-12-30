import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MANUFACTURING_CATEGORIES } from '../../constants/categories';
import { useAuth } from '../../context/AuthContext';
import {
  deleteProductById,
  fetchMyProducts,
  saveProduct,
} from '../../services/catalogService';
import {
  CompressedImageResult,
  formatFileSize,
  isSafeImageDataUrl,
  pickAndCompressImage,
} from '../../services/imageBase64';
import { ProductItem } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function ProductsScreen() {
  const { user } = useAuth();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductItem | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(MANUFACTURING_CATEGORIES[0].name);
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('');
  const [desc, setDesc] = useState('');
  const [pickedImg, setPickedImg] = useState<CompressedImageResult | null>(null);
  const [removeImg, setRemoveImg] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setProducts(await fetchMyProducts(user.uid));
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategory(MANUFACTURING_CATEGORIES[0].name);
    setPrice('');
    setQty('');
    setDesc('');
    setPickedImg(null);
    setRemoveImg(false);
    setModalOpen(true);
  };

  const openEdit = (p: ProductItem) => {
    setEditing(p);
    setName(p.productName || '');
    setCategory(p.category || MANUFACTURING_CATEGORIES[0].name);
    setPrice(String(p.price ?? ''));
    setQty(String(p.quantity ?? ''));
    setDesc(p.description || '');
    setPickedImg(null);
    setRemoveImg(false);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!name.trim() || !price.trim() || !qty.trim() || !desc.trim()) {
      Alert.alert('Missing Fields', 'Please fill in all fields.');
      return;
    }

    setSaving(true);
    try {
      await saveProduct({
        id: editing?.id,
        userId: user.uid,
        ownerEmail: user.email || '',
        productName: name,
        category,
        description: desc,
        price: Number(price),
        quantity: Number(qty),
        productImage: pickedImg?.base64,
        productImageName: pickedImg?.name,
        productImageType: pickedImg?.type,
        removeImage: removeImg,
      });
      setModalOpen(false);
      await load();
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingView label="Loading products..." />;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <AppButton title="➕ Add Product" onPress={openAdd} />

        {products.length === 0 ? (
          <EmptyState icon="📦" title="No products added yet" message="Showcase your company's products with photos." />
        ) : (
          products.map((p) => (
            <Card key={p.id} style={styles.card}>
              {isSafeImageDataUrl(p.productImage) ? (
                <Image source={{ uri: p.productImage }} style={styles.img} resizeMode="cover" />
              ) : null}
              <Text style={styles.title}>📦 {p.productName}</Text>
              <Badge label={p.category || 'Other'} tone="primary" />
              <Text style={styles.desc}>{p.description}</Text>
              <Text style={styles.meta}>
                ₹{p.price} · Qty: {p.quantity}
              </Text>
              <View style={styles.actions}>
                <AppButton title="Edit" variant="secondary" onPress={() => openEdit(p)} style={{ flex: 1, paddingVertical: 8 }} />
                <AppButton
                  title="Delete"
                  variant="danger"
                  onPress={() =>
                    Alert.alert('Delete Product', `Delete "${p.productName}"?`, [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: async () => {
                          await deleteProductById(p.id);
                          await load();
                        },
                      },
                    ])
                  }
                  style={{ flex: 1, paddingVertical: 8 }}
                />
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView edges={['bottom']} style={styles.sheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editing ? 'Edit Product' : 'Add Product'}</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
              <TextInput style={styles.input} placeholder="Product Name" placeholderTextColor={Colors.slate400} value={name} onChangeText={setName} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {MANUFACTURING_CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setCategory(c.name)}
                    style={[styles.chip, category === c.name && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, category === c.name && styles.chipTextActive]}>{c.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Price (₹)" placeholderTextColor={Colors.slate400} keyboardType="numeric" value={price} onChangeText={setPrice} />
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Quantity" placeholderTextColor={Colors.slate400} keyboardType="numeric" value={qty} onChangeText={setQty} />
              </View>
              <TextInput
                style={[styles.input, { minHeight: 80 }]}
                placeholder="Description"
                placeholderTextColor={Colors.slate400}
                multiline
                textAlignVertical="top"
                value={desc}
                onChangeText={setDesc}
              />
              <AppButton
                title="🖼️ Pick Product Image"
                variant="secondary"
                onPress={async () => {
                  try {
                    const img = await pickAndCompressImage('library');
                    if (img) {
                      setPickedImg(img);
                      setRemoveImg(false);
                    }
                  } catch (e: any) {
                    Alert.alert('Image Error', e?.message || 'Unable to pick image.');
                  }
                }}
              />
              {pickedImg ? (
                <View style={{ gap: 4 }}>
                  <Image source={{ uri: pickedImg.base64 }} style={styles.img} resizeMode="cover" />
                  <Text style={styles.meta}>Selected: {formatFileSize(pickedImg.sizeBytes)}</Text>
                </View>
              ) : editing?.productImage && !removeImg ? (
                <View style={{ gap: 4 }}>
                  <Image source={{ uri: editing.productImage }} style={styles.img} resizeMode="cover" />
                  <TouchableOpacity onPress={() => setRemoveImg(true)}>
                    <Text style={{ color: Colors.danger, fontWeight: '700', fontSize: 12.5 }}>Remove Image</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <AppButton title={editing ? 'Update Product' : 'Save Product'} onPress={handleSave} loading={saving} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 12, paddingBottom: 28 },
  card: { gap: 8 },
  img: { width: '100%', height: 150, borderRadius: Radii.md, backgroundColor: Colors.slate100 },
  title: { fontSize: 16, fontWeight: '800', color: Colors.navy },
  desc: { fontSize: 13, color: Colors.slate600, lineHeight: 18 },
  meta: { fontSize: 12.5, fontWeight: '700', color: Colors.slate700 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.white, borderTopLeftRadius: Radii.xl, borderTopRightRadius: Radii.xl, maxHeight: '88%' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slate200,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Colors.navy },
  closeText: { fontSize: 18, color: Colors.slate600, fontWeight: '700' },
  modalScroll: { padding: 16, gap: 12 },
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
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
  },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  chipText: { fontSize: 12, color: Colors.slate600, fontWeight: '600' },
  chipTextActive: { color: Colors.primaryHover, fontWeight: '700' },
});

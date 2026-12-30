import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  RefreshControl,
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
  getCategoryIcon,
  getSubcategoriesForCategory,
  MANUFACTURING_CATEGORIES,
  matchCategory,
} from '../../constants/categories';
import { formatShortDate } from '../../constants/tracking';
import { useAuth } from '../../context/AuthContext';
import { isSafeImageDataUrl } from '../../services/imageBase64';
import { fetchAllRequirements } from '../../services/requirementService';
import { RequirementItem } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { ImageLightboxModal } from '../../components/ImageLightboxModal';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function MarketplaceScreen() {
  const navigation = useNavigation<any>();
  const { user, role } = useAuth();
  const isCompany = role === 'company';

  const [requirements, setRequirements] = useState<RequirementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [subcategory, setSubcategory] = useState('all');
  const [lightbox, setLightbox] = useState<{ uri: string; title: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setRequirements(await fetchAllRequirements());
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load marketplace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const subcategories = useMemo(
    () => (category === 'all' ? [] : getSubcategoriesForCategory(category)),
    [category]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requirements.filter((req) => {
      if (category !== 'all' && !matchCategory(req.category, category)) return false;
      if (
        subcategory !== 'all' &&
        String(req.subcategory || '').toLowerCase() !== subcategory.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${req.title || ''} ${req.category || ''} ${req.subcategory || ''} ${req.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requirements, category, subcategory, search]);

  if (loading) return <LoadingView label="Loading marketplace..." />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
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
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>🌐 Marketplace</Text>
          <Text style={styles.subtitle}>
            {filtered.length} manufacturing {filtered.length === 1 ? 'requirement' : 'requirements'}
          </Text>
        </View>

        <View style={styles.searchWrap}>
          <Text style={{ marginRight: 8 }}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search requirements by title, category..."
            placeholderTextColor={Colors.slate400}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Category Filter Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
          <TouchableOpacity
            onPress={() => {
              setCategory('all');
              setSubcategory('all');
            }}
            style={[styles.pill, category === 'all' && styles.pillActive]}
          >
            <Text style={[styles.pillText, category === 'all' && styles.pillTextActive]}>All</Text>
          </TouchableOpacity>
          {MANUFACTURING_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              onPress={() => {
                setCategory(cat.name);
                setSubcategory('all');
              }}
              style={[styles.pill, category === cat.name && styles.pillActive]}
            >
              <Text style={[styles.pillText, category === cat.name && styles.pillTextActive]}>
                {cat.icon} {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {subcategories.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
            <TouchableOpacity
              onPress={() => setSubcategory('all')}
              style={[styles.subPill, subcategory === 'all' && styles.subPillActive]}
            >
              <Text style={[styles.subPillText, subcategory === 'all' && styles.subPillTextActive]}>All Sub</Text>
            </TouchableOpacity>
            {subcategories.map((sub) => (
              <TouchableOpacity
                key={sub}
                onPress={() => setSubcategory(sub)}
                style={[styles.subPill, subcategory === sub && styles.subPillActive]}
              >
                <Text style={[styles.subPillText, subcategory === sub && styles.subPillTextActive]}>
                  {sub}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState icon="🌐" title="No requirements found" message="Try clearing your search or category filter." />
        ) : (
          filtered.map((req) => {
            const isOwner = Boolean(user && req.userId === user.uid);
            const canQuote = isCompany && !isOwner && String(req.status || '').toLowerCase() !== 'accepted';
            return (
              <Card key={req.id} style={styles.card}>
                {isSafeImageDataUrl(req.drawingImage) ? (
                  <TouchableOpacity
                    onPress={() =>
                      setLightbox({
                        uri: req.drawingImage as string,
                        title: req.drawingName || req.title || 'Drawing',
                      })
                    }
                    style={styles.imgWrap}
                  >
                    <Image source={{ uri: req.drawingImage }} style={styles.img} resizeMode="cover" />
                  </TouchableOpacity>
                ) : null}

                <View style={styles.topRow}>
                  <Text style={styles.reqTitle}>{req.title || 'Untitled Requirement'}</Text>
                  <Badge
                    label={req.status || 'Pending'}
                    tone={String(req.status || '').toLowerCase() === 'accepted' ? 'success' : 'warning'}
                  />
                </View>

                <View style={styles.chipRow}>
                  <Badge label={`${getCategoryIcon(req.category)} ${req.category || 'Other'}`} tone="primary" />
                  {req.subcategory ? <Badge label={req.subcategory} tone="neutral" /> : null}
                </View>

                <Text style={styles.desc} numberOfLines={3}>
                  {req.description || 'No description provided.'}
                </Text>

                <Text style={styles.meta}>
                  Qty: {req.quantity ?? 'N/A'} · Budget: ₹{req.budget ?? 'N/A'} · Due: {req.deadline || 'TBD'}
                </Text>
                <Text style={styles.date}>Posted: {formatShortDate(req.createdAt)}</Text>

                {canQuote ? (
                  <AppButton
                    title="📤 Submit Quotation"
                    onPress={() => navigation.navigate('SubmitQuotation', { requirement: req })}
                    style={{ marginTop: 4, paddingVertical: 10 }}
                  />
                ) : !isCompany ? (
                  <Text style={styles.restrictNote}>Only registered companies can submit quotations.</Text>
                ) : isOwner ? (
                  <Text style={styles.restrictNote}>This is your own requirement.</Text>
                ) : null}
              </Card>
            );
          })
        )}
      </ScrollView>

      <ImageLightboxModal
        visible={Boolean(lightbox)}
        imageUri={lightbox?.uri}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 12, paddingBottom: 28 },
  header: { gap: 2 },
  title: { fontSize: 23, fontWeight: '800', color: Colors.navy },
  subtitle: { fontSize: 13, color: Colors.slate500, fontWeight: '600' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14, color: Colors.navy },
  pillRow: { gap: 7, paddingVertical: 2 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
  },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { fontSize: 12.5, fontWeight: '600', color: Colors.slate700 },
  pillTextActive: { color: Colors.white, fontWeight: '700' },
  subPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
    backgroundColor: Colors.slate100,
    borderWidth: 1,
    borderColor: Colors.slate200,
  },
  subPillActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  subPillText: { fontSize: 11.5, color: Colors.slate600, fontWeight: '600' },
  subPillTextActive: { color: Colors.primaryHover, fontWeight: '700' },
  card: { gap: 8 },
  imgWrap: {
    width: '100%',
    height: 150,
    borderRadius: Radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.slate200,
  },
  img: { width: '100%', height: '100%' },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  reqTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: Colors.navy },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  desc: { fontSize: 13.5, color: Colors.slate600, lineHeight: 19 },
  meta: { fontSize: 12.5, fontWeight: '700', color: Colors.slate700 },
  date: { fontSize: 11.5, color: Colors.slate400 },
  restrictNote: { fontSize: 12, color: Colors.slate500, fontStyle: 'italic', marginTop: 2 },
});

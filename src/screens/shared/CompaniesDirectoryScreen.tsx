import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  companyMatchesCategory,
  getCategoryIcon,
  MANUFACTURING_CATEGORIES,
} from '../../constants/categories';
import { getInitials } from '../../constants/tracking';
import { AppStackParamList } from '../../navigation/types';
import {
  fetchCompaniesDirectory,
  searchAndRankCompanies,
} from '../../services/companyService';
import { CompanyDirectoryItem } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { CompanyDetailsModal } from '../../components/CompanyDetailsModal';
import { Colors, Radii, Spacing } from '../../theme/colors';

type Nav = NativeStackNavigationProp<AppStackParamList>;
type Route = RouteProp<AppStackParamList, 'CompaniesDirectory'>;

export function CompaniesDirectoryScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const [companies, setCompanies] = useState<CompanyDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState(route.params?.q || '');
  const [category, setCategory] = useState(route.params?.category || 'all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [previewCompany, setPreviewCompany] = useState<CompanyDirectoryItem | null>(null);

  const load = useCallback(async () => {
    try {
      setCompanies(await fetchCompaniesDirectory());
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load companies.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const verifiedCount = useMemo(() => companies.filter((c) => c.verified).length, [companies]);

  const filtered = useMemo(() => {
    const base = companies.filter((c) => {
      if (verifiedOnly && !c.verified) return false;
      if (category !== 'all') {
        const ok =
          companyMatchesCategory(c.raw, category) ||
          c.companyType.toLowerCase().includes(category.toLowerCase());
        if (!ok) return false;
      }
      return true;
    });
    return searchAndRankCompanies(base, search);
  }, [companies, verifiedOnly, category, search]);

  if (loading) return <LoadingView label="Loading manufacturing companies..." />;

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
        keyboardShouldPersistTaps="handled"
      >
        <Card style={styles.hero}>
          <Text style={styles.heroTitle}>🏢 Find Manufacturing Companies</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{companies.length}</Text>
              <Text style={styles.statLabel}>Companies</Text>
            </View>
            <View style={[styles.statBox, styles.statVerified]}>
              <Text style={[styles.statNum, { color: Colors.successDark }]}>{verifiedCount}</Text>
              <Text style={styles.statLabel}>Verified</Text>
            </View>
          </View>
        </Card>

        <View style={styles.searchWrap}>
          <Text style={{ marginRight: 8 }}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search name, owner, location, specialization..."
            placeholderTextColor={Colors.slate400}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
          <TouchableOpacity
            onPress={() => setVerifiedOnly((v) => !v)}
            style={[styles.toggleBtn, verifiedOnly && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, verifiedOnly && styles.toggleTextActive]}>
              {verifiedOnly ? '✓ Verified Only' : 'Verified Only'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setCategory('all')}
            style={[styles.pill, category === 'all' && styles.pillActive]}
          >
            <Text style={[styles.pillText, category === 'all' && styles.pillTextActive]}>All Categories</Text>
          </TouchableOpacity>
          {MANUFACTURING_CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => setCategory(c.name)}
              style={[styles.pill, category === c.name && styles.pillActive]}
            >
              <Text style={[styles.pillText, category === c.name && styles.pillTextActive]}>
                {c.icon} {c.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.countText}>
          Showing {filtered.length} of {companies.length} companies
        </Text>

        {filtered.length === 0 ? (
          <EmptyState icon="🔍" title="No companies found" message="Try another search or clear your filters." />
        ) : (
          filtered.map((c) => (
            <Card key={c.id} style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(c.companyName)}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.name}>{c.companyName}</Text>
                    <Badge
                      label={c.verified ? '✓ Verified' : 'Unverified'}
                      tone={c.verified ? 'success' : 'warning'}
                    />
                  </View>
                  {c.ownerName ? <Text style={styles.owner}>👤 {c.ownerName}</Text> : null}
                </View>
              </View>

              {c.specializations.length > 0 ? (
                <View style={styles.specsRow}>
                  {c.specializations.slice(0, 3).map((s) => (
                    <Badge key={s} label={`${getCategoryIcon(s)} ${s}`} tone="primary" />
                  ))}
                </View>
              ) : null}

              {c.about ? <Text style={styles.about} numberOfLines={2}>{c.about}</Text> : null}

              <View style={styles.metaBox}>
                <Text style={styles.metaLine} numberOfLines={1}>📍 {c.location || 'Location not added'}</Text>
                {c.phone ? <Text style={styles.metaLine}>📞 {c.phone}</Text> : null}
                {c.email ? <Text style={styles.metaLine} numberOfLines={1}>📧 {c.email}</Text> : null}
              </View>

              <View style={styles.actions}>
                <AppButton
                  title="Quick View"
                  variant="secondary"
                  onPress={() => setPreviewCompany(c)}
                  style={{ flex: 1, paddingVertical: 9 }}
                />
                <AppButton
                  title="View Profile →"
                  onPress={() => navigation.navigate('CompanyProfile', { userId: c.id })}
                  style={{ flex: 1, paddingVertical: 9 }}
                />
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <CompanyDetailsModal
        visible={Boolean(previewCompany)}
        company={previewCompany}
        onClose={() => setPreviewCompany(null)}
        onOpenFullProfile={(userId) => navigation.navigate('CompanyProfile', { userId })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 12, paddingBottom: 28 },
  hero: { gap: 10 },
  heroTitle: { fontSize: 19, fontWeight: '800', color: Colors.navy },
  statsRow: { flexDirection: 'row', gap: 10 },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: Radii.md,
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    alignItems: 'center',
  },
  statVerified: { backgroundColor: Colors.successLight, borderColor: Colors.successBorder },
  statNum: { fontSize: 22, fontWeight: '800', color: Colors.navy },
  statLabel: { fontSize: 12, fontWeight: '600', color: Colors.slate500 },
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
  clearText: { fontSize: 14, fontWeight: '700', color: Colors.slate500, padding: 4 },
  toggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
  },
  toggleActive: { backgroundColor: Colors.successLight, borderColor: Colors.success },
  toggleText: { fontSize: 12.5, fontWeight: '700', color: Colors.slate700 },
  toggleTextActive: { color: Colors.successDark },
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
  countText: { fontSize: 12.5, fontWeight: '600', color: Colors.slate600 },
  card: { gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '800', color: Colors.primary },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  name: { fontSize: 16, fontWeight: '800', color: Colors.navy },
  owner: { fontSize: 12.5, color: Colors.slate500 },
  specsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  about: { fontSize: 13, color: Colors.slate600, lineHeight: 18 },
  metaBox: {
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 3,
  },
  metaLine: { fontSize: 12.5, color: Colors.slate700 },
  actions: { flexDirection: 'row', gap: 8 },
});

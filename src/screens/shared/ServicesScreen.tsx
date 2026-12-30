import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
import { useNavigation } from '@react-navigation/native';
import { MANUFACTURING_CATEGORIES } from '../../constants/categories';
import { useAuth } from '../../context/AuthContext';
import {
  deleteServiceById,
  fetchAllServices,
  saveService,
} from '../../services/catalogService';
import { fetchCompanyById } from '../../services/companyService';
import { CompanyDirectoryItem, ServiceItem } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { ContactProviderModal } from '../../components/ContactProviderModal';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function ServicesScreen() {
  const navigation = useNavigation<any>();
  const { user, role } = useAuth();
  const isCompany = role === 'company';

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  const [search, setSearch] = useState('');

  const [contactTarget, setContactTarget] = useState<{
    service: ServiceItem;
    provider: CompanyDirectoryItem | null;
  } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [serviceName, setServiceName] = useState('');
  const [category, setCategory] = useState(MANUFACTURING_CATEGORIES[0].name);
  const [price, setPrice] = useState('');
  const [desc, setDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setServices(await fetchAllServices());
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load services.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (tab === 'mine' && user && s.userId !== user.uid) return false;
      if (q) {
        const hay = `${s.serviceName || ''} ${s.category || ''} ${s.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [services, tab, search, user]);

  const openContact = async (service: ServiceItem) => {
    const provider = await fetchCompanyById(service.userId).catch(() => null);
    setContactTarget({ service, provider });
  };

  const openAdd = () => {
    setEditing(null);
    setServiceName('');
    setCategory(MANUFACTURING_CATEGORIES[0].name);
    setPrice('');
    setDesc('');
    setFormOpen(true);
  };

  const openEdit = (s: ServiceItem) => {
    setEditing(s);
    setServiceName(s.serviceName || '');
    setCategory(s.category || MANUFACTURING_CATEGORIES[0].name);
    setPrice(String(s.price ?? ''));
    setDesc(s.description || '');
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!serviceName.trim() || !price.trim() || !desc.trim()) {
      Alert.alert('Missing Fields', 'Please fill in all fields.');
      return;
    }
    setSaving(true);
    try {
      await saveService({
        id: editing?.id,
        userId: user.uid,
        ownerEmail: user.email || '',
        serviceName,
        category,
        price: Number(price),
        description: desc,
      });
      setFormOpen(false);
      await load();
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Unable to save service.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingView label="Loading services..." />;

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
        {isCompany ? (
          <>
            <View style={styles.tabRow}>
              <TouchableOpacity
                onPress={() => setTab('all')}
                style={[styles.tabBtn, tab === 'all' && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, tab === 'all' && styles.tabTextActive]}>All Services</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setTab('mine')}
                style={[styles.tabBtn, tab === 'mine' && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, tab === 'mine' && styles.tabTextActive]}>My Services</Text>
              </TouchableOpacity>
            </View>
            <AppButton title="➕ Add Service" onPress={openAdd} />
          </>
        ) : null}

        <View style={styles.searchWrap}>
          <Text style={{ marginRight: 8 }}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search services..."
            placeholderTextColor={Colors.slate400}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {visible.length === 0 ? (
          <EmptyState icon="🛠️" title="No services found" message="Try clearing your search or adding a service." />
        ) : (
          visible.map((s) => {
            const mine = Boolean(user && s.userId === user.uid);
            return (
              <Card key={s.id} style={styles.card}>
                <Text style={styles.title}>🛠️ {s.serviceName}</Text>
                <Badge label={s.category || 'Other'} tone="primary" />
                <Text style={styles.desc}>{s.description}</Text>
                <Text style={styles.price}>₹{s.price}</Text>
                <View style={styles.actions}>
                  <AppButton
                    title="📞 Contact Provider"
                    onPress={() => openContact(s)}
                    style={{ flex: 1, paddingVertical: 8 }}
                  />
                  {mine ? (
                    <>
                      <AppButton title="Edit" variant="secondary" onPress={() => openEdit(s)} style={{ paddingVertical: 8 }} />
                      <AppButton
                        title="Delete"
                        variant="danger"
                        onPress={() =>
                          Alert.alert('Delete Service', `Delete "${s.serviceName}"?`, [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Delete',
                              style: 'destructive',
                              onPress: async () => {
                                await deleteServiceById(s.id);
                                await load();
                              },
                            },
                          ])
                        }
                        style={{ paddingVertical: 8 }}
                      />
                    </>
                  ) : null}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      <ContactProviderModal
        visible={Boolean(contactTarget)}
        title={contactTarget?.service.serviceName || 'Service'}
        subtitle={`${contactTarget?.provider?.companyName || 'Provider'} · ${contactTarget?.service.category || ''}`}
        provider={contactTarget?.provider || null}
        onClose={() => setContactTarget(null)}
        onOpenProfile={(userId) => navigation.navigate('CompanyProfile', { userId })}
      />

      <Modal visible={formOpen} transparent animationType="slide" onRequestClose={() => setFormOpen(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView edges={['bottom']} style={styles.sheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editing ? 'Edit Service' : 'Add Service'}</Text>
              <TouchableOpacity onPress={() => setFormOpen(false)}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.slate600 }}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
              <TextInput style={styles.input} placeholder="Service Name" placeholderTextColor={Colors.slate400} value={serviceName} onChangeText={setServiceName} />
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
              <TextInput style={styles.input} placeholder="Price (₹)" placeholderTextColor={Colors.slate400} keyboardType="numeric" value={price} onChangeText={setPrice} />
              <TextInput style={[styles.input, { minHeight: 80 }]} placeholder="Description" placeholderTextColor={Colors.slate400} multiline textAlignVertical="top" value={desc} onChangeText={setDesc} />
              <AppButton title={editing ? 'Update Service' : 'Save Service'} onPress={handleSave} loading={saving} />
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
  tabRow: { flexDirection: 'row', backgroundColor: Colors.slate200, borderRadius: Radii.md, padding: 3, gap: 3 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: Radii.sm, alignItems: 'center' },
  tabBtnActive: { backgroundColor: Colors.white },
  tabText: { fontSize: 13, fontWeight: '600', color: Colors.slate600 },
  tabTextActive: { color: Colors.primary, fontWeight: '700' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: Colors.navy },
  card: { gap: 7 },
  title: { fontSize: 16, fontWeight: '800', color: Colors.navy },
  desc: { fontSize: 13, color: Colors.slate600, lineHeight: 18 },
  price: { fontSize: 15, fontWeight: '800', color: Colors.successDark },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.white, borderTopLeftRadius: Radii.xl, borderTopRightRadius: Radii.xl, maxHeight: '85%' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slate200,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Colors.navy },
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

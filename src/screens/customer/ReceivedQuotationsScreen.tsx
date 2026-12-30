import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { formatShortDate } from '../../constants/tracking';
import { useAuth } from '../../context/AuthContext';
import {
  acceptQuotation,
  fetchCustomerQuotations,
  normalizeQuotationStatus,
  rejectQuotation,
} from '../../services/quotationService';
import { QuotationItem } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function ReceivedQuotationsScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [quotes, setQuotes] = useState<QuotationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'waiting' | 'accepted' | 'rejected'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setQuotes(await fetchCustomerQuotations(user.uid));
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load quotations.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const acceptedReqIds = useMemo(() => {
    const s = new Set<string>();
    quotes.forEach((q) => {
      if (normalizeQuotationStatus(q.status) === 'accepted' && q.requirementId) {
        s.add(q.requirementId);
      }
    });
    return s;
  }, [quotes]);

  const visible = useMemo(
    () => quotes.filter((q) => filter === 'all' || normalizeQuotationStatus(q.status) === filter),
    [quotes, filter]
  );

  const handleAction = (q: QuotationItem, action: 'accept' | 'reject') => {
    if (!user) return;
    Alert.alert(
      action === 'accept' ? 'Accept Quotation?' : 'Reject Quotation?',
      action === 'accept'
        ? 'Accepting starts manufacturing tracking and locks other quotes for this requirement.'
        : 'Reject this quotation and notify the manufacturer?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action === 'accept' ? 'Accept' : 'Reject',
          style: action === 'reject' ? 'destructive' : 'default',
          onPress: async () => {
            setBusyId(q.id);
            try {
              if (action === 'accept') {
                await acceptQuotation(q.id, user.uid);
                Alert.alert('Accepted!', 'Order confirmed and tracking initialized.');
              } else {
                await rejectQuotation(q.id, user.uid);
                Alert.alert('Rejected', 'Quotation rejected.');
              }
              await load();
            } catch (err: any) {
              Alert.alert('Failed', err?.message || 'Operation failed.');
            } finally {
              setBusyId(null);
            }
          },
        },
      ]
    );
  };

  if (loading) return <LoadingView label="Loading received quotations..." />;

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
        <View style={styles.tabRow}>
          {(['all', 'waiting', 'accepted', 'rejected'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setFilter(tab)}
              style={[styles.tabBtn, filter === tab && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, filter === tab && styles.tabTextActive]}>
                {tab === 'all' ? 'All' : tab === 'waiting' ? 'Pending' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {visible.length === 0 ? (
          <EmptyState icon="📨" title="No quotations found" message="No quotations match the selected filter." />
        ) : (
          visible.map((q) => {
            const st = normalizeQuotationStatus(q.status);
            const locked = Boolean(q.requirementId && acceptedReqIds.has(q.requirementId)) && st !== 'accepted';
            return (
              <Card key={q.id} style={styles.card}>
                <View style={styles.top}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.company}>{q.manufacturerName || q.companyName || 'Company'}</Text>
                    <Text style={styles.req}>📋 {q.requirementTitle || 'Requirement'}</Text>
                  </View>
                  <Badge
                    label={st === 'accepted' ? 'Accepted' : st === 'rejected' ? 'Rejected' : 'Pending'}
                    tone={st === 'accepted' ? 'success' : st === 'rejected' ? 'danger' : 'warning'}
                  />
                </View>

                <View style={styles.metaGrid}>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>AMOUNT</Text>
                    <Text style={styles.amount}>₹{Number(q.price || 0).toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>DELIVERY</Text>
                    <Text style={styles.metaVal}>🚚 {q.delivery || q.deliveryTime || 'TBD'}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>SUBMITTED</Text>
                    <Text style={styles.metaVal}>{formatShortDate(q.createdAt)}</Text>
                  </View>
                </View>

                {q.description ? <Text style={styles.desc}>{q.description}</Text> : null}

                {locked ? (
                  <Text style={styles.lockNote}>
                    🔒 Another quotation has already been accepted for this requirement.
                  </Text>
                ) : null}

                <View style={styles.actions}>
                  {st === 'waiting' ? (
                    <>
                      <AppButton
                        title="✓ Accept"
                        variant="success"
                        disabled={locked || busyId === q.id}
                        loading={busyId === q.id}
                        onPress={() => handleAction(q, 'accept')}
                        style={{ flex: 1, paddingVertical: 9 }}
                      />
                      <AppButton
                        title="✕ Reject"
                        variant="danger"
                        disabled={busyId === q.id}
                        onPress={() => handleAction(q, 'reject')}
                        style={{ flex: 1, paddingVertical: 9 }}
                      />
                    </>
                  ) : st === 'accepted' ? (
                    <AppButton
                      title="🏭 Track Order"
                      onPress={() => navigation.navigate('Tracking')}
                      style={{ flex: 1, paddingVertical: 9 }}
                    />
                  ) : null}

                  {q.manufacturerId ? (
                    <AppButton
                      title="🏢 Profile"
                      variant="secondary"
                      onPress={() => navigation.navigate('CompanyProfile', { userId: q.manufacturerId! })}
                      style={{ paddingVertical: 9 }}
                    />
                  ) : null}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 12, paddingBottom: 28 },
  tabRow: { flexDirection: 'row', backgroundColor: Colors.slate200, borderRadius: Radii.md, padding: 3, gap: 3 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: Radii.sm, alignItems: 'center' },
  tabBtnActive: { backgroundColor: Colors.white },
  tabText: { fontSize: 12.5, fontWeight: '600', color: Colors.slate600 },
  tabTextActive: { color: Colors.primary, fontWeight: '700' },
  card: { gap: 10 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  company: { fontSize: 15.5, fontWeight: '800', color: Colors.navy },
  req: { fontSize: 13, fontWeight: '600', color: Colors.primary, marginTop: 2 },
  metaGrid: {
    flexDirection: 'row',
    backgroundColor: Colors.slate50,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.slate200,
    padding: 10,
    gap: 8,
  },
  metaItem: { flex: 1 },
  metaLabel: { fontSize: 10, fontWeight: '700', color: Colors.slate500 },
  amount: { fontSize: 15, fontWeight: '800', color: Colors.successDark },
  metaVal: { fontSize: 12.5, fontWeight: '700', color: Colors.navy },
  desc: { fontSize: 13, color: Colors.slate600, lineHeight: 18 },
  lockNote: {
    fontSize: 12,
    color: Colors.warningDark,
    backgroundColor: Colors.warningLight,
    padding: 8,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
  },
  actions: { flexDirection: 'row', gap: 8 },
});

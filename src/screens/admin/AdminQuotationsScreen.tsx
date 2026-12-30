import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatShortDate } from '../../constants/tracking';
import { fetchAllQuotationsAdmin } from '../../services/adminService';
import { normalizeQuotationStatus } from '../../services/quotationService';
import { QuotationItem } from '../../types/models';
import { Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { Colors, Spacing } from '../../theme/colors';

export function AdminQuotationsScreen() {
  const [items, setItems] = useState<QuotationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await fetchAllQuotationsAdmin());
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load quotations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingView label="Loading all quotations..." />;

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
        {items.length === 0 ? (
          <EmptyState icon="📨" title="No quotations found" />
        ) : (
          items.map((q) => {
            const st = normalizeQuotationStatus(q.status);
            return (
              <Card key={q.id} style={styles.card}>
                <View style={styles.top}>
                  <Text style={styles.title}>{q.requirementTitle || 'Requirement'}</Text>
                  <Badge
                    label={st.toUpperCase()}
                    tone={st === 'accepted' ? 'success' : st === 'rejected' ? 'danger' : 'warning'}
                  />
                </View>
                <Text style={styles.meta}>Company: {q.manufacturerName || q.companyName || 'Unknown'}</Text>
                <Text style={styles.meta}>
                  ₹{Number(q.price || 0).toLocaleString('en-IN')} · Delivery: {q.delivery || 'TBD'} · {formatShortDate(q.createdAt)}
                </Text>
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
  scroll: { padding: Spacing.lg, gap: 10, paddingBottom: 28 },
  card: { gap: 4 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 15, fontWeight: '800', color: Colors.navy },
  meta: { fontSize: 12.5, color: Colors.slate600 },
});

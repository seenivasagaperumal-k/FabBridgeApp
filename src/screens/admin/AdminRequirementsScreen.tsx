import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatShortDate } from '../../constants/tracking';
import { fetchAllRequirements } from '../../services/requirementService';
import { RequirementItem } from '../../types/models';
import { Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { Colors, Spacing } from '../../theme/colors';

export function AdminRequirementsScreen() {
  const [items, setItems] = useState<RequirementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await fetchAllRequirements());
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load requirements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingView label="Loading all requirements..." />;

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
          <EmptyState icon="📋" title="No requirements found" />
        ) : (
          items.map((r) => (
            <Card key={r.id} style={styles.card}>
              <View style={styles.top}>
                <Text style={styles.title}>{r.title}</Text>
                <Badge
                  label={r.status || 'Pending'}
                  tone={String(r.status || '').toLowerCase() === 'accepted' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.meta}>
                {r.category} · Qty: {r.quantity} · Budget: ₹{r.budget}
              </Text>
              <Text style={styles.meta}>Posted by: {r.customerEmail || r.userId} · {formatShortDate(r.createdAt)}</Text>
            </Card>
          ))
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

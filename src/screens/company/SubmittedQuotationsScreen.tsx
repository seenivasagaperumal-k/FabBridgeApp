import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { formatShortDate } from '../../constants/tracking';
import { useAuth } from '../../context/AuthContext';
import {
  fetchManufacturerQuotations,
  normalizeQuotationStatus,
} from '../../services/quotationService';
import { QuotationItem } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { Colors, Spacing } from '../../theme/colors';

export function SubmittedQuotationsScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [quotes, setQuotes] = useState<QuotationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setQuotes(await fetchManufacturerQuotations(user.uid));
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load submitted quotations.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingView label="Loading submitted quotations..." />;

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
        {quotes.length === 0 ? (
          <EmptyState
            icon="📤"
            title="No quotations submitted yet"
            message="Explore the Marketplace to submit quotations for open requirements."
            actionLabel="Open Marketplace"
            onAction={() => navigation.navigate('Marketplace')}
          />
        ) : (
          quotes.map((q) => {
            const st = normalizeQuotationStatus(q.status);
            return (
              <Card key={q.id} style={styles.card}>
                <View style={styles.top}>
                  <Text style={styles.title}>{q.requirementTitle || 'Requirement'}</Text>
                  <Badge
                    label={st === 'accepted' ? 'Accepted' : st === 'rejected' ? 'Rejected' : 'Waiting'}
                    tone={st === 'accepted' ? 'success' : st === 'rejected' ? 'danger' : 'warning'}
                  />
                </View>
                <Text style={styles.meta}>
                  ₹{Number(q.price || 0).toLocaleString('en-IN')} · Delivery: {q.delivery || 'TBD'} · {formatShortDate(q.createdAt)}
                </Text>
                {q.description ? <Text style={styles.desc}>{q.description}</Text> : null}
                {st === 'accepted' ? (
                  <AppButton
                    title={`🏭 Update Stage (${q.manufacturingStage || 'Order Confirmed'})`}
                    onPress={() => navigation.navigate('Tracking')}
                    style={{ marginTop: 4, paddingVertical: 9 }}
                  />
                ) : null}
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
  card: { gap: 7 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 15.5, fontWeight: '800', color: Colors.navy },
  meta: { fontSize: 12.5, fontWeight: '700', color: Colors.slate700 },
  desc: { fontSize: 13, color: Colors.slate600, lineHeight: 18 },
});

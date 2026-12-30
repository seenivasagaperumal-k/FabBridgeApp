import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { formatDateTime } from '../../constants/tracking';
import { useAuth } from '../../context/AuthContext';
import {
  fetchUserNotifications,
  getNotificationIcon,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../services/notificationService';
import { AppNotification } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { Colors, Spacing } from '../../theme/colors';

export function NotificationsScreen() {
  const navigation = useNavigation<any>();
  const { user, unreadCount } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetchUserNotifications(user.uid);
      setItems(res.notifications);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleOpen = async (n: AppNotification) => {
    if (!n.read) {
      await markNotificationAsRead(n.id);
      await load();
    }
    if (n.type === 'matching_requirement') navigation.navigate('Marketplace');
    else if (n.type === 'new_quotation') navigation.navigate('ReceivedQuotations');
    else if (n.type === 'quotation_accepted' || n.type === 'manufacturing_update' || n.type === 'manufacturing_progress') {
      navigation.navigate('Tracking');
    } else if (n.type === 'quotation_rejected') {
      navigation.navigate('SubmittedQuotations');
    }
  };

  if (loading) return <LoadingView label="Loading notifications..." />;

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
        {unreadCount > 0 && user ? (
          <AppButton
            title={`✓ Mark All Read (${unreadCount})`}
            variant="secondary"
            onPress={async () => {
              await markAllNotificationsAsRead(user.uid);
              await load();
            }}
          />
        ) : null}

        {items.length === 0 ? (
          <EmptyState icon="🔔" title="All caught up!" message="No notifications yet." />
        ) : (
          items.map((n) => (
            <Card key={n.id} style={[styles.card, !n.read && styles.unread]}>
              <View style={styles.row}>
                <Text style={styles.icon}>{getNotificationIcon(n.type)}</Text>
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.top}>
                    <Text style={styles.title}>{n.title || 'Notification'}</Text>
                    {!n.read ? <Badge label="New" tone="primary" /> : <Badge label="Read" tone="neutral" />}
                  </View>
                  <Text style={styles.msg}>{n.message}</Text>
                  <Text style={styles.time}>{formatDateTime(n.createdAt)}</Text>
                  <View style={styles.actions}>
                    <AppButton
                      title="Open"
                      onPress={() => handleOpen(n)}
                      style={{ paddingVertical: 7, paddingHorizontal: 14 }}
                    />
                    {!n.read ? (
                      <AppButton
                        title="Mark Read"
                        variant="secondary"
                        onPress={async () => {
                          await markNotificationAsRead(n.id);
                          await load();
                        }}
                        style={{ paddingVertical: 7, paddingHorizontal: 12 }}
                      />
                    ) : null}
                  </View>
                </View>
              </View>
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
  card: { gap: 6 },
  unread: { borderLeftWidth: 4, borderLeftColor: Colors.primary, backgroundColor: Colors.primaryLight },
  row: { flexDirection: 'row', gap: 10 },
  icon: { fontSize: 22 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  title: { flex: 1, fontSize: 14.5, fontWeight: '800', color: Colors.navy },
  msg: { fontSize: 13, color: Colors.slate700, lineHeight: 18 },
  time: { fontSize: 11.5, color: Colors.slate400 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 6 },
});

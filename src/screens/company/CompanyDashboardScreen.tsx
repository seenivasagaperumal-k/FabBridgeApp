import React, { useCallback, useEffect, useState } from 'react';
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
import { useAuth } from '../../context/AuthContext';
import { getDisplayName } from '../../services/authService';
import { fetchMyProducts } from '../../services/catalogService';
import { fetchUserNotifications, getNotificationIcon } from '../../services/notificationService';
import { fetchManufacturerQuotations, normalizeQuotationStatus } from '../../services/quotationService';
import { fetchAllRequirements } from '../../services/requirementService';
import { AppNotification, QuotationItem } from '../../types/models';
import { Badge, Card, SectionHeader } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function CompanyDashboardScreen() {
  const navigation = useNavigation<any>();
  const { user, profile, unreadCount } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [quotes, setQuotes] = useState<QuotationItem[]>([]);
  const [reqCount, setReqCount] = useState(0);
  const [productCount, setProductCount] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [qList, rList, pList, nRes] = await Promise.all([
        fetchManufacturerQuotations(user.uid),
        fetchAllRequirements(),
        fetchMyProducts(user.uid),
        fetchUserNotifications(user.uid, 5),
      ]);
      setQuotes(qList);
      setReqCount(rList.length);
      setProductCount(pList.length);
      setNotifications(nRes.notifications);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load dashboard.');
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const acceptedCount = quotes.filter((q) => normalizeQuotationStatus(q.status) === 'accepted').length;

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
      >
        <Card style={styles.banner}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.title}>
              {profile?.companyName || getDisplayName(profile)}
            </Text>
            <Badge label={profile?.verified ? '✓ Verified' : 'Active'} tone="success" />
          </View>
          <Text style={styles.sub}>
            Manage quotations, showcase products & services, and update 8-stage manufacturing progress.
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
            <TouchableOpacity
              style={[styles.quickBtn, styles.quickPrimary]}
              onPress={() => navigation.navigate('Marketplace')}
            >
              <Text style={styles.quickPrimaryText}>🌐 Marketplace</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={() => navigation.navigate('SubmittedQuotations')}>
              <Text style={styles.quickText}>📤 My Quotes</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={() => navigation.navigate('Tracking')}>
              <Text style={styles.quickText}>🏭 Tracking</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={() => navigation.navigate('Products')}>
              <Text style={styles.quickText}>📦 Products</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={() => navigation.navigate('Services')}>
              <Text style={styles.quickText}>🛠️ Services</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={() => navigation.navigate('CompaniesDirectory')}>
              <Text style={styles.quickText}>🏢 Companies</Text>
            </TouchableOpacity>
          </ScrollView>
        </Card>

        <View style={styles.kpiGrid}>
          <Card style={styles.kpi}>
            <Text style={styles.kpiIcon}>🌐</Text>
            <Text style={styles.kpiNum}>{reqCount}</Text>
            <Text style={styles.kpiLabel}>Open RFQs</Text>
          </Card>
          <Card style={styles.kpi}>
            <Text style={styles.kpiIcon}>📤</Text>
            <Text style={styles.kpiNum}>{quotes.length}</Text>
            <Text style={styles.kpiLabel}>Submitted Quotes</Text>
          </Card>
          <Card style={styles.kpi}>
            <Text style={styles.kpiIcon}>✅</Text>
            <Text style={styles.kpiNum}>{acceptedCount}</Text>
            <Text style={styles.kpiLabel}>Active Orders</Text>
          </Card>
          <Card style={styles.kpi}>
            <Text style={styles.kpiIcon}>📦</Text>
            <Text style={styles.kpiNum}>{productCount}</Text>
            <Text style={styles.kpiLabel}>My Products</Text>
          </Card>
        </View>

        <Card style={styles.section}>
          <SectionHeader
            title={`🔔 Latest Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}`}
            actionLabel="View All →"
            onAction={() => navigation.navigate('Notifications')}
          />
          {notifications.length === 0 ? (
            <Text style={styles.empty}>No notifications yet.</Text>
          ) : (
            <View style={{ gap: 8 }}>
              {notifications.map((n) => (
                <TouchableOpacity
                  key={n.id}
                  onPress={() => navigation.navigate('Notifications')}
                  style={[styles.notifRow, !n.read && styles.notifUnread]}
                >
                  <Text style={{ fontSize: 18 }}>{getNotificationIcon(n.type)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.notifTitle}>{n.title}</Text>
                    <Text style={styles.notifMsg} numberOfLines={2}>
                      {n.message}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 14, paddingBottom: 28 },
  banner: { gap: 8 },
  title: { fontSize: 20, fontWeight: '800', color: Colors.navy, flex: 1, marginRight: 8 },
  sub: { fontSize: 13.5, color: Colors.slate500, lineHeight: 19 },
  quickRow: { gap: 8, paddingTop: 6 },
  quickBtn: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  quickPrimary: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  quickText: { fontSize: 13, fontWeight: '700', color: Colors.navy },
  quickPrimaryText: { fontSize: 13, fontWeight: '700', color: Colors.white },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpi: { width: '48.4%', padding: 14, gap: 2 },
  kpiIcon: { fontSize: 20 },
  kpiNum: { fontSize: 24, fontWeight: '800', color: Colors.navy },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: Colors.slate500 },
  section: { gap: 10 },
  notifRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.white,
  },
  notifUnread: { borderLeftWidth: 3, borderLeftColor: Colors.primary, backgroundColor: Colors.primaryLight },
  notifTitle: { fontSize: 13.5, fontWeight: '700', color: Colors.navy },
  notifMsg: { fontSize: 12.5, color: Colors.slate600, marginTop: 2 },
  empty: { fontSize: 13, color: Colors.slate500, textAlign: 'center', paddingVertical: 10 },
});

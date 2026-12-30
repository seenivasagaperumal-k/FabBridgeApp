import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { fetchAdminOverview } from '../../services/adminService';
import { AppButton, Card } from '../../components/CommonUI';
import { Colors, Spacing } from '../../theme/colors';

export function AdminDashboardScreen() {
  const navigation = useNavigation<any>();
  const { signOutApp } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    usersCount: 0,
    pendingCount: 0,
    companiesCount: 0,
    requirementsCount: 0,
    quotationsCount: 0,
  });

  const load = useCallback(async () => {
    try {
      setStats(await fetchAdminOverview());
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load admin stats.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
          <Text style={styles.title}>🛡️ FabBridge Admin Panel</Text>
          <Text style={styles.sub}>Manage user approvals, companies, requirements, and quotations.</Text>
        </Card>

        <View style={styles.grid}>
          <Card style={styles.kpi}>
            <Text style={styles.num}>{stats.usersCount}</Text>
            <Text style={styles.label}>Total Users</Text>
          </Card>
          <Card style={[styles.kpi, { backgroundColor: Colors.warningLight, borderColor: Colors.warningBorder }]}>
            <Text style={[styles.num, { color: Colors.warningDark }]}>{stats.pendingCount}</Text>
            <Text style={styles.label}>Pending Approvals</Text>
          </Card>
          <Card style={styles.kpi}>
            <Text style={styles.num}>{stats.companiesCount}</Text>
            <Text style={styles.label}>Companies</Text>
          </Card>
          <Card style={styles.kpi}>
            <Text style={styles.num}>{stats.requirementsCount}</Text>
            <Text style={styles.label}>Requirements</Text>
          </Card>
          <Card style={[styles.kpi, { width: '100%' }]}>
            <Text style={styles.num}>{stats.quotationsCount}</Text>
            <Text style={styles.label}>Total Quotations</Text>
          </Card>
        </View>

        <View style={{ gap: 10 }}>
          <AppButton title="👥 Manage Users & Company Approvals" onPress={() => navigation.navigate('AdminUsers')} />
          <AppButton title="📋 View All Requirements" variant="secondary" onPress={() => navigation.navigate('AdminRequirements')} />
          <AppButton title="📨 View All Quotations" variant="secondary" onPress={() => navigation.navigate('AdminQuotations')} />
          <AppButton title="🏢 Browse Companies Directory" variant="secondary" onPress={() => navigation.navigate('CompaniesDirectory')} />
          <AppButton
            title="🚪 Logout"
            variant="danger"
            onPress={() =>
              Alert.alert('Logout', 'Sign out from Admin panel?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Logout', style: 'destructive', onPress: signOutApp },
              ])
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 14, paddingBottom: 28 },
  banner: { gap: 4 },
  title: { fontSize: 21, fontWeight: '800', color: Colors.navy },
  sub: { fontSize: 13.5, color: Colors.slate500 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpi: { width: '48.4%', alignItems: 'center', padding: 16, gap: 2 },
  num: { fontSize: 26, fontWeight: '800', color: Colors.navy },
  label: { fontSize: 12, fontWeight: '600', color: Colors.slate500 },
});

import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchAllUsersAdmin, updateUserVerificationAdmin } from '../../services/adminService';
import { UserProfile } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function AdminUsersScreen() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await fetchAllUsersAdmin());
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = (uid: string, label: string, action: 'approve' | 'reject' | 'suspend') => {
    Alert.alert(`${action.toUpperCase()} User`, `${action.toUpperCase()} "${label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        style: action === 'approve' ? 'default' : 'destructive',
        onPress: async () => {
          try {
            await updateUserVerificationAdmin(uid, action);
            await load();
          } catch (err: any) {
            Alert.alert('Failed', err?.message || 'Action failed.');
          }
        },
      },
    ]);
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${u.companyName || ''} ${u.ownerName || ''} ${u.email || ''} ${u.role || ''} ${u.status || ''}`
      .toLowerCase()
      .includes(q);
  });

  if (loading) return <LoadingView label="Loading users..." />;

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
        <TextInput
          style={styles.search}
          placeholder="Search users or companies..."
          placeholderTextColor={Colors.slate400}
          value={search}
          onChangeText={setSearch}
        />

        {filtered.length === 0 ? (
          <EmptyState icon="👥" title="No users found" />
        ) : (
          filtered.map((u) => {
            const st = String(u.status || 'pending').toLowerCase();
            const tone =
              st === 'approved' || st === 'active'
                ? 'success'
                : st === 'rejected' || st === 'suspended'
                  ? 'danger'
                  : 'warning';
            return (
              <Card key={u.uid} style={styles.card}>
                <View style={styles.top}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{u.companyName || u.ownerName || 'User'}</Text>
                    <Text style={styles.meta}>{u.ownerName} · {u.email}</Text>
                    <Text style={styles.meta}>Role: {u.role || u.userType || 'Customer'}</Text>
                  </View>
                  <Badge label={st.toUpperCase()} tone={tone} />
                </View>

                <View style={styles.actions}>
                  <AppButton
                    title="✓ Approve"
                    variant="success"
                    onPress={() => act(u.uid, u.companyName || u.email || 'user', 'approve')}
                    style={{ flex: 1, paddingVertical: 8 }}
                  />
                  <AppButton
                    title="Reject"
                    variant="danger"
                    onPress={() => act(u.uid, u.companyName || u.email || 'user', 'reject')}
                    style={{ flex: 1, paddingVertical: 8 }}
                  />
                  <AppButton
                    title="Suspend"
                    variant="secondary"
                    onPress={() => act(u.uid, u.companyName || u.email || 'user', 'suspend')}
                    style={{ paddingVertical: 8 }}
                  />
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
  search: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.navy,
  },
  card: { gap: 10 },
  top: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  name: { fontSize: 15.5, fontWeight: '800', color: Colors.navy },
  meta: { fontSize: 12.5, color: Colors.slate500, marginTop: 1 },
  actions: { flexDirection: 'row', gap: 8 },
});

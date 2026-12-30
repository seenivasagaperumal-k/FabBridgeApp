import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { AppButton, Card } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function SettingsScreen() {
  const navigation = useNavigation<any>();
  const { profile, role, signOutApp } = useAuth();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: signOutApp },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.card}>
          <Text style={styles.heading}>Account</Text>
          <Text style={styles.meta}>Email: {profile?.email}</Text>
          <Text style={styles.meta}>Role: {role?.toUpperCase()}</Text>
          <Text style={styles.meta}>Status: {profile?.status || 'active'}</Text>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.heading}>Quick Links</Text>
          <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('Profile')}>
            <Text style={styles.rowText}>👤 Edit Profile</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('CompaniesDirectory')}>
            <Text style={styles.rowText}>🏢 Find Companies</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('Services')}>
            <Text style={styles.rowText}>🛠️ Manufacturing Services</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
          {role !== 'admin' ? (
            <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('Tracking')}>
              <Text style={styles.rowText}>🏭 Manufacturing Tracking</Text>
              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>
          ) : null}
        </Card>

        <Card style={styles.card}>
          <Text style={styles.heading}>About FabBridge Mobile</Text>
          <Text style={styles.meta}>Version 1.0.0 · Connected to FabBridge Firebase</Text>
        </Card>

        <AppButton title="🚪 Logout" variant="danger" onPress={handleLogout} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 14 },
  card: { gap: 8 },
  heading: { fontSize: 16, fontWeight: '800', color: Colors.navy },
  meta: { fontSize: 13.5, color: Colors.slate600 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
  },
  rowText: { fontSize: 14, fontWeight: '600', color: Colors.navy },
  arrow: { fontSize: 18, color: Colors.slate400, fontWeight: '700' },
});

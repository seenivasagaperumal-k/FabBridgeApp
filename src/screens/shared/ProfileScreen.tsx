import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  extractSpecializations,
  MANUFACTURING_CATEGORIES,
} from '../../constants/categories';
import { useAuth } from '../../context/AuthContext';
import { updateOwnProfile } from '../../services/authService';
import { AppButton, Badge, Card } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function ProfileScreen() {
  const { user, profile, role, refreshProfile } = useAuth();
  const isCompany = role === 'company';

  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [about, setAbout] = useState('');
  const [specs, setSpecs] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setOwnerName(profile.ownerName || profile.name || profile.fullName || '');
    setPhone(profile.phone || profile.phoneNumber || '');
    setAddress(profile.address || profile.location || '');
    setAbout(profile.about || '');
    setSpecs(extractSpecializations(profile));
  }, [profile]);

  const toggleSpec = (name: string) => {
    setSpecs((prev) => (prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]));
  };

  const handleSave = async () => {
    if (!user) return;
    if (!ownerName.trim() || !phone.trim() || !address.trim() || !about.trim()) {
      Alert.alert('Missing Fields', 'Please fill in all fields.');
      return;
    }

    setSaving(true);
    try {
      await updateOwnProfile(
        user.uid,
        { ownerName, phone, address, about, specializations: specs },
        isCompany
      );
      await refreshProfile();
      Alert.alert('Saved!', 'Profile updated successfully.');
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Card style={styles.headerCard}>
            <Text style={styles.name}>{profile?.companyName || ownerName || 'User'}</Text>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              <Badge label={isCompany ? 'Company / Manufacturer' : role === 'admin' ? 'Admin' : 'Customer'} tone="primary" />
              {profile?.verified ? <Badge label="✓ Verified" tone="success" /> : null}
            </View>
            <Text style={styles.email}>{profile?.email || user?.email}</Text>
          </Card>

          <Card style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Owner / Full Name</Text>
              <TextInput style={styles.input} value={ownerName} onChangeText={setOwnerName} placeholderTextColor={Colors.slate400} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholderTextColor={Colors.slate400} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Address / City</Text>
              <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholderTextColor={Colors.slate400} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>About</Text>
              <TextInput
                style={[styles.input, { minHeight: 85 }]}
                value={about}
                onChangeText={setAbout}
                multiline
                textAlignVertical="top"
                placeholderTextColor={Colors.slate400}
              />
            </View>

            {isCompany ? (
              <View style={styles.field}>
                <Text style={styles.label}>Specializations</Text>
                <View style={styles.chipWrap}>
                  {MANUFACTURING_CATEGORIES.map((c) => {
                    const checked = specs.includes(c.name);
                    return (
                      <TouchableOpacity
                        key={c.id}
                        onPress={() => toggleSpec(c.name)}
                        style={[styles.chip, checked && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, checked && styles.chipTextActive]}>
                          {checked ? '✓ ' : ''}
                          {c.icon} {c.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <AppButton title="Update Profile" onPress={handleSave} loading={saving} style={{ marginTop: 6 }} />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 14, paddingBottom: 28 },
  headerCard: { gap: 6 },
  name: { fontSize: 20, fontWeight: '800', color: Colors.navy },
  email: { fontSize: 13.5, color: Colors.slate500 },
  form: { gap: 12 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: Colors.slate700 },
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
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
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

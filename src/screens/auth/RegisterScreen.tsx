import React, { useState } from 'react';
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
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MANUFACTURING_CATEGORIES } from '../../constants/categories';
import { AuthStackParamList } from '../../navigation/types';
import { registerUser } from '../../services/authService';
import { AppButton, Card } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const [companyName, setCompanyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [userType, setUserType] = useState<'customer' | 'manufacturer'>('customer');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const toggleSpec = (name: string) => {
    setSpecializations((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleRegister = async () => {
    if (
      !companyName.trim() ||
      !ownerName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password ||
      !confirmPassword
    ) {
      Alert.alert('Missing Fields', 'Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password should be at least 6 characters.');
      return;
    }
    if (userType === 'manufacturer' && specializations.length === 0) {
      Alert.alert('Specializations Required', 'Please select at least one manufacturing specialization.');
      return;
    }

    setLoading(true);
    try {
      await registerUser({
        companyName,
        ownerName,
        email,
        phone,
        userType,
        password,
        specializations,
      });
      Alert.alert(
        'Registration Successful!',
        'Your account is waiting for Admin verification. You can sign in once approved.',
        [{ text: 'Go to Login', onPress: () => navigation.navigate('Login') }]
      );
    } catch (error: any) {
      let msg = error?.message || 'Registration failed.';
      if (error?.code === 'auth/email-already-in-use') {
        msg = 'This email is already registered.';
      } else if (error?.code === 'auth/weak-password') {
        msg = 'Password should be at least 6 characters.';
      } else if (error?.code === 'auth/invalid-email') {
        msg = 'Please enter a valid email address.';
      }
      Alert.alert('Registration Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Join FabBridge as a Customer or Manufacturer.</Text>
          </View>

          <Card style={styles.formCard}>
            <View style={styles.field}>
              <Text style={styles.label}>Account Type</Text>
              <View style={styles.typeRow}>
                <TouchableOpacity
                  style={[styles.typeBtn, userType === 'customer' && styles.typeBtnActive]}
                  onPress={() => setUserType('customer')}
                >
                  <Text style={[styles.typeText, userType === 'customer' && styles.typeTextActive]}>
                    👤 Customer
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeBtn, userType === 'manufacturer' && styles.typeBtnActive]}
                  onPress={() => setUserType('manufacturer')}
                >
                  <Text style={[styles.typeText, userType === 'manufacturer' && styles.typeTextActive]}>
                    🏭 Manufacturer
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Company / Business Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Precision Works Pvt Ltd"
                placeholderTextColor={Colors.slate400}
                value={companyName}
                onChangeText={setCompanyName}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Owner / Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Full name"
                placeholderTextColor={Colors.slate400}
                value={ownerName}
                onChangeText={setOwnerName}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email Address</Text>
              <TextInput
                style={styles.input}
                placeholder="you@company.com"
                placeholderTextColor={Colors.slate400}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={styles.input}
                placeholder="+91 98765 43210"
                placeholderTextColor={Colors.slate400}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />
            </View>

            {userType === 'manufacturer' ? (
              <View style={styles.field}>
                <Text style={styles.label}>Manufacturing Specializations *</Text>
                <Text style={styles.hint}>Select all categories your company supports.</Text>
                <View style={styles.specWrap}>
                  {MANUFACTURING_CATEGORIES.map((cat) => {
                    const checked = specializations.includes(cat.name);
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        style={[styles.specChip, checked && styles.specChipActive]}
                        onPress={() => toggleSpec(cat.name)}
                      >
                        <Text style={[styles.specText, checked && styles.specTextActive]}>
                          {checked ? '✓ ' : ''}
                          {cat.icon} {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Minimum 6 characters"
                placeholderTextColor={Colors.slate400}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Re-enter password"
                placeholderTextColor={Colors.slate400}
                secureTextEntry
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
            </View>

            <AppButton
              title="Create Account"
              onPress={handleRegister}
              loading={loading}
              style={{ marginTop: 6, paddingVertical: 13 }}
            />
          </Card>

          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.switchLink}>
            <Text style={styles.switchText}>
              Already registered? <Text style={styles.switchBold}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 16, paddingBottom: 32 },
  header: { alignItems: 'center', gap: 4 },
  title: { fontSize: 25, fontWeight: '800', color: Colors.navy },
  subtitle: { fontSize: 13.5, color: Colors.slate500, textAlign: 'center' },
  formCard: { gap: 13, padding: 18 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: Colors.slate700 },
  hint: { fontSize: 11.5, color: Colors.slate500 },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
    alignItems: 'center',
  },
  typeBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  typeText: { fontSize: 13.5, fontWeight: '700', color: Colors.slate600 },
  typeTextActive: { color: Colors.primary },
  input: {
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.navy,
  },
  specWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 2 },
  specChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
  },
  specChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  specText: { fontSize: 12, fontWeight: '600', color: Colors.slate600 },
  specTextActive: { color: Colors.primaryHover, fontWeight: '700' },
  switchLink: { alignItems: 'center', paddingVertical: 6 },
  switchText: { fontSize: 14, color: Colors.slate600 },
  switchBold: { color: Colors.primary, fontWeight: '700' },
});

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
import { useAuth } from '../../context/AuthContext';
import { AuthStackParamList } from '../../navigation/types';
import { loginAndValidateUser } from '../../services/authService';
import { AppButton, Card } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { setSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      const { profile, role } = await loginAndValidateUser(email, password);
      setSession(profile, role);
    } catch (error: any) {
      let msg = error?.message || 'Unable to login. Please try again.';
      if (error?.code === 'auth/invalid-credential' || error?.code === 'auth/wrong-password') {
        msg = 'Invalid email or password.';
      } else if (error?.code === 'auth/user-not-found') {
        msg = 'No account found with this email.';
      } else if (error?.code === 'auth/too-many-requests') {
        msg = 'Too many login attempts. Please try again later.';
      }
      Alert.alert('Login Failed', msg);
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
            <Text style={styles.logo}>🌐 FabBridge</Text>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in as a Customer, Manufacturer, or Admin.</Text>
          </View>

          <Card style={styles.formCard}>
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
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor={Colors.slate400}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={handleLogin}
              />
            </View>

            <AppButton
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
              style={{ marginTop: 6, paddingVertical: 13 }}
            />
          </Card>

          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.switchLink}>
            <Text style={styles.switchText}>
              Don't have an account? <Text style={styles.switchBold}>Register Free</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: 18,
  },
  header: { alignItems: 'center', gap: 4 },
  logo: { fontSize: 22, fontWeight: '800', color: Colors.primary, marginBottom: 4 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.navy },
  subtitle: { fontSize: 14, color: Colors.slate500, textAlign: 'center' },
  formCard: { gap: 14, padding: 20 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: Colors.slate700 },
  input: {
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    color: Colors.navy,
  },
  switchLink: { alignItems: 'center', paddingVertical: 6 },
  switchText: { fontSize: 14, color: Colors.slate600 },
  switchBold: { color: Colors.primary, fontWeight: '700' },
});

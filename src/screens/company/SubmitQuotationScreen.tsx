import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { AppStackParamList } from '../../navigation/types';
import { submitQuotation } from '../../services/quotationService';
import { AppButton, Badge, Card } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'SubmitQuotation'>;

export function SubmitQuotationScreen({ route, navigation }: Props) {
  const { requirement } = route.params;
  const { profile, role } = useAuth();

  const [price, setPrice] = useState('');
  const [delivery, setDelivery] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!profile || role !== 'company') {
      Alert.alert('Restricted', 'Only approved company accounts can submit quotations.');
      return;
    }
    const numericPrice = Number(price);
    if (!price.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid quotation amount.');
      return;
    }
    if (!delivery.trim() || !description.trim()) {
      Alert.alert('Missing Fields', 'Please enter estimated delivery time and notes.');
      return;
    }

    setLoading(true);
    try {
      await submitQuotation({
        requirement,
        manufacturer: profile,
        price: numericPrice,
        delivery,
        description,
      });
      Alert.alert('Quotation Submitted!', 'The customer has been notified.', [
        { text: 'OK', onPress: () => navigation.navigate('SubmittedQuotations') },
      ]);
    } catch (err: any) {
      Alert.alert('Submission Failed', err?.message || 'Unable to submit quotation.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Card style={styles.summary}>
            <Badge label={requirement.category || 'Requirement'} tone="primary" />
            <Text style={styles.reqTitle}>{requirement.title}</Text>
            <Text style={styles.reqMeta}>
              Qty: {requirement.quantity ?? 'N/A'} · Target Budget: ₹{requirement.budget ?? 'N/A'} · Due: {requirement.deadline || 'TBD'}
            </Text>
            <Text style={styles.reqDesc}>{requirement.description}</Text>
          </Card>

          <Card style={styles.form}>
            <Text style={styles.formTitle}>Submit Your Quotation</Text>

            <View style={styles.field}>
              <Text style={styles.label}>Quotation Amount (₹) *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 45000"
                placeholderTextColor={Colors.slate400}
                keyboardType="numeric"
                value={price}
                onChangeText={setPrice}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Estimated Delivery Time *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 14 days"
                placeholderTextColor={Colors.slate400}
                value={delivery}
                onChangeText={setDelivery}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Quotation Notes / Terms *</Text>
              <TextInput
                style={[styles.input, { minHeight: 100 }]}
                placeholder="Include material specs, lead time, warranty, taxes..."
                placeholderTextColor={Colors.slate400}
                multiline
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <AppButton
              title="Submit Quotation"
              onPress={handleSubmit}
              loading={loading}
              style={{ paddingVertical: 13 }}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 14, paddingBottom: 28 },
  summary: { gap: 6 },
  reqTitle: { fontSize: 17, fontWeight: '800', color: Colors.navy },
  reqMeta: { fontSize: 12.5, fontWeight: '700', color: Colors.slate700 },
  reqDesc: { fontSize: 13, color: Colors.slate600, lineHeight: 18 },
  form: { gap: 12 },
  formTitle: { fontSize: 16, fontWeight: '800', color: Colors.navy },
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
});

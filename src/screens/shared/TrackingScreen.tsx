import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  formatDateTime,
  MANUFACTURING_STAGES,
  STAGE_ICONS,
} from '../../constants/tracking';
import { useAuth } from '../../context/AuthContext';
import {
  subscribeOrdersForRole,
  updateManufacturingStage,
} from '../../services/trackingService';
import { QuotationItem } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { StageStepper } from '../../components/StageStepper';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function TrackingScreen() {
  const { user, role } = useAuth();
  const isCompany = role === 'company';

  const [orders, setOrders] = useState<QuotationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingOrder, setUpdatingOrder] = useState<QuotationItem | null>(null);
  const [selectedStage, setSelectedStage] = useState<string>(MANUFACTURING_STAGES[0]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user || (role !== 'customer' && role !== 'company')) {
      setLoading(false);
      return;
    }

    const unsub = subscribeOrdersForRole(
      user.uid,
      role,
      (list) => {
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        Alert.alert('Tracking Error', err.message);
        setLoading(false);
      }
    );

    return unsub;
  }, [user, role]);

  const openUpdate = (order: QuotationItem) => {
    setUpdatingOrder(order);
    setSelectedStage(order.manufacturingStage || 'Order Confirmed');
    setNote('');
  };

  const handleSaveStage = async () => {
    if (!updatingOrder) return;
    setSaving(true);
    try {
      await updateManufacturingStage({
        quotation: updatingOrder,
        newStage: selectedStage,
        note,
      });
      Alert.alert('Stage Updated', `Order moved to "${selectedStage}" and customer notified.`);
      setUpdatingOrder(null);
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Unable to update stage.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingView label="Loading manufacturing tracking..." />;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>🏭 Manufacturing Tracking</Text>
        <Text style={styles.sub}>Live 8-stage production milestone updates.</Text>

        {orders.length === 0 ? (
          <EmptyState
            icon="🏭"
            title="No active manufacturing orders"
            message={
              isCompany
                ? 'Orders appear here once a customer accepts your quotation.'
                : 'Accept a quotation to start live 8-stage production tracking.'
            }
          />
        ) : (
          orders.map((order) => (
            <Card key={order.id} style={styles.card}>
              <View style={styles.top}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{order.requirementTitle || 'Manufacturing Order'}</Text>
                  <Text style={styles.meta}>
                    {isCompany
                      ? `Customer: ${order.customerEmail || order.customerName || 'Client'}`
                      : `Company: ${order.manufacturerName || 'Manufacturer'}`}
                  </Text>
                </View>
                <Badge
                  label={order.manufacturingStage === 'Delivered' ? 'Delivered' : 'In Production'}
                  tone={order.manufacturingStage === 'Delivered' ? 'success' : 'primary'}
                />
              </View>

              <Text style={styles.priceLine}>
                ₹{Number(order.price || 0).toLocaleString('en-IN')} · Delivery: {order.delivery || 'TBD'}
              </Text>

              <StageStepper currentStage={order.manufacturingStage || 'Order Confirmed'} />

              {order.manufacturingNotes ? (
                <View style={styles.noteBox}>
                  <Text style={styles.noteLabel}>Latest Update</Text>
                  <Text style={styles.noteText}>{order.manufacturingNotes}</Text>
                  <Text style={styles.noteTime}>{formatDateTime(order.manufacturingUpdatedAt)}</Text>
                </View>
              ) : null}

              {isCompany ? (
                <AppButton
                  title="Update Production Stage"
                  onPress={() => openUpdate(order)}
                  style={{ marginTop: 4 }}
                />
              ) : null}
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={Boolean(updatingOrder)} transparent animationType="slide" onRequestClose={() => setUpdatingOrder(null)}>
        <View style={styles.backdrop}>
          <SafeAreaView edges={['bottom']} style={styles.sheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Stage</Text>
              <TouchableOpacity onPress={() => setUpdatingOrder(null)}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.slate600 }}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll}>
              {MANUFACTURING_STAGES.map((stage) => {
                const active = selectedStage === stage;
                return (
                  <TouchableOpacity
                    key={stage}
                    onPress={() => setSelectedStage(stage)}
                    style={[styles.stageOption, active && styles.stageOptionActive]}
                  >
                    <Text style={[styles.stageOptionText, active && styles.stageOptionTextActive]}>
                      {active ? '✓ ' : ''}
                      {STAGE_ICONS[stage]} {stage}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <TextInput
                style={styles.input}
                placeholder="Progress note (optional)..."
                placeholderTextColor={Colors.slate400}
                value={note}
                onChangeText={setNote}
                multiline
              />
              <AppButton title="Save & Notify Customer" onPress={handleSaveStage} loading={saving} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 14, paddingBottom: 28 },
  heading: { fontSize: 22, fontWeight: '800', color: Colors.navy },
  sub: { fontSize: 13, color: Colors.slate500, marginTop: -8 },
  card: { gap: 12 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { fontSize: 16, fontWeight: '800', color: Colors.navy },
  meta: { fontSize: 12.5, color: Colors.slate500, marginTop: 2 },
  priceLine: { fontSize: 13, fontWeight: '700', color: Colors.slate700 },
  noteBox: {
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 10,
    gap: 2,
  },
  noteLabel: { fontSize: 11, fontWeight: '700', color: Colors.slate500 },
  noteText: { fontSize: 13, color: Colors.navy },
  noteTime: { fontSize: 11, color: Colors.slate400 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.white, borderTopLeftRadius: Radii.xl, borderTopRightRadius: Radii.xl, maxHeight: '85%' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slate200,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Colors.navy },
  modalScroll: { padding: 16, gap: 8 },
  stageOption: {
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
  },
  stageOptionActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  stageOptionText: { fontSize: 14, fontWeight: '600', color: Colors.slate700 },
  stageOptionTextActive: { color: Colors.primaryHover, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
    borderRadius: Radii.md,
    padding: 12,
    minHeight: 70,
    fontSize: 14,
    color: Colors.navy,
    marginTop: 6,
  },
});

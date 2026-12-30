import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { getCategoryIcon } from '../../constants/categories';
import { formatShortDate } from '../../constants/tracking';
import { useAuth } from '../../context/AuthContext';
import { isSafeImageDataUrl } from '../../services/imageBase64';
import {
  deleteRequirementById,
  fetchMyRequirements,
} from '../../services/requirementService';
import { RequirementItem } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { ImageLightboxModal } from '../../components/ImageLightboxModal';
import { Colors, Radii, Spacing } from '../../theme/colors';

export function MyRequirementsScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [items, setItems] = useState<RequirementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lightbox, setLightbox] = useState<{ uri: string; title: string } | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setItems(await fetchMyRequirements(user.uid));
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load requirements.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = (item: RequirementItem) => {
    Alert.alert('Delete Requirement', `Delete "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRequirementById(item.id);
            await load();
          } catch (err: any) {
            Alert.alert('Delete Failed', err?.message || 'Unable to delete requirement.');
          }
        },
      },
    ]);
  };

  if (loading) return <LoadingView label="Loading your requirements..." />;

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
        <AppButton
          title="➕ Post New Requirement"
          onPress={() => navigation.navigate('PostRequirement')}
        />

        {items.length === 0 ? (
          <EmptyState
            icon="📋"
            title="No requirements posted yet"
            message="Post your first manufacturing requirement to receive quotations."
          />
        ) : (
          items.map((item) => {
            const isAccepted = String(item.status || '').toLowerCase() === 'accepted';
            return (
              <Card key={item.id} style={styles.card}>
                {isSafeImageDataUrl(item.drawingImage) ? (
                  <TouchableOpacity
                    onPress={() =>
                      setLightbox({
                        uri: item.drawingImage as string,
                        title: item.drawingName || item.title || 'Drawing',
                      })
                    }
                    style={styles.imgWrap}
                  >
                    <Image source={{ uri: item.drawingImage }} style={styles.img} resizeMode="cover" />
                  </TouchableOpacity>
                ) : null}

                <View style={styles.topRow}>
                  <Text style={styles.title}>{item.title || 'Untitled Requirement'}</Text>
                  <Badge
                    label={item.status || 'Pending'}
                    tone={isAccepted ? 'success' : 'warning'}
                  />
                </View>

                <View style={styles.chipRow}>
                  <Badge label={`${getCategoryIcon(item.category)} ${item.category || 'General'}`} tone="primary" />
                  {item.subcategory ? <Badge label={item.subcategory} tone="neutral" /> : null}
                </View>

                <Text style={styles.desc}>{item.description || 'No description.'}</Text>

                <Text style={styles.meta}>
                  Qty: {item.quantity ?? 'N/A'} · Budget: ₹{item.budget ?? 'N/A'} · Due: {item.deadline || 'N/A'}
                </Text>
                <Text style={styles.date}>Posted: {formatShortDate(item.createdAt)}</Text>

                <View style={styles.actions}>
                  <AppButton
                    title={isAccepted ? '🏭 Track Order' : '📨 Quotations'}
                    variant={isAccepted ? 'primary' : 'secondary'}
                    onPress={() =>
                      navigation.navigate(isAccepted ? 'Tracking' : 'ReceivedQuotations')
                    }
                    style={{ flex: 1, paddingVertical: 8 }}
                  />
                  {!isAccepted ? (
                    <AppButton
                      title="Delete"
                      variant="danger"
                      onPress={() => handleDelete(item)}
                      style={{ paddingVertical: 8 }}
                    />
                  ) : null}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      <ImageLightboxModal
        visible={Boolean(lightbox)}
        imageUri={lightbox?.uri}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 12, paddingBottom: 28 },
  card: { gap: 8 },
  imgWrap: {
    width: '100%',
    height: 160,
    borderRadius: Radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.slate50,
  },
  img: { width: '100%', height: '100%' },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '800', color: Colors.navy },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  desc: { fontSize: 13.5, color: Colors.slate600, lineHeight: 19 },
  meta: { fontSize: 12.5, fontWeight: '700', color: Colors.slate700 },
  date: { fontSize: 11.5, color: Colors.slate400 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
});

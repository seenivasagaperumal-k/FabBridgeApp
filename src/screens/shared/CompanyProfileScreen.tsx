import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { getCategoryIcon } from '../../constants/categories';
import { getInitials } from '../../constants/tracking';
import { AppStackParamList } from '../../navigation/types';
import {
  fetchCompanyById,
  fetchCompanyOfferings,
} from '../../services/companyService';
import { isSafeImageDataUrl } from '../../services/imageBase64';
import { CompanyDirectoryItem, ProductItem, ServiceItem } from '../../types/models';
import { AppButton, Badge, Card, EmptyState, LoadingView } from '../../components/CommonUI';
import { ContactProviderModal } from '../../components/ContactProviderModal';
import { ImageLightboxModal } from '../../components/ImageLightboxModal';
import { Colors, Radii, Spacing } from '../../theme/colors';

type Route = RouteProp<AppStackParamList, 'CompanyProfile'>;

export function CompanyProfileScreen() {
  const navigation = useNavigation<any>();
  const { userId } = useRoute<Route>().params;

  const [company, setCompany] = useState<CompanyDirectoryItem | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<{ uri: string; title: string } | null>(null);
  const [contactService, setContactService] = useState<ServiceItem | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchCompanyById(userId), fetchCompanyOfferings(userId)])
      .then(([comp, offerings]) => {
        if (!active) return;
        setCompany(comp);
        setProducts(offerings.products);
        setServices(offerings.services);
      })
      .catch(() => {
        if (active) setCompany(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  if (loading) return <LoadingView label="Loading company profile..." />;

  if (!company) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={{ padding: 20 }}>
          <EmptyState
            icon="🏢"
            title="Company not found"
            message="This company profile does not exist or may have been removed."
            actionLabel="Browse Companies"
            onAction={() => navigation.navigate('CompaniesDirectory')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.profileCard}>
          <View style={styles.header}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(company.companyName)}</Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.titleRow}>
                <Text style={styles.name}>{company.companyName}</Text>
                <Badge
                  label={company.verified ? '✓ Verified Company' : 'Unverified'}
                  tone={company.verified ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.metaLine}>👤 {company.ownerName || 'Company Owner'}</Text>
              <Text style={styles.metaLine}>📧 {company.email || 'Email not available'}</Text>
            </View>
          </View>

          {company.specializations.length > 0 ? (
            <View style={styles.chipsRow}>
              {company.specializations.map((spec) => (
                <Badge key={spec} label={`${getCategoryIcon(spec)} ${spec}`} tone="primary" />
              ))}
            </View>
          ) : null}

          {company.phone || company.email ? (
            <View style={styles.contactRow}>
              {company.phone ? (
                <AppButton
                  title="📞 Call"
                  onPress={() => Linking.openURL(`tel:${company.phone.replace(/\s+/g, '')}`)}
                  style={{ flex: 1 }}
                />
              ) : null}
              {company.email ? (
                <AppButton
                  title="✉️ Email"
                  variant="secondary"
                  onPress={() =>
                    Linking.openURL(
                      `mailto:${company.email}?subject=${encodeURIComponent(
                        `Business Inquiry - ${company.companyName}`
                      )}`
                    )
                  }
                  style={{ flex: 1 }}
                />
              ) : null}
            </View>
          ) : null}

          <View style={styles.detailGrid}>
            <View style={styles.detailBox}>
              <Text style={styles.detailLabel}>📞 PHONE</Text>
              <Text style={styles.detailVal}>{company.phone || 'Not available'}</Text>
            </View>
            <View style={styles.detailBox}>
              <Text style={styles.detailLabel}>📍 LOCATION</Text>
              <Text style={styles.detailVal}>{company.location || 'Address not available'}</Text>
            </View>
            <View style={styles.detailBox}>
              <Text style={styles.detailLabel}>🏭 COMPANY TYPE / SPECIALIZATIONS</Text>
              <Text style={styles.detailVal}>
                {company.specializations.length > 0
                  ? company.specializations.join(', ')
                  : company.companyType || 'Manufacturing'}
              </Text>
            </View>
            <View style={styles.detailBox}>
              <Text style={styles.detailLabel}>📝 ABOUT</Text>
              <Text style={styles.detailVal}>{company.about || 'About information not added.'}</Text>
            </View>
          </View>
        </Card>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>📦 Products ({products.length})</Text>
          {products.length === 0 ? (
            <Text style={styles.empty}>No products added by this company.</Text>
          ) : (
            <View style={{ gap: 10 }}>
              {products.map((prod) => (
                <View key={prod.id} style={styles.itemCard}>
                  {isSafeImageDataUrl(prod.productImage) ? (
                    <TouchableOpacity
                      onPress={() =>
                        setLightbox({
                          uri: prod.productImage as string,
                          title: prod.productImageName || prod.productName || 'Product Image',
                        })
                      }
                      style={styles.imgWrap}
                    >
                      <Image source={{ uri: prod.productImage }} style={styles.img} resizeMode="cover" />
                    </TouchableOpacity>
                  ) : null}
                  <Text style={styles.itemTitle}>📦 {prod.productName || 'Product'}</Text>
                  <Text style={styles.itemDesc}>{prod.description || 'No description available.'}</Text>
                  <Text style={styles.itemMeta}>
                    {prod.category || 'Other'} · ₹{prod.price ?? 'N/A'} · Qty: {prod.quantity ?? 'N/A'}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </Card>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>🛠️ Services ({services.length})</Text>
          {services.length === 0 ? (
            <Text style={styles.empty}>No services added by this company.</Text>
          ) : (
            <View style={{ gap: 10 }}>
              {services.map((serv) => (
                <View key={serv.id} style={styles.itemCard}>
                  <Text style={styles.itemTitle}>🛠️ {serv.serviceName || 'Service'}</Text>
                  <Text style={styles.itemDesc}>{serv.description || 'No description available.'}</Text>
                  <Text style={styles.itemMeta}>
                    {serv.category || 'Other'} · ₹{serv.price ?? 'N/A'}
                  </Text>
                  <AppButton
                    title="📞 Contact for Service"
                    onPress={() => setContactService(serv)}
                    style={{ marginTop: 6, paddingVertical: 8 }}
                  />
                </View>
              ))}
            </View>
          )}
        </Card>
      </ScrollView>

      <ImageLightboxModal
        visible={Boolean(lightbox)}
        imageUri={lightbox?.uri}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />

      <ContactProviderModal
        visible={Boolean(contactService)}
        title={contactService?.serviceName || 'Service'}
        subtitle={`${company.companyName} · ${contactService?.category || 'General'}${
          contactService?.price !== undefined ? ` · ₹${contactService.price}` : ''
        }`}
        provider={company}
        onClose={() => setContactService(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 14, paddingBottom: 28 },
  profileCard: { gap: 14 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: Radii.lg,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 24, fontWeight: '800', color: Colors.primary },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  name: { fontSize: 21, fontWeight: '800', color: Colors.navy },
  metaLine: { fontSize: 13, color: Colors.slate500 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  contactRow: { flexDirection: 'row', gap: 10 },
  detailGrid: { gap: 10 },
  detailBox: {
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 12,
  },
  detailLabel: { fontSize: 11, fontWeight: '700', color: Colors.slate500, marginBottom: 3 },
  detailVal: { fontSize: 13.5, color: Colors.slate700, lineHeight: 19 },
  sectionCard: { gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: Colors.navy },
  itemCard: {
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 12,
    gap: 5,
  },
  imgWrap: { width: '100%', height: 150, borderRadius: Radii.sm, overflow: 'hidden', marginBottom: 4 },
  img: { width: '100%', height: '100%' },
  itemTitle: { fontSize: 14.5, fontWeight: '700', color: Colors.primaryHover },
  itemDesc: { fontSize: 13, color: Colors.slate600, lineHeight: 18 },
  itemMeta: { fontSize: 12.5, fontWeight: '700', color: Colors.slate700 },
  empty: { fontSize: 13, color: Colors.slate500, textAlign: 'center', paddingVertical: 12 },
});

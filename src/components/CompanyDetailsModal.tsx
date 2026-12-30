import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getCategoryIcon } from '../constants/categories';
import { getInitials } from '../constants/tracking';
import { fetchCompanyOfferings } from '../services/companyService';
import { isSafeImageDataUrl } from '../services/imageBase64';
import { Colors, Radii, Spacing } from '../theme/colors';
import { CompanyDirectoryItem, ProductItem, ServiceItem } from '../types/models';
import { AppButton, Badge } from './CommonUI';
import { ImageLightboxModal } from './ImageLightboxModal';

const offeringsCache = new Map<string, { products: ProductItem[]; services: ServiceItem[] }>();

export function CompanyDetailsModal({
  visible,
  company,
  onClose,
  onOpenFullProfile,
}: {
  visible: boolean;
  company: CompanyDirectoryItem | null;
  onClose: () => void;
  onOpenFullProfile: (userId: string) => void;
}) {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [lightbox, setLightbox] = useState<{ uri: string; title: string } | null>(null);

  useEffect(() => {
    if (!visible || !company) return;
    let active = true;

    const cached = offeringsCache.get(company.id);
    if (cached) {
      setProducts(cached.products);
      setServices(cached.services);
      setLoading(false);
      return;
    }

    setLoading(true);
    setProducts([]);
    setServices([]);
    fetchCompanyOfferings(company.id)
      .then((res) => {
        offeringsCache.set(company.id, res);
        if (!active) return;
        setProducts(res.products);
        setServices(res.services);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setServices([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [visible, company]);

  if (!company) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.topbar}>
            <Text style={styles.topbarTitle}>🏢 Company Details</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close company details">
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(company.companyName)}</Text>
              </View>
              <View style={styles.headerInfo}>
                <View style={styles.titleRow}>
                  <Text style={styles.companyName}>{company.companyName}</Text>
                  <Badge
                    label={company.verified ? '✓ Verified' : 'Unverified'}
                    tone={company.verified ? 'success' : 'warning'}
                  />
                </View>
                {company.ownerName ? (
                  <Text style={styles.ownerText}>👤 Owner: {company.ownerName}</Text>
                ) : null}
                {company.specializations.length > 0 ? (
                  <View style={styles.chipsRow}>
                    {company.specializations.map((spec) => (
                      <Badge key={spec} label={`${getCategoryIcon(spec)} ${spec}`} tone="primary" />
                    ))}
                  </View>
                ) : null}
              </View>
            </View>

            {/* Quick Contact Buttons */}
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

            {/* Details Grid */}
            <View style={styles.detailGrid}>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>📞 PHONE</Text>
                <Text style={styles.detailValue}>{company.phone || 'Not provided'}</Text>
              </View>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>📧 EMAIL</Text>
                <Text style={styles.detailValue}>{company.email || 'Not provided'}</Text>
              </View>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>📍 LOCATION</Text>
                <Text style={styles.detailValue}>{company.location || 'Location not provided'}</Text>
              </View>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>🏭 TYPE / SPECIALIZATION</Text>
                <Text style={styles.detailValue}>
                  {company.specializations.length > 0
                    ? company.specializations.join(', ')
                    : company.companyType || 'Manufacturing'}
                </Text>
              </View>
            </View>

            {/* About */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📝 About Company</Text>
              <View style={styles.aboutBox}>
                <Text style={styles.aboutText}>
                  {company.about || 'About information not added yet.'}
                </Text>
              </View>
            </View>

            {/* Products */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📦 Products</Text>
              {loading ? (
                <ActivityIndicator color={Colors.primary} style={{ marginVertical: 14 }} />
              ) : products.length === 0 ? (
                <Text style={styles.emptyText}>No products listed by this company yet.</Text>
              ) : (
                <View style={styles.itemsList}>
                  {products.map((prod) => (
                    <View key={prod.id} style={styles.itemCard}>
                      {isSafeImageDataUrl(prod.productImage) ? (
                        <TouchableOpacity
                          onPress={() =>
                            setLightbox({
                              uri: prod.productImage as string,
                              title: prod.productImageName || prod.productName || 'Product',
                            })
                          }
                          style={styles.itemImgWrap}
                        >
                          <Image
                            source={{ uri: prod.productImage }}
                            style={styles.itemImg}
                            resizeMode="cover"
                          />
                        </TouchableOpacity>
                      ) : null}
                      <Text style={styles.itemTitle}>📦 {prod.productName || 'Product'}</Text>
                      <Text style={styles.itemDesc}>{prod.description || 'No description provided.'}</Text>
                      <Text style={styles.itemMeta}>
                        {prod.category || 'Other'} · ₹{prod.price ?? 'N/A'}
                        {prod.quantity !== undefined && prod.quantity !== '' ? ` · Qty: ${prod.quantity}` : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Services */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🛠️ Services</Text>
              {loading ? (
                <ActivityIndicator color={Colors.primary} style={{ marginVertical: 14 }} />
              ) : services.length === 0 ? (
                <Text style={styles.emptyText}>No services listed by this company yet.</Text>
              ) : (
                <View style={styles.itemsList}>
                  {services.map((serv) => (
                    <View key={serv.id} style={styles.itemCard}>
                      <Text style={styles.itemTitle}>🛠️ {serv.serviceName || 'Service'}</Text>
                      <Text style={styles.itemDesc}>{serv.description || 'No description provided.'}</Text>
                      <Text style={styles.itemMeta}>
                        {serv.category || 'Other'} · ₹{serv.price ?? 'N/A'}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <AppButton
              title="Open Full Company Page →"
              onPress={() => {
                const id = company.id;
                onClose();
                onOpenFullProfile(id);
              }}
              style={{ flex: 1 }}
            />
            <AppButton title="Close" variant="secondary" onPress={onClose} />
          </View>
        </SafeAreaView>
      </View>

      <ImageLightboxModal
        visible={Boolean(lightbox)}
        imageUri={lightbox?.uri}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    maxHeight: '92%',
    overflow: 'hidden',
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: Colors.slate50,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slate200,
  },
  topbarTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.navy,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: Radii.full,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 15,
    color: Colors.slate700,
    fontWeight: '700',
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.primary,
  },
  headerInfo: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  companyName: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.navy,
  },
  ownerText: {
    fontSize: 13,
    color: Colors.slate500,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  contactRow: {
    flexDirection: 'row',
    gap: 10,
  },
  detailGrid: {
    gap: 10,
  },
  detailBox: {
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 12,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.slate500,
    marginBottom: 3,
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.navy,
    lineHeight: 19,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.navy,
  },
  aboutBox: {
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 12,
  },
  aboutText: {
    fontSize: 13.5,
    color: Colors.slate600,
    lineHeight: 20,
  },
  itemsList: {
    gap: 10,
  },
  itemCard: {
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 12,
    gap: 5,
  },
  itemImgWrap: {
    width: '100%',
    height: 140,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
    marginBottom: 4,
  },
  itemImg: {
    width: '100%',
    height: '100%',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  itemDesc: {
    fontSize: 12.5,
    color: Colors.slate600,
    lineHeight: 17,
  },
  itemMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.slate700,
    marginTop: 2,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.slate500,
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 14,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    backgroundColor: Colors.slate50,
    borderTopWidth: 1,
    borderTopColor: Colors.slate200,
  },
});

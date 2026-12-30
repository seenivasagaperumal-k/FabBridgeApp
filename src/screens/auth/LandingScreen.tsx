import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MANUFACTURING_CATEGORIES } from '../../constants/categories';
import { AuthStackParamList } from '../../navigation/types';
import { AppButton, Badge, Card } from '../../components/CommonUI';
import { Colors, Radii, Spacing } from '../../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Landing'>;

export function LandingScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.brandRow}>
          <Text style={styles.brandLogo}>🌐 FabBridge</Text>
          <Badge label="MSME B2B" tone="primary" />
        </View>

        <View style={styles.hero}>
          <Badge label="Smart Manufacturing Collaboration Platform" tone="primary" />
          <Text style={styles.heroTitle}>
            Connecting Manufacturing Companies Across India
          </Text>
          <Text style={styles.heroSub}>
            Post requirements, compare competitive quotations, discover verified manufacturers,
            and track 8-stage production live.
          </Text>

          <View style={styles.ctaCol}>
            <AppButton
              title="Get Started Free"
              onPress={() => navigation.navigate('Register')}
              style={styles.ctaBtn}
            />
            <AppButton
              title="Sign In to Account"
              variant="secondary"
              onPress={() => navigation.navigate('Login')}
              style={styles.ctaBtn}
            />
          </View>

          <View style={styles.highlights}>
            <Text style={styles.highlightText}>✓ Verified MSME Manufacturing Facilities</Text>
            <Text style={styles.highlightText}>✓ Instant Company Search & Full Profiles</Text>
            <Text style={styles.highlightText}>✓ Real-Time RFQs & 8-Stage Order Tracking</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Specialized Categories</Text>
        <View style={styles.catGrid}>
          {MANUFACTURING_CATEGORIES.slice(0, 6).map((cat) => (
            <Card key={cat.id} style={styles.catCard}>
              <Text style={styles.catIcon}>{cat.icon}</Text>
              <Text style={styles.catName}>{cat.name}</Text>
              <Text style={styles.catDesc} numberOfLines={2}>
                {cat.description}
              </Text>
            </Card>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    padding: Spacing.lg,
    gap: 20,
    paddingBottom: 32,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandLogo: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primary,
  },
  hero: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.slate200,
    padding: 22,
    gap: 12,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.navy,
    lineHeight: 33,
  },
  heroSub: {
    fontSize: 14.5,
    color: Colors.slate600,
    lineHeight: 21,
  },
  ctaCol: {
    gap: 10,
    marginTop: 6,
  },
  ctaBtn: {
    paddingVertical: 13,
  },
  highlights: {
    marginTop: 6,
    gap: 5,
    backgroundColor: Colors.slate50,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.slate200,
  },
  highlightText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.slate700,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.navy,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  catCard: {
    width: '48.4%',
    padding: 14,
    gap: 5,
  },
  catIcon: {
    fontSize: 24,
  },
  catName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.navy,
  },
  catDesc: {
    fontSize: 11.5,
    color: Colors.slate500,
    lineHeight: 16,
  },
});

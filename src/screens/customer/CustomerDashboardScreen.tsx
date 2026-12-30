import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { getCategoryIcon } from '../../constants/categories';
import { formatShortDate, getInitials } from '../../constants/tracking';
import { AppStackParamList } from '../../navigation/types';
import { getDisplayName } from '../../services/authService';
import {
  fetchCompaniesDirectory,
  searchAndRankCompanies,
} from '../../services/companyService';
import {
  fetchUserNotifications,
  getNotificationIcon,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../services/notificationService';
import {
  acceptQuotation,
  fetchCustomerQuotations,
  normalizeQuotationStatus,
  rejectQuotation,
} from '../../services/quotationService';
import { fetchMyRequirements } from '../../services/requirementService';
import {
  AppNotification,
  CompanyDirectoryItem,
  QuotationItem,
  RequirementItem,
} from '../../types/models';
import { AppButton, Badge, Card, EmptyState, SectionHeader } from '../../components/CommonUI';
import { CompanyDetailsModal } from '../../components/CompanyDetailsModal';
import { Colors, Radii, Spacing } from '../../theme/colors';

type Nav = NativeStackNavigationProp<AppStackParamList>;

export function CustomerDashboardScreen() {
  const navigation = useNavigation<Nav>();
  const { user, profile, unreadCount } = useAuth();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const companySectionY = useRef<number>(0);

  const [refreshing, setRefreshing] = useState(false);
  const [requirements, setRequirements] = useState<RequirementItem[]>([]);
  const [quotations, setQuotations] = useState<QuotationItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [companies, setCompanies] = useState<CompanyDirectoryItem[]>([]);
  const [companyQuery, setCompanyQuery] = useState('');
  const [quoteFilter, setQuoteFilter] = useState<'all' | 'waiting' | 'accepted' | 'rejected'>('all');
  const [selectedCompany, setSelectedCompany] = useState<CompanyDirectoryItem | null>(null);
  const [busyQuoteId, setBusyQuoteId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!user) return;
    try {
      const [reqs, quotes, notifRes, compList] = await Promise.all([
        fetchMyRequirements(user.uid),
        fetchCustomerQuotations(user.uid),
        fetchUserNotifications(user.uid, 5),
        fetchCompaniesDirectory(),
      ]);
      setRequirements(reqs);
      setQuotations(quotes);
      setNotifications(notifRes.notifications);
      setCompanies(compList);
    } catch (err: any) {
      Alert.alert('Load Error', err?.message || 'Unable to load dashboard data.');
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const acceptedReqIds = useMemo(() => {
    const s = new Set<string>();
    quotations.forEach((q) => {
      if (normalizeQuotationStatus(q.status) === 'accepted' && q.requirementId) {
        s.add(q.requirementId);
      }
    });
    requirements.forEach((r) => {
      if (r.acceptedQuotationId || String(r.status || '').toLowerCase() === 'accepted') {
        s.add(r.id);
      }
    });
    return s;
  }, [quotations, requirements]);

  const stats = useMemo(() => {
    let accepted = 0;
    let pending = 0;
    quotations.forEach((q) => {
      const st = normalizeQuotationStatus(q.status);
      if (st === 'accepted') accepted++;
      else if (st === 'waiting') pending++;
    });
    return {
      requirements: requirements.length,
      totalQuotes: quotations.length,
      accepted,
      pending,
    };
  }, [requirements, quotations]);

  const matchingCompanies = useMemo(() => {
    if (!companyQuery.trim()) return [];
    return searchAndRankCompanies(companies, companyQuery);
  }, [companies, companyQuery]);

  const filteredQuotations = useMemo(() => {
    const text = companyQuery.trim().toLowerCase();
    return quotations.filter((q) => {
      const st = normalizeQuotationStatus(q.status);
      if (quoteFilter !== 'all' && st !== quoteFilter) return false;
      if (text) {
        const hay = `${q.manufacturerName || ''} ${q.requirementTitle || ''} ${st}`.toLowerCase();
        if (!hay.includes(text)) return false;
      }
      return true;
    });
  }, [quotations, quoteFilter, companyQuery]);

  const handleQuoteAction = (quote: QuotationItem, action: 'accept' | 'reject') => {
    if (!user) return;
    Alert.alert(
      action === 'accept' ? 'Accept Quotation?' : 'Reject Quotation?',
      action === 'accept'
        ? 'This confirms the order and initiates 8-stage manufacturing tracking.'
        : 'Are you sure you want to reject this quotation?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action === 'accept' ? 'Accept' : 'Reject',
          style: action === 'reject' ? 'destructive' : 'default',
          onPress: async () => {
            setBusyQuoteId(quote.id);
            try {
              if (action === 'accept') {
                await acceptQuotation(quote.id, user.uid);
                Alert.alert('Accepted!', 'Quotation accepted and manufacturing tracking started.');
              } else {
                await rejectQuotation(quote.id, user.uid);
                Alert.alert('Rejected', 'Quotation rejected and company notified.');
              }
              await loadAll();
            } catch (err: any) {
              Alert.alert('Action Failed', err?.message || 'Unable to update quotation.');
            } finally {
              setBusyQuoteId(null);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        keyboardShouldPersistTaps="handled"
      >
        {/* Welcome Banner */}
        <Card style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>
            Welcome, <Text style={{ color: Colors.primary }}>{getDisplayName(profile)}</Text> 👋
          </Text>
          <Text style={styles.welcomeSub}>
            Search company profiles, post requirements, compare quotes, and track orders.
          </Text>

          {/* Quick Actions */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
            <TouchableOpacity
              style={[styles.quickBtn, styles.quickBtnPrimary]}
              onPress={() => navigation.navigate('PostRequirement')}
            >
              <Text style={styles.quickBtnTextPrimary}>➕ Post Requirement</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => navigation.navigate('CompaniesDirectory')}
            >
              <Text style={styles.quickBtnText}>🏢 Find Companies</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => navigation.navigate('MyRequirements')}
            >
              <Text style={styles.quickBtnText}>📋 My Requirements</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => navigation.navigate('Tracking')}
            >
              <Text style={styles.quickBtnText}>🏭 Tracking</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => navigation.navigate('Services')}
            >
              <Text style={styles.quickBtnText}>🛠️ Services</Text>
            </TouchableOpacity>
          </ScrollView>
        </Card>

        {/* KPI Cards */}
        <View style={styles.kpiGrid}>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiIcon}>📋</Text>
            <Text style={styles.kpiNum}>{stats.requirements}</Text>
            <Text style={styles.kpiLabel}>My Requirements</Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiIcon}>📨</Text>
            <Text style={styles.kpiNum}>{stats.totalQuotes}</Text>
            <Text style={styles.kpiLabel}>Received Quotes</Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiIcon}>✅</Text>
            <Text style={styles.kpiNum}>{stats.accepted}</Text>
            <Text style={styles.kpiLabel}>Accepted</Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiIcon}>⏳</Text>
            <Text style={styles.kpiNum}>{stats.pending}</Text>
            <Text style={styles.kpiLabel}>Pending</Text>
          </Card>
        </View>

        {/* Inline Find Companies Search Section */}
        <View
          onLayout={(e) => {
            companySectionY.current = e.nativeEvent.layout.y;
          }}
        >
          <Card style={styles.sectionCard}>
            <SectionHeader
              title="🔎 Find Companies"
              subtitle="Search company name, owner, phone, specialization, or location & view full details right here."
              actionLabel="Browse All →"
              onAction={() =>
                navigation.navigate('CompaniesDirectory', companyQuery ? { q: companyQuery } : undefined)
              }
            />

            <View style={styles.searchWrap}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search company name, specialization, phone..."
                placeholderTextColor={Colors.slate400}
                value={companyQuery}
                onChangeText={setCompanyQuery}
                returnKeyType="search"
                onSubmitEditing={() =>
                  scrollRef.current?.scrollTo({ y: Math.max(0, companySectionY.current - 12), animated: true })
                }
              />
              {companyQuery ? (
                <TouchableOpacity onPress={() => setCompanyQuery('')} style={styles.clearBtn}>
                  <Text style={styles.clearText}>✕</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {!companyQuery.trim() ? (
              <EmptyState
                icon="🏢"
                title="Search Manufacturing Companies"
                message="Type a company name, specialization, or city to view contact details, products & services here."
              />
            ) : matchingCompanies.length === 0 ? (
              <EmptyState
                icon="🔍"
                title="No companies found"
                message={`No company matches "${companyQuery.trim()}".`}
              />
            ) : (
              <View style={styles.companyList}>
                {matchingCompanies.slice(0, 6).map((company) => (
                  <View key={company.id} style={styles.companyCard}>
                    <View style={styles.companyTop}>
                      <View style={styles.companyAvatar}>
                        <Text style={styles.companyAvatarText}>{getInitials(company.companyName)}</Text>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={styles.companyTitleRow}>
                          <Text style={styles.companyName}>{company.companyName}</Text>
                          <Badge
                            label={company.verified ? '✓ Verified' : 'Unverified'}
                            tone={company.verified ? 'success' : 'warning'}
                          />
                        </View>
                        {company.ownerName ? (
                          <Text style={styles.companyOwner}>👤 {company.ownerName}</Text>
                        ) : null}
                      </View>
                    </View>

                    {company.specializations.length > 0 ? (
                      <View style={styles.specRow}>
                        {company.specializations.slice(0, 3).map((spec) => (
                          <Badge key={spec} label={`${getCategoryIcon(spec)} ${spec}`} tone="primary" />
                        ))}
                      </View>
                    ) : null}

                    {company.about ? (
                      <Text style={styles.companyAbout} numberOfLines={2}>
                        {company.about}
                      </Text>
                    ) : null}

                    <View style={styles.companyDetailsBox}>
                      <Text style={styles.detailLine} numberOfLines={1}>
                        📍 {company.location || 'Location not provided'}
                      </Text>
                      {company.phone ? (
                        <Text style={styles.detailLine}>📞 {company.phone}</Text>
                      ) : null}
                      {company.email ? (
                        <Text style={styles.detailLine} numberOfLines={1}>
                          📧 {company.email}
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.companyActions}>
                      <AppButton
                        title="👁️ View Details"
                        onPress={() => setSelectedCompany(company)}
                        style={{ flex: 1, paddingVertical: 9 }}
                      />
                      <AppButton
                        title="Full Page →"
                        variant="secondary"
                        onPress={() => navigation.navigate('CompanyProfile', { userId: company.id })}
                        style={{ paddingVertical: 9 }}
                      />
                    </View>
                  </View>
                ))}

                {matchingCompanies.length > 6 ? (
                  <AppButton
                    title={`View all ${matchingCompanies.length} matching companies →`}
                    variant="secondary"
                    onPress={() => navigation.navigate('CompaniesDirectory', { q: companyQuery.trim() })}
                  />
                ) : null}
              </View>
            )}
          </Card>
        </View>

        {/* Received Quotations Section */}
        <Card style={styles.sectionCard}>
          <SectionHeader
            title="📨 Received Quotations"
            subtitle="Accept or reject incoming quotes directly from your dashboard."
            actionLabel="Manage All →"
            onAction={() => navigation.navigate('ReceivedQuotations')}
          />

          <View style={styles.tabRow}>
            {(['all', 'waiting', 'accepted', 'rejected'] as const).map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setQuoteFilter(tab)}
                style={[styles.tabBtn, quoteFilter === tab && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, quoteFilter === tab && styles.tabTextActive]}>
                  {tab === 'all' ? 'All' : tab === 'waiting' ? 'Pending' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {filteredQuotations.length === 0 ? (
            <EmptyState
              icon="📨"
              title="No quotations found"
              message={quotations.length === 0 ? 'Post a requirement to receive competitive quotes.' : 'Try changing your filter.'}
            />
          ) : (
            <View style={{ gap: 10 }}>
              {filteredQuotations.slice(0, 5).map((q) => {
                const st = normalizeQuotationStatus(q.status);
                const locked = Boolean(q.requirementId && acceptedReqIds.has(q.requirementId)) && st !== 'accepted';
                return (
                  <View key={q.id} style={styles.quoteCard}>
                    <View style={styles.quoteTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.quoteCompany}>
                          {q.manufacturerName || q.companyName || 'Company'}
                        </Text>
                        <Text style={styles.quoteReq}>📋 {q.requirementTitle || 'Requirement'}</Text>
                      </View>
                      <Badge
                        label={st === 'accepted' ? 'Accepted' : st === 'rejected' ? 'Rejected' : 'Pending'}
                        tone={st === 'accepted' ? 'success' : st === 'rejected' ? 'danger' : 'warning'}
                      />
                    </View>
                    <Text style={styles.quoteMeta}>
                      ₹{Number(q.price || 0).toLocaleString('en-IN')} · 🚚 {q.delivery || q.deliveryTime || 'TBD'} · {formatShortDate(q.createdAt)}
                    </Text>

                    <View style={styles.quoteActions}>
                      {st === 'waiting' ? (
                        <>
                          <AppButton
                            title="✓ Accept"
                            variant="success"
                            disabled={locked || busyQuoteId === q.id}
                            loading={busyQuoteId === q.id}
                            onPress={() => handleQuoteAction(q, 'accept')}
                            style={{ flex: 1, paddingVertical: 8 }}
                          />
                          <AppButton
                            title="✕ Reject"
                            variant="danger"
                            disabled={busyQuoteId === q.id}
                            onPress={() => handleQuoteAction(q, 'reject')}
                            style={{ flex: 1, paddingVertical: 8 }}
                          />
                        </>
                      ) : st === 'accepted' ? (
                        <AppButton
                          title="🏭 Track Order"
                          onPress={() => navigation.navigate('Tracking')}
                          style={{ flex: 1, paddingVertical: 8 }}
                        />
                      ) : null}

                      {q.manufacturerId ? (
                        <AppButton
                          title="🏢 Company"
                          variant="secondary"
                          onPress={() => navigation.navigate('CompanyProfile', { userId: q.manufacturerId! })}
                          style={{ paddingVertical: 8 }}
                        />
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </Card>

        {/* Latest Notifications */}
        <Card style={styles.sectionCard}>
          <SectionHeader
            title={`🔔 Latest Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}`}
            actionLabel="View All →"
            onAction={() => navigation.navigate('Notifications')}
          />
          {unreadCount > 0 && user ? (
            <TouchableOpacity
              onPress={async () => {
                await markAllNotificationsAsRead(user.uid);
                await loadAll();
              }}
              style={{ alignSelf: 'flex-start', marginBottom: 8 }}
            >
              <Text style={{ color: Colors.primary, fontSize: 12.5, fontWeight: '700' }}>
                ✓ Mark All as Read
              </Text>
            </TouchableOpacity>
          ) : null}
          {notifications.length === 0 ? (
            <Text style={styles.smallEmpty}>No notifications yet.</Text>
          ) : (
            <View style={{ gap: 8 }}>
              {notifications.map((n) => (
                <TouchableOpacity
                  key={n.id}
                  onPress={async () => {
                    if (!n.read) {
                      await markNotificationAsRead(n.id);
                      await loadAll();
                    }
                    navigation.navigate('Notifications');
                  }}
                  style={[styles.notifRow, !n.read && styles.notifUnread]}
                >
                  <Text style={styles.notifIcon}>{getNotificationIcon(n.type)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.notifTitle}>{n.title || 'Notification'}</Text>
                    <Text style={styles.notifMsg} numberOfLines={2}>
                      {n.message}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Card>
      </ScrollView>

      <CompanyDetailsModal
        visible={Boolean(selectedCompany)}
        company={selectedCompany}
        onClose={() => setSelectedCompany(null)}
        onOpenFullProfile={(userId) => navigation.navigate('CompanyProfile', { userId })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: 14, paddingBottom: 28 },
  welcomeCard: { gap: 8 },
  welcomeTitle: { fontSize: 22, fontWeight: '800', color: Colors.navy },
  welcomeSub: { fontSize: 13.5, color: Colors.slate500, lineHeight: 19 },
  quickRow: { gap: 8, paddingTop: 6 },
  quickBtn: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  quickBtnPrimary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  quickBtnText: { fontSize: 13, fontWeight: '700', color: Colors.navy },
  quickBtnTextPrimary: { fontSize: 13, fontWeight: '700', color: Colors.white },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48.4%', padding: 14, gap: 2 },
  kpiIcon: { fontSize: 20 },
  kpiNum: { fontSize: 24, fontWeight: '800', color: Colors.navy },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: Colors.slate500 },
  sectionCard: { gap: 12 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
  },
  searchIcon: { fontSize: 14, marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14, color: Colors.navy },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.slate200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: { fontSize: 12, color: Colors.slate700, fontWeight: '700' },
  companyList: { gap: 12 },
  companyCard: {
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 14,
    gap: 10,
  },
  companyTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  companyAvatar: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyAvatarText: { fontSize: 15, fontWeight: '800', color: Colors.primary },
  companyTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  companyName: { fontSize: 15, fontWeight: '700', color: Colors.navy },
  companyOwner: { fontSize: 12.5, color: Colors.slate500 },
  specRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  companyAbout: { fontSize: 12.5, color: Colors.slate600, lineHeight: 18 },
  companyDetailsBox: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 3,
  },
  detailLine: { fontSize: 12.5, color: Colors.slate700 },
  companyActions: { flexDirection: 'row', gap: 8 },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: Colors.slate100,
    borderRadius: Radii.md,
    padding: 3,
    gap: 3,
  },
  tabBtn: { flex: 1, paddingVertical: 7, borderRadius: Radii.sm, alignItems: 'center' },
  tabBtnActive: { backgroundColor: Colors.white },
  tabText: { fontSize: 12, fontWeight: '600', color: Colors.slate600 },
  tabTextActive: { color: Colors.primary, fontWeight: '700' },
  quoteCard: {
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 12,
    gap: 8,
  },
  quoteTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  quoteCompany: { fontSize: 14.5, fontWeight: '700', color: Colors.navy },
  quoteReq: { fontSize: 12.5, color: Colors.primary, fontWeight: '600' },
  quoteMeta: { fontSize: 12.5, color: Colors.slate600, fontWeight: '600' },
  quoteActions: { flexDirection: 'row', gap: 8 },
  notifRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.slate200,
    backgroundColor: Colors.white,
  },
  notifUnread: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  notifIcon: { fontSize: 18 },
  notifTitle: { fontSize: 13.5, fontWeight: '700', color: Colors.navy },
  notifMsg: { fontSize: 12.5, color: Colors.slate600, marginTop: 2 },
  smallEmpty: { fontSize: 13, color: Colors.slate500, textAlign: 'center', paddingVertical: 10 },
});

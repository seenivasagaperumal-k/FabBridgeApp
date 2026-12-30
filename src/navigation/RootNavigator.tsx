import React from 'react';
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme/colors';
import { LoadingView } from '../components/CommonUI';
import { AppStackParamList, AuthStackParamList } from './types';

// Auth screens
import { LandingScreen } from '../screens/auth/LandingScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';

// Customer screens
import { CustomerDashboardScreen } from '../screens/customer/CustomerDashboardScreen';
import { PostRequirementScreen } from '../screens/customer/PostRequirementScreen';
import { MyRequirementsScreen } from '../screens/customer/MyRequirementsScreen';
import { ReceivedQuotationsScreen } from '../screens/customer/ReceivedQuotationsScreen';

// Company screens
import { CompanyDashboardScreen } from '../screens/company/CompanyDashboardScreen';
import { MarketplaceScreen } from '../screens/company/MarketplaceScreen';
import { SubmitQuotationScreen } from '../screens/company/SubmitQuotationScreen';
import { SubmittedQuotationsScreen } from '../screens/company/SubmittedQuotationsScreen';
import { ProductsScreen } from '../screens/company/ProductsScreen';

// Shared screens
import { CompaniesDirectoryScreen } from '../screens/shared/CompaniesDirectoryScreen';
import { CompanyProfileScreen } from '../screens/shared/CompanyProfileScreen';
import { ServicesScreen } from '../screens/shared/ServicesScreen';
import { TrackingScreen } from '../screens/shared/TrackingScreen';
import { NotificationsScreen } from '../screens/shared/NotificationsScreen';
import { ProfileScreen } from '../screens/shared/ProfileScreen';
import { SettingsScreen } from '../screens/shared/SettingsScreen';

// Admin screens
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { AdminUsersScreen } from '../screens/admin/AdminUsersScreen';
import { AdminRequirementsScreen } from '../screens/admin/AdminRequirementsScreen';
import { AdminQuotationsScreen } from '../screens/admin/AdminQuotationsScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tab = createBottomTabNavigator();

function TabIcon({ emoji }: { emoji: string }) {
  return <Text style={{ fontSize: 18 }}>{emoji}</Text>;
}

function CustomerTabs() {
  const { unreadCount } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.slate500,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopColor: Colors.slate200,
          height: 60,
          paddingBottom: 6,
          paddingTop: 4,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={CustomerDashboardScreen}
        options={{ title: 'Dashboard', tabBarIcon: () => <TabIcon emoji="🏠" /> }}
      />
      <Tab.Screen
        name="CompaniesTab"
        component={CompaniesDirectoryScreen}
        options={{ title: 'Companies', tabBarIcon: () => <TabIcon emoji="🏢" /> }}
      />
      <Tab.Screen
        name="MarketTab"
        component={MarketplaceScreen}
        options={{ title: 'Market', tabBarIcon: () => <TabIcon emoji="🌐" /> }}
      />
      <Tab.Screen
        name="AlertsTab"
        component={NotificationsScreen}
        options={{
          title: 'Alerts',
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarIcon: () => <TabIcon emoji="🔔" />,
        }}
      />
      <Tab.Screen
        name="MoreTab"
        component={SettingsScreen}
        options={{ title: 'More', tabBarIcon: () => <TabIcon emoji="⚙️" /> }}
      />
    </Tab.Navigator>
  );
}

function CompanyTabs() {
  const { unreadCount } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.slate500,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopColor: Colors.slate200,
          height: 60,
          paddingBottom: 6,
          paddingTop: 4,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={CompanyDashboardScreen}
        options={{ title: 'Dashboard', tabBarIcon: () => <TabIcon emoji="🏠" /> }}
      />
      <Tab.Screen
        name="MarketTab"
        component={MarketplaceScreen}
        options={{ title: 'Market', tabBarIcon: () => <TabIcon emoji="🌐" /> }}
      />
      <Tab.Screen
        name="TrackingTab"
        component={TrackingScreen}
        options={{ title: 'Tracking', tabBarIcon: () => <TabIcon emoji="🏭" /> }}
      />
      <Tab.Screen
        name="AlertsTab"
        component={NotificationsScreen}
        options={{
          title: 'Alerts',
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarIcon: () => <TabIcon emoji="🔔" />,
        }}
      />
      <Tab.Screen
        name="MoreTab"
        component={SettingsScreen}
        options={{ title: 'More', tabBarIcon: () => <TabIcon emoji="⚙️" /> }}
      />
    </Tab.Navigator>
  );
}

function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.slate500,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopColor: Colors.slate200,
          height: 60,
          paddingBottom: 6,
          paddingTop: 4,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="AdminHome"
        component={AdminDashboardScreen}
        options={{ title: 'Admin', tabBarIcon: () => <TabIcon emoji="🛡️" /> }}
      />
      <Tab.Screen
        name="AdminUsersTab"
        component={AdminUsersScreen}
        options={{ title: 'Users', tabBarIcon: () => <TabIcon emoji="👥" /> }}
      />
      <Tab.Screen
        name="AdminReqsTab"
        component={AdminRequirementsScreen}
        options={{ title: 'RFQs', tabBarIcon: () => <TabIcon emoji="📋" /> }}
      />
      <Tab.Screen
        name="AdminQuotesTab"
        component={AdminQuotationsScreen}
        options={{ title: 'Quotes', tabBarIcon: () => <TabIcon emoji="📨" /> }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { user, role, loading } = useAuth();

  if (loading) {
    return <LoadingView label="Starting FabBridge..." />;
  }

  return (
    <NavigationContainer>
      {!user || !role ? (
        <AuthStack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: Colors.white },
            headerTintColor: Colors.navy,
            headerTitleStyle: { fontWeight: '700' },
          }}
        >
          <AuthStack.Screen name="Landing" component={LandingScreen} options={{ headerShown: false }} />
          <AuthStack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign In' }} />
          <AuthStack.Screen name="Register" component={RegisterScreen} options={{ title: 'Create Account' }} />
        </AuthStack.Navigator>
      ) : (
        <AppStack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: Colors.white },
            headerTintColor: Colors.navy,
            headerTitleStyle: { fontWeight: '700' },
          }}
        >
          <AppStack.Screen
            name="MainTabs"
            component={role === 'admin' ? AdminTabs : role === 'company' ? CompanyTabs : CustomerTabs}
            options={{ headerShown: false }}
          />
          <AppStack.Screen name="CompaniesDirectory" component={CompaniesDirectoryScreen} options={{ title: 'Find Companies' }} />
          <AppStack.Screen name="CompanyProfile" component={CompanyProfileScreen} options={{ title: 'Company Profile' }} />
          <AppStack.Screen name="PostRequirement" component={PostRequirementScreen} options={{ title: 'Post Requirement' }} />
          <AppStack.Screen name="MyRequirements" component={MyRequirementsScreen} options={{ title: 'My Requirements' }} />
          <AppStack.Screen name="ReceivedQuotations" component={ReceivedQuotationsScreen} options={{ title: 'Received Quotations' }} />
          <AppStack.Screen name="SubmittedQuotations" component={SubmittedQuotationsScreen} options={{ title: 'Submitted Quotations' }} />
          <AppStack.Screen name="SubmitQuotation" component={SubmitQuotationScreen} options={{ title: 'Submit Quotation' }} />
          <AppStack.Screen name="Products" component={ProductsScreen} options={{ title: 'My Products' }} />
          <AppStack.Screen name="Services" component={ServicesScreen} options={{ title: 'Services' }} />
          <AppStack.Screen name="Tracking" component={TrackingScreen} options={{ title: 'Manufacturing Tracking' }} />
          <AppStack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
          <AppStack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Edit Profile' }} />
          <AppStack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
          <AppStack.Screen name="AdminUsers" component={AdminUsersScreen} options={{ title: 'Manage Users' }} />
          <AppStack.Screen name="AdminRequirements" component={AdminRequirementsScreen} options={{ title: 'All Requirements' }} />
          <AppStack.Screen name="AdminQuotations" component={AdminQuotationsScreen} options={{ title: 'All Quotations' }} />
        </AppStack.Navigator>
      )}
    </NavigationContainer>
  );
}

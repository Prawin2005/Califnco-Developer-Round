import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  USER_ROLES,
  canAccessWholesalePricing,
} from './constants/schema';
import {
  ensureCustomerProfileIfMissing,
  friendlyFirebaseError,
  onAuthStateChanged,
  signOut,
  watchUserProfile,
} from './services/authService';
import { CartProvider, useCart } from './services/cartService';
import { watchUserNotifications } from './services/notificationService';
import { ThemeProvider, useTheme } from './theme/theme';
import { CenteredState, NotificationsBell } from './components/CommonUi';
import { AuthScreen } from './screens/AuthScreen';
import { CatalogScreen } from './screens/CatalogScreen';
import { ProductDetailsScreen } from './screens/ProductDetailsScreen';
import { CartScreen } from './screens/CartScreen';
import { AddressPickerScreen } from './screens/AddressPickerScreen';
import { CheckoutScreen } from './screens/CheckoutScreen';
import { OrdersScreen } from './screens/OrdersScreen';
import { OrderDetailsScreen } from './screens/OrderDetailsScreen';
import { ServiceBookingScreen } from './screens/ServiceBookingScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { DealerGateScreen } from './screens/DealerGateScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function makeTabIcon(emoji) {
  return function TabIcon() {
    return <Text style={{ fontSize: 17 }}>{emoji}</Text>;
  };
}

const SHOP_ICON = makeTabIcon('🛍️');
const CART_ICON = makeTabIcon('🛒');
const ORDERS_ICON = makeTabIcon('📦');
const SERVICE_ICON = makeTabIcon('🔧');
const PROFILE_ICON = makeTabIcon('👤');
const STATUS_ICON = makeTabIcon('⏳');
const WHOLESALE_ICON = makeTabIcon('🏬');
const TRUCK_ICON = makeTabIcon('🚚');

function HeaderActions({ notifications }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <NotificationsBell notifications={notifications} />
      <TouchableOpacity
        onPress={() => signOut()}
        style={{ paddingHorizontal: 8, paddingVertical: 4 }}
      >
        <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12.5 }}>
          Sign Out
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function CustomerTabs({ user, notifications }) {
  const { colors } = useTheme();
  const cart = useCart();

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: '#FFFFFF',
        headerRight: () => <HeaderActions notifications={notifications} />,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tab.Screen
        name="Shop"
        options={{
          title: 'Califnco Pure Water',
          tabBarLabel: 'Shop',
          tabBarIcon: SHOP_ICON,
        }}
      >
        {(props) => <CatalogScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen
        name="Cart"
        options={{
          title: 'Shopping Cart',
          tabBarBadge: cart.totalUnits > 0 ? cart.totalUnits : undefined,
          tabBarIcon: CART_ICON,
        }}
        component={CartScreen}
      />
      <Tab.Screen
        name="Orders"
        options={{
          title: 'My Orders',
          tabBarIcon: ORDERS_ICON,
        }}
      >
        {(props) => <OrdersScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen
        name="Service"
        options={{
          title: 'Service Booking',
          tabBarIcon: SERVICE_ICON,
        }}
      >
        {(props) => <ServiceBookingScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen
        name="Profile"
        options={{
          title: 'Profile',
          tabBarIcon: PROFILE_ICON,
        }}
      >
        {() => <ProfileScreen user={user} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function DealerTabs({ user, notifications }) {
  const { colors } = useTheme();
  const cart = useCart();
  const approved = canAccessWholesalePricing(user);

  const screenOptions = {
    headerStyle: { backgroundColor: colors.primary },
    headerTintColor: '#FFFFFF',
    headerRight: () => <HeaderActions notifications={notifications} />,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarStyle: {
      backgroundColor: colors.card,
      borderTopColor: colors.border,
    },
  };

  if (!approved) {
    return (
      <Tab.Navigator screenOptions={screenOptions}>
        <Tab.Screen
          name="Status"
          options={{
            title: 'Califnco Dealer',
            tabBarIcon: STATUS_ICON,
          }}
        >
          {() => <DealerGateScreen user={user} />}
        </Tab.Screen>
        <Tab.Screen
          name="Profile"
          options={{
            title: 'Profile',
            tabBarIcon: PROFILE_ICON,
          }}
        >
          {() => <ProfileScreen user={user} />}
        </Tab.Screen>
      </Tab.Navigator>
    );
  }

  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen
        name="Wholesale"
        options={{
          title: 'Califnco Dealer',
          tabBarIcon: WHOLESALE_ICON,
        }}
      >
        {(props) => <CatalogScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen
        name="BulkOrder"
        options={{
          title: 'Bulk Order Cart',
          tabBarLabel: 'Bulk Order',
          tabBarBadge: cart.totalUnits > 0 ? cart.totalUnits : undefined,
          tabBarIcon: ORDERS_ICON,
        }}
        component={CartScreen}
      />
      <Tab.Screen
        name="Orders"
        options={{
          title: 'Dealer Orders',
          tabBarIcon: TRUCK_ICON,
        }}
      >
        {(props) => <OrdersScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen
        name="Profile"
        options={{
          title: 'Profile',
          tabBarIcon: PROFILE_ICON,
        }}
      >
        {() => <ProfileScreen user={user} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function AdminMobileNotice({ user }) {
  return (
    <CenteredState
      title={`Signed in as Admin (${user.name})`}
      subtitle="Admin operations (live orders, dealer approval, service desk) live in the React Web Admin Panel."
      actionLabel="Sign Out"
      onAction={() => signOut()}
    />
  );
}

function AuthenticatedNavigator({ user }) {
  const { colors } = useTheme();
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const unsub = watchUserNotifications(user.uid, setNotifications);
    return () => unsub();
  }, [user.uid]);

  if (user.role === USER_ROLES.ADMIN) {
    return <AdminMobileNotice user={user} />;
  }

  return (
    <CartProvider user={user}>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: colors.primary },
            headerTintColor: '#FFFFFF',
          }}
        >
          <Stack.Screen name="Tabs" options={{ headerShown: false }}>
            {() =>
              user.role === USER_ROLES.DEALER ? (
                <DealerTabs user={user} notifications={notifications} />
              ) : (
                <CustomerTabs user={user} notifications={notifications} />
              )
            }
          </Stack.Screen>
          <Stack.Screen
            name="ProductDetails"
            options={{ title: 'Product Details' }}
          >
            {(props) => <ProductDetailsScreen {...props} user={user} />}
          </Stack.Screen>
          <Stack.Screen name="Checkout" options={{ title: 'Checkout' }}>
            {(props) => <CheckoutScreen {...props} user={user} />}
          </Stack.Screen>
          <Stack.Screen
            name="AddressPicker"
            options={{ title: 'Select Delivery Location' }}
            component={AddressPickerScreen}
          />
          <Stack.Screen
            name="OrderDetails"
            options={{ title: 'Order Details' }}
            component={OrderDetailsScreen}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </CartProvider>
  );
}

function AuthSessionRouter() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(undefined);
  const [profileError, setProfileError] = useState(null);
  const [creatingProfile, setCreatingProfile] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged((user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(undefined);
        setProfileError(null);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return undefined;
    setProfile(undefined);
    setProfileError(null);
    const unsub = watchUserProfile(
      firebaseUser.uid,
      (docData) => {
        setProfile(docData);
        setProfileError(null);
      },
      (err) => {
        setProfileError(friendlyFirebaseError(err));
      },
    );
    return () => unsub();
  }, [firebaseUser]);

  if (!authReady) {
    return (
      <CenteredState
        loading
        title="Starting Califnco..."
        subtitle="Checking authentication session"
      />
    );
  }

  if (!firebaseUser) {
    return <AuthScreen />;
  }

  if (profileError) {
    return (
      <CenteredState
        title="Profile Error"
        subtitle={profileError}
        actionLabel="Sign Out"
        onAction={() => signOut()}
      />
    );
  }

  if (profile === undefined) {
    return (
      <CenteredState
        loading
        title="Loading Profile..."
        subtitle="Fetching role and account permissions"
      />
    );
  }

  if (profile === null) {
    return (
      <CenteredState
        title="Complete Profile Setup"
        subtitle={`Login succeeded, but no Firestore profile exists for ${
          firebaseUser.email || firebaseUser.uid
        }.`}
        actionLabel={
          creatingProfile ? 'Creating...' : 'Create Customer Profile'
        }
        onAction={async () => {
          if (creatingProfile) return;
          setCreatingProfile(true);
          try {
            await ensureCustomerProfileIfMissing(firebaseUser);
          } catch (err) {
            setProfileError(friendlyFirebaseError(err));
          } finally {
            setCreatingProfile(false);
          }
        }}
      />
    );
  }

  return <AuthenticatedNavigator user={profile} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthSessionRouter />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

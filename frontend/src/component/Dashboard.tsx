import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Alert,
  BackHandler,
  Image,
} from 'react-native';

import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config/api';
import ShowAppAlert from './ShowAppAlert';
import ChallanDetails from './ChallanDetails';

type Challan = {
  _id: string;
  challanNumber: string;

  client?: {
    _id?: string;
    name?: string;
    mobile?: string;
  } | null;

  Client?: {
    _id?: string;
    name?: string;
  } | null;

  clientName?: string;
  date: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount?: number;
};

type UserData = {
  name: string;
  mobile: string;
  _id?: string;
  id?: string;
};

type AlertType = 'success' | 'error';

const Dashboard = () => {
  const navigation = useNavigation<any>();

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userName, setUserName] = useState('');
  const [user, setUser] = useState<UserData | null>(null);

  const [summary, setSummary] = useState({
    allChallans: 0,
    pendingPayment: 0,
    totalPayment: 0,
    clearPayment: 0,
  });

  const [pendingChallans, setPendingChallans] = useState<Challan[]>([]);

  // Custom alert state (same ShowAppAlert component used on the Client screen)
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState<AlertType>('error');
  const [alertButtonText, setAlertButtonText] = useState('Got it');
  const [alertCancelText, setAlertCancelText] = useState<string | undefined>();
  const [alertCallback, setAlertCallback] = useState<() => void>(() => {});

  const showAppAlert = useCallback((
    title: string,
    message: string,
    type: AlertType = 'error',
    buttonText = 'Got it',
    callback?: () => void,
    cancelText?: string,
  ) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertType(type);
    setAlertButtonText(buttonText);
    setAlertCallback(() => callback || (() => {}));
    setAlertCancelText(cancelText);
    setAlertVisible(true);
  }, []);

  const closeAppAlert = () => {
    setAlertVisible(false);
    setAlertCancelText(undefined);
  };

  const handleAlertPress = () => {
    const callback = alertCallback;
    closeAppAlert();
    callback();
  };

  // TIME-BASED GREETING
  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) {
      return 'Good Morning';
    } else if (hour >= 12 && hour < 17) {
      return 'Good Afternoon';
    } else if (hour >= 17 && hour < 21) {
      return 'Good Evening';
    } else {
      return 'Good Night';
    }
  };

  // LOAD LOGGED-IN USER PROFILE
  const loadUserProfile = async () => {
    try {
      const token = await AsyncStorage.getItem('token');

      if (!token) return;

      const response = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        console.log('Profile error:', data.message);
        return;
      }

      const profileName = data.user?.name || data.name || '';

      setUserName(profileName);

      setUser({
        name: profileName,
        mobile: data.user?.mobile || data.mobile || '',
      });
    } catch (error: any) {
      console.log('Profile loading error:', error.message);
    }
  };

  // LOAD DASHBOARD DATA
  const loadDashboard = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        Alert.alert('Session expired', 'Please log in again.');

        navigation.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        });

        return;
      }

      const response = await fetch(`${API_URL}/api/dashboard`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Dashboard loading failed');
      }

      setSummary({
        allChallans: data.summary?.allChallans ?? 0,
        pendingPayment: data.summary?.pendingPayment ?? 0,
        totalPayment: data.summary?.totalPayment ?? 0,
        clearPayment: data.summary?.clearPayment ?? 0,
      });

      console.log(
        'PENDING CHALLANS:',
        JSON.stringify(data.pendingChallans, null, 2),
      );

      setPendingChallans(data.pendingChallans ?? []);
    } catch (error: any) {
      console.log('Dashboard error:', error.message);
      Alert.alert('Error', 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigation]);

  // Automatically load dashboard data whenever this screen becomes active.
  // This also refreshes the dashboard when returning from Challan or Clients.
  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadDashboard();
      loadUserProfile();
    }, [loadDashboard]),
  );

  // Handle Android physical back button on Dashboard
  useFocusEffect(
    useCallback(() => {
      const backAction = () => {
        showAppAlert(
          'Exit App',
          'Are you sure you want to exit?',
          'error',
          'Exit',
          () => BackHandler.exitApp(),
          'Cancel',
        );

        return true;
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction,
      );

      return () => backHandler.remove();
    }, [showAppAlert]),
  );

  // PULL TO REFRESH
  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
    loadUserProfile();
  };

  // FORMAT AMOUNT
  const formatAmount = (amount: number) => {
    return '₹' + Number(amount || 0).toLocaleString('en-IN');
  };

  // SEARCH FILTER
  const filteredChallans = pendingChallans.filter(item => {
    const query = search.trim().toLowerCase();

    const clientName =
      item.client?.name || item.Client?.name || item.clientName || '';

    return (
      clientName.toLowerCase().includes(query) ||
      item.challanNumber?.toLowerCase().includes(query)
    );
  });

  // OPEN SELECTED CHALLAN DETAILS
  const openChallanDetails = (challan: Challan) => {
    navigation.navigate('Challan', {
      selectedChallanId: challan._id,
    });
  };

  // SUMMARY CARDS
  const summaryCards = [
    {
      title: 'All Challans',
      value: summary.allChallans.toLocaleString('en-IN'),
      icon: '▤',
      color: '#A78BFA',
    },
    {
      title: 'Pending Payment',
      value: formatAmount(summary.pendingPayment),
      icon: '◷',
      color: '#FBBF24',
    },
    {
      title: 'Total Payment',
      value: formatAmount(summary.totalPayment),
      icon: '₹',
      color: '#A78BFA',
    },
    {
      title: 'Clear Payment',
      value: formatAmount(summary.clearPayment),
      icon: '✓',
      color: '#34D399',
    },
  ];

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <SafeAreaProvider>
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#A78BFA"
            colors={['#7C3AED']}
          />
        }
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../assets/Somubook Invoice & Book Logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>

            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>{getGreeting()} 👋</Text>

              <Text style={styles.headerSubtitle}>
                {userName
                  ? `${userName}, welcome back!`
                  : 'Manage your business'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => navigation.navigate('Profile')}
              activeOpacity={0.8}
            >
              <Text style={styles.profileIcon}>●</Text>
              <Text style={styles.profileText}>Profile</Text>
            </TouchableOpacity>
          </View>

          {/* SEARCH */}
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>

            <TextInput
              style={styles.searchInput}
              placeholder="Search Pending challan..."
              placeholderTextColor="#6B7280"
              value={search}
              onChangeText={setSearch}
            />
          </View>

          {/* ACTION BUTTONS */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => navigation.navigate('Challan')}
              activeOpacity={0.8}
            >
              <Text style={styles.actionText}>All Challan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => navigation.navigate('Clients')}
              activeOpacity={0.8}
            >
              <Text style={styles.actionText}>Client</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* PAYMENT OVERVIEW */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Overview</Text>

          <View style={styles.summaryGrid}>
            {summaryCards.map((item, index) => (
              <View key={index} style={styles.summaryCard}>
                <View
                  style={[styles.summaryIcon, { backgroundColor: '#25203B' }]}
                >
                  <Text style={{ color: item.color, fontSize: 20 }}>
                    {item.icon}
                  </Text>
                </View>

                <Text style={styles.summaryValue}>{item.value}</Text>

                <Text style={styles.summaryTitle}>{item.title}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* PENDING CHALLANS */}
        <View style={styles.section}>
          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>Pending Challans</Text>

            {/* <TouchableOpacity onPress={() => navigation.navigate('Challan')}>
              <Text style={styles.viewAll}>View All →</Text>
            </TouchableOpacity> */}
          </View>

          {loading ? (
            <ActivityIndicator
              size="large"
              color="#A78BFA"
              style={{ marginTop: 25 }}
            />
          ) : filteredChallans.length === 0 ? (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconBox}>
                <Text style={styles.emptyIcon}>▤</Text>
              </View>

              <Text style={styles.emptyTitle}>No Pending Challans</Text>

              <Text style={styles.emptyText}>
                Your pending challans will appear here after you create your
                first challan.
              </Text>

              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('CreateChallan')}
              >
                <Text style={styles.emptyButtonText}>+ Create Challan</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredChallans.map(challan => {
              const pending =
                challan.pendingAmount ??
                Math.max(challan.totalAmount - challan.paidAmount, 0);

              const clientName =
                challan.client?.name ||
                challan.Client?.name ||
                challan.clientName ||
                'Unknown Client';

              return (
                <TouchableOpacity
                  key={challan._id}
                  style={styles.challanCard}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('ChallanDetails', { challanId: challan._id })}
                >
                  <View style={styles.challanTop}>
                    <View>
                      <Text style={styles.clientName}>{clientName}</Text>

                      <Text style={styles.challanId}>
                        {challan.challanNumber}
                      </Text>
                    </View>

                    <Text style={styles.pendingBadge}>Pending</Text>
                  </View>

                  <View style={styles.challanBottom}>
                    <Text style={styles.challanDate}>
                      {new Date(challan.date).toLocaleDateString('en-IN')}
                    </Text>

                    <Text style={styles.challanAmount}>
                      {formatAmount(pending)}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Somu • Manage your business easily
          </Text>
        </View>
      </ScrollView>

      {/* Custom exit confirmation alert */}
      <ShowAppAlert
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        type={alertType}
        buttonText={alertButtonText}
        cancelText={alertCancelText}
        onPress={handleAlertPress}
        onCancel={closeAppAlert}
        onClose={closeAppAlert}
      />
    </SafeAreaView>
    </SafeAreaProvider>
  );
};

export default Dashboard;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B16',
  },

  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 25,
  },

  // HEADER
  header: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 10,
  },

  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom:-5,
  },

  logoImage: {
    width: 50,
    height: 50,
    // alignSelf: 'center',
  },

  headerTitleContainer: {
    flex: 1,
    marginLeft: 13,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: 'bold',
  },

  headerSubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 3,
  },

  profileButton: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },

  profileIcon: {
    color: '#A78BFA',
    fontSize: 17,
  },

  profileText: {
    color: '#FFFFFF',
    fontSize: 10,
    marginTop: 3,
  },

  // SEARCH
  searchBox: {
    height: 52,
    backgroundColor: '#111827',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#293044',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 15,
  },

  searchIcon: {
    color: '#A78BFA',
    fontSize: 23,
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    paddingVertical: 0,
  },

  // ACTION BUTTONS
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },

  actionButton: {
    flex: 1,
    height: 50,
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  actionIcon: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },

  actionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  // SECTIONS
  section: {
    paddingHorizontal: 20,
    marginTop: 25,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 15,
  },

  // SUMMARY CARDS
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },

  summaryCard: {
    width: '48%',
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#293044',
  },

  summaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  summaryTitle: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 6,
  },

  // PENDING CHALLANS
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  viewAll: {
    color: '#A78BFA',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  challanCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#293044',
  },

  challanTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  clientName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  challanId: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 5,
  },

  pendingBadge: {
    color: '#FBBF24',
    backgroundColor: '#332817',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    fontSize: 11,
    fontWeight: 'bold',
    overflow: 'hidden',
  },

  challanBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 17,
    alignItems: 'center',
  },

  challanDate: {
    color: '#9CA3AF',
    fontSize: 12,
  },

  challanAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#A78BFA',
  },

  // EMPTY STATE
  emptyBox: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 25,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#293044',
  },

  emptyIconBox: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: '#25203B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  emptyIcon: {
    fontSize: 30,
    color: '#A78BFA',
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  emptyText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
  },

  emptyButton: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 18,
  },

  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  // FOOTER
  footer: {
    alignItems: 'center',
    marginTop: 30,
    paddingBottom: 10,
  },

  footerText: {
    color: '#6B7280',
    fontSize: 11,
  },
});

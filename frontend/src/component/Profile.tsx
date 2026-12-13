import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  ScrollView,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';

import { API_URL } from '../config/api';
import type { RootStackParamList } from '../navigator/AppNavigation';
import ShowAppAlert from './ShowAppAlert';

type UserData = {
  name: string;
  mobile: string;
  _id?: string;
  id?: string;
};

type AlertType = 'success' | 'error';

export default function Profile() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  // CUSTOM ALERT STATES
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState<AlertType>('error');
  const [alertButtonText, setAlertButtonText] = useState('Got it');
  const [alertCancelText, setAlertCancelText] = useState('');
  const [alertAction, setAlertAction] = useState<'none' | 'logout'>('none');

  const showAppAlert = (
    title: string,
    message: string,
    type: AlertType = 'error',
    action: 'none' | 'logout' = 'none',
    cancelText = '',
    buttonText = 'Got it',
  ) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertType(type);
    setAlertAction(action);
    setAlertCancelText(cancelText);
    setAlertButtonText(buttonText);
    setAlertVisible(true);
  };

  const closeAppAlert = () => {
    setAlertVisible(false);
    setAlertAction('none');
    setAlertCancelText('');
  };

  // ALERT BUTTON ACTION
  const handleAlertPress = async () => {
    const action = alertAction;

    closeAppAlert();

    if (action === 'logout') {
      try {
        await AsyncStorage.removeItem('token');
        await AsyncStorage.removeItem('user');

        navigation.reset({
          index: 0,
          routes: [{ name: 'SignIn' }],
        });
      } catch (error) {
        console.log('Logout error:', error);

        showAppAlert(
          'Logout Failed',
          'Unable to logout. Please try again.',
          'error',
        );
      }
    }
  };

  // LOAD PROFILE
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const token = await AsyncStorage.getItem('token');

        if (!token) {
          throw new Error('Login session expired. Please login again.');
        }

        const response = await fetch(`${API_URL}/api/auth/profile`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json();

        console.log('Profile response:', data);

        if (!response.ok) {
          throw new Error(data.message || 'Could not load profile');
        }

        setUser(data.user);

      } catch (error: any) {
        showAppAlert(
          'Profile Error',
          error.message || 'Unable to load your profile.',
          'error',
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  // LOGOUT CONFIRMATION
  const logout = () => {
    showAppAlert(
      'Logout',
      'Are you sure you want to logout from your account?',
      'error',
      'logout',
      'Cancel',
      'Logout',
    );
  };

  const userInitial = user?.name
    ? user.name.charAt(0).toUpperCase()
    : 'U';

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >

        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.title}>My Profile</Text>

          <View style={styles.headerSpacer} />
        </View>

        {/* PROFILE AVATAR */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {userInitial}
            </Text>
          </View>

          <Text style={styles.userName}>
            {loading ? 'Loading...' : user?.name || 'User'}
          </Text>

          <Text style={styles.subtitle}>
            Manage your account information
          </Text>

          <View style={styles.activeBadge}>
            <View style={styles.activeDot} />
            <Text style={styles.activeText}>Active Account</Text>
          </View>
        </View>

        {/* PERSONAL INFORMATION */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Personal Information
          </Text>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#A78BFA" />
              <Text style={styles.loadingText}>
                Loading profile...
              </Text>
            </View>
          ) : (
            <>
              {/* NAME */}
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Text style={styles.iconText}>♙</Text>
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.label}>Full Name</Text>
                  <Text style={styles.value}>
                    {user?.name || 'Not provided'}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              {/* MOBILE */}
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Text style={styles.iconText}>☎</Text>
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.label}>Mobile Number</Text>
                  <Text style={styles.value}>
                    {user?.mobile || 'Not provided'}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              
            </>
          )}
        </View>

        

        {/* LOGOUT BUTTON */}
        <TouchableOpacity
          style={styles.logout}
          onPress={logout}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutIcon}>⇥</Text>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          Somu • Manage your business easily
        </Text>

      </ScrollView>

      {/* CUSTOM ALERT */}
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
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#080B16',
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 30,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    alignItems: 'center',
    justifyContent: 'center',
  },

  backIcon: {
    color: '#FFFFFF',
    fontSize: 32,
    lineHeight: 35,
  },

  title: {
    fontSize: 21,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  headerSpacer: {
    width: 42,
  },

  profileSection: {
    alignItems: 'center',
    marginBottom: 30,
  },

  avatar: {
    width: 95,
    height: 95,
    borderRadius: 48,
    backgroundColor: '#7C3AED',
    borderWidth: 4,
    borderColor: '#35205D',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  avatarText: {
    fontSize: 40,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  userName: {
    fontSize: 23,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    marginTop: 7,
  },

  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#123329',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 14,
  },

  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#34D399',
    marginRight: 7,
  },

  activeText: {
    color: '#34D399',
    fontSize: 11,
    fontWeight: '600',
  },

  card: {
    backgroundColor: '#111827',
    padding: 20,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#293044',
    marginBottom: 18,
  },

  cardTitle: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: 'bold',
    marginBottom: 20,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  infoIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: '#25203B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  iconText: {
    color: '#A78BFA',
    fontSize: 21,
  },

  infoContent: {
    flex: 1,
  },

  label: {
    color: '#9CA3AF',
    fontSize: 12,
  },

  value: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 5,
  },

  divider: {
    height: 1,
    backgroundColor: '#293044',
    marginVertical: 17,
  },

  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },

  loadingText: {
    color: '#9CA3AF',
    fontSize: 13,
    marginTop: 12,
  },

  securityText: {
    color: '#9CA3AF',
    fontSize: 13,
    lineHeight: 21,
  },

  logout: {
    backgroundColor: '#7C3AED',
    height: 54,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginTop: 10,
  },

  logoutIcon: {
    color: '#FFFFFF',
    fontSize: 20,
    marginRight: 10,
  },

  logoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  footer: {
    color: '#6B7280',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 25,
  },
});

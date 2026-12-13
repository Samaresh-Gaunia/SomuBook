import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  Alert,
  Pressable,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { API_URL } from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ShowAppAlert from './ShowAppAlert';

import { BackHandler, ToastAndroid } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

function SignIn() {
  const navigation = useNavigation<any>();

  const [loading, setLoading] = useState(false);
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Custom Alert Function
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState<'success' | 'error'>('error');
  const [alertButtonText, setAlertButtonText] = useState('Okk');
  const [alertCallback, setAlertCallback] = useState<() => void>(() => {});

  const showAppAlert = (
    title: string,
    message: string,
    type: 'success' | 'error' = 'error',
    buttonText = 'Okk',
    callback?: () => void,
  ) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertType(type);
    setAlertButtonText(buttonText);
    setAlertCallback(() => callback || (() => {}));
    setAlertVisible(true);
  };

  const closeAppAlert = () => {
    setAlertVisible(false);
    alertCallback();
  };

  // Login Function

  // const [phNumber, setPhNumber] = useState('');
  // const [password, setPassword] = useState('');
  //const [loading, setLoading] = useState(false);
  // const navigation = useNavigation<any>();

  useFocusEffect(
    useCallback(() => {
      const backAction = () => {
        ToastAndroid.show(
          'Please login or signup to continue',
          ToastAndroid.SHORT,
        );
        return true; // Prevent app from closing
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction,
      );

      return () => backHandler.remove();
    }, []),
  );

  async function handleLogin() {
    if (!mobile.trim() || !password) {
      showAppAlert(
        'Missing Information',
        'Please enter your mobile number and password.',
        'error',
      );
      return;
    }

    if (!/^\d{10}$/.test(mobile.trim())) {
      showAppAlert(
        'Invalid Number',
        'Enter a valid 10-digit mobile number.',
        'error',
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mobile: mobile.trim(),
          password,
        }),
      });

      const data = await response.json();

      // Account lockout and login errors
      if (!response.ok) {
        if (response.status === 423) {
          showAppAlert(
            'Account Temporarily Locked',
            data.message ||
              'Too many incorrect attempts. Try again in 10 minutes.',
            'error',
          );
        } else {
          showAppAlert(
            'Login Failed',
            data.message || 'Invalid mobile number or password.',
            'error',
          );
        }

        return;
      }

      // Check login token
      if (!data.token) {
        showAppAlert(
          'Login Error',
          'The server did not return a login token.',
          'error',
        );
        return;
      }

      // Save authentication token
      await AsyncStorage.setItem('token', data.token);

      setMobile('');
      setPassword('');

      // Show success alert and navigate to Dashboard
      showAppAlert(
        'Success',
        'Login successful!',
        'success',
        'Continue',
        () => {
          navigation.reset({
            index: 0,
            routes: [{ name: 'Dashboard' }],
          });
        },
      );
    } catch (error) {
      console.error('Login error:', error);

      showAppAlert(
        'Connection Error',
        'Cannot connect to the server. Please check your internet connection.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  }

  // Forgot Password
  // Forgot Password
  const handleForgotPassword = () => {
    showAppAlert(
      'Forgot Password',
      'Coming soon! For now, please contact support to reset your password.',
      'error',
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        // style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView
          contentContainerStyle={{
            // paddingBottom: 20,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={{ alignItems: 'center', marginBottom: 50, marginTop: 30 }}
          >
            {/* <Text style={styles.title}>Login</Text> */}
          </View>
          <View style={styles.card}>
            {/* SomuBook Logo */}
            <View style={styles.logoContainer}>
              <Image
                source={require('../assets/Somubook Invoice & Book Logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>

            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>
                Sign in to continue to your account
              </Text>
            </View>

            {/* Mobile Number */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Mobile Number</Text>

              <TextInput
                style={styles.input}
                placeholder="Enter mobile number"
                placeholderTextColor="#6B7280"
                keyboardType="phone-pad"
                value={mobile}
                onChangeText={setMobile}
                maxLength={10}
              />
            </View>

            {/* Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password"
                  placeholderTextColor="#6B7280"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />

                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Text style={styles.showText}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Forgot Password */}
            <TouchableOpacity
              style={styles.forgotButton}
              onPress={handleForgotPassword}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              style={[styles.loginButton, loading && { opacity: 0.6 }]}
              activeOpacity={0.8}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.loginText}>
                {loading ? 'Please wait...' : 'Login →'}
              </Text>
            </TouchableOpacity>

            {/* Sign Up */}
            <View style={styles.signUpContainer}>
              <Text style={styles.bottomText}>Don't have an account?</Text>

              <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
                <Text style={styles.SignUpButton}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Footer */}
          <Text style={styles.footer}>Secure Login • Your privacy matters</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* CUSTOM STYLISH ALERT MODAL */}
      <View>
        <ShowAppAlert
          visible={alertVisible}
          title={alertTitle}
          message={alertMessage}
          type={alertType}
          buttonText={alertButtonText}
          onPress={closeAppAlert}
          onClose={() => setAlertVisible(false)}
        />
      </View>
    </View>
  );
}

export default SignIn;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B16',
  },

  keyboard: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
  },

  card: {
    width: '90%',
    maxWidth: 430,
    alignSelf: 'center',
    padding: 28,
    borderRadius: 25,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    elevation: 12,
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
    // borderRadius: 50,
  },

  logoImage: {
    width: 100,
    height: 120,
    alignSelf: 'center',
    borderRadius: 48,
  },

  header: {
    alignItems: 'center',
    marginBottom: 35,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: 'bold',
    marginBottom: -10,
  },

  subtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 15,
  },

  inputGroup: {
    marginBottom: 22,
  },

  label: {
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },

  input: {
    height: 54,
    borderRadius: 12,
    paddingHorizontal: 15,
    backgroundColor: '#080B16',
    borderWidth: 1,
    borderColor: '#293044',
    color: '#FFFFFF',
    fontSize: 14,
  },

  passwordContainer: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#080B16',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#293044',
    paddingHorizontal: 15,
  },

  passwordInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },

  showText: {
    color: '#A78BFA',
    fontSize: 13,
    fontWeight: '600',
  },

  forgotButton: {
    alignSelf: 'flex-end',
    marginBottom: 25,
  },

  forgotText: {
    color: '#A78BFA',
    fontSize: 13,
    fontWeight: '500',
  },

  loginButton: {
    height: 54,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7C3AED',
  },

  loginText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  signUpContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },

  bottomText: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 25,
  },

  SignUpButton: {
    alignSelf: 'flex-end',
    color: '#A78BFA',
    fontSize: 15,
    fontWeight: '600',
  },

  footer: {
    color: '#6B7280',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 28,
  },

  // CUSTOM ALERT STYLES

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  alertBox: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#111827',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#293044',
    padding: 28,
    alignItems: 'center',
    elevation: 20,
  },

  alertIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  alertIconText: {
    fontSize: 36,
    fontWeight: 'bold',
  },

  alertTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },

  alertMessage: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 25,
  },

  alertButton: {
    width: '100%',
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  alertButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});

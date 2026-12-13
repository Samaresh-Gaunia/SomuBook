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
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { API_URL } from '../config/api';
import ShowAppAlert from './ShowAppAlert';

import { BackHandler, ToastAndroid } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

function SignUp() {
  const navigation = useNavigation<any>();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Custom Alert States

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

  useFocusEffect(
    useCallback(() => {
      const backAction = () => {
        navigation.navigate('Login');
        return true;
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction,
      );

      return () => backHandler.remove();
    }, [navigation]),
  );

  // Register Function
  const handleRegister = async () => {
    if (!name.trim() || !mobile.trim() || !password || !confirmPassword) {
      showAppAlert(
        'Missing Information',
        'Please fill in all fields to continue.',
        'error',
      );
      return;
    }

    if (mobile.length !== 10) {
      showAppAlert(
        'Invalid Mobile Number',
        'Please enter a valid 10 digit mobile number.',
        'error',
      );
      return;
    }

    if (password.length < 6) {
      showAppAlert(
        'Weak Password',
        'Password must contain at least 6 characters.',
        'error',
      );
      return;
    }

    if (password !== confirmPassword) {
      showAppAlert(
        'Password Mismatch',
        'Your passwords do not match. Please try again.',
        'error',
      );
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          mobile: mobile,
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        showAppAlert(
          'Registration Failed',
          data.message || 'Please try again.',
          'error',
        );
        return;
      }
      showAppAlert(
        'Success',
        'Registration successful!',
        'success',
        'Continue to Login',
        () => navigation.navigate('SignIn'), // Navigate to SignIn screen after alert is dismissed,
      );

      setName('');
      setMobile('');
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      showAppAlert(
        'Registration Failed',
        'An error occurred while registering. Please try again.',
        'error',
      );
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="always"
        > */}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView
          contentContainerStyle={{
            paddingBottom: 40,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
        >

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
              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>
                Sign up to get started with your account
              </Text>
            </View>

            {/* Full Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name</Text>

              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor="#6B7280"
                keyboardType="default"
                autoCapitalize="words"
                value={name}
                onChangeText={setName}
              />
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
                  placeholder="Create password"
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

            {/* Confirm Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm Password</Text>

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Confirm your password"
                  placeholderTextColor="#6B7280"
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />

                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <Text style={styles.showText}>
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Register Button */}
            <TouchableOpacity
              style={styles.loginButton}
              activeOpacity={0.8}
              onPress={handleRegister}
            >
              <Text style={styles.loginText}>Create Account →</Text>
            </TouchableOpacity>

            {/* Sign In */}

            <View style={styles.signUpContainer}>
              <Text style={styles.bottomText}>Don't have an account?</Text>

              <TouchableOpacity onPress={() => navigation.navigate('SignIn')}>
                <Text style={styles.SignUpButton}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Footer */}
          <Text style={styles.footer}>
            Secure Registration • Your privacy matters
          </Text>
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

export default SignUp;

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
    marginTop: 20,
    // borderRadius: 20,
  },

  logoImage: {
    width: 100,
    height: 120,
    alignSelf: 'center',
    borderRadius: 48,
  },

  header: {
    alignItems: 'center',
    marginBottom: 28,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 10,
  },

  inputGroup: {
    marginBottom: 19,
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

  loginButton: {
    height: 54,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7C3AED',
    marginTop: 8,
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
    color: '#A78BFA',
    fontSize: 14,
    fontWeight: '600',
  },

  footer: {
    color: '#6B7280',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 25,
  },
});

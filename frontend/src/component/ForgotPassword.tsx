
import React, {useState} from 'react';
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
  Image,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';

import {useNavigation} from '@react-navigation/native';
import axios from 'axios';

import {DefaultWidget} from '@msg91comm/sendotp-react-native';

import {API_URL} from '../config/api';
import {
  MSG91_WIDGET_ID,
  MSG91_TOKEN_AUTH,
} from '../config/msg91';

import ShowAppAlert from './ShowAppAlert';

type VerificationResult = {
  success: boolean;
  identifier?: string;
  message?: string;
};

function normalizeMobile(value: string) {
  let number = String(value || '').replace(/\D/g, '');

  if (number.startsWith('91') && number.length === 12) {
    number = number.substring(2);
  }

  return number;
}

function ForgotPassword() {
  const navigation = useNavigation<any>();

  const [mobile, setMobile] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [widgetVisible, setWidgetVisible] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  const [resetToken, setResetToken] = useState('');
  const [loading, setLoading] = useState(false);

  // Custom Alert States
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] =
    useState<'success' | 'error'>('error');

  const [alertButtonText, setAlertButtonText] = useState('Okk');
  const [alertCallback, setAlertCallback] =
    useState<() => void>(() => {});

  // Custom Alert Function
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

  // STEP 1: Open MSG91 OTP Widget
  const handleSendOTP = () => {
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      showAppAlert(
        'Invalid Number',
        'Please enter a valid 10-digit Indian mobile number.',
        'error',
      );
      return;
    }

    if (
      !MSG91_TOKEN_AUTH ||
      MSG91_TOKEN_AUTH === 'SomuBook' 
    ) {
      showAppAlert(
        'MSG91 Configuration Missing',
        'Please add your MSG91 OTP Widget token in src/config/msg91.ts.',
        'error',
      );
      return;
    }

    setWidgetVisible(true);
  };

  // STEP 2: MSG91 OTP verification completed
  const handleWidgetCompletion = async (
    result: VerificationResult,
  ) => {
    setWidgetVisible(false);

    if (!result?.success) {
      showAppAlert(
        'OTP Verification Failed',
        result?.message || 'OTP verification failed. Please try again.',
        'error',
      );
      return;
    }

    const enteredMobile = normalizeMobile(mobile);
    const verifiedMobile = normalizeMobile(result.identifier || '');

    if (!result.message) {
      showAppAlert(
        'Verification Error',
        'MSG91 did not return an access token. Please try again.',
        'error',
      );
      return;
    }

    if (!verifiedMobile || verifiedMobile !== enteredMobile) {
      showAppAlert(
        'Mobile Number Mismatch',
        'Please verify the same mobile number that you entered on this page.',
        'error',
      );
      return;
    }

    try {
      setLoading(true);

      // Verify MSG91 access token with SomuBook backend.
      const response = await axios.post(
        `${API_URL}/api/auth/forgot-password/verify-widget-token`,
        {
          accessToken: result.message,
        },
        {
          timeout: 20000,
        },
      );

      if (!response.data?.success || !response.data?.resetToken) {
        showAppAlert(
          'Verification Failed',
          response.data?.message ||
            'Unable to verify your mobile number.',
          'error',
        );
        return;
      }

      setResetToken(response.data.resetToken);
      setOtpVerified(true);

      showAppAlert(
        'OTP Verified',
        'Your mobile number has been verified successfully. You can now create a new password.',
        'success',
      );
    } catch (error: any) {
      console.error(
        'Widget verification error:',
        error.response?.data || error.message,
      );

      showAppAlert(
        'Verification Failed',
        error.response?.data?.message ||
          'Unable to verify your mobile number. Please try again.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Save new password
  const handleResetPassword = async () => {
    if (!resetToken) {
      showAppAlert(
        'Verification Required',
        'Please verify your mobile number again.',
        'error',
      );
      return;
    }

    if (!newPassword || !confirmPassword) {
      showAppAlert(
        'Missing Information',
        'Please enter and confirm your new password.',
        'error',
      );
      return;
    }

    if (newPassword.length < 6) {
      showAppAlert(
        'Weak Password',
        'Your password must contain at least 6 characters.',
        'error',
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      showAppAlert(
        'Password Mismatch',
        'New password and confirm password do not match.',
        'error',
      );
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_URL}/api/auth/forgot-password/reset-password`,
        {
          resetToken,
          newPassword,
          confirmPassword,
        },
        {
          timeout: 20000,
        },
      );

      if (response.data?.success) {
        setNewPassword('');
        setConfirmPassword('');
        setResetToken('');

        showAppAlert(
          'Password Changed',
          'Your password has been changed successfully. Please login with your new password.',
          'success',
          'Go to Login',
          () => {
            navigation.reset({
              index: 0,
              routes: [{name: 'Login'}],
            });
          },
        );
      } else {
        showAppAlert(
          'Password Reset Failed',
          response.data?.message || 'Unable to change your password.',
          'error',
        );
      }
    } catch (error: any) {
      console.error(
        'Reset password error:',
        error.response?.data || error.message,
      );

      showAppAlert(
        'Password Reset Failed',
        error.response?.data?.message ||
          'Unable to change your password. Please try again.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="light-content"
       
      />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">

          <View style={styles.card}>

            {/* Back Button */}
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={loading}>

              <Text style={styles.backText}>
                ← Back to Login
              </Text>
            </TouchableOpacity>

            {/* Logo */}
            <View style={styles.logoContainer}>
              <Image
                source={require('../assets/Somubook Invoice & Book Logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>

            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>
                Forgot Password?
              </Text>

              <Text style={styles.subtitle}>
                Reset your password to access your SomuBook account
              </Text>
            </View>

            {/* Mobile Number */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                Mobile Number
              </Text>

              <TextInput
                style={[
                  styles.input,
                  otpVerified && styles.disabledInput,
                ]}
                placeholder="Enter registered mobile number"
                placeholderTextColor="#6B7280"
                keyboardType="phone-pad"
                value={mobile}
                onChangeText={setMobile}
                maxLength={10}
                editable={!otpVerified && !loading}
              />
            </View>

            {/* Send OTP Button */}
            {!otpVerified && (
              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  loading && styles.disabledButton,
                ]}
                onPress={handleSendOTP}
                disabled={loading}>

                <Text style={styles.primaryButtonText}>
                  Verify Mobile Number →
                </Text>
              </TouchableOpacity>
            )}

            {/* Verified Status */}
            {otpVerified && (
              <View style={styles.verifiedBox}>
                <Text style={styles.verifiedText}>
                  ✓ Mobile number verified successfully
                </Text>
              </View>
            )}

            {/* New Password */}
            {otpVerified && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    New Password
                  </Text>

                  <View style={styles.passwordContainer}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Enter new password"
                      placeholderTextColor="#6B7280"
                      secureTextEntry={!showPassword}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      editable={!loading}
                    />

                    <TouchableOpacity
                      onPress={() =>
                        setShowPassword(!showPassword)
                      }>

                      <Text style={styles.showText}>
                        {showPassword ? 'Hide' : 'Show'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    Confirm Password
                  </Text>

                  <View style={styles.passwordContainer}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Confirm new password"
                      placeholderTextColor="#6B7280"
                      secureTextEntry={!showConfirmPassword}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      editable={!loading}
                    />

                    <TouchableOpacity
                      onPress={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }>

                      <Text style={styles.showText}>
                        {showConfirmPassword ? 'Hide' : 'Show'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    loading && styles.disabledButton,
                  ]}
                  onPress={handleResetPassword}
                  disabled={loading}>

                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Reset Password →
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}

            {/* Loading */}
            {loading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#A78BFA" />
                <Text style={styles.loadingText}>
                  Please wait...
                </Text>
              </View>
            )}

            {/* Sign In */}
            <View style={styles.loginContainer}>
              <Text style={styles.bottomText}>
                Remember your password?
              </Text>

              <TouchableOpacity
                onPress={() => navigation.navigate('Login')}
                disabled={loading}>

                <Text style={styles.loginLink}>
                  {' '}Sign In
                </Text>
              </TouchableOpacity>
            </View>

          </View>

          {/* Footer */}
          <Text style={styles.footer}>
            Secure Account Recovery • SomuBook
          </Text>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* MSG91 Default OTP Widget */}
      <DefaultWidget
        visible={widgetVisible}
        onClose={() => setWidgetVisible(false)}
        onCompletion={handleWidgetCompletion}
        widgetId={MSG91_WIDGET_ID}
        tokenAuth={MSG91_TOKEN_AUTH}
        theme="dark"
        primaryColor="#7C3AED"
        primaryButtonTextColor="#FFFFFF"
        matchBorderToPrimaryColor={true}
        defaultVerificationType="mobile"
      />

      {/* Custom Alert */}
      <ShowAppAlert
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        type={alertType}
        buttonText={alertButtonText}
        onPress={closeAppAlert}
        onClose={() => setAlertVisible(false)}
      />

    </SafeAreaView>
  );
}

export default ForgotPassword;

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
    width: '100%',
    maxWidth: 430,
    alignSelf: 'center',
    padding: 28,
    borderRadius: 25,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    elevation: 12,
  },

  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 15,
  },

  backText: {
    color: '#A78BFA',
    fontSize: 13,
    fontWeight: '600',
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
  },

  logoImage: {
    width: 170,
    height: 120,
    alignSelf: 'center',
  },

  header: {
    alignItems: 'center',
    marginBottom: 35,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  subtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 20,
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

  disabledInput: {
    opacity: 0.65,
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

  primaryButton: {
    height: 54,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7C3AED',
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  disabledButton: {
    opacity: 0.6,
  },

  verifiedBox: {
    backgroundColor: '#10291F',
    borderWidth: 1,
    borderColor: '#166534',
    padding: 13,
    borderRadius: 12,
    marginBottom: 24,
  },

  verifiedText: {
    color: '#86EFAC',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },

  loadingContainer: {
    alignItems: 'center',
    marginTop: 18,
  },

  loadingText: {
    color: '#A78BFA',
    fontSize: 12,
    marginTop: 8,
  },

  loginContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
  },

  bottomText: {
    color: '#9CA3AF',
    fontSize: 13,
  },

  loginLink: {
    color: '#A78BFA',
    fontSize: 14,
    fontWeight: '600',
  },

  footer: {
    color: '#6B7280',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 28,
  },
});

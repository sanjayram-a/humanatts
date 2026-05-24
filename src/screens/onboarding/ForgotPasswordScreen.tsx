import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Path } from 'react-native-svg';

import { Button, TextInput } from '../../components/common';
import { colors, typography, spacing } from '../../theme';
import { RootStackParamList } from '../../types';
import { resetPassword, isSupabaseConfigured } from '../../services/auth';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'ForgotPassword'>;
};

const ForgotPasswordScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);
  const [error, setError] = useState('');

  const handleResetPassword = async () => {
    if (!email) {
      setError('Email is required');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      if (!isSupabaseConfigured()) {
        // Auth not configured, show success message anyway
        setIsEmailSent(true);
        return;
      }

      const result = await resetPassword(email);
      
      if (result.error) {
        setError(result.error);
      } else {
        setIsEmailSent(true);
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isEmailSent) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <LinearGradient
          colors={[colors.background.primary, colors.background.secondary]}
          style={styles.gradient}
        >
          <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
              >
                <Svg width={24} height={24} viewBox="0 0 24 24">
                  <Path
                    d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"
                    fill={colors.text.primary}
                  />
                </Svg>
              </TouchableOpacity>
            </View>

            <View style={styles.successContent}>
              <View style={styles.successIcon}>
                <Svg width={48} height={48} viewBox="0 0 24 24">
                  <Path
                    d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"
                    fill={colors.success.main}
                  />
                </Svg>
              </View>
              <Text style={styles.successTitle}>Check your email</Text>
              <Text style={styles.successText}>
                We've sent password reset instructions to{'\n'}
                <Text style={styles.emailHighlight}>{email}</Text>
              </Text>
              <Text style={styles.successHint}>
                Didn't receive the email? Check your spam folder or try again with a different email address.
              </Text>

              <View style={styles.successButtons}>
                <Button
                  title="Open Email App"
                  onPress={() => {}}
                  fullWidth
                  variant="secondary"
                />
                <Button
                  title="Back to Sign In"
                  onPress={() => navigation.navigate('SignIn')}
                  fullWidth
                  variant="ghost"
                />
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary]}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardView}
          >
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
              >
                <Svg width={24} height={24} viewBox="0 0 24 24">
                  <Path
                    d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"
                    fill={colors.text.primary}
                  />
                </Svg>
              </TouchableOpacity>
            </View>

            <View style={styles.content}>
              {/* Icon */}
              <View style={styles.iconContainer}>
                <Svg width={48} height={48} viewBox="0 0 24 24">
                  <Path
                    d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"
                    fill={colors.primary[500]}
                  />
                </Svg>
              </View>

              {/* Title */}
              <Text style={styles.title}>Forgot password?</Text>
              <Text style={styles.subtitle}>
                No worries! Enter your email address and we'll send you instructions to reset your password.
              </Text>

              {/* Form */}
              <View style={styles.form}>
                <TextInput
                  label="Email Address"
                  placeholder="your@email.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  error={error}
                  leftIcon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"
                        fill={colors.text.tertiary}
                      />
                    </Svg>
                  }
                />

                <Button
                  title="Send Reset Link"
                  onPress={handleResetPassword}
                  loading={isLoading}
                  fullWidth
                  size="large"
                />

                <TouchableOpacity
                  style={styles.backToSignIn}
                  onPress={() => navigation.navigate('SignIn')}
                >
                  <Svg width={16} height={16} viewBox="0 0 24 24">
                    <Path
                      d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"
                      fill={colors.primary[500]}
                    />
                  </Svg>
                  <Text style={styles.backToSignInText}>Back to Sign In</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    height: 56,
    justifyContent: 'center',
    paddingHorizontal: spacing.screen.paddingHorizontal,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingTop: spacing.xxxl,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: colors.primary[500] + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.display.small,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body.large,
    color: colors.text.secondary,
    marginBottom: spacing.xxxl,
  },
  form: {
    gap: spacing.lg,
  },
  backToSignIn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  backToSignInText: {
    ...typography.label.large,
    color: colors.primary[500],
    marginLeft: spacing.sm,
  },
  successContent: {
    flex: 1,
    paddingHorizontal: spacing.screen.paddingHorizontal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.success.main + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  successTitle: {
    ...typography.headline.large,
    color: colors.text.primary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  successText: {
    ...typography.body.large,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  emailHighlight: {
    color: colors.primary[500],
    fontWeight: '600',
  },
  successHint: {
    ...typography.body.small,
    color: colors.text.tertiary,
    textAlign: 'center',
    marginBottom: spacing.xxxl,
  },
  successButtons: {
    width: '100%',
    gap: spacing.md,
  },
});

export default ForgotPasswordScreen;

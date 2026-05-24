import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Path, Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

import { Card, Toggle, Button } from '../../components/common';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { AppSettings } from '../../types';
import { getAppSettings, saveAppSettings, clearAudioHistory } from '../../services/storage';
import { ttsEngine, MODELS, getAllModels } from '../../services/tts';
import { signOut } from '../../services/auth';

const SettingsScreen: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>({
    defaultModelId: 'model_q8f16.onnx',
    defaultVoiceId: 'af_heart',
    defaultSpeed: 1.0,
    autoPlayGenerated: true,
    hapticFeedback: true,
    darkMode: true,
    notificationsEnabled: false,
  });

  const [currentModel, setCurrentModel] = useState<string | null>(null);
  const [storageUsed, setStorageUsed] = useState('0 MB');

  useEffect(() => {
    loadSettings();
    loadCurrentModel();
    calculateStorageUsed();
  }, []);

  const loadSettings = async () => {
    const loadedSettings = await getAppSettings();
    setSettings(loadedSettings);
  };

  const loadCurrentModel = () => {
    const modelId = ttsEngine.getCurrentModelId();
    setCurrentModel(modelId);
  };

  const calculateStorageUsed = async () => {
    // Simplified storage calculation
    // In a real app, you'd calculate the actual size of models and audio files
    setStorageUsed('~150 MB');
  };

  const updateSetting = async <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    await saveAppSettings({ [key]: value });
    
    if (settings.hapticFeedback) {
      await Haptics.selectionAsync();
    }
  };

  const handleClearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will delete all cached audio files. Downloaded models and voices will not be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await clearAudioHistory();
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert('Cache Cleared', 'All cached audio files have been deleted.');
          },
        },
      ]
    );
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            // Navigate to welcome screen - in a real app, you'd use navigation
            Alert.alert('Signed Out', 'You have been signed out successfully.');
          },
        },
      ]
    );
  };

  const SettingRow: React.FC<{
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    right?: React.ReactNode;
    onPress?: () => void;
  }> = ({ icon, title, subtitle, right, onPress }) => (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.settingIcon}>{icon}</View>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {right || (onPress && (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z" fill={colors.text.tertiary} />
        </Svg>
      ))}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary]}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Settings</Text>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Profile Section */}
            <Card style={styles.profileCard}>
              <View style={styles.profileContent}>
                <LinearGradient
                  colors={colors.gradients.sunset}
                  style={styles.avatar}
                >
                  <Text style={styles.avatarText}>U</Text>
                </LinearGradient>
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName}>Local User</Text>
                  <Text style={styles.profileEmail}>user@local.app</Text>
                </View>
              </View>
            </Card>

            {/* Model Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Model</Text>
              <Card noPadding>
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"
                        fill={colors.primary[500]}
                      />
                    </Svg>
                  }
                  title="Current Model"
                  subtitle={currentModel ? MODELS[currentModel]?.name : 'None'}
                  onPress={() => {
                    Alert.alert('Change Model', 'Model management will be available in the next update.');
                  }}
                />
                <View style={styles.divider} />
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"
                        fill={colors.secondary[500]}
                      />
                    </Svg>
                  }
                  title="Download More Models"
                  subtitle="Browse available models"
                />
              </Card>
            </View>

            {/* Playback Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Playback</Text>
              <Card noPadding>
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M8 5v14l11-7z"
                        fill={colors.success.main}
                      />
                    </Svg>
                  }
                  title="Auto-play Generated Audio"
                  subtitle="Automatically play audio after generation"
                  right={
                    <Toggle
                      value={settings.autoPlayGenerated}
                      onValueChange={(value) => updateSetting('autoPlayGenerated', value)}
                    />
                  }
                />
                <View style={styles.divider} />
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
                        fill={colors.accent[500]}
                      />
                    </Svg>
                  }
                  title="Default Speed"
                  subtitle={`${settings.defaultSpeed.toFixed(1)}x`}
                  onPress={() => {
                    Alert.alert('Default Speed', 'Speed preferences will be available in the next update.');
                  }}
                />
              </Card>
            </View>

            {/* General Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>General</Text>
              <Card noPadding>
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm0-2a8 8 0 100-16 8 8 0 000 16z"
                        fill={colors.warning.main}
                      />
                    </Svg>
                  }
                  title="Haptic Feedback"
                  subtitle="Vibrate on interactions"
                  right={
                    <Toggle
                      value={settings.hapticFeedback}
                      onValueChange={(value) => updateSetting('hapticFeedback', value)}
                    />
                  }
                />
              </Card>
            </View>

            {/* Storage Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Storage</Text>
              <Card noPadding>
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M2 20h20v-4H2v4zm2-3h2v2H4v-2zM2 4v4h20V4H2zm4 3H4V5h2v2zm-4 7h20v-4H2v4zm2-3h2v2H4v-2z"
                        fill={colors.info.main}
                      />
                    </Svg>
                  }
                  title="Storage Used"
                  subtitle={storageUsed}
                />
                <View style={styles.divider} />
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
                        fill={colors.error.main}
                      />
                    </Svg>
                  }
                  title="Clear Cache"
                  subtitle="Delete cached audio files"
                  onPress={handleClearCache}
                />
              </Card>
            </View>

            {/* About Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About</Text>
              <Card noPadding>
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"
                        fill={colors.text.tertiary}
                      />
                    </Svg>
                  }
                  title="Version"
                  subtitle="1.0.0"
                />
                <View style={styles.divider} />
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"
                        fill={colors.text.tertiary}
                      />
                    </Svg>
                  }
                  title="Privacy Policy"
                  onPress={() => Linking.openURL('https://example.com/privacy')}
                />
                <View style={styles.divider} />
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"
                        fill={colors.text.tertiary}
                      />
                    </Svg>
                  }
                  title="Terms of Service"
                  onPress={() => Linking.openURL('https://example.com/terms')}
                />
              </Card>
            </View>

            {/* Sign Out */}
            <View style={styles.signOutSection}>
              <Button
                title="Sign Out"
                onPress={handleSignOut}
                variant="outline"
                fullWidth
              />
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Made with love for beautiful audio
              </Text>
              <Text style={styles.footerSubtext}>
                Powered by Kokoro TTS
              </Text>
            </View>
          </ScrollView>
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
  header: {
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  title: {
    ...typography.headline.large,
    color: colors.text.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingBottom: spacing.xxxl,
  },
  profileCard: {
    marginBottom: spacing.xl,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.lg,
  },
  avatarText: {
    ...typography.headline.large,
    color: colors.neutral[0],
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    ...typography.title.medium,
    color: colors.text.primary,
    marginBottom: 2,
  },
  profileEmail: {
    ...typography.body.small,
    color: colors.text.tertiary,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.label.large,
    color: colors.text.tertiary,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.background.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    ...typography.body.medium,
    color: colors.text.primary,
  },
  settingSubtitle: {
    ...typography.caption.large,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.neutral[800],
    marginLeft: spacing.lg + 36 + spacing.md,
  },
  signOutSection: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  footerText: {
    ...typography.body.small,
    color: colors.text.tertiary,
    marginBottom: spacing.xs,
  },
  footerSubtext: {
    ...typography.caption.medium,
    color: colors.text.disabled,
  },
});

export default SettingsScreen;

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  StatusBar,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Path, Circle } from 'react-native-svg';
import * as FileSystem from 'expo-file-system';
import { Audio } from 'expo-av';

import { Button, Card } from '../../components/common';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { RootStackParamList } from '../../types';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Permissions'>;
};

interface Permission {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  status: 'pending' | 'granted' | 'denied';
}

const PermissionsScreen: React.FC<Props> = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const [permissions, setPermissions] = useState<Permission[]>([
    {
      id: 'audio',
      title: 'Audio',
      description: 'Play generated speech and audio files',
      icon: (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"
            fill={colors.primary[500]}
          />
        </Svg>
      ),
      status: 'pending',
    },
    {
      id: 'storage',
      title: 'Storage',
      description: 'Save models and generated audio files',
      icon: (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            d="M20 6H12L10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 12H4V8h16v10z"
            fill={colors.secondary[500]}
          />
        </Svg>
      ),
      status: 'pending',
    },
    {
      id: 'documents',
      title: 'Documents',
      description: 'Access PDF and text files for conversion',
      icon: (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"
            fill={colors.accent[500]}
          />
        </Svg>
      ),
      status: 'pending',
    },
  ]);

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const requestPermissions = async () => {
    setIsLoading(true);

    try {
      // Request audio permission
      const audioPermission = await Audio.requestPermissionsAsync();
      updatePermissionStatus('audio', audioPermission.granted ? 'granted' : 'denied');

      // Check storage access (always granted for app directory)
      const documentsDir = FileSystem.documentDirectory;
      const cacheDir = FileSystem.cacheDirectory;
      const hasStorageAccess = !!documentsDir && !!cacheDir;
      updatePermissionStatus('storage', hasStorageAccess ? 'granted' : 'denied');

      // Documents permission (always granted through document picker)
      updatePermissionStatus('documents', 'granted');

      // Small delay for animation
      await new Promise(resolve => setTimeout(resolve, 500));

      // Navigate to model download
      navigation.navigate('ModelDownload');
    } catch (error) {
      console.error('Error requesting permissions:', error);
      Alert.alert('Error', 'Failed to request permissions. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const updatePermissionStatus = (id: string, status: 'granted' | 'denied') => {
    setPermissions(prev =>
      prev.map(p => (p.id === id ? { ...p, status } : p))
    );
  };

  const getStatusIcon = (status: Permission['status']) => {
    switch (status) {
      case 'granted':
        return (
          <View style={[styles.statusIcon, styles.statusGranted]}>
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill={colors.success.main} />
            </Svg>
          </View>
        );
      case 'denied':
        return (
          <View style={[styles.statusIcon, styles.statusDenied]}>
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill={colors.error.main} />
            </Svg>
          </View>
        );
      default:
        return (
          <View style={[styles.statusIcon, styles.statusPending]}>
            <View style={styles.pendingDot} />
          </View>
        );
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary]}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.safeArea}>
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Icon */}
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={colors.gradients.sunset}
                style={styles.iconGradient}
              >
                <Svg width={32} height={32} viewBox="0 0 24 24">
                  <Path
                    d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"
                    fill={colors.neutral[0]}
                  />
                </Svg>
              </LinearGradient>
            </View>

            {/* Title */}
            <Text style={styles.title}>App Permissions</Text>
            <Text style={styles.subtitle}>
              Humana needs a few permissions to work properly. All data stays on your device.
            </Text>

            {/* Permissions List */}
            <View style={styles.permissionsList}>
              {permissions.map((permission, index) => (
                <Animated.View
                  key={permission.id}
                  style={[
                    styles.permissionItem,
                    {
                      opacity: fadeAnim,
                      transform: [
                        {
                          translateY: slideAnim.interpolate({
                            inputRange: [0, 30],
                            outputRange: [0, 20 + index * 10],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <View style={styles.permissionIcon}>{permission.icon}</View>
                  <View style={styles.permissionText}>
                    <Text style={styles.permissionTitle}>{permission.title}</Text>
                    <Text style={styles.permissionDescription}>
                      {permission.description}
                    </Text>
                  </View>
                  {getStatusIcon(permission.status)}
                </Animated.View>
              ))}
            </View>

            {/* Privacy Note */}
            <View style={styles.privacyNote}>
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Path
                  d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"
                  fill={colors.accent[500]}
                />
              </Svg>
              <Text style={styles.privacyText}>
                Your privacy matters. All processing happens on-device and no data is sent to external servers.
              </Text>
            </View>
          </Animated.View>

          {/* Button */}
          <View style={styles.buttonContainer}>
            <Button
              title="Continue"
              onPress={requestPermissions}
              loading={isLoading}
              fullWidth
              size="large"
            />
          </View>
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
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingTop: spacing.xxxl,
  },
  iconContainer: {
    alignSelf: 'center',
    marginBottom: spacing.xl,
  },
  iconGradient: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.display.small,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    ...typography.body.large,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.xxxl,
  },
  permissionsList: {
    gap: spacing.md,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  permissionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.background.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  permissionText: {
    flex: 1,
  },
  permissionTitle: {
    ...typography.title.small,
    color: colors.text.primary,
    marginBottom: 2,
  },
  permissionDescription: {
    ...typography.body.small,
    color: colors.text.secondary,
  },
  statusIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPending: {
    backgroundColor: colors.neutral[700],
  },
  statusGranted: {
    backgroundColor: colors.success.main + '20',
  },
  statusDenied: {
    backgroundColor: colors.error.main + '20',
  },
  pendingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neutral[500],
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.accent[500] + '10',
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginTop: spacing.xxl,
    borderWidth: 1,
    borderColor: colors.accent[500] + '30',
  },
  privacyText: {
    ...typography.body.small,
    color: colors.text.secondary,
    flex: 1,
    marginLeft: spacing.md,
  },
  buttonContainer: {
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingBottom: spacing.xl,
  },
});

export default PermissionsScreen;

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
  Linking,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

import { Card, Toggle, Button, ProgressBar } from '../../components/common';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { AppSettings, RootStackParamList, Voice } from '../../types';
import { 
  getAppSettings, 
  saveAppSettings, 
  clearAudioHistory, 
  getAudioStorageUsed, 
  formatBytes,
  getLoadedModelId,
  setLoadedModelId,
} from '../../services/storage';
import { ttsEngine, MODELS, getAllModels, getAllVoices, VOICES } from '../../services/tts';
import { signOut, getUserDisplayInfo, isSupabaseConfigured } from '../../services/auth';

type ModelInfo = {
  id: string;
  name: string;
  size: string;
  description: string;
  quality: string;
  isDownloaded: boolean;
  isLoaded: boolean;
};

const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  
  const [settings, setSettings] = useState<AppSettings>({
    defaultModelId: 'model.onnx',
    defaultVoiceId: 'af_heart',
    defaultSpeed: 1.0,
    autoPlayGenerated: true,
    hapticFeedback: true,
    darkMode: true,
    notificationsEnabled: false,
  });

  const [currentModel, setCurrentModel] = useState<string | null>(null);
  const [storageUsed, setStorageUsed] = useState('0 MB');
  const [userInfo, setUserInfo] = useState<{ name: string; email: string; avatar?: string }>({ 
    name: 'Local User', 
    email: 'user@local.app', 
    avatar: undefined 
  });

  // Modal states
  const [showModelModal, setShowModelModal] = useState(false);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  
  // Model data
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadingModelId, setDownloadingModelId] = useState<string | null>(null);
  const [isLoadingModel, setIsLoadingModel] = useState(false);

  // Voice data
  const [voices, setVoices] = useState<Voice[]>([]);
  const [downloadedVoices, setDownloadedVoices] = useState<Set<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      loadSettings();
      loadCurrentModel();
      calculateStorageUsed();
      loadUserInfo();
      loadModels();
      loadVoices();
    }, [])
  );

  const loadSettings = async () => {
    const loadedSettings = await getAppSettings();
    setSettings(loadedSettings);
  };

  const loadCurrentModel = () => {
    const modelId = ttsEngine.getCurrentModelId();
    setCurrentModel(modelId);
  };

  const calculateStorageUsed = async () => {
    const bytes = await getAudioStorageUsed();
    setStorageUsed(formatBytes(bytes));
  };

  const loadUserInfo = () => {
    const info = getUserDisplayInfo();
    setUserInfo(info);
  };

  const loadModels = async () => {
    const allModels = getAllModels();
    const currentModelId = ttsEngine.getCurrentModelId();
    
    const modelInfos: ModelInfo[] = await Promise.all(
      allModels.map(async (model) => {
        const isDownloaded = await ttsEngine.isModelDownloaded(model.id);
        return {
          id: model.id,
          name: model.name,
          size: model.size,
          description: model.description,
          quality: model.quality,
          isDownloaded,
          isLoaded: model.id === currentModelId,
        };
      })
    );
    
    setModels(modelInfos);
  };

  const loadVoices = async () => {
    const allVoices = getAllVoices();
    setVoices(allVoices);
    
    const downloaded = new Set<string>();
    for (const voice of allVoices) {
      const isDownloaded = await ttsEngine.isVoiceDownloaded(voice.id);
      if (isDownloaded) {
        downloaded.add(voice.id);
      }
    }
    setDownloadedVoices(downloaded);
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

  const handleDownloadModel = async (modelId: string) => {
    try {
      setIsDownloading(true);
      setDownloadingModelId(modelId);
      setDownloadProgress(0);
      
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      const success = await ttsEngine.downloadModel(modelId, (progress) => {
        setDownloadProgress(progress);
      });
      
      if (success) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await loadModels();
      } else {
        Alert.alert('Download Failed', 'Could not download the model. Please try again.');
      }
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Error', 'Failed to download model.');
    } finally {
      setIsDownloading(false);
      setDownloadingModelId(null);
      setDownloadProgress(0);
    }
  };

  const handleLoadModel = async (modelId: string) => {
    try {
      setIsLoadingModel(true);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // Unload current model first
      await ttsEngine.unloadModel();
      
      const success = await ttsEngine.loadModel(modelId);
      
      if (success) {
        await setLoadedModelId(modelId);
        await updateSetting('defaultModelId', modelId);
        setCurrentModel(modelId);
        await loadModels();
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setShowModelModal(false);
        Alert.alert('Model Loaded', `${MODELS[modelId]?.name || modelId} is now active.`);
      } else {
        Alert.alert('Load Failed', 'Could not load the model. Please try again.');
      }
    } catch (error) {
      console.error('Load error:', error);
      Alert.alert('Error', 'Failed to load model.');
    } finally {
      setIsLoadingModel(false);
    }
  };

  const handleDeleteModel = async (modelId: string) => {
    if (modelId === currentModel) {
      Alert.alert('Cannot Delete', 'This model is currently in use. Load a different model first.');
      return;
    }
    
    Alert.alert(
      'Delete Model',
      'Are you sure you want to delete this model? You will need to download it again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await ttsEngine.deleteModel(modelId);
            if (success) {
              await loadModels();
              await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
          },
        },
      ]
    );
  };

  const handleSelectVoice = async (voiceId: string) => {
    if (!downloadedVoices.has(voiceId)) {
      // Download voice first
      const success = await ttsEngine.downloadVoice(voiceId);
      if (success) {
        setDownloadedVoices(prev => new Set([...prev, voiceId]));
      } else {
        Alert.alert('Download Failed', 'Could not download the voice.');
        return;
      }
    }
    
    await updateSetting('defaultVoiceId', voiceId);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowVoiceModal(false);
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
            await calculateStorageUsed();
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
            const result = await signOut();
            if (result.error) {
              Alert.alert('Error', result.error);
            } else {
              loadUserInfo();
              Alert.alert('Signed Out', 'You have been signed out successfully.');
            }
          },
        },
      ]
    );
  };

  const speedOptions = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];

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

  // Model Selection Modal
  const renderModelModal = () => (
    <Modal
      visible={showModelModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowModelModal(false)}
    >
      <View style={styles.modalContainer}>
        <LinearGradient
          colors={[colors.background.primary, colors.background.secondary]}
          style={styles.modalGradient}
        >
          <SafeAreaView style={styles.modalSafeArea}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Model</Text>
              <TouchableOpacity onPress={() => setShowModelModal(false)}>
                <Text style={styles.modalClose}>Done</Text>
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={models}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.modalList}
              renderItem={({ item }) => (
                <Card style={styles.modelCard}>
                  <View style={styles.modelInfo}>
                    <View style={styles.modelHeader}>
                      <Text style={styles.modelName}>{item.name}</Text>
                      {item.isLoaded && (
                        <View style={styles.activeBadge}>
                          <Text style={styles.activeBadgeText}>Active</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.modelDescription}>{item.description}</Text>
                    <View style={styles.modelMeta}>
                      <Text style={styles.modelSize}>{item.size}</Text>
                      <Text style={styles.modelQuality}>Quality: {item.quality}</Text>
                    </View>
                  </View>
                  
                  {downloadingModelId === item.id ? (
                    <View style={styles.downloadProgress}>
                      <ProgressBar progress={downloadProgress} height={4} />
                      <Text style={styles.downloadText}>
                        {Math.round(downloadProgress * 100)}%
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.modelActions}>
                      {!item.isDownloaded ? (
                        <Button
                          title="Download"
                          onPress={() => handleDownloadModel(item.id)}
                          size="small"
                          disabled={isDownloading}
                        />
                      ) : item.isLoaded ? (
                        <Text style={styles.loadedText}>Currently Loaded</Text>
                      ) : (
                        <View style={styles.modelButtons}>
                          <Button
                            title="Load"
                            onPress={() => handleLoadModel(item.id)}
                            size="small"
                            loading={isLoadingModel}
                          />
                          <TouchableOpacity
                            style={styles.deleteButton}
                            onPress={() => handleDeleteModel(item.id)}
                          >
                            <Svg width={18} height={18} viewBox="0 0 24 24">
                              <Path
                                d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
                                fill={colors.error.main}
                              />
                            </Svg>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  )}
                </Card>
              )}
            />
          </SafeAreaView>
        </LinearGradient>
      </View>
    </Modal>
  );

  // Speed Selection Modal
  const renderSpeedModal = () => (
    <Modal
      visible={showSpeedModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowSpeedModal(false)}
    >
      <View style={styles.modalContainer}>
        <LinearGradient
          colors={[colors.background.primary, colors.background.secondary]}
          style={styles.modalGradient}
        >
          <SafeAreaView style={styles.modalSafeArea}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Default Speed</Text>
              <TouchableOpacity onPress={() => setShowSpeedModal(false)}>
                <Text style={styles.modalClose}>Done</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.speedOptions}>
              {speedOptions.map((speed) => (
                <TouchableOpacity
                  key={speed}
                  style={[
                    styles.speedOption,
                    settings.defaultSpeed === speed && styles.speedOptionSelected,
                  ]}
                  onPress={async () => {
                    await updateSetting('defaultSpeed', speed);
                    setShowSpeedModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.speedOptionText,
                      settings.defaultSpeed === speed && styles.speedOptionTextSelected,
                    ]}
                  >
                    {speed.toFixed(2)}x
                  </Text>
                  {speed === 1.0 && (
                    <Text style={styles.speedOptionLabel}>Normal</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </SafeAreaView>
        </LinearGradient>
      </View>
    </Modal>
  );

  // Voice Selection Modal
  const renderVoiceModal = () => (
    <Modal
      visible={showVoiceModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowVoiceModal(false)}
    >
      <View style={styles.modalContainer}>
        <LinearGradient
          colors={[colors.background.primary, colors.background.secondary]}
          style={styles.modalGradient}
        >
          <SafeAreaView style={styles.modalSafeArea}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Default Voice</Text>
              <TouchableOpacity onPress={() => setShowVoiceModal(false)}>
                <Text style={styles.modalClose}>Done</Text>
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={voices}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.modalList}
              renderItem={({ item }) => {
                const isSelected = settings.defaultVoiceId === item.id;
                const isDownloaded = downloadedVoices.has(item.id);
                
                return (
                  <TouchableOpacity
                    style={[
                      styles.voiceOption,
                      isSelected && styles.voiceOptionSelected,
                    ]}
                    onPress={() => handleSelectVoice(item.id)}
                  >
                    <View style={styles.voiceInfo}>
                      <View style={styles.voiceHeader}>
                        <Text style={[
                          styles.voiceName,
                          isSelected && styles.voiceNameSelected,
                        ]}>
                          {item.name}
                        </Text>
                        <View style={[
                          styles.qualityBadge,
                          { backgroundColor: getQualityColor(item.quality) + '20' }
                        ]}>
                          <Text style={[
                            styles.qualityBadgeText,
                            { color: getQualityColor(item.quality) }
                          ]}>
                            {item.quality}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.voiceTraits}>{item.traits}</Text>
                      <Text style={styles.voiceLanguage}>
                        {item.language} • {item.gender}
                      </Text>
                    </View>
                    
                    {!isDownloaded && (
                      <Svg width={16} height={16} viewBox="0 0 24 24">
                        <Path
                          d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"
                          fill={colors.text.tertiary}
                        />
                      </Svg>
                    )}
                    
                    {isSelected && (
                      <Svg width={20} height={20} viewBox="0 0 24 24">
                        <Path
                          d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                          fill={colors.primary[500]}
                        />
                      </Svg>
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </SafeAreaView>
        </LinearGradient>
      </View>
    </Modal>
  );

  const getQualityColor = (quality: string) => {
    if (quality.startsWith('A')) return colors.success.main;
    if (quality.startsWith('B')) return colors.primary[500];
    if (quality.startsWith('C')) return colors.warning.main;
    return colors.text.tertiary;
  };

  const selectedVoice = VOICES[settings.defaultVoiceId];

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
                  <Text style={styles.avatarText}>{userInfo.name.charAt(0).toUpperCase()}</Text>
                </LinearGradient>
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName}>{userInfo.name}</Text>
                  <Text style={styles.profileEmail}>{userInfo.email}</Text>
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
                  subtitle={currentModel ? MODELS[currentModel]?.name : 'None loaded'}
                  onPress={() => setShowModelModal(true)}
                />
              </Card>
            </View>

            {/* Voice & Playback Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Voice & Playback</Text>
              <Card noPadding>
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"
                        fill={colors.secondary[500]}
                      />
                    </Svg>
                  }
                  title="Default Voice"
                  subtitle={selectedVoice ? `${selectedVoice.name} (${selectedVoice.gender})` : 'Not set'}
                  onPress={() => setShowVoiceModal(true)}
                />
                <View style={styles.divider} />
                <SettingRow
                  icon={
                    <Svg width={20} height={20} viewBox="0 0 24 24">
                      <Path
                        d="M10 8v8l6-4-6-4zm11-5H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14z"
                        fill={colors.accent[500]}
                      />
                    </Svg>
                  }
                  title="Default Speed"
                  subtitle={`${settings.defaultSpeed.toFixed(1)}x`}
                  onPress={() => setShowSpeedModal(true)}
                />
                <View style={styles.divider} />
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
                  title="Audio Storage Used"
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
                  title="Clear Audio Cache"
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
      
      {renderModelModal()}
      {renderSpeedModal()}
      {renderVoiceModal()}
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
    paddingBottom: Platform.OS === 'ios' ? 120 : 100,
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
  // Modal Styles
  modalContainer: {
    flex: 1,
  },
  modalGradient: {
    flex: 1,
  },
  modalSafeArea: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[800],
  },
  modalTitle: {
    ...typography.headline.medium,
    color: colors.text.primary,
  },
  modalClose: {
    ...typography.label.large,
    color: colors.primary[500],
  },
  modalList: {
    padding: spacing.screen.paddingHorizontal,
  },
  // Model Card Styles
  modelCard: {
    marginBottom: spacing.md,
  },
  modelInfo: {
    marginBottom: spacing.md,
  },
  modelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  modelName: {
    ...typography.title.medium,
    color: colors.text.primary,
    flex: 1,
  },
  activeBadge: {
    backgroundColor: colors.success.main + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  activeBadgeText: {
    ...typography.caption.small,
    color: colors.success.main,
    fontWeight: '600',
  },
  modelDescription: {
    ...typography.body.small,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  modelMeta: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modelSize: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
  },
  modelQuality: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
  },
  modelActions: {
    alignItems: 'flex-start',
  },
  modelButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadedText: {
    ...typography.label.medium,
    color: colors.success.main,
  },
  deleteButton: {
    padding: spacing.sm,
  },
  downloadProgress: {
    gap: spacing.xs,
  },
  downloadText: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
  },
  // Speed Modal Styles
  speedOptions: {
    padding: spacing.screen.paddingHorizontal,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  speedOption: {
    width: '30%',
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  speedOptionSelected: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[500] + '15',
  },
  speedOptionText: {
    ...typography.headline.small,
    color: colors.text.primary,
  },
  speedOptionTextSelected: {
    color: colors.primary[500],
  },
  speedOptionLabel: {
    ...typography.caption.small,
    color: colors.text.tertiary,
    marginTop: spacing.xs,
  },
  // Voice Modal Styles
  voiceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  voiceOptionSelected: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[500] + '10',
  },
  voiceInfo: {
    flex: 1,
  },
  voiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  voiceName: {
    ...typography.title.small,
    color: colors.text.primary,
  },
  voiceNameSelected: {
    color: colors.primary[500],
  },
  qualityBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  qualityBadgeText: {
    ...typography.caption.small,
    fontWeight: '600',
  },
  voiceTraits: {
    ...typography.body.small,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  voiceLanguage: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
  },
});

export default SettingsScreen;

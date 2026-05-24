import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Path, Circle } from 'react-native-svg';

import { Button, Card, ProgressBar, Chip } from '../../components/common';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList, TTSModel } from '../../types';
import { getAllModels, getRecommendedModel } from '../../services/tts';
import { ttsEngine } from '../../services/tts';
import { addDownloadedModel } from '../../services/storage';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'ModelDownload'>;
};

const ModelDownloadScreen: React.FC<Props> = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [models, setModels] = useState<TTSModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<TTSModel | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadedModels, setDownloadedModels] = useState<string[]>([]);

  useEffect(() => {
    const allModels = getAllModels();
    setModels(allModels);
    
    // Set recommended model as default
    const recommended = getRecommendedModel();
    setSelectedModel(recommended);

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    // Check downloaded models
    checkDownloadedModels();
  }, []);

  const checkDownloadedModels = async () => {
    const downloaded: string[] = [];
    for (const model of getAllModels()) {
      const isDownloaded = await ttsEngine.isModelDownloaded(model.id);
      if (isDownloaded) {
        downloaded.push(model.id);
      }
    }
    setDownloadedModels(downloaded);
  };

  const handleDownload = async () => {
    if (!selectedModel) return;

    const isAlreadyDownloaded = downloadedModels.includes(selectedModel.id);
    
    if (isAlreadyDownloaded) {
      // Already downloaded, proceed directly to loading with the selected model
      navigation.navigate('ModelLoading', { modelId: selectedModel.id });
      return;
    }

    // Need to download the model
    setIsDownloading(true);
    setDownloadProgress(0);

    try {
      const success = await ttsEngine.downloadModel(selectedModel.id, (progress) => {
        setDownloadProgress(progress);
      });

      if (success) {
        // Save to storage
        await addDownloadedModel(selectedModel.id);
        // Update local state
        setDownloadedModels(prev => [...prev, selectedModel.id]);
        // Navigate to loading screen with the downloaded model ID
        navigation.navigate('ModelLoading', { modelId: selectedModel.id });
      } else {
        Alert.alert('Download Failed', 'Unable to download the model. Please check your internet connection and try again.');
      }
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Error', 'An error occurred while downloading the model.');
    } finally {
      setIsDownloading(false);
    }
  };

  const getQualityColor = (quality: TTSModel['quality']) => {
    switch (quality) {
      case 'highest':
        return colors.accent[500];
      case 'high':
        return colors.success.main;
      case 'medium':
        return colors.warning.main;
      default:
        return colors.neutral[500];
    }
  };

  const getSpeedLabel = (speed: TTSModel['speed']) => {
    switch (speed) {
      case 'fast':
        return 'Fast';
      case 'medium':
        return 'Medium';
      case 'slow':
        return 'Slow';
    }
  };

  const renderModelCard = (model: TTSModel) => {
    const isSelected = selectedModel?.id === model.id;
    const isDownloaded = downloadedModels.includes(model.id);

    return (
      <TouchableOpacity
        key={model.id}
        activeOpacity={0.8}
        onPress={() => setSelectedModel(model)}
        disabled={isDownloading}
      >
        <View
          style={[
            styles.modelCard,
            isSelected && styles.modelCardSelected,
          ]}
        >
          {model.recommended && (
            <View style={styles.recommendedBadge}>
              <Svg width={12} height={12} viewBox="0 0 24 24">
                <Path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" fill={colors.neutral[0]} />
              </Svg>
              <Text style={styles.recommendedText}>Recommended</Text>
            </View>
          )}

          <View style={styles.modelHeader}>
            <View style={styles.modelIcon}>
              <Svg width={24} height={24} viewBox="0 0 24 24">
                <Path
                  d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"
                  fill={isSelected ? colors.primary[500] : colors.text.tertiary}
                />
              </Svg>
            </View>
            <View style={styles.modelInfo}>
              <Text style={styles.modelName}>{model.name}</Text>
              <Text style={styles.modelSize}>{model.size}</Text>
            </View>
            {isDownloaded && (
              <View style={styles.downloadedBadge}>
                <Svg width={16} height={16} viewBox="0 0 24 24">
                  <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill={colors.success.main} />
                </Svg>
              </View>
            )}
          </View>

          <Text style={styles.modelDescription}>{model.description}</Text>

          <View style={styles.modelSpecs}>
            <View style={styles.specItem}>
              <View style={[styles.specDot, { backgroundColor: getQualityColor(model.quality) }]} />
              <Text style={styles.specLabel}>Quality: </Text>
              <Text style={styles.specValue}>{model.quality}</Text>
            </View>
            <View style={styles.specItem}>
              <Svg width={14} height={14} viewBox="0 0 24 24">
                <Path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm4.2 14.2L11 13V7h1.5v5.2l4.5 2.7-.8 1.3z" fill={colors.text.tertiary} />
              </Svg>
              <Text style={styles.specLabel}>Speed: </Text>
              <Text style={styles.specValue}>{getSpeedLabel(model.speed)}</Text>
            </View>
            <View style={styles.specItem}>
              <Svg width={14} height={14} viewBox="0 0 24 24">
                <Path d="M17 20.41L18.41 19 15 15.59 13.59 17 17 20.41zM7.5 8H11v5.59L5.59 19 7 20.41l6-6V8h3.5L12 3.5 7.5 8z" fill={colors.text.tertiary} />
              </Svg>
              <Text style={styles.specLabel}>Min: </Text>
              <Text style={styles.specValue}>{model.minMemory}</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary]}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.safeArea}>
          <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
            <Text style={styles.title}>Choose a Model</Text>
            <Text style={styles.subtitle}>
              Select the TTS model that best fits your device
            </Text>
          </Animated.View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={{ opacity: fadeAnim }}>
              {models.map(renderModelCard)}
            </Animated.View>
          </ScrollView>

          {/* Download Progress */}
          {isDownloading && (
            <View style={styles.downloadProgress}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>
                  Downloading {selectedModel?.name}...
                </Text>
                <Text style={styles.progressPercent}>
                  {Math.round(downloadProgress * 100)}%
                </Text>
              </View>
              <ProgressBar progress={downloadProgress} height={8} />
            </View>
          )}

          {/* Button */}
          <View style={styles.buttonContainer}>
            <Button
              title={
                isDownloading
                  ? 'Downloading...'
                  : downloadedModels.includes(selectedModel?.id || '')
                  ? 'Continue'
                  : `Download ${selectedModel?.name || 'Model'}`
              }
              onPress={handleDownload}
              loading={isDownloading}
              fullWidth
              size="large"
              disabled={!selectedModel}
            />
            {selectedModel && !downloadedModels.includes(selectedModel.id) && (
              <Text style={styles.sizeNote}>
                This will download {selectedModel.size} to your device
              </Text>
            )}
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
  header: {
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  title: {
    ...typography.display.small,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body.large,
    color: colors.text.secondary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  modelCard: {
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: 'transparent',
    marginBottom: spacing.md,
  },
  modelCardSelected: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[500] + '10',
  },
  recommendedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primary[500],
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.md,
  },
  recommendedText: {
    ...typography.caption.medium,
    color: colors.neutral[0],
    marginLeft: spacing.xs,
    fontWeight: '600',
  },
  modelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modelIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.background.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  modelInfo: {
    flex: 1,
  },
  modelName: {
    ...typography.title.medium,
    color: colors.text.primary,
  },
  modelSize: {
    ...typography.caption.large,
    color: colors.text.tertiary,
  },
  downloadedBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.success.main + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modelDescription: {
    ...typography.body.small,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  modelSpecs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  specDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  specLabel: {
    ...typography.caption.large,
    color: colors.text.tertiary,
    marginLeft: spacing.xs,
  },
  specValue: {
    ...typography.caption.large,
    color: colors.text.secondary,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  downloadProgress: {
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingVertical: spacing.lg,
    backgroundColor: colors.background.card,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[800],
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  progressLabel: {
    ...typography.label.medium,
    color: colors.text.secondary,
  },
  progressPercent: {
    ...typography.label.medium,
    color: colors.primary[500],
  },
  buttonContainer: {
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingVertical: spacing.lg,
    backgroundColor: colors.background.secondary,
  },
  sizeNote: {
    ...typography.caption.large,
    color: colors.text.tertiary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});

export default ModelDownloadScreen;

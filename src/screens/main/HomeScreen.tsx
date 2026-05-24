import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';

import { Button, TextInput, Card, Chip, ProgressBar } from '../../components/common';
import { AudioPlayer } from '../../components/audio';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { ttsEngine, getAllVoices, MODELS, VOICES } from '../../services/tts';
import { 
  pickDocument, 
  getDocumentContent, 
  cleanTextForTTS, 
  estimateWordCount,
  estimateAudioDuration,
  formatDuration,
  createTTSChunks,
} from '../../services/documents';
import { saveAudioToHistory, saveAudioFilePermanently, getAudioFileSize, getAppSettings } from '../../services/storage';
import { Voice, GenerationStatus, AudioHistoryItem } from '../../types';

const { width } = Dimensions.get('window');

// Helper function to get color based on voice quality grade
const getQualityColor = (quality: string): string => {
  switch (quality) {
    case 'A':
    case 'A-':
      return '#4CAF50'; // Green
    case 'B+':
    case 'B':
      return '#8BC34A'; // Light green
    case 'B-':
      return '#FFC107'; // Amber
    case 'C+':
    case 'C':
      return '#FF9800'; // Orange
    default:
      return '#9E9E9E'; // Gray
  }
};

const HomeScreen: React.FC = () => {
  // Text input
  const [text, setText] = useState('');
  const [wordCount, setWordCount] = useState(0);

  // Voice selection
  const [voices, setVoices] = useState<Voice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [downloadedVoices, setDownloadedVoices] = useState<Set<string>>(new Set());

  // Speed
  const [speed, setSpeed] = useState(1.0);

  // Model
  const [currentModel, setCurrentModel] = useState<string | null>(null);

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus | null>(null);
  const [generatedSound, setGeneratedSound] = useState<Audio.Sound | null>(null);
  const [generatedUri, setGeneratedUri] = useState<string | null>(null);

  // Document
  const [documentName, setDocumentName] = useState<string | null>(null);
  const [estimatedDuration, setEstimatedDuration] = useState<string>('');
  const [isLongText, setIsLongText] = useState(false);

  // Track changes for regenerate indicator
  const [lastGeneratedText, setLastGeneratedText] = useState('');
  const [lastGeneratedVoiceId, setLastGeneratedVoiceId] = useState<string | null>(null);
  const [lastGeneratedSpeed, setLastGeneratedSpeed] = useState(1.0);

  // Check if regeneration is needed
  const needsRegeneration = useMemo(() => {
    if (!generatedSound || !lastGeneratedText) return false;
    return (
      text !== lastGeneratedText ||
      selectedVoice?.id !== lastGeneratedVoiceId ||
      speed !== lastGeneratedSpeed
    );
  }, [text, selectedVoice?.id, speed, generatedSound, lastGeneratedText, lastGeneratedVoiceId, lastGeneratedSpeed]);

  useEffect(() => {
    loadVoices();
    loadSettings();
    
    // Set up status callback
    ttsEngine.setStatusCallback(setGenerationStatus);

    return () => {
      if (generatedSound) {
        generatedSound.unloadAsync();
      }
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      const modelId = ttsEngine.getCurrentModelId();
      setCurrentModel(modelId);
    }, [])
  );

  useEffect(() => {
    const count = estimateWordCount(text);
    setWordCount(count);
    
    // Estimate duration
    const duration = estimateAudioDuration(text, speed);
    setEstimatedDuration(formatDuration(duration));
    
    // Check if text is too long for single generation
    setIsLongText(count > 300);
  }, [text, speed]);

  const loadVoices = async () => {
    const allVoices = getAllVoices();
    setVoices(allVoices);

    // Check which voices are downloaded
    const downloaded = new Set<string>();
    for (const voice of allVoices) {
      const isDownloaded = await ttsEngine.isVoiceDownloaded(voice.id);
      if (isDownloaded) {
        downloaded.add(voice.id);
      }
    }
    setDownloadedVoices(downloaded);

    // Load settings and set default voice
    const settings = await getAppSettings();
    const defaultVoiceId = settings.defaultVoiceId || 'af_heart';
    const defaultVoice = allVoices.find(v => v.id === defaultVoiceId) || allVoices[0];
    setSelectedVoice(defaultVoice);
  };

  const loadSettings = async () => {
    const settings = await getAppSettings();
    setSpeed(settings.defaultSpeed);
  };

  const handlePickDocument = async () => {
    try {
      const doc = await pickDocument();
      if (!doc) return;

      setDocumentName(doc.name);
      
      // Show loading indicator
      setGenerationStatus({
        phase: 'tokenizing',
        progress: 0.2,
        message: `Reading ${doc.type.toUpperCase()} file...`,
      });
      
      try {
        const content = await getDocumentContent(doc);
        const cleanedContent = cleanTextForTTS(content);
        
        if (cleanedContent.length < 10) {
          throw new Error('No readable text found in the document.');
        }
        
        setText(cleanedContent);
        
        const wordCount = estimateWordCount(cleanedContent);
        const duration = estimateAudioDuration(cleanedContent, speed);
        
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        // Show info about extracted content
        Alert.alert(
          'Document Imported',
          `Extracted ${wordCount} words from "${doc.name}".\n\nEstimated audio duration: ${formatDuration(duration)}${wordCount > 300 ? '\n\nNote: Long text will be processed in chunks.' : ''}`,
          [{ text: 'OK' }]
        );
      } catch (extractError) {
        const message = extractError instanceof Error ? extractError.message : 'Could not read the document.';
        Alert.alert('Extraction Error', message);
        setDocumentName(null);
      }
      
      setGenerationStatus(null);
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Could not read the document. Please try a different file.');
      setGenerationStatus(null);
    }
  };

  const handleVoiceSelect = async (voice: Voice) => {
    setSelectedVoice(voice);
    await Haptics.selectionAsync();

    if (!downloadedVoices.has(voice.id)) {
      Alert.alert(
        'Download Voice',
        `The "${voice.name}" voice needs to be downloaded. Download now?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Download',
            onPress: async () => {
              try {
                const success = await ttsEngine.downloadVoice(voice.id);
                if (success) {
                  setDownloadedVoices(prev => new Set([...prev, voice.id]));
                  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                } else {
                  Alert.alert('Error', 'Failed to download voice. Please try again.');
                }
              } catch (error) {
                Alert.alert('Error', 'Failed to download voice.');
              }
            },
          },
        ]
      );
    }
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      Alert.alert('No Text', 'Please enter some text to convert to speech.');
      return;
    }

    if (!selectedVoice) {
      Alert.alert('No Voice', 'Please select a voice.');
      return;
    }

    if (!downloadedVoices.has(selectedVoice.id)) {
      Alert.alert('Voice Not Downloaded', `Please download the "${selectedVoice.name}" voice first.`);
      return;
    }

    if (!ttsEngine.isLoaded()) {
      Alert.alert('Model Not Loaded', 'The TTS model is not loaded. Please restart the app.');
      return;
    }

    // Clean up previous sound
    if (generatedSound) {
      await generatedSound.unloadAsync();
      setGeneratedSound(null);
    }

    setIsGenerating(true);
    setGeneratedUri(null);

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const result = await ttsEngine.generateAudio(text, selectedVoice.id, speed);

      if (result) {
        setGeneratedSound(result.sound);
        setGeneratedUri(result.uri);
        
        // Save generation state for regenerate tracking
        setLastGeneratedText(text);
        setLastGeneratedVoiceId(selectedVoice.id);
        setLastGeneratedSpeed(speed);
        
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Auto-play if enabled
        const settings = await getAppSettings();
        if (settings.autoPlayGenerated) {
          await result.sound.playAsync();
        }
      }
    } catch (error) {
      console.error('Generation error:', error);
      Alert.alert('Error', 'Failed to generate audio. Please try again.');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveAudio = async () => {
    if (!generatedUri || !selectedVoice) return;

    try {
      const title = text.substring(0, 30).trim() + (text.length > 30 ? '...' : '');
      const permanentUri = await saveAudioFilePermanently(generatedUri, title);
      const fileSize = await getAudioFileSize(permanentUri);

      // Get duration
      let duration = 0;
      if (generatedSound) {
        const status = await generatedSound.getStatusAsync();
        if (status.isLoaded) {
          duration = status.durationMillis || 0;
        }
      }

      const historyItem: AudioHistoryItem = {
        id: Date.now().toString(),
        title,
        text: text.substring(0, 200),
        voiceId: selectedVoice.id,
        voiceName: selectedVoice.name,
        modelId: currentModel || '',
        duration,
        fileUri: permanentUri,
        fileSize,
        createdAt: new Date().toISOString(),
        speed,
      };

      await saveAudioToHistory(historyItem);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Saved', 'Audio saved to your history.');
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Error', 'Failed to save audio.');
    }
  };

  const handleSpeedChange = async (delta: number) => {
    const newSpeed = Math.max(0.5, Math.min(2.0, speed + delta));
    setSpeed(parseFloat(newSpeed.toFixed(1)));
    await Haptics.selectionAsync();
  };

  const handleClearText = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setText('');
    setDocumentName(null);
    setLastGeneratedText('');
    setLastGeneratedVoiceId(null);
    if (generatedSound) {
      await generatedSound.unloadAsync();
      setGeneratedSound(null);
      setGeneratedUri(null);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary]}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardView}
          >
            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.greeting}>Humana</Text>
                <Text style={styles.subtitle}>
                  {currentModel ? MODELS[currentModel]?.name || 'Model' : 'No model loaded'}
                </Text>
              </View>
              <TouchableOpacity style={styles.importButton} onPress={handlePickDocument}>
                <Svg width={20} height={20} viewBox="0 0 24 24">
                  <Path
                    d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zm-3-7v4h-2v-4H9l4-4 4 4h-4z"
                    fill={colors.text.primary}
                  />
                </Svg>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Document indicator */}
              {documentName && (
                <View style={styles.documentIndicator}>
                  <Svg width={16} height={16} viewBox="0 0 24 24">
                    <Path
                      d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"
                      fill={colors.accent[500]}
                    />
                  </Svg>
                  <Text style={styles.documentName} numberOfLines={1}>
                    {documentName}
                  </Text>
                  <TouchableOpacity onPress={() => { setDocumentName(null); setText(''); }}>
                    <Svg width={16} height={16} viewBox="0 0 24 24">
                      <Path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill={colors.text.tertiary} />
                    </Svg>
                  </TouchableOpacity>
                </View>
              )}

              {/* Text Input */}
              <Card style={styles.textCard}>
                {/* Card Header with Clear Button */}
                <View style={styles.textCardHeader}>
                  <Text style={styles.textCardTitle}>Text to Speech</Text>
                  {text.length > 0 && (
                    <TouchableOpacity 
                      style={styles.clearButton} 
                      onPress={handleClearText}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Svg width={16} height={16} viewBox="0 0 24 24">
                        <Path 
                          d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" 
                          fill={colors.text.tertiary} 
                        />
                      </Svg>
                      <Text style={styles.clearButtonText}>Clear</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <TextInput
                  placeholder="Enter or paste your text here..."
                  value={text}
                  onChangeText={setText}
                  multiline
                  numberOfLines={6}
                  containerStyle={styles.textInputContainer}
                />
                <View style={styles.textStats}>
                  <Text style={styles.wordCount}>{wordCount} words</Text>
                  <Text style={styles.charCount}>{estimatedDuration || '0s'}</Text>
                </View>
                {isLongText && (
                  <View style={styles.longTextWarning}>
                    <Svg width={14} height={14} viewBox="0 0 24 24">
                      <Path
                        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                        fill={colors.warning.main}
                      />
                    </Svg>
                    <Text style={styles.longTextWarningText}>
                      Long text will be processed in chunks
                    </Text>
                  </View>
                )}
                
                {/* Regenerate Indicator */}
                {needsRegeneration && (
                  <TouchableOpacity 
                    style={styles.regenerateIndicator}
                    onPress={handleGenerate}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24">
                      <Path
                        d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"
                        fill={colors.accent[500]}
                      />
                    </Svg>
                    <Text style={styles.regenerateText}>
                      Text or settings changed - Tap to regenerate
                    </Text>
                  </TouchableOpacity>
                )}
              </Card>

              {/* Voice Selection */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Voice</Text>
                  {selectedVoice && (
                    <View style={styles.selectedVoiceInfo}>
                      <Text style={styles.selectedVoiceTraits}>{selectedVoice.traits}</Text>
                    </View>
                  )}
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.voiceList}
                >
                  {voices.slice(0, 10).map((voice) => {
                    const qualityColor = getQualityColor(voice.quality);
                    return (
                      <TouchableOpacity
                        key={voice.id}
                        style={[
                          styles.voiceChip,
                          selectedVoice?.id === voice.id && styles.voiceChipSelected,
                          !downloadedVoices.has(voice.id) && styles.voiceChipNotDownloaded,
                        ]}
                        onPress={() => handleVoiceSelect(voice)}
                      >
                        <View style={styles.voiceChipHeader}>
                          <Text
                            style={[
                              styles.voiceName,
                              selectedVoice?.id === voice.id && styles.voiceNameSelected,
                            ]}
                          >
                            {voice.name}
                          </Text>
                          <View style={[styles.qualityBadge, { backgroundColor: qualityColor + '30' }]}>
                            <Text style={[styles.qualityText, { color: qualityColor }]}>
                              {voice.quality}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.voiceLanguage}>{voice.gender}</Text>
                        {!downloadedVoices.has(voice.id) && (
                          <Svg width={12} height={12} viewBox="0 0 24 24" style={styles.downloadIcon}>
                            <Path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" fill={colors.primary[500]} />
                          </Svg>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Speed Control */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Speed</Text>
                <View style={styles.speedControl}>
                  <TouchableOpacity
                    style={styles.speedButton}
                    onPress={() => handleSpeedChange(-0.1)}
                    disabled={speed <= 0.5}
                  >
                    <Text style={styles.speedButtonText}>-</Text>
                  </TouchableOpacity>
                  <View style={styles.speedValueContainer}>
                    <Text style={styles.speedValue}>{speed.toFixed(1)}x</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.speedButton}
                    onPress={() => handleSpeedChange(0.1)}
                    disabled={speed >= 2.0}
                  >
                    <Text style={styles.speedButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Generation Status */}
              {isGenerating && generationStatus && (
                <Card style={styles.statusCard}>
                  <Text style={styles.statusMessage}>{generationStatus.message}</Text>
                  <ProgressBar progress={generationStatus.progress} height={4} />
                  {generationStatus.tokensPerSecond && generationStatus.tokensPerSecond > 0 && (
                    <Text style={styles.statusMetric}>
                      {generationStatus.tokensPerSecond.toFixed(1)} tokens/sec
                    </Text>
                  )}
                </Card>
              )}

              {/* Audio Player */}
              {generatedSound && !isGenerating && (
                <View style={styles.playerSection}>
                  <AudioPlayer
                    sound={generatedSound}
                    title="Generated Audio"
                    subtitle={selectedVoice?.name}
                    onSave={handleSaveAudio}
                  />
                </View>
              )}

              {/* Generate Button */}
              <View style={styles.generateSection}>
                <Button
                  title={isGenerating ? 'Generating...' : 'Generate Speech'}
                  onPress={handleGenerate}
                  loading={isGenerating}
                  disabled={!text.trim() || isGenerating}
                  fullWidth
                  size="large"
                />
              </View>
            </ScrollView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  greeting: {
    ...typography.headline.large,
    color: colors.text.primary,
  },
  subtitle: {
    ...typography.caption.large,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  importButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingBottom: Platform.OS === 'ios' ? 120 : 100, // Extra padding for tab bar
  },
  documentIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent[500] + '20',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
  },
  documentName: {
    ...typography.caption.large,
    color: colors.accent[500],
    flex: 1,
    marginHorizontal: spacing.sm,
  },
  textCard: {
    marginBottom: spacing.lg,
  },
  textCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  textCardTitle: {
    ...typography.label.large,
    color: colors.text.secondary,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.background.elevated,
    gap: 4,
  },
  clearButtonText: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
  },
  textInputContainer: {
    marginBottom: 0,
  },
  textStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[800],
  },
  wordCount: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
  },
  charCount: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
  },
  longTextWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warning.main + '15',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  longTextWarningText: {
    ...typography.caption.small,
    color: colors.warning.main,
  },
  regenerateIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent[500] + '20',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  regenerateText: {
    ...typography.caption.medium,
    color: colors.accent[500],
    flex: 1,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.label.large,
    color: colors.text.secondary,
  },
  selectedVoiceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedVoiceTraits: {
    ...typography.caption.small,
    color: colors.text.tertiary,
  },
  voiceList: {
    gap: spacing.sm,
  },
  voiceChip: {
    backgroundColor: colors.background.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    minWidth: 90,
  },
  voiceChipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  voiceChipSelected: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[500] + '15',
  },
  voiceChipNotDownloaded: {
    opacity: 0.7,
  },
  voiceName: {
    ...typography.label.medium,
    color: colors.text.primary,
  },
  voiceNameSelected: {
    color: colors.primary[500],
  },
  qualityBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  qualityText: {
    ...typography.caption.small,
    fontWeight: '700',
    fontSize: 9,
  },
  voiceLanguage: {
    ...typography.caption.small,
    color: colors.text.tertiary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  downloadIcon: {
    marginTop: spacing.xs,
  },
  speedControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  speedButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedButtonText: {
    ...typography.headline.medium,
    color: colors.text.primary,
  },
  speedValueContainer: {
    paddingHorizontal: spacing.xxxl,
  },
  speedValue: {
    ...typography.headline.medium,
    color: colors.text.primary,
  },
  statusCard: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  statusMessage: {
    ...typography.body.small,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  statusMetric: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  playerSection: {
    marginBottom: spacing.lg,
  },
  generateSection: {
    marginTop: spacing.md,
  },
});

export default HomeScreen;

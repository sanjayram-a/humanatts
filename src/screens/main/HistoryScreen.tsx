import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Alert,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { Audio } from 'expo-av';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';

import { Card } from '../../components/common';
import { AudioPlayer } from '../../components/audio';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { AudioHistoryItem } from '../../types';
import { 
  getAudioHistory, 
  removeAudioFromHistory, 
  clearAudioHistory,
  exportAudioToDownloads,
  getAudioStorageUsed,
  formatBytes,
} from '../../services/storage';

const HistoryScreen: React.FC = () => {
  const [history, setHistory] = useState<AudioHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [currentSound, setCurrentSound] = useState<Audio.Sound | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [storageUsed, setStorageUsed] = useState<string>('0 B');

  useFocusEffect(
    useCallback(() => {
      loadHistory();
      return () => {
        if (currentSound) {
          currentSound.unloadAsync();
        }
      };
    }, [])
  );

  const loadHistory = async () => {
    try {
      const items = await getAudioHistory();
      setHistory(items);
      
      // Calculate storage used
      const bytes = await getAudioStorageUsed();
      setStorageUsed(formatBytes(bytes));
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadHistory();
  };

  const handlePlay = async (item: AudioHistoryItem) => {
    try {
      // Stop current sound if playing
      if (currentSound) {
        await currentSound.unloadAsync();
        setCurrentSound(null);
      }

      if (playingId === item.id) {
        setPlayingId(null);
        return;
      }

      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const { sound } = await Audio.Sound.createAsync(
        { uri: item.fileUri },
        { shouldPlay: true }
      );

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingId(null);
          sound.unloadAsync();
        }
      });

      setCurrentSound(sound);
      setPlayingId(item.id);
    } catch (error) {
      console.error('Error playing audio:', error);
      Alert.alert('Error', 'Could not play audio file.');
    }
  };

  const handleDelete = async (item: AudioHistoryItem) => {
    Alert.alert(
      'Delete Audio',
      'Are you sure you want to delete this audio?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (playingId === item.id && currentSound) {
                await currentSound.unloadAsync();
                setCurrentSound(null);
                setPlayingId(null);
              }
              await removeAudioFromHistory(item.id);
              await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              loadHistory();
            } catch (error) {
              Alert.alert('Error', 'Could not delete audio.');
            }
          },
        },
      ]
    );
  };

  const handleShare = async (item: AudioHistoryItem) => {
    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Sharing not available', 'Sharing is not available on this device.');
        return;
      }
      await Sharing.shareAsync(item.fileUri, {
        mimeType: 'audio/wav',
        dialogTitle: 'Share Audio',
      });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Error', 'Could not share audio file.');
    }
  };

  const handleExport = async (item: AudioHistoryItem) => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const result = await exportAudioToDownloads(item.fileUri, item.title);
      if (result.success) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (result.error) {
        Alert.alert('Export Failed', result.error);
      }
    } catch (error) {
      console.error('Error exporting:', error);
      Alert.alert('Error', 'Could not export audio file.');
    }
  };

  const handleClearAll = () => {
    if (history.length === 0) return;

    Alert.alert(
      'Clear All History',
      'Are you sure you want to delete all saved audio? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              if (currentSound) {
                await currentSound.unloadAsync();
                setCurrentSound(null);
                setPlayingId(null);
              }
              await clearAudioHistory();
              await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              loadHistory();
            } catch (error) {
              Alert.alert('Error', 'Could not clear history.');
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays === 1) {
      return `Yesterday, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const formatDuration = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const renderHistoryItem = ({ item }: { item: AudioHistoryItem }) => {
    const isPlaying = playingId === item.id;
    const isExpanded = expandedId === item.id;

    return (
      <Card
        style={styles.historyCard}
        onPress={() => setExpandedId(isExpanded ? null : item.id)}
      >
        <View style={styles.cardHeader}>
          {/* Play button */}
          <TouchableOpacity
            style={[styles.playButton, isPlaying && styles.playButtonActive]}
            onPress={() => handlePlay(item)}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24">
              {isPlaying ? (
                <Path d="M6 4h4v16H6zM14 4h4v16h-4z" fill={colors.neutral[0]} />
              ) : (
                <Path d="M8 5v14l11-7z" fill={colors.neutral[0]} />
              )}
            </Svg>
          </TouchableOpacity>

          {/* Info */}
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.cardMeta}>
              <Text style={styles.cardMetaText}>{item.voiceName}</Text>
              <Text style={styles.cardMetaDot}>•</Text>
              <Text style={styles.cardMetaText}>{formatDuration(item.duration)}</Text>
              <Text style={styles.cardMetaDot}>•</Text>
              <Text style={styles.cardMetaText}>{formatDate(item.createdAt)}</Text>
            </View>
          </View>

          {/* Actions */}
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleShare(item)}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24">
                <Path
                  d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"
                  fill={colors.text.tertiary}
                />
              </Svg>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleDelete(item)}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24">
                <Path
                  d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
                  fill={colors.text.tertiary}
                />
              </Svg>
            </TouchableOpacity>
          </View>
        </View>

        {/* Expanded content */}
        {isExpanded && (
          <View style={styles.expandedContent}>
            <Text style={styles.expandedText} numberOfLines={3}>
              "{item.text}"
            </Text>
            <View style={styles.expandedMeta}>
              <View style={styles.expandedMetaItem}>
                <Text style={styles.expandedMetaLabel}>Speed</Text>
                <Text style={styles.expandedMetaValue}>{item.speed.toFixed(1)}x</Text>
              </View>
              <View style={styles.expandedMetaItem}>
                <Text style={styles.expandedMetaLabel}>Size</Text>
                <Text style={styles.expandedMetaValue}>{formatFileSize(item.fileSize)}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.exportButton}
              onPress={() => handleExport(item)}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Path
                  d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"
                  fill={colors.primary[500]}
                />
              </Svg>
              <Text style={styles.exportButtonText}>Export to Downloads</Text>
            </TouchableOpacity>
          </View>
        )}
      </Card>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Svg width={48} height={48} viewBox="0 0 24 24">
          <Path
            d="M13 3a9 9 0 00-9 9H1l3.89 3.89.07.14L9 12H6a7 7 0 117 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0013 21a9 9 0 000-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"
            fill={colors.text.tertiary}
          />
        </Svg>
      </View>
      <Text style={styles.emptyTitle}>No saved audio</Text>
      <Text style={styles.emptySubtitle}>
        Generated audio will appear here when you save them
      </Text>
    </View>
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
            <View>
              <Text style={styles.title}>History</Text>
              <Text style={styles.subtitle}>
                {history.length} saved audio{history.length !== 1 ? 's' : ''} • {storageUsed}
              </Text>
            </View>
            {history.length > 0 && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={handleClearAll}
              >
                <Text style={styles.clearButtonText}>Clear All</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* List */}
          <FlatList
            data={history}
            renderItem={renderHistoryItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.listContent,
              history.length === 0 && styles.emptyContent,
            ]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={renderEmptyState}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary[500]}
              />
            }
          />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  title: {
    ...typography.headline.large,
    color: colors.text.primary,
  },
  subtitle: {
    ...typography.caption.large,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  clearButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  clearButtonText: {
    ...typography.label.medium,
    color: colors.error.main,
  },
  listContent: {
    paddingHorizontal: spacing.screen.paddingHorizontal,
    paddingBottom: Platform.OS === 'ios' ? 120 : 100, // Extra padding for tab bar
  },
  emptyContent: {
    flex: 1,
  },
  historyCard: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  playButtonActive: {
    backgroundColor: colors.secondary[500],
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    ...typography.title.small,
    color: colors.text.primary,
    marginBottom: 4,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardMetaText: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
  },
  cardMetaDot: {
    color: colors.text.tertiary,
    marginHorizontal: spacing.xs,
  },
  cardActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedContent: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[800],
  },
  expandedText: {
    ...typography.body.small,
    color: colors.text.secondary,
    fontStyle: 'italic',
    marginBottom: spacing.md,
  },
  expandedMeta: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  expandedMetaItem: {
    gap: 2,
  },
  expandedMetaLabel: {
    ...typography.caption.small,
    color: colors.text.tertiary,
  },
  expandedMetaValue: {
    ...typography.label.medium,
    color: colors.text.secondary,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary[500] + '20',
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  exportButtonText: {
    ...typography.label.medium,
    color: colors.primary[500],
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxxl,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  emptyTitle: {
    ...typography.headline.medium,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    ...typography.body.medium,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});

export default HistoryScreen;

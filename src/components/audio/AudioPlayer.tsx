import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  LayoutChangeEvent,
} from 'react-native';
import { Audio } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Circle } from 'react-native-svg';
import { colors, typography, borderRadius, spacing, shadows } from '../../theme';

interface AudioPlayerProps {
  audioUri?: string;
  sound?: Audio.Sound | null;
  title?: string;
  subtitle?: string;
  onSave?: () => void;
  onShare?: () => void;
  compact?: boolean;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  audioUri,
  sound: externalSound,
  title = 'Generated Audio',
  subtitle,
  onSave,
  onShare,
  compact = false,
}) => {
  const [sound, setSound] = useState<Audio.Sound | null>(externalSound || null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPosition, setSeekPosition] = useState(0);

  const progressAnimation = useRef(new Animated.Value(0)).current;
  const waveformAnimation = useRef(new Animated.Value(0)).current;
  const progressBarWidth = useRef(0);
  const progressBarX = useRef(0);

  // PanResponder for drag-to-seek
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: async (e) => {
        setIsSeeking(true);
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const locationX = e.nativeEvent.locationX;
        const percentage = Math.max(0, Math.min(1, locationX / progressBarWidth.current));
        setSeekPosition(percentage);
      },
      onPanResponderMove: (e, gestureState) => {
        const newX = gestureState.moveX - progressBarX.current;
        const percentage = Math.max(0, Math.min(1, newX / progressBarWidth.current));
        setSeekPosition(percentage);
      },
      onPanResponderRelease: async (e, gestureState) => {
        const newX = gestureState.moveX - progressBarX.current;
        const percentage = Math.max(0, Math.min(1, newX / progressBarWidth.current));
        await seekTo(percentage);
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setIsSeeking(false);
      },
      onPanResponderTerminate: () => {
        setIsSeeking(false);
      },
    })
  ).current;

  const handleProgressBarLayout = (e: LayoutChangeEvent) => {
    progressBarWidth.current = e.nativeEvent.layout.width;
    progressBarX.current = e.nativeEvent.layout.x;
    // Get absolute position
    e.target.measureInWindow((x: number) => {
      progressBarX.current = x;
    });
  };

  useEffect(() => {
    if (externalSound) {
      setSound(externalSound);
      setupPlaybackStatusUpdate(externalSound);
    }
    return () => {
      if (sound && !externalSound) {
        sound.unloadAsync();
      }
    };
  }, [externalSound]);

  useEffect(() => {
    if (audioUri && !externalSound) {
      loadSound();
    }
  }, [audioUri]);

  useEffect(() => {
    if (isPlaying) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(waveformAnimation, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(waveformAnimation, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      waveformAnimation.stopAnimation();
      waveformAnimation.setValue(0);
    }
  }, [isPlaying]);

  const loadSound = async () => {
    if (!audioUri) return;
    try {
      setIsLoading(true);
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: false }
      );
      setSound(newSound);
      setupPlaybackStatusUpdate(newSound);
    } catch (error) {
      console.error('Error loading sound:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setupPlaybackStatusUpdate = (soundInstance: Audio.Sound) => {
    soundInstance.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded) {
        setDuration(status.durationMillis || 0);
        setPosition(status.positionMillis || 0);
        setIsPlaying(status.isPlaying);

        if (status.durationMillis) {
          const progress = status.positionMillis / status.durationMillis;
          progressAnimation.setValue(progress);
        }

        if (status.didJustFinish) {
          setIsPlaying(false);
          setPosition(0);
          progressAnimation.setValue(0);
        }
      }
    });
  };

  const togglePlayback = async () => {
    if (!sound) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const status = await sound.getStatusAsync();
      if (status.isLoaded) {
        if (status.isPlaying) {
          await sound.pauseAsync();
        } else {
          if (status.positionMillis === status.durationMillis) {
            await sound.setPositionAsync(0);
          }
          await sound.playAsync();
        }
      }
    } catch (error) {
      console.error('Error toggling playback:', error);
    }
  };

  const seekTo = async (percentage: number) => {
    if (!sound || !duration) return;
    const newPosition = percentage * duration;
    await sound.setPositionAsync(newPosition);
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? position / duration : 0;
  const displayProgress = isSeeking ? seekPosition : progress;
  const displayPosition = isSeeking ? seekPosition * duration : position;

  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <TouchableOpacity
          style={styles.compactPlayButton}
          onPress={togglePlayback}
          disabled={!sound}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24">
            {isPlaying ? (
              <Path d="M6 4h4v16H6zM14 4h4v16h-4z" fill={colors.neutral[0]} />
            ) : (
              <Path d="M8 5v14l11-7z" fill={colors.neutral[0]} />
            )}
          </Svg>
        </TouchableOpacity>
        <View style={styles.compactProgress}>
          <View style={[styles.compactProgressFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.compactTime}>{formatTime(position)}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Waveform Visualization */}
      <View style={styles.waveformContainer}>
        {[...Array(20)].map((_, i) => {
          const baseHeight = 20 + Math.sin(i * 0.5) * 15 + Math.random() * 10;
          // Use scaleY transform instead of height for native driver support
          const animatedScale = waveformAnimation.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.3],
          });

          return (
            <Animated.View
              key={i}
              style={[
                styles.waveformBar,
                {
                  height: baseHeight,
                  transform: isPlaying ? [{ scaleY: animatedScale }] : [],
                  opacity: i / 20 <= progress ? 1 : 0.3,
                },
              ]}
            />
          );
        })}
      </View>

      {/* Progress Bar */}
      <View
        style={styles.progressContainer}
        onLayout={handleProgressBarLayout}
        {...panResponder.panHandlers}
      >
        <View style={styles.progressTrack}>
          <LinearGradient
            colors={colors.gradients.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progressFill, { width: `${displayProgress * 100}%` }]}
          />
          <View
            style={[
              styles.progressThumb,
              { left: `${displayProgress * 100}%` },
              isSeeking && styles.progressThumbActive,
            ]}
          />
        </View>
      </View>

      {/* Time Display */}
      <View style={styles.timeContainer}>
        <Text style={[styles.timeText, isSeeking && styles.timeTextSeeking]}>
          {formatTime(displayPosition)}
        </Text>
        <Text style={styles.timeText}>{formatTime(duration)}</Text>
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        {/* Skip Backward */}
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={async () => {
            if (!sound) return;
            const newPos = Math.max(0, position - 10000);
            await sound.setPositionAsync(newPos);
          }}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path
              d="M12.5 3C17.15 3 21.08 6.03 22.47 10.22L20.1 11C19.05 7.81 16.04 5.5 12.5 5.5C10.54 5.5 8.77 6.22 7.38 7.38L10 10H3V3L5.6 5.6C7.45 4 9.85 3 12.5 3M10 12V22H8V14H6V12H10M18 14V20C18 21.11 17.11 22 16 22H14C12.9 22 12 21.1 12 20V14C12 12.9 12.9 12 14 12H16C17.11 12 18 12.9 18 14M14 14V20H16V14H14Z"
              fill={colors.text.secondary}
            />
          </Svg>
        </TouchableOpacity>

        {/* Play/Pause Button */}
        <TouchableOpacity
          style={styles.playButton}
          onPress={togglePlayback}
          disabled={!sound}
        >
          <LinearGradient
            colors={colors.gradients.primary}
            style={styles.playButtonGradient}
          >
            {isLoading ? (
              <Animated.View style={styles.loadingDot} />
            ) : (
              <Svg width={32} height={32} viewBox="0 0 24 24">
                {isPlaying ? (
                  <Path d="M6 4h4v16H6zM14 4h4v16h-4z" fill={colors.neutral[0]} />
                ) : (
                  <Path d="M8 5v14l11-7z" fill={colors.neutral[0]} />
                )}
              </Svg>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Skip Forward */}
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={async () => {
            if (!sound) return;
            const newPos = Math.min(duration, position + 10000);
            await sound.setPositionAsync(newPos);
          }}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path
              d="M11.5 3C6.85 3 2.92 6.03 1.53 10.22L3.9 11C4.95 7.81 7.96 5.5 11.5 5.5C13.46 5.5 15.23 6.22 16.62 7.38L14 10H21V3L18.4 5.6C16.55 4 14.15 3 11.5 3M10 12V22H8V14H6V12H10M18 14V20C18 21.11 17.11 22 16 22H14C12.9 22 12 21.1 12 20V14C12 12.9 12.9 12 14 12H16C17.11 12 18 12.9 18 14M14 14V20H16V14H14Z"
              fill={colors.text.secondary}
            />
          </Svg>
        </TouchableOpacity>
      </View>

      {/* Action Buttons */}
      {(onSave || onShare) && (
        <View style={styles.actionsContainer}>
          {onSave && (
            <TouchableOpacity style={styles.actionButton} onPress={onSave}>
              <Svg width={20} height={20} viewBox="0 0 24 24">
                <Path
                  d="M17 3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V7L17 3M19 19H5V5H16.17L19 7.83V19M12 12C10.34 12 9 13.34 9 15S10.34 18 12 18 15 16.66 15 15 13.66 12 12 12M6 6H15V10H6V6Z"
                  fill={colors.text.secondary}
                />
              </Svg>
              <Text style={styles.actionButtonText}>Save</Text>
            </TouchableOpacity>
          )}
          {onShare && (
            <TouchableOpacity style={styles.actionButton} onPress={onShare}>
              <Svg width={20} height={20} viewBox="0 0 24 24">
                <Path
                  d="M18 16.08C17.24 16.08 16.56 16.38 16.04 16.85L8.91 12.7C8.96 12.47 9 12.24 9 12S8.96 11.53 8.91 11.3L15.96 7.19C16.5 7.69 17.21 8 18 8C19.66 8 21 6.66 21 5S19.66 2 18 2 15 3.34 15 5C15 5.24 15.04 5.47 15.09 5.7L8.04 9.81C7.5 9.31 6.79 9 6 9C4.34 9 3 10.34 3 12S4.34 15 6 15C6.79 15 7.5 14.69 8.04 14.19L15.16 18.35C15.11 18.56 15.08 18.78 15.08 19C15.08 20.61 16.39 21.92 18 21.92S20.92 20.61 20.92 19C20.92 17.39 19.61 16.08 18 16.08Z"
                  fill={colors.text.secondary}
                />
              </Svg>
              <Text style={styles.actionButtonText}>Share</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    ...shadows.lg,
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 60,
    marginBottom: spacing.lg,
  },
  waveformBar: {
    width: 4,
    backgroundColor: colors.primary[500],
    borderRadius: 2,
  },
  progressContainer: {
    marginBottom: spacing.sm,
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.neutral[800],
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  progressThumb: {
    position: 'absolute',
    top: -5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.neutral[0],
    marginLeft: -8,
    ...shadows.md,
  },
  progressThumbActive: {
    width: 20,
    height: 20,
    borderRadius: 10,
    top: -7,
    marginLeft: -10,
    backgroundColor: colors.primary[400],
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  timeText: {
    ...typography.caption.large,
    color: colors.text.tertiary,
  },
  timeTextSeeking: {
    color: colors.primary[400],
    fontWeight: '600',
  },
  controlsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
  },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    overflow: 'hidden',
  },
  playButtonGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neutral[0],
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[800],
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background.elevated,
  },
  actionButtonText: {
    ...typography.label.medium,
    color: colors.text.secondary,
    marginLeft: spacing.sm,
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  compactPlayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  compactProgress: {
    flex: 1,
    height: 4,
    backgroundColor: colors.neutral[800],
    borderRadius: 2,
    overflow: 'hidden',
    marginRight: spacing.md,
  },
  compactProgressFill: {
    height: '100%',
    backgroundColor: colors.primary[500],
  },
  compactTime: {
    ...typography.caption.medium,
    color: colors.text.tertiary,
    width: 40,
    textAlign: 'right',
  },
});

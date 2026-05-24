import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  StatusBar,
  Easing,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import Svg, { Path, Circle, G, Defs, RadialGradient, Stop } from 'react-native-svg';

import { LoadingAnimation } from '../../components/common';
import { colors, typography, spacing } from '../../theme';
import { RootStackParamList } from '../../types';
import { ttsEngine, getRecommendedModel } from '../../services/tts';
import { getAppSettings, setLoadedModelId } from '../../services/storage';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'ModelLoading'>;
  route: RouteProp<RootStackParamList, 'ModelLoading'>;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const ModelLoadingScreen: React.FC<Props> = ({ navigation, route }) => {
  const [loadingMessage, setLoadingMessage] = useState('Initializing...');
  const [loadingSubtitle, setLoadingSubtitle] = useState('Please wait while we set things up');
  const [dotsText, setDotsText] = useState('');
  
  // Get the modelId from route params or settings
  const passedModelId = route?.params?.modelId;
  
  // Get screen width for progress bar calculation
  const progressBarMaxWidth = Dimensions.get('window').width - 80; // Account for padding
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const waveAnim1 = useRef(new Animated.Value(0)).current;
  const waveAnim2 = useRef(new Animated.Value(0)).current;
  const waveAnim3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start animations
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Dots animation using interval instead of Animated (strings not supported)
    const dotsInterval = setInterval(() => {
      setDotsText(prev => {
        if (prev === '...') return '';
        return prev + '.';
      });
    }, 500);

    // Wave animations
    const createWaveAnimation = (anim: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 2000,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );
    };

    createWaveAnimation(waveAnim1, 0).start();
    createWaveAnimation(waveAnim2, 666).start();
    createWaveAnimation(waveAnim3, 1333).start();

    // Load model
    loadModel();

    // Cleanup
    return () => {
      clearInterval(dotsInterval);
    };
  }, []);

  const loadModel = async () => {
    try {
      setLoadingMessage('Loading settings...');
      setLoadingSubtitle('Getting your preferences');
      
      // Use passed modelId if available, otherwise use settings
      let modelId: string;
      if (passedModelId) {
        modelId = passedModelId;
        console.log('Using passed model:', modelId);
      } else {
        const settings = await getAppSettings();
        modelId = settings.defaultModelId || getRecommendedModel().id;
        console.log('Using settings model:', modelId);
      }

      Animated.timing(progressAnim, {
        toValue: 0.2,
        duration: 300,
        useNativeDriver: false,
      }).start();

      // Check if model is downloaded
      setLoadingMessage('Checking model...');
      setLoadingSubtitle('Verifying model files');
      
      const isDownloaded = await ttsEngine.isModelDownloaded(modelId);
      
      if (!isDownloaded) {
        setLoadingMessage('Model not found');
        setLoadingSubtitle('Redirecting to download...');
        console.error('Model not downloaded:', modelId);
        setTimeout(() => {
          navigation.replace('ModelDownload');
        }, 1000);
        return;
      }

      console.log('Model is downloaded, proceeding to load:', modelId);

      Animated.timing(progressAnim, {
        toValue: 0.4,
        duration: 300,
        useNativeDriver: false,
      }).start();

      // Load the model
      setLoadingMessage('Loading AI model...');
      setLoadingSubtitle('This may take a moment');

      Animated.timing(progressAnim, {
        toValue: 0.6,
        duration: 500,
        useNativeDriver: false,
      }).start();

      const success = await ttsEngine.loadModel(modelId);

      if (!success) {
        setLoadingMessage('Failed to load model');
        setLoadingSubtitle('Please try again');
        console.error('Failed to load model:', modelId);
        setTimeout(() => {
          navigation.replace('ModelDownload');
        }, 2000);
        return;
      }

      console.log('Model loaded successfully:', modelId);
      
      // Save the loaded model ID for persistence
      await setLoadedModelId(modelId);

      Animated.timing(progressAnim, {
        toValue: 0.9,
        duration: 300,
        useNativeDriver: false,
      }).start();

      // Download default voice if needed
      setLoadingMessage('Preparing voices...');
      setLoadingSubtitle('Setting up voice packs');

      const settings = await getAppSettings();
      const voiceId = settings.defaultVoiceId || 'af_heart';
      const isVoiceDownloaded = await ttsEngine.isVoiceDownloaded(voiceId);
      
      if (!isVoiceDownloaded) {
        console.log('Downloading default voice:', voiceId);
        await ttsEngine.downloadVoice(voiceId);
      }

      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }).start();

      setLoadingMessage('Ready!');
      setLoadingSubtitle('Let\'s create some audio');

      // Navigate to main screen
      setTimeout(() => {
        navigation.replace('Main');
      }, 800);

    } catch (error) {
      console.error('Error loading model:', error);
      setLoadingMessage('Something went wrong');
      setLoadingSubtitle('Please restart the app');
    }
  };

  // Progress bar width interpolation (use numeric values, not percentages)
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, progressBarMaxWidth > 280 ? 280 : progressBarMaxWidth],
  });

  const wave1Scale = waveAnim1.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 2],
  });

  const wave1Opacity = waveAnim1.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.5, 0.2, 0],
  });

  const wave2Scale = waveAnim2.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 2],
  });

  const wave2Opacity = waveAnim2.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.5, 0.2, 0],
  });

  const wave3Scale = waveAnim3.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 2],
  });

  const wave3Opacity = waveAnim3.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.5, 0.2, 0],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary, colors.background.tertiary]}
        style={styles.gradient}
      >
        {/* Background decoration */}
        <View style={styles.backgroundDecoration}>
          <View style={[styles.decorCircle, styles.decorCircle1]} />
          <View style={[styles.decorCircle, styles.decorCircle2]} />
        </View>

        <SafeAreaView style={styles.safeArea}>
          <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
            {/* Logo and Animation */}
            <View style={styles.animationContainer}>
              {/* Ripple waves */}
              <Animated.View
                style={[
                  styles.wave,
                  {
                    transform: [{ scale: wave1Scale }],
                    opacity: wave1Opacity,
                  },
                ]}
              />
              <Animated.View
                style={[
                  styles.wave,
                  {
                    transform: [{ scale: wave2Scale }],
                    opacity: wave2Opacity,
                  },
                ]}
              />
              <Animated.View
                style={[
                  styles.wave,
                  {
                    transform: [{ scale: wave3Scale }],
                    opacity: wave3Opacity,
                  },
                ]}
              />

              {/* Main logo */}
              <Animated.View
                style={[
                  styles.logoContainer,
                  { transform: [{ scale: pulseAnim }] },
                ]}
              >
                <LinearGradient
                  colors={colors.gradients.sunset}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.logoGradient}
                >
                  <Svg width={48} height={48} viewBox="0 0 24 24">
                    <Path
                      d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"
                      fill={colors.neutral[0]}
                    />
                  </Svg>
                </LinearGradient>
              </Animated.View>
            </View>

            {/* Loading Text */}
            <View style={styles.textContainer}>
              <Text style={styles.title}>{loadingMessage}</Text>
              <Text style={styles.subtitle}>{loadingSubtitle}</Text>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <Animated.View style={[styles.progressFill, { width: progressWidth as any }]}>
                  <LinearGradient
                    colors={colors.gradients.primary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.progressGradient}
                  />
                </Animated.View>
              </View>
            </View>

            {/* Tips */}
            <View style={styles.tipsContainer}>
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Path
                  d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7zm2.85 11.1l-.85.6V16h-4v-2.3l-.85-.6A4.997 4.997 0 017 9c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.63-.8 3.16-2.15 4.1z"
                  fill={colors.text.tertiary}
                />
              </Svg>
              <Text style={styles.tipText}>
                Tip: For best results, use punctuation in your text to improve speech pacing
              </Text>
            </View>
          </Animated.View>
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
  backgroundDecoration: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  decorCircle: {
    position: 'absolute',
    borderRadius: 1000,
  },
  decorCircle1: {
    top: -150,
    right: -100,
    width: 300,
    height: 300,
    backgroundColor: colors.primary[500] + '10',
  },
  decorCircle2: {
    bottom: -100,
    left: -100,
    width: 250,
    height: 250,
    backgroundColor: colors.secondary[500] + '08',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.screen.paddingHorizontal,
  },
  animationContainer: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxxl,
  },
  wave: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: colors.primary[500],
  },
  logoContainer: {
    shadowColor: colors.primary[500],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  logoGradient: {
    width: 100,
    height: 100,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  title: {
    ...typography.headline.large,
    color: colors.text.primary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body.medium,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  progressContainer: {
    width: '100%',
    maxWidth: 280,
    marginBottom: spacing.xxxl,
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.neutral[800],
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressGradient: {
    flex: 1,
  },
  tipsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 12,
    maxWidth: 320,
  },
  tipText: {
    ...typography.caption.large,
    color: colors.text.tertiary,
    marginLeft: spacing.sm,
    flex: 1,
  },
});

export default ModelLoadingScreen;

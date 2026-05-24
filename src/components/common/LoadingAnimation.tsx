import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, G, Defs, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '../../theme';

interface LoadingAnimationProps {
  size?: number;
  style?: ViewStyle;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const LoadingAnimation: React.FC<LoadingAnimationProps> = ({
  size = 120,
  style,
}) => {
  const rotation = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const wave3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Main rotation
    Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Wave animations
    const createWaveAnimation = (value: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 2000,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );
    };

    createWaveAnimation(wave1, 0).start();
    createWaveAnimation(wave2, 666).start();
    createWaveAnimation(wave3, 1333).start();
  }, []);

  const rotateInterpolate = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const wave1Scale = wave1.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1.5],
  });

  const wave1Opacity = wave1.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.6, 0.3, 0],
  });

  const wave2Scale = wave2.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1.5],
  });

  const wave2Opacity = wave2.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.6, 0.3, 0],
  });

  const wave3Scale = wave3.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1.5],
  });

  const wave3Opacity = wave3.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.6, 0.3, 0],
  });

  return (
    <View style={[styles.container, { width: size * 2, height: size * 2 }, style]}>
      {/* Ripple waves */}
      <Animated.View
        style={[
          styles.wave,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ scale: wave1Scale }],
            opacity: wave1Opacity,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.wave,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ scale: wave2Scale }],
            opacity: wave2Opacity,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.wave,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ scale: wave3Scale }],
            opacity: wave3Opacity,
          },
        ]}
      />

      {/* Main rotating element */}
      <Animated.View
        style={[
          styles.mainCircle,
          {
            width: size,
            height: size,
            transform: [{ rotate: rotateInterpolate }, { scale: pulse }],
          },
        ]}
      >
        <LinearGradient
          colors={[colors.primary[500], colors.secondary[500], colors.accent[500]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradient, { width: size, height: size, borderRadius: size / 2 }]}
        >
          <View
            style={[
              styles.innerCircle,
              {
                width: size * 0.7,
                height: size * 0.7,
                borderRadius: (size * 0.7) / 2,
              },
            ]}
          >
            <Svg width={size * 0.35} height={size * 0.35} viewBox="0 0 24 24">
              <Path
                d="M12 1a11 11 0 110 22 11 11 0 010-22zm-1.5 15.5v-9l7 4.5-7 4.5z"
                fill={colors.primary[500]}
              />
            </Svg>
          </View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wave: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.primary[500],
  },
  mainCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradient: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerCircle: {
    backgroundColor: colors.background.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

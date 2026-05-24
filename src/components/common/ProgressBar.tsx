import React from 'react';
import { View, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, borderRadius } from '../../theme';

interface ProgressBarProps {
  progress: number; // 0 to 1
  height?: number;
  showGlow?: boolean;
  gradientColors?: string[];
  animated?: boolean;
  maxWidth?: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  height = 6,
  showGlow = true,
  gradientColors = colors.gradients.primary,
  animated = true,
  maxWidth,
}) => {
  const animatedWidth = React.useRef(new Animated.Value(0)).current;
  const [containerWidth, setContainerWidth] = React.useState(maxWidth || Dimensions.get('window').width);

  React.useEffect(() => {
    if (animated) {
      Animated.timing(animatedWidth, {
        toValue: progress,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    } else {
      animatedWidth.setValue(progress);
    }
  }, [progress]);

  // Use numeric width instead of percentage strings
  const widthInterpolated = animatedWidth.interpolate({
    inputRange: [0, 1],
    outputRange: [0, containerWidth],
  });

  return (
    <View 
      style={[styles.container, { height }]}
      onLayout={(e) => {
        const width = e.nativeEvent.layout.width;
        if (width > 0) setContainerWidth(width);
      }}
    >
      <View style={[styles.track, { height }]}>
        <Animated.View style={[styles.progressContainer, { width: widthInterpolated }]}>
          <LinearGradient
            colors={gradientColors as [string, string, ...string[]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progress, { height }, showGlow && styles.glow]}
          />
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  track: {
    width: '100%',
    backgroundColor: colors.neutral[800],
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  progressContainer: {
    height: '100%',
  },
  progress: {
    flex: 1,
    borderRadius: borderRadius.full,
  },
  glow: {
    shadowColor: colors.primary[500],
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
});
